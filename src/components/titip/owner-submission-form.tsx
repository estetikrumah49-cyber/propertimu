"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2Icon, MessageCircleIcon } from "lucide-react";
import { submitOwnerProperty, type SubmissionState } from "@/app/(public)/titip-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  SUBMISSION_DESCRIPTION_MAX,
  SUBMISSION_HONEYPOT,
  type OwnerSubmissionField,
} from "@/lib/validators/owner-submission";

// "Titip Properti" form (PRD FR-06). Controlled inputs keep what the owner typed when
// the server rejects the submission; the server validates everything again.

export type TypeOption = { code: string; label: string; modes: ("jual" | "sewa")[] };

type Props = { types: TypeOption[]; cities: string[]; whatsappUrl: string };

const priceFormat = new Intl.NumberFormat("id-ID");
const selectClass =
  "h-10 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive";

export function OwnerSubmissionForm({ types, cities, whatsappUrl }: Props) {
  const [state, formAction, pending] = useActionState<SubmissionState, FormData>(
    submitOwnerProperty,
    { status: "idle" },
  );
  const [v, setV] = useState({
    name: "",
    phone: "",
    email: "",
    listingMode: "jual" as "jual" | "sewa",
    type: "",
    city: "",
    addressText: "",
    expectedPrice: "",
    description: "",
  });
  const [consent, setConsent] = useState(false);
  const statusRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (state.status !== "idle") statusRef.current?.focus();
  }, [state]);

  const typesForMode = types.filter((t) => t.modes.includes(v.listingMode));
  const type = typesForMode.some((t) => t.code === v.type) ? v.type : "";
  const err = state.status === "error" ? (state.fields ?? {}) : {};
  const set = (key: keyof typeof v) => (e: { target: { value: string } }) =>
    setV((prev) => ({ ...prev, [key]: e.target.value }));
  const aria = (key: OwnerSubmissionField) => ({
    "aria-invalid": !!err[key],
    "aria-describedby": err[key] ? `titip-${key}-error` : undefined,
  });

  if (state.status === "success") {
    return (
      <div
        ref={(el) => {
          statusRef.current = el;
        }}
        tabIndex={-1}
        role="status"
        className="space-y-3 rounded-xl border border-primary/30 bg-primary/5 p-6 outline-none"
      >
        <p className="flex items-center gap-2 text-lg font-semibold">
          <CheckCircle2Icon className="size-6 text-primary" aria-hidden />
          Terima kasih, data properti Anda sudah kami terima.
        </p>
        <p className="text-muted-foreground">
          Tim kami akan menghubungi Anda melalui WhatsApp untuk membahas langkah berikutnya.
        </p>
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#128C7E] px-4 font-semibold text-white outline-none hover:bg-[#0f7a6d] focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <MessageCircleIcon className="size-5" aria-hidden /> Lanjutkan via WhatsApp
        </a>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input
            type="text"
            name={SUBMISSION_HONEYPOT}
            tabIndex={-1}
            autoComplete="off"
            defaultValue=""
          />
        </label>
      </div>

      {state.status === "error" && (
        <p
          ref={(el) => {
            statusRef.current = el;
          }}
          tabIndex={-1}
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive outline-none"
        >
          {state.message}
        </p>
      )}

      <fieldset className="space-y-4">
        <legend className="mb-2 text-lg font-semibold">Data Anda</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="name" label="Nama" error={err.name}>
            <Input
              className="h-10"
              id="titip-name"
              name="name"
              autoComplete="name"
              maxLength={80}
              required
              value={v.name}
              onChange={set("name")}
              {...aria("name")}
            />
          </Field>
          <Field id="phone" label="Nomor WhatsApp" error={err.phone}>
            <Input
              className="h-10"
              id="titip-phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="0812xxxxxxxx"
              maxLength={20}
              required
              value={v.phone}
              onChange={set("phone")}
              {...aria("phone")}
            />
          </Field>
        </div>
        <Field id="email" label="Email (opsional)" error={err.email}>
          <Input
            className="h-10"
            id="titip-email"
            name="email"
            type="email"
            autoComplete="email"
            maxLength={120}
            value={v.email}
            onChange={set("email")}
            {...aria("email")}
          />
        </Field>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-2 text-lg font-semibold">Data properti</legend>
        <div
          role="radiogroup"
          aria-label="Mau dijual atau disewakan?"
          className="grid grid-cols-2 gap-2"
        >
          {(["jual", "sewa"] as const).map((mode) => (
            <label
              key={mode}
              className={cn(
                "flex min-h-11 cursor-pointer items-center justify-center rounded-lg border font-medium has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                v.listingMode === mode
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-background hover:bg-muted",
              )}
            >
              <input
                type="radio"
                name="listingMode"
                value={mode}
                checked={v.listingMode === mode}
                onChange={() => setV((prev) => ({ ...prev, listingMode: mode }))}
                className="sr-only"
              />
              {mode === "jual" ? "Dijual" : "Disewakan"}
            </label>
          ))}
        </div>
        {err.listingMode && <p className="text-sm text-destructive">{err.listingMode}</p>}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="type" label="Jenis properti" error={err.type}>
            <select
              id="titip-type"
              name="type"
              required
              value={type}
              onChange={set("type")}
              className={selectClass}
              {...aria("type")}
            >
              <option value="">Pilih jenis</option>
              {typesForMode.map((t) => (
                <option key={t.code} value={t.code}>
                  {t.label}
                </option>
              ))}
            </select>
          </Field>
          <Field id="city" label="Kota/kabupaten" error={err.city}>
            <Input
              className="h-10"
              id="titip-city"
              name="city"
              list="titip-city-list"
              autoComplete="address-level2"
              maxLength={80}
              required
              placeholder="Mis. Depok"
              value={v.city}
              onChange={set("city")}
              {...aria("city")}
            />
            <datalist id="titip-city-list">
              {cities.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </Field>
        </div>
        <Field
          id="addressText"
          label="Alamat singkat (opsional)"
          hint="Cukup nama jalan/perumahan dan kecamatan."
          error={err.addressText}
        >
          <Input
            className="h-10"
            id="titip-addressText"
            name="addressText"
            maxLength={200}
            value={v.addressText}
            onChange={set("addressText")}
            {...aria("addressText")}
          />
        </Field>
        <Field
          id="expectedPrice"
          label={
            v.listingMode === "sewa"
              ? "Perkiraan harga sewa (opsional)"
              : "Perkiraan harga (opsional)"
          }
          hint={
            v.listingMode === "sewa"
              ? "Sebutkan periodenya (bulanan/tahunan) di deskripsi."
              : undefined
          }
          error={err.expectedPrice}
        >
          <div className="relative">
            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted-foreground">
              Rp
            </span>
            <Input
              id="titip-expectedPrice"
              name="expectedPrice"
              inputMode="numeric"
              className="h-10 pl-10"
              maxLength={25}
              value={v.expectedPrice}
              onChange={(e) => {
                const digits = e.target.value
                  .replace(/\D/g, "")
                  .replace(/^0+(?=\d)/, "")
                  .slice(0, 16);
                setV((prev) => ({
                  ...prev,
                  expectedPrice: digits ? priceFormat.format(Number(digits)) : "",
                }));
              }}
              {...aria("expectedPrice")}
            />
          </div>
        </Field>
        <Field
          id="description"
          label="Deskripsi singkat (opsional)"
          hint="Luas, jumlah kamar, kondisi, legalitas, atau hal lain yang perlu kami tahu."
          error={err.description}
        >
          <Textarea
            id="titip-description"
            name="description"
            rows={4}
            maxLength={SUBMISSION_DESCRIPTION_MAX}
            value={v.description}
            onChange={set("description")}
            {...aria("description")}
          />
        </Field>
      </fieldset>

      <div className="space-y-1">
        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            name="consent"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-0.5 size-5 shrink-0 accent-[var(--primary)]"
            {...aria("consent")}
          />
          <span>
            Saya setuju data saya diolah untuk menindaklanjuti penitipan properti ini sesuai{" "}
            <Link href="/kebijakan-privasi" target="_blank" className="text-primary underline">
              Kebijakan Privasi
            </Link>
            .
          </span>
        </label>
        {err.consent && (
          <p id="titip-consent-error" className="text-sm text-destructive">
            {err.consent}
          </p>
        )}
      </div>

      <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={pending}>
        {pending ? "Mengirim…" : "Kirim data properti"}
      </Button>
    </form>
  );
}

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: OwnerSubmissionField;
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={`titip-${id}`}>{label}</Label>
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && (
        <p id={`titip-${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
