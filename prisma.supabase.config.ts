import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

import { definePrismaConfig } from "prisma/config";
import { defineConfig as ormConfig } from "@prisma/orm-postgres/config";

const connection = process.env["SUPABASE_DB_URL"];

if (!connection) {
  throw new Error("SUPABASE_DB_URL is missing from .env.local");
}

export default definePrismaConfig({
  orm: ormConfig({
    contract: "./prisma/contract.prisma",
    db: {
      connection,
    },
  }),
});
