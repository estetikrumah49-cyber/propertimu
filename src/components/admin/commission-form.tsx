"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { saveCommissionAction, type CommissionFormState } from "@/app/admin/(panel)/komisi/actions";
import { selectClass } from "@/components/admin/form-field";
import { RupiahInput } from "@/components/admin/rupiah-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  COMMISSION_STATUSES,
  COMMISSION_STATUS_LABELS,
  computeCommissionAmount,
  parsePercent,
  type CommissionStatus,
} from "@/lib/commission";
import type { CommissionField } from "@/lib/validators/commission";

// Commission form (PRD FR-19). The amount follows deal price × percent until the admin
// types their own; clearing the field goes back to the computed value.

export type CommissionFormInitial = {
  commissionId: string | null;
  propertyId: string;
  propertyLabel: string;
  inquiryId: string;
  dealPrice: string;
  commissionPercent: string;
  commissionAmount: string;
  closedAt: string;
  status: CommissionStatus;
  notes: string;
};

const rupiah = new Intl.NumberFormat("id-ID");

export function CommissionForm({
  initial,
  leads,
}: {
  initial: CommissionFormInitial;
  leads: { id: string; name: string }[];
}) {
  const [state, action, pending] = useActionState<CommissionFormState, FormData>(
    saveCommissionAction,
    {},
  );
  const [v, setV] = useState(initial);
  const err = state.fields ?? {};
  const set = (key: keyof CommissionFormInitial) => (value: string) =>
    setV((prev) => ({ ...prev, [key]: value }));

  const percent = parsePercent(v.commissionPercent);
  const computed =
    v.dealPrice && percent !== null && !Number.isNaN(percent)
      ? computeCommissionAmount(BigInt(v.dealPrice), percent)
      : null;
  const aria = (key: CommissionField) => ({
    "aria-invalid": !!err[key] || undefined,
    "aria-describedby": err[key] ? `kom-${key}-error` : undefined,
  });

  return (
    <form action={action} className="max-w-2xl space-y-5" noValidate>
      {v.commissionId && <input type="hidden" name="commissionId" value={v.commissionId} />}
      <input type="hidden" name="propertyId" value={v.propertyId} />
      <input type="hidden" name="dealPrice" value={v.dealPrice} />
      <input type="hidden" name="commissionAmount" value={v.commissionAmount} />

      {state.error && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"
        >
          {state.error}
        </p>
      )}

      <div className="space-y-1.5">
        <p className="text-sm font-medium">Properti</p>
        <p className="rounded-lg border bg-muted/40 px-3 py-2 text-sm">{v.propertyLabel}</p>
        <FieldError id="propertyId" error={err.propertyId} />
      </div>

      <Row id="inquiryId" label="Lead (opsional)" error={err.inquiryId}>
        <select
          id="kom-inquiryId"
          name="inquiryId"
          value={v.inquiryId}
          onChange={(e) => set("inquiryId")(e.target.value)}
          className={selectClass}
          {...aria("inquiryId")}
        >
          <option value="">Tidak ada / tidak diketahui</option>
          {leads.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
      </Row>

      <div className="grid gap-4 sm:grid-cols-2">
        <Row id="dealPrice" label="Harga deal" error={err.dealPrice}>
          <RupiahInput
            id="kom-dealPrice"
            value={v.dealPrice}
            onChange={set("dealPrice")}
            invalid={!!err.dealPrice}
          />
        </Row>
        <Row id="commissionPercent" label="Komisi (%)" error={err.commissionPercent}>
          <Input
            id="kom-commissionPercent"
            name="commissionPercent"
            inputMode="decimal"
            placeholder="mis. 2,5"
            className="h-10"
            value={v.commissionPercent}
            onChange={(e) => set("commissionPercent")(e.target.value)}
            {...aria("commissionPercent")}
          />
        </Row>
      </div>

      <Row
        id="commissionAmount"
        label="Nominal komisi"
        hint={
          computed !== null
            ? `Hitungan otomatis: Rp ${rupiah.format(computed)}. Kosongkan untuk memakai hitungan ini.`
            : "Dihitung otomatis dari harga deal × persen."
        }
        error={err.commissionAmount}
      >
        <div className="flex gap-2">
          <div className="flex-1">
            <RupiahInput
              id="kom-commissionAmount"
              value={v.commissionAmount || (computed !== null ? computed.toString() : "")}
              onChange={set("commissionAmount")}
              invalid={!!err.commissionAmount}
            />
          </div>
          {v.commissionAmount &&
            computed !== null &&
            v.commissionAmount !== computed.toString() && (
              <Button type="button" variant="outline" onClick={() => set("commissionAmount")("")}>
                Pakai hitungan
              </Button>
            )}
        </div>
      </Row>

      <div className="grid gap-4 sm:grid-cols-2">
        <Row id="closedAt" label="Tanggal closing" error={err.closedAt}>
          <Input
            id="kom-closedAt"
            name="closedAt"
            type="date"
            className="h-10"
            value={v.closedAt}
            onChange={(e) => set("closedAt")(e.target.value)}
            {...aria("closedAt")}
          />
        </Row>
        <Row id="status" label="Status" error={err.status}>
          <select
            id="kom-status"
            name="status"
            value={v.status}
            onChange={(e) => set("status")(e.target.value)}
            className={selectClass}
          >
            {COMMISSION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {COMMISSION_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </Row>
      </div>

      <Row id="notes" label="Catatan (opsional)" error={err.notes}>
        <Textarea
          id="kom-notes"
          name="notes"
          rows={3}
          maxLength={1000}
          value={v.notes}
          onChange={(e) => set("notes")(e.target.value)}
          {...aria("notes")}
        />
      </Row>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan…" : "Simpan komisi"}
        </Button>
        <Button asChild variant="ghost">
          <Link href="/admin/komisi">Batal</Link>
        </Button>
      </div>
    </form>
  );
}

function Row({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: CommissionField;
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={`kom-${id}`}>{label}</Label>
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      <FieldError id={id} error={error} />
    </div>
  );
}

function FieldError({ id, error }: { id: CommissionField; error?: string }) {
  return error ? (
    <p id={`kom-${id}-error`} className="text-sm text-destructive">
      {error}
    </p>
  ) : null;
}
