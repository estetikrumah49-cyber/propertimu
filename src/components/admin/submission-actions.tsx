"use client";

import { useActionState } from "react";
import { FilePlus2Icon, Loader2Icon } from "lucide-react";
import {
  changeSubmissionStatusAction,
  convertSubmissionAction,
} from "@/app/admin/(panel)/titipan/actions";
import { selectClass } from "@/components/admin/form-field";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  SUBMISSION_STATUSES,
  SUBMISSION_STATUS_LABELS,
  type SubmissionStatus,
} from "@/lib/submission-status";

// Forms on the "Titipan" detail page (PRD FR-18).

export function SubmissionStatusForm({ id, status }: { id: string; status: SubmissionStatus }) {
  const [state, action, pending] = useActionState(changeSubmissionStatusAction, {});
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="submissionId" value={id} />
      <Label htmlFor="submission-status">Status</Label>
      <div className="flex gap-2">
        <select
          id="submission-status"
          name="status"
          defaultValue={status}
          key={status}
          className={selectClass}
        >
          {SUBMISSION_STATUSES.map((s) => (
            <option key={s} value={s}>
              {SUBMISSION_STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        <Button type="submit" variant="outline" disabled={pending}>
          {pending ? <Loader2Icon className="animate-spin" aria-label="Menyimpan" /> : "Simpan"}
        </Button>
      </div>
      {state.error ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      ) : (
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {state.ok ? "Status disimpan." : ""}
        </p>
      )}
    </form>
  );
}

export function ConvertSubmissionForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState(convertSubmissionAction, {});
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="submissionId" value={id} />
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? <Loader2Icon className="animate-spin" /> : <FilePlus2Icon />}
        {pending ? "Membuat draft…" : "Jadikan listing draft"}
      </Button>
      <p className="text-xs text-muted-foreground">
        Membuat listing draft dan data pemilik dari titipan ini, lalu membuka form listing.
        Deskripsi pemilik disimpan di catatan internal, bukan di deskripsi publik.
      </p>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
    </form>
  );
}
