import "server-only";
import { z } from "zod";
import { parseEnabledPropertyTypes, type PropertyTypeCode } from "@/lib/property-types/codes";

// Server-only environment, validated with Zod on first use (not at import time,
// so `next build` works before credentials exist). See .env.example.

const serverEnvSchema = z.object({
  DATABASE_URL: z.url({ message: "DATABASE_URL must be a valid Postgres connection string" }),
  ENABLED_PROPERTY_TYPES: z.string().optional(),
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
