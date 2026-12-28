import fs from "node:fs";
import { createInterface } from "node:readline";
import { randomBytes, scrypt as scryptCallback } from "node:crypto";
import { promisify } from "node:util";
import dotenv from "dotenv";
import postgres from "@prisma/orm-postgres/runtime";
import { Temporal } from "@js-temporal/polyfill";

const scrypt = promisify(scryptCallback);
const KEY_LENGTH = 64;

function ask(question) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => rl.question(question, (answer) => {
    rl.close();
    resolve(answer.trim());
  }));
}

function askHidden(question) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY || !process.stdout.isTTY) {
      reject(new Error("Run this script directly in an interactive terminal."));
      return;
    }

    process.stdout.write(question);
    let value = "";
    const stdin = process.stdin;
    const onData = (chunk) => {
      for (const byte of chunk) {
        if (byte === 3) {
          cleanup();
          process.stdout.write("\n");
          reject(new Error("Cancelled."));
          return;
        }
        if (byte === 13 || byte === 10) {
          cleanup();
          process.stdout.write("\n");
          resolve(value);
          return;
        }
        if (byte === 127 || byte === 8) {
          value = value.slice(0, -1);
        } else if (byte >= 32) {
          value += String.fromCharCode(byte);
        }
      }
    };
    const cleanup = () => {
      stdin.off("data", onData);
      stdin.setRawMode(false);
      stdin.pause();
    };
    stdin.setRawMode(true);
    stdin.resume();
    stdin.on("data", onData);
  });
}

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const key = await scrypt(password, salt, KEY_LENGTH);
  return `scrypt:${salt}:${Buffer.from(key).toString("hex")}`;
}

async function main() {
  const envPath = ".env.local";
  if (!fs.existsSync(envPath)) {
    throw new Error(".env.local not found; no changes made.");
  }

  const env = dotenv.parse(fs.readFileSync(envPath));
  if (!env.DATABASE_URL) throw new Error("DATABASE_URL missing from .env.local.");

  const contractPath = "./prisma/contract.json";
  if (!fs.existsSync(contractPath)) throw new Error("Prisma contract JSON not found.");

  const name = await ask("Admin full name: ");
  const email = (await ask("Admin email: ")).toLowerCase();
  const phoneInput = await ask("Admin phone (optional, press Enter to skip): ");
  const phone = phoneInput || null;

  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("A name and valid email are required.");
  }
  if (phone && !/^[+\d][\d\s()-]{6,20}$/.test(phone)) {
    throw new Error("Phone format is invalid.");
  }

  const password = await askHidden("New Admin password (hidden): ");
  if (password.length < 12) throw new Error("Use a password of at least 12 characters.");

  const confirmation = await askHidden("Confirm Admin password (hidden): ");
  if (password !== confirmation) throw new Error("Passwords do not match.");

  const confirmAction = await ask('Type CREATE ADMIN to continue: ');
  if (confirmAction !== "CREATE ADMIN") {
    throw new Error("Confirmation not matched; no changes made.");
  }

  const runtimeGlobal = globalThis;
  if (!runtimeGlobal.Temporal) runtimeGlobal.Temporal = Temporal;

  const contractJson = JSON.parse(fs.readFileSync(contractPath, "utf8"));
  const db = postgres({ url: env.DATABASE_URL, contractJson });

  try {
    await db.connect();

    const existingAdmins = await db.orm.public.User.where({ role: "ADMIN" }).all();
    if (existingAdmins.length > 0) {
      throw new Error("An ADMIN account already exists; refusing to create another.");
    }

    const existingEmail = await db.orm.public.User.where({ email }).first();
    if (existingEmail) throw new Error("That email already belongs to an account.");

    if (phone) {
      const existingPhone = await db.orm.public.User.where({ phone }).first();
      if (existingPhone) throw new Error("That phone already belongs to an account.");
    }

    const passwordHash = await hashPassword(password);

    await db.transaction(async (tx) => {
      await tx.orm.public.User.create({
        name,
        email,
        phone,
        passwordHash,
        role: "ADMIN",
      });
    });

    console.log("Admin account created successfully.");
    console.log("Sign in through the separate Admin login route.");
  } finally {
    await db.close().catch(() => {});
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Provisioning failed.");
  process.exitCode = 1;
});
