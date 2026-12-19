import { z } from "zod";
import {
  COMMISSION_STATUSES,
  computeCommissionAmount,
  parsePercent,
  wibDate,
} from "@/lib/commission";
import { priceDigits } from "@/lib/validators/property-form";

// Commission form (PRD FR-19). Values arrive as strings from the form; the amount may be
// left empty to use the computed one, or typed in to override it.

const MAX_MONEY = BigInt("1000000000000000");

export const commissionFormSchema = z
  .object({
    propertyId: z.uuid("Pilih properti."),
    inquiryId: z.union([z.uuid(), z.literal("")]).transform((v) => v || null),
    dealPrice: z.string(),
    commissionPercent: z.string(),
    commissionAmount: z.string(),
    closedAt: z.string().trim(),
    status: z.enum(COMMISSION_STATUSES),
    notes: z
      .string()
      .trim()
      .max(1000, "Catatan maksimal 1000 karakter.")
      .transform((v) => v || null),
  })
  .transform((v, ctx) => {
    const dealDigits = priceDigits(v.dealPrice);
    const dealPrice = dealDigits ? BigInt(dealDigits) : BigInt(0);
    if (dealPrice <= BigInt(0) || dealPrice > MAX_MONEY) {
      ctx.addIssue({ code: "custom", path: ["dealPrice"], message: "Isi harga deal." });
    }
    const percent = parsePercent(v.commissionPercent);
    if (percent === null || Number.isNaN(percent)) {
      ctx.addIssue({
        code: "custom",
        path: ["commissionPercent"],
        message: "Isi persen antara 0 dan 100, maks. 2 angka di belakang koma (mis. 2,5).",
      });
    }
    const amountDigits = priceDigits(v.commissionAmount);
    const computed =
      percent !== null && !Number.isNaN(percent)
        ? computeCommissionAmount(dealPrice, percent)
        : BigInt(0);
    const commissionAmount = amountDigits ? BigInt(amountDigits) : computed;
    if (commissionAmount > MAX_MONEY || commissionAmount > dealPrice) {
      ctx.addIssue({
        code: "custom",
        path: ["commissionAmount"],
        message: "Nominal komisi tidak boleh melebihi harga deal.",
      });
    }
    const closedAt = wibDate(v.closedAt);
    if (!closedAt) {
      ctx.addIssue({ code: "custom", path: ["closedAt"], message: "Isi tanggal closing." });
    } else if (closedAt.getTime() > Date.now() + 86_400_000) {
      ctx.addIssue({
        code: "custom",
        path: ["closedAt"],
        message: "Tanggal closing belum terjadi.",
      });
    }
    return {
      propertyId: v.propertyId,
      inquiryId: v.inquiryId,
      dealPrice,
      commissionPercent: percent ?? 0,
      commissionAmount,
      closedAt: closedAt ?? new Date(0),
      status: v.status,
      notes: v.notes,
    };
  });

export type CommissionFormOutput = z.output<typeof commissionFormSchema>;
export type CommissionField =
  | "propertyId"
  | "inquiryId"
  | "dealPrice"
  | "commissionPercent"
  | "commissionAmount"
  | "closedAt"
  | "status"
  | "notes";

export const commissionListSchema = z.object({
  status: z.preprocess(
    (v) => (Array.isArray(v) ? v[0] : v),
    z.enum(COMMISSION_STATUSES).optional().catch(undefined),
  ),
  tahun: z.preprocess(
    (v) => (Array.isArray(v) ? v[0] : v),
    z.coerce.number().int().min(2000).max(2100).optional().catch(undefined),
  ),
});
export type CommissionListQuery = z.infer<typeof commissionListSchema>;
