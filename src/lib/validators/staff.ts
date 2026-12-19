import { z } from "zod";
import { normalizePhone } from "@/lib/format";

// Team member forms (PRD FR-21).

export const STAFF_ROLES = ["staff", "admin"] as const;
export const STAFF_ROLE_LABELS: Record<(typeof STAFF_ROLES)[number], string> = {
  staff: "Staff",
  admin: "Admin",
};

const fullName = z
  .string()
  .trim()
  .min(2, "Isi nama minimal 2 karakter.")
  .max(80, "Nama maksimal 80 karakter.");

const phoneWa = z
  .string()
  .trim()
  .transform((v, ctx) => {
    if (!v) return null;
    const n = normalizePhone(v);
    if (!/^62\d{8,13}$/.test(n)) {
      ctx.addIssue({
        code: "custom",
        message: "Nomor WhatsApp tidak valid. Contoh: 0812-3456-7890.",
      });
    }
    return n;
  });

export const staffUpdateSchema = z.object({
  fullName,
  phoneWa,
  role: z.enum(STAFF_ROLES, "Pilih peran."),
});

export const staffCreateSchema = staffUpdateSchema.extend({
  email: z.string().trim().toLowerCase().max(120).pipe(z.email("Email tidak valid.")),
});

export type StaffUpdateInput = z.output<typeof staffUpdateSchema>;
export type StaffCreateInput = z.output<typeof staffCreateSchema>;
export type StaffField = keyof z.input<typeof staffCreateSchema>;
