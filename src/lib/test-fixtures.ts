import type { Prisma } from "@/generated/prisma/client";

/**
 * Listings titled "[E2E] …" are fixtures the Playwright suite (tests/e2e) publishes for a
 * few minutes in the production database, which local runs share. Public queries hide
 * them unless the server runs with E2E_FIXTURES=1, which only the test web server sets,
 * so the live site never lists, opens or counts them.
 */
export const TEST_FIXTURE_PREFIX = "[E2E]";

export function hideTestFixtures(
  flag: string | undefined = process.env.E2E_FIXTURES,
): Prisma.PropertyWhereInput {
  return flag === "1" ? {} : { NOT: { title: { startsWith: TEST_FIXTURE_PREFIX } } };
}
