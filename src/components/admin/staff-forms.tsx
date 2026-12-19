"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import {
  inviteStaffAction,
  resetPasswordAction,
  setStaffActiveAction,
  updateStaffAction,
  type StaffFormState,
} from "@/app/admin/(panel)/staff/actions";
import { selectClass } from "@/components/admin/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { STAFF_ROLES, STAFF_ROLE_LABELS, type StaffField } from "@/lib/validators/staff";

// Team member forms (PRD FR-21): invite, edit, deactivate/reactivate, password reset.

type Values = { fullName: string; email: string; phoneWa: string; role: string };

export function StaffForm({
  mode,
  staffId,
  initial,
}: {
  mode: "create" | "edit";
  staffId?: string;
  initial: Values;
}) {
  const [state, action, pending] = useActionState<StaffFormState, FormData>(
    mode === "create" ? inviteStaffAction : updateStaffAction,
    {},
  );
  const [v, setV] = useState(initial);
  const err = state.fields ?? {};
  const field = (
    name: StaffField,
    label: string,
    opts: { type?: string; inputMode?: "tel" | "email"; placeholder?: string; hint?: string } = {},
  ) => (
    <div className="space-y-1.5">
      <Label htmlFor={`staff-${name}`}>{label}</Label>
      <Input
        id={`staff-${name}`}
        name={name}
        type={opts.type ?? "text"}
        inputMode={opts.inputMode}
        placeholder={opts.placeholder}
        className="h-10"
        value={v[name]}
        onChange={(e) => setV((p) => ({ ...p, [name]: e.target.value }))}
        aria-invalid={!!err[name] || undefined}
        aria-describedby={err[name] ? `staff-${name}-error` : undefined}
      />
      {opts.hint && !err[name] && <p className="text-xs text-muted-foreground">{opts.hint}</p>}
      {err[name] && (
        <p id={`staff-${name}-error`} className="text-sm text-destructive">
          {err[name]}
        </p>
      )}
    </div>
  );

  return (
    <form action={action} className="max-w-xl space-y-4" noValidate>
      {staffId && <input type="hidden" name="staffId" value={staffId} />}
      <Notice state={state} />
      {field("fullName", "Nama lengkap")}
      {mode === "create" ? (
        field("email", "Email", {
          type: "email",
          inputMode: "email",
          hint: "Undangan untuk membuat password dikirim ke email ini.",
        })
      ) : (
        <div className="space-y-1.5">
          <p className="text-sm font-medium">Email</p>
          <p className="rounded-lg border bg-muted/40 px-3 py-2 text-sm">{v.email || "—"}</p>
        </div>
      )}
      {field("phoneWa", "Nomor WhatsApp (opsional)", {
        inputMode: "tel",
        placeholder: "0812-3456-7890",
        hint: "Tampil sebagai kontak di listing yang ditugaskan ke orang ini.",
      })}
      <div className="space-y-1.5">
        <Label htmlFor="staff-role">Peran</Label>
        <select
          id="staff-role"
          name="role"
          value={v.role}
          onChange={(e) => setV((p) => ({ ...p, role: e.target.value }))}
          className={selectClass}
          aria-invalid={!!err.role || undefined}
        >
          {STAFF_ROLES.map((r) => (
            <option key={r} value={r}>
              {STAFF_ROLE_LABELS[r]}
            </option>
          ))}
        </select>
        <p className="text-xs text-muted-foreground">
          Admin bisa mengelola komisi, staff, dan pengaturan situs.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan…" : mode === "create" ? "Kirim undangan" : "Simpan perubahan"}
        </Button>
        <Button asChild variant="ghost">
          <Link href="/admin/staff">Batal</Link>
        </Button>
      </div>
    </form>
  );
}

export function StaffAccountActions({
  staffId,
  isActive,
  isSelf,
}: {
  staffId: string;
  isActive: boolean;
  isSelf: boolean;
}) {
  const [activeState, activeAction, activePending] = useActionState<StaffFormState, FormData>(
    setStaffActiveAction,
    {},
  );
  const [resetState, resetAction, resetPending] = useActionState<StaffFormState, FormData>(
    resetPasswordAction,
    {},
  );

  return (
    <div className="max-w-xl space-y-4">
      <section className="space-y-2 rounded-xl border bg-background p-4">
        <h2 className="text-base font-semibold">Password</h2>
        <p className="text-sm text-muted-foreground">
          Kirim email berisi tautan untuk membuat password baru. Bisa juga dipakai untuk mengirim
          ulang undangan.
        </p>
        <Notice state={resetState} />
        <form action={resetAction}>
          <input type="hidden" name="staffId" value={staffId} />
          <Button type="submit" variant="outline" disabled={resetPending || !isActive}>
            {resetPending ? "Mengirim…" : "Kirim email atur password"}
          </Button>
        </form>
      </section>

      <section className="space-y-2 rounded-xl border bg-background p-4">
        <h2 className="text-base font-semibold">Status akun</h2>
        <p className="text-sm text-muted-foreground">
          {isActive
            ? "Akun nonaktif tidak bisa masuk. Listing, lead, dan catatannya tetap tersimpan."
            : "Akun ini nonaktif dan tidak bisa masuk."}
        </p>
        <Notice state={activeState} />
        <form
          action={activeAction}
          onSubmit={(e) => {
            if (
              isActive &&
              !confirm("Nonaktifkan akun ini? Orang ini langsung tidak bisa masuk.")
            ) {
              e.preventDefault();
            }
          }}
        >
          <input type="hidden" name="staffId" value={staffId} />
          <input type="hidden" name="active" value={isActive ? "0" : "1"} />
          <Button
            type="submit"
            variant="outline"
            className={isActive ? "text-destructive" : undefined}
            disabled={activePending || (isActive && isSelf)}
          >
            {isActive ? "Nonaktifkan akun" : "Aktifkan kembali"}
          </Button>
          {isActive && isSelf && (
            <p className="mt-2 text-xs text-muted-foreground">
              Akun sendiri tidak bisa dinonaktifkan.
            </p>
          )}
        </form>
      </section>
    </div>
  );
}

function Notice({ state }: { state: StaffFormState }) {
  if (state.error) {
    return (
      <p
        role="alert"
        className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"
      >
        {state.error}
      </p>
    );
  }
  if (state.ok && state.message) {
    return (
      <p role="status" className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">
        {state.message}
      </p>
    );
  }
  return null;
}
