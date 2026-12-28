import { Temporal } from "@js-temporal/polyfill";
import "dotenv/config";
import fs from "node:fs";
import postgres from "@prisma/orm-postgres/runtime";

const runtimeGlobal = globalThis as typeof globalThis & {
  Temporal?: typeof Temporal;
};

if (!runtimeGlobal.Temporal) {
  runtimeGlobal.Temporal = Temporal;
}

const contractPath = "./prisma/contract.json";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not configured");
}

if (!fs.existsSync(contractPath)) {
  throw new Error(`Prisma contract not found: ${contractPath}`);
}

const contractJson = JSON.parse(
  fs.readFileSync(contractPath, "utf8")
);

export function createDb() {
  return postgres({
    url: process.env.DATABASE_URL,
    contractJson,
  });
}
