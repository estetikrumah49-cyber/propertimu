import "server-only";
import { z } from "zod";
import { parseEnabledPropertyTypes, type PropertyTypeCode } from "@/lib/property-types/codes";

// Server-only environment, validated with Zod on first use (not at import time,
// so `next build` works before credentials exist). See .env.example.

const serverEnvSchema = z.object({
  DATABASE_URL: z.url({ message: "DATABASE_URL must be a valid Postgres connection string" }),
  ENABLED_PROPERTY_TYPES: z.string().optional(),
  IP_HASH_SALT: z.string().min(16, "IP_HASH_SALT must be at least 16 characters"),
});

let cached: z.infer<typeof serverEnvSchema> | undefined;

function serverEnv() {
  if (!cached) {
    const result = serverEnvSchema.safeParse(process.env);
    if (!result.success) {
      throw new Error(`Invalid server environment:\n${z.prettifyError(result.error)}`);
    }
    cached = result.data;
  }
  return cached;
}

export function getDatabaseUrl(): string {
  return serverEnv().DATABASE_URL;
}

/** Property types shown in admin and public pages (PRD 4). */
export function getEnabledPropertyTypes(): PropertyTypeCode[] {
  return parseEnabledPropertyTypes(process.env.ENABLED_PROPERTY_TYPES);
}

/** Secret salt for hashing visitor IPs (PRD 9.3). */
export function getIpHashSalt(): string {
  return serverEnv().IP_HASH_SALT;
}
