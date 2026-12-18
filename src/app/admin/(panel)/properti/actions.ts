"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { setPropertyArchived, setPropertyFeatured } from "@/lib/services/admin-properties";

// Quick actions on the admin listing table (PRD FR-12). Every action re-checks the
// session and the user's access to the listing on the server (FR-10, FR-11).

const quickActionSchema = z.object({
  propertyId: z.uuid(),
  value: z.enum(["true", "false"]).transform((v) => v === "true"),
});

function parse(formData: FormData) {
  return quickActionSchema.safeParse({
    propertyId: formData.get("propertyId"),
    value: formData.get("value"),
  });
}

export async function toggleFeaturedAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const parsed = parse(formData);
  if (!parsed.success) return;
  await setPropertyFeatured(user, parsed.data.propertyId, parsed.data.value);
  refresh();
}

export async function toggleArchivedAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const parsed = parse(formData);
  if (!parsed.success) return;
  await setPropertyArchived(user, parsed.data.propertyId, parsed.data.value);
  refresh();
}
