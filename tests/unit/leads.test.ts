import { describe, expect, it } from "vitest";
import { isLeadOverdue, leadOpeningMessage } from "@/lib/lead-status";
import {
  UNASSIGNED,
  adminLeadListHref,
  leadAssignInputSchema,
  leadNoteInputSchema,
  parseAdminLeadListQuery,
} from "@/lib/validators/admin-leads";

const id = "d8468fe5-edb2-4655-8183-6c50a48f7154";

describe("isLeadOverdue", () => {
  const now = new Date("2026-12-20T12:00:00Z");
  it("flags only new leads older than 24 hours", () => {
    expect(isLeadOverdue("baru", new Date("2026-12-19T11:59:00Z"), now)).toBe(true);
    expect(isLeadOverdue("baru", new Date("2026-12-19T12:30:00Z"), now)).toBe(false);
    expect(isLeadOverdue("dihubungi", new Date("2026-12-01T00:00:00Z"), now)).toBe(false);
  });
});

describe("leadOpeningMessage", () => {
  it("names the visitor, the staff member and the listing", () => {
    expect(
      leadOpeningMessage({
        leadName: "Budi",
        staffName: "Sari",
        brandName: "Darsatara",
        propertyTitle: "Rumah A",
      }),
    ).toBe(
      'Halo Budi, saya Sari dari Darsatara. Terima kasih sudah menanyakan properti "Rumah A". Ada yang bisa saya bantu?',
    );
  });
});

describe("admin lead query", () => {
  it("ignores invalid values and keeps valid ones", () => {
    expect(
      parseAdminLeadListQuery({ status: "aneh", properti: "x", hal: "-1", q: " budi " }),
    ).toEqual({
      q: "budi",
      status: undefined,
      properti: undefined,
      staff: undefined,
      hal: 1,
    });
    const q = parseAdminLeadListQuery({ status: "baru", staff: UNASSIGNED, hal: "2" });
    expect(adminLeadListHref(q)).toBe("/admin/leads?status=baru&staff=kosong&hal=2");
  });

  it("validates note and assignment inputs", () => {
    expect(leadNoteInputSchema.safeParse({ leadId: id, body: "   " }).success).toBe(false);
    expect(leadAssignInputSchema.safeParse({ leadId: id, assignee: UNASSIGNED }).success).toBe(
      true,
    );
    expect(leadAssignInputSchema.safeParse({ leadId: id, assignee: "siapa" }).success).toBe(false);
  });
});
