import { defineConfig } from "prisma/config";
import { config } from "dotenv";
import { resolve } from "path";
import { existsSync } from "fs";

const dotenvPath = resolve(process.cwd(), ".env");
if (existsSync(dotenvPath)) {
  config({ path: dotenvPath });
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env.DATABASE_URL || "postgresql://user:pass@localhost:5432/robokits",
  },
});
