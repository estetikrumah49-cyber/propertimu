"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { CheckCircle2Icon, MessageCircleIcon } from "lucide-react";
import { submitInquiry, type InquiryState } from "@/app/(public)/inquiry-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { HONEYPOT_FIELD, INQUIRY_MESSAGE_MAX } from "@/lib/validators/inquiry";

// "Tanya Properti Ini" (PRD FR-05). Inputs are controlled so a failed submit keeps
// what the visitor typed. The server validates everything again.

const DEFAULT_MESSAGE = "Halo, saya tertarik dengan properti ini. Apakah masih tersedia?";

type Props = { propertyId: string; whatsappUrl: string };

export function InquiryForm({ propertyId, whatsappUrl }: Props) {
  const [state, formAction, pending] = useActionState<InquiryState, FormData>(submitInquiry, {
    status: "idle",
  });
  const [values, setValues] = useState({
    name: "",
    phone: "",
    email: "",
    message: DEFAULT_MESSAGE,
  });
  const [consent, setConsent] = useState(false);
  const successRef = useRef<HTMLDivElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (state.status === "success") successRef.current?.focus();
    if (state.status === "error") errorRef.current?.focus();
  }, [state]);

  if (state.status === "success") {
    return (
      <div
        ref={successRef}
        tabIndex={-1}
        role="status"
        className="space-y-3 rounded-xl border border-primary/30 bg-primary/5 p-5 outline-none"
      >
        <p className="flex items-center gap-2 font-semibold">
          <CheckCircle2Icon className="size-5 text-primary" aria-hidden />
          Pesan Anda sudah terkirim.
        </p>
        <p className="text-sm text-muted-foreground">
          Tim kami akan menghubungi Anda melalui WhatsApp secepatnya. Ingin respons lebih cepat?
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

  const fieldError = state.status === "error" ? state.fields : undefined;
  const set = (key: keyof typeof values) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));
  return (
    <form action={formAction} className="space-y-4" noValidate>
      <input type="hidden" name="propertyId" value={propertyId} />
      {/* Honeypot: hidden from people and assistive tech, bots tend to fill it. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input
            type="text"
            name={HONEYPOT_FIELD}
            tabIndex={-1}
            autoComplete="off"
            defaultValue=""
          />
        </label>
      </div>

      {state.status === "error" && (
        <p
          ref={errorRef}
          tabIndex={-1}
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive outline-none"
        >
          {state.message}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="inq-name" label="Nama" error={fieldError?.name}>
          <Input
            className="h-10"
            id="inq-name"
            name="name"
            autoComplete="name"
            required
            maxLength={80}
            value={values.name}
            onChange={set("name")}
            aria-invalid={!!fieldError?.name}
            aria-describedby={fieldError?.name ? "inq-name-error" : undefined}
          />
        </Field>
        <Field id="inq-phone" label="Nomor WhatsApp" error={fieldError?.phone}>
          <Input
            className="h-10"
            id="inq-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="0812xxxxxxxx"
            required
            maxLength={20}
            value={values.phone}
            onChange={set("phone")}
            aria-invalid={!!fieldError?.phone}
            aria-describedby={fieldError?.phone ? "inq-phone-error" : undefined}
          />
        </Field>
      </div>
      <Field id="inq-email" label="Email (opsional)" error={fieldError?.email}>
        <Input
          className="h-10"
          id="inq-email"
          name="email"
          type="email"
          autoComplete="email"
          maxLength={120}
          value={values.email}
          onChange={set("email")}
          aria-invalid={!!fieldError?.email}
          aria-describedby={fieldError?.email ? "inq-email-error" : undefined}
        />
      </Field>
      <Field id="inq-message" label="Pesan" error={fieldError?.message}>
        <Textarea
          id="inq-message"
          name="message"
          rows={4}
          required
          maxLength={INQUIRY_MESSAGE_MAX}
          value={values.message}
          onChange={set("message")}
          aria-invalid={!!fieldError?.message}
          aria-describedby={fieldError?.message ? "inq-message-error" : undefined}
        />
      </Field>

      <div className="space-y-1">
        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            name="consent"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-0.5 size-5 shrink-0 accent-[var(--primary)]"
            aria-invalid={!!fieldError?.consent}
            aria-describedby={fieldError?.consent ? "inq-consent-error" : undefined}
          />
          <span>
            Saya setuju data saya diolah untuk menindaklanjuti pertanyaan ini sesuai{" "}
            <Link href="/kebijakan-privasi" target="_blank" className="text-primary underline">
              Kebijakan Privasi
            </Link>
            .
          </span>
        </label>
        {fieldError?.consent && (
          <p id="inq-consent-error" className="text-sm text-destructive">
            {fieldError.consent}
          </p>
        )}
      </div>

      <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={pending}>
        {pending ? "Mengirim…" : "Kirim pertanyaan"}
      </Button>
    </form>
  );
}

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
