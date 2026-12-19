"use client";

import { useActionState, useState } from "react";
import { CheckCircle2Icon } from "lucide-react";
import { saveSettingsAction, type SettingsFormState } from "@/app/admin/(panel)/pengaturan/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  SOCIAL_KEYS,
  SOCIAL_LABELS,
  type SiteSettingsField,
  type SiteSettingsFormValues,
} from "@/lib/site-settings";

// Site settings form (PRD FR-20). Controlled so values survive a failed validation;
// works without JavaScript too (plain form post to the server action).

export function SettingsForm({
  initial,
  typeOptions,
}: {
  initial: SiteSettingsFormValues;
  typeOptions: { code: string; label: string }[];
}) {
  const [state, action, pending] = useActionState<SettingsFormState, FormData>(
    saveSettingsAction,
    {},
  );
  const [v, setV] = useState(initial);
  const err = state.fields ?? {};

  const text = (
    name: Exclude<SiteSettingsField, "enabledPropertyTypes">,
    label: string,
    opts: {
      hint?: string;
      placeholder?: string;
      type?: string;
      inputMode?: "tel" | "email" | "url";
    } = {},
  ) => (
    <Row name={name} label={label} hint={opts.hint} error={err[name]}>
      <Input
        id={`set-${name}`}
        name={name}
        type={opts.type ?? "text"}
        inputMode={opts.inputMode}
        placeholder={opts.placeholder}
        className="h-10"
        value={v[name]}
        onChange={(e) => setV((p) => ({ ...p, [name]: e.target.value }))}
        aria-invalid={!!err[name] || undefined}
        aria-describedby={err[name] ? `set-${name}-error` : undefined}
      />
    </Row>
  );

  return (
    <form action={action} className="max-w-3xl space-y-6" noValidate>
      {state.error && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"
        >
          {state.error}
        </p>
      )}
      {state.ok && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm"
        >
          <CheckCircle2Icon className="size-4 text-primary" /> Pengaturan disimpan dan sudah berlaku
          di situs.
        </p>
      )}

      <Section title="Brand">{text("brandName", "Nama brand")}</Section>

      <Section
        title="Kontak agensi"
        description="Dipakai di header, footer, dan tombol WhatsApp listing tanpa staff."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {text("whatsappNumber", "Nomor WhatsApp utama", {
            inputMode: "tel",
            placeholder: "0812-3456-7890",
          })}
          {text("phone", "Telepon (opsional)", { inputMode: "tel", placeholder: "0812-3456-7890" })}
        </div>
        {text("email", "Email (opsional)", { type: "email", inputMode: "email" })}
        <Row name="address" label="Alamat kantor (opsional)" error={err.address}>
          <Textarea
            id="set-address"
            name="address"
            rows={2}
            maxLength={300}
            value={v.address}
            onChange={(e) => setV((p) => ({ ...p, address: e.target.value }))}
            aria-invalid={!!err.address || undefined}
          />
        </Row>
        {text("officeHours", "Jam kerja (opsional)", { placeholder: "Senin–Sabtu, 08.00–17.00" })}
      </Section>

      <Section title="Media sosial" description="Kosongkan yang tidak dipakai.">
        <div className="grid gap-4 sm:grid-cols-2">
          {SOCIAL_KEYS.map((k) => (
            <div key={k}>
              {text(k, SOCIAL_LABELS[k], { inputMode: "url", placeholder: `https://${k}.com/…` })}
            </div>
          ))}
        </div>
      </Section>

      <Section title="Beranda">
        {text("heroTitle", "Judul hero")}
        <Row
          name="heroSubtitle"
          label="Teks hero"
          hint="Juga tampil di footer."
          error={err.heroSubtitle}
        >
          <Textarea
            id="set-heroSubtitle"
            name="heroSubtitle"
            rows={2}
            maxLength={200}
            value={v.heroSubtitle}
            onChange={(e) => setV((p) => ({ ...p, heroSubtitle: e.target.value }))}
            aria-invalid={!!err.heroSubtitle || undefined}
          />
        </Row>
      </Section>

      <Section
        title="Jenis properti aktif"
        description="Jenis yang dimatikan hilang dari situs dan form admin. Listing-nya tidak dihapus dan tampil lagi bila jenisnya diaktifkan."
      >
        <fieldset
          aria-describedby={err.enabledPropertyTypes ? "set-enabledPropertyTypes-error" : undefined}
        >
          <legend className="sr-only">Jenis properti aktif</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {typeOptions.map((t) => {
              const checked = v.enabledPropertyTypes.includes(t.code);
              return (
                <label
                  key={t.code}
                  className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm has-checked:border-primary has-checked:bg-primary/5"
                >
                  <input
                    type="checkbox"
                    name="enabledPropertyTypes"
                    value={t.code}
                    checked={checked}
                    onChange={() =>
                      setV((p) => ({
                        ...p,
                        enabledPropertyTypes: checked
                          ? p.enabledPropertyTypes.filter((c) => c !== t.code)
                          : [...p.enabledPropertyTypes, t.code],
                      }))
                    }
                    className="size-4 accent-primary"
                  />
                  {t.label}
                </label>
              );
            })}
          </div>
        </fieldset>
        <FieldError name="enabledPropertyTypes" error={err.enabledPropertyTypes} />
      </Section>

      <Section title="Google Analytics (opsional)">
        {text("gaId", "ID pengukuran GA4", {
          placeholder: "G-XXXXXXXXXX",
          hint: "Hanya dipasang di halaman publik.",
        })}
      </Section>

      <Button type="submit" disabled={pending}>
        {pending ? "Menyimpan…" : "Simpan pengaturan"}
      </Button>
    </form>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4 rounded-xl border bg-background p-4 sm:p-6">
      <div>
        <h2 className="text-base font-semibold">{title}</h2>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  );
}

function Row({
  name,
  label,
  hint,
  error,
  children,
}: {
  name: SiteSettingsField;
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={`set-${name}`}>{label}</Label>
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      <FieldError name={name} error={error} />
    </div>
  );
}

function FieldError({ name, error }: { name: SiteSettingsField; error?: string }) {
  return error ? (
    <p id={`set-${name}-error`} className="text-sm text-destructive">
      {error}
    </p>
  ) : null;
}
