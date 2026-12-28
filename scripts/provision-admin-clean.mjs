import fs from "node:fs";
import { createInterface } from "node:readline";
import { randomBytes, scrypt as scryptCallback } from "node:crypto";
import { promisify } from "node:util";
import postgres from "@prisma/orm-postgres/runtime";
import { Temporal } from "@js-temporal/polyfill";

const scrypt = promisify(scryptCallback);
const KEY_LENGTH = 64;

function ask(question) {
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

function askHidden(question) {
  return new Promise((resolve, reject) => {
    const input = process.stdin;
    const output = process.stdout;

    if (!input.isTTY || !output.isTTY) {
      reject(new Error("Run this script in an interactive terminal."));
      return;
    }

    let value = "";
    output.write(question);

    const cleanup = () => {
      input.off("data", onData);
      input.setRawMode(false);
      input.pause();
    };

    const onData = (chunk) => {
      const text = chunk.toString("utf8");

      for (const char of text) {
        if (char === "\u0003") {
          cleanup();
          output.write("\n");
          reject(new Error("Cancelled."));
          return;
        }

        if (char === "\r" || char === "\n") {
          cleanup();
          output.write("\n");
          resolve(value);
          return;
        }

        if (char === "\u007f" || char === "\b") {
          value = value.slice(0, -1);
        } else if (char >= " ") {
          value += char;
        }
      }
    };

    input.setRawMode(true);
    input.resume();
    input.on("data", onData);
  });
}

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const key = await scrypt(password, salt, KEY_LENGTH);
  return `scrypt:${salt}:${Buffer.from(key).toString("hex")}`;
}

async function main() {
  const envPath = ".env.local";
  const contractPath = "./prisma/contract.json";

  if (!fs.existsSync(envPath)) {
    throw new Error(".env.local not found; no changes made.");
  }

  if (!fs.existsSync(contractPath)) {
    throw new Error("Prisma contract JSON not found; no changes made.");
  }

  const env = process.env;

  if (!env.DATABASE_URL) {
    throw new Error("DATABASE_URL missing from .env.local.");
  }

  const name = await ask("Admin full name: ");
  const email = (await ask("Admin email: ")).trim().toLowerCase();
  const phoneInput = await ask("Admin phone (optional): ");
  const phone = phoneInput || null;

  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("A name and valid email are required.");
  }

  if (phone && !/^[+\d][\d\s()-]{6,20}$/.test(phone)) {
    throw new Error("Phone format is invalid.");
  }

  const password = await askHidden("New Admin password (hidden): ");

  if (password.length < 12) {
    throw new Error("Use a password of at least 12 characters.");
  }

  const confirmation = await askHidden("Confirm password (hidden): ");

  if (password !== confirmation) {
    throw new Error("Passwords do not match.");
  }

  const confirmAction = await ask('Type CREATE ADMIN to continue: ');

  if (confirmAction !== "CREATE ADMIN") {
    throw new Error("Confirmation not matched; no changes made.");
  }

  if (!globalThis.Temporal) {
    globalThis.Temporal = Temporal;
  }

  const contractJson = JSON.parse(fs.readFileSync(contractPath, "utf8"));
  const db = postgres({ url: env.DATABASE_URL, contractJson });

  try {
    await db.connect();

    const admins = await db.orm.public.User
      .where({ role: "ADMIN" })
      .all();

    if (admins.length > 0) {
      throw new Error("An ADMIN account already exists; refusing to create another.");
    }

    const existingEmail = await db.orm.public.User
      .where({ email })
      .first();

    if (existingEmail) {
      throw new Error("That email already belongs to an account.");
    }

    if (phone) {
      const existingPhone = await db.orm.public.User
        .where({ phone })
        .first();

      if (existingPhone) {
        throw new Error("That phone already belongs to an account.");
      }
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
  } finally {
    await db.close().catch(() => {});
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Provisioning failed.");
  process.exitCode = 1;
});
