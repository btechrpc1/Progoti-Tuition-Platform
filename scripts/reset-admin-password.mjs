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
      reject(new Error("Run directly in an interactive terminal."));
      return;
    }

    process.stdout.write(question);
    let value = "";
    const stdin = process.stdin;

    const cleanup = () => {
      stdin.off("data", onData);
      stdin.setRawMode(false);
      stdin.pause();
    };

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
  if (!fs.existsSync(".env.local")) {
    throw new Error(".env.local not found.");
  }

  const env = dotenv.parse(fs.readFileSync(".env.local"));
  if (!env.DATABASE_URL) throw new Error("DATABASE_URL missing.");

  const email = (
    await ask("Existing Admin email: ")
  ).toLowerCase();

  if (email !== "rudraprotapchowdhury@gmail.com") {
    throw new Error("Email does not match the confirmed Admin account.");
  }

  const password = await askHidden("New Admin password (hidden): ");
  if (password.length < 12 || password.length > 128) {
    throw new Error("Password must be 12–128 characters.");
  }

  const confirmation = await askHidden("Confirm new password: ");
  if (password !== confirmation) {
    throw new Error("Passwords do not match.");
  }

  const confirmAction = await ask('Type RESET ADMIN to continue: ');
  if (confirmAction !== "RESET ADMIN") {
    throw new Error("Confirmation not matched. No changes made.");
  }

  globalThis.Temporal ??= Temporal;

  const contractJson = JSON.parse(
    fs.readFileSync("./prisma/contract.json", "utf8")
  );
  const db = postgres({ url: env.DATABASE_URL, contractJson });

  try {
    await db.connect();

    const admin = await db.orm.public.User.where({ email }).first();

    if (!admin || admin.role !== "ADMIN") {
      throw new Error("The existing Admin account was not found.");
    }

    const record = admin;
    const currentVersion = Number(record.sessionVersion ?? 0);
    const passwordHash = await hashPassword(password);

    await db.transaction(async (tx) => {
      const updated = await tx.orm.public.User
        .where({
          id: record.id,
          role: "ADMIN",
          sessionVersion: currentVersion,
        })
        .select("id")
        .update({
          passwordHash,
          sessionVersion: currentVersion + 1,
        });

      const rows = Array.isArray(updated)
        ? updated
        : updated ? [updated] : [];

      if (rows.length === 0) {
        throw new Error("Admin account changed. No password was updated.");
      }
    });

    console.log("SUCCESS: Existing Admin password reset.");
    console.log("Sign in at http://localhost:3000/admin");
  } finally {
    await db.close().catch(() => {});
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Reset failed.");
  process.exitCode = 1;
});
