// Prisma CLI config (Prisma 7). The CLI does not read Next.js env files, so load them here.
import { config } from "dotenv";
import { defineConfig } from "prisma/config";

config({ path: [".env.local", ".env"], quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Migrations need a direct (non-pooled) connection; the app uses DATABASE_URL (pooler).
    // Empty fallback keeps `prisma generate` working before credentials exist.
    url: process.env.DIRECT_URL ?? "",
  },
});
