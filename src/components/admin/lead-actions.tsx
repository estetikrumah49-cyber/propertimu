"use client";

import { useActionState, useEffect, useRef } from "react";
import { Loader2Icon } from "lucide-react";
import {
  addLeadNoteAction,
  assignLeadAction,
  changeLeadStatusAction,
  type LeadFormState,
} from "@/app/admin/(panel)/leads/actions";
import { selectClass } from "@/components/admin/form-field";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { LEAD_STATUSES, LEAD_STATUS_LABELS, type LeadStatus } from "@/lib/lead-status";
import { UNASSIGNED } from "@/lib/validators/admin-leads";

// Forms on the lead detail page (PRD FR-17). The server re-checks access for each.

function Feedback({ state, success }: { state: LeadFormState; success: string }) {
  if (state.error) {
    return (
      <p role="alert" className="text-sm text-destructive">
        {state.error}
      </p>
    );
  }
  return (
    <p className="text-sm text-muted-foreground" aria-live="polite">
      {state.ok ? success : ""}
    </p>
  );
}

export function LeadStatusForm({ leadId, status }: { leadId: string; status: LeadStatus }) {
  const [state, action, pending] = useActionState(changeLeadStatusAction, {});
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="leadId" value={leadId} />
      <Label htmlFor="lead-status">Status</Label>
      <div className="flex gap-2">
        <select
          id="lead-status"
          name="status"
          defaultValue={status}
          key={status}
          className={selectClass}
        >
          {LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>
              {LEAD_STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        <Button type="submit" variant="outline" disabled={pending}>
          {pending ? <Loader2Icon className="animate-spin" aria-label="Menyimpan" /> : "Simpan"}
        </Button>
      </div>
      <Feedback state={state} success="Status disimpan." />
    </form>
  );
}

type Assignable = { id: string; fullName: string; role: "admin" | "staff" };

export function LeadAssignForm({
  leadId,
  assignedToId,
  currentUserId,
  isAdmin,
  people,
}: {
  leadId: string;
  assignedToId: string | null;
  currentUserId: string;
  isAdmin: boolean;
  people: Assignable[];
}) {
  const [state, action, pending] = useActionState(assignLeadAction, {});

  // Staff: one button, "take" an empty lead or "release" their own (FR-11).
  if (!isAdmin) {
    if (assignedToId && assignedToId !== currentUserId) return null;
    const taking = assignedToId === null;
    return (
      <form action={action} className="space-y-2">
        <input type="hidden" name="leadId" value={leadId} />
        <input type="hidden" name="assignee" value={taking ? currentUserId : UNASSIGNED} />
        <Button
          type="submit"
          variant={taking ? "default" : "outline"}
          disabled={pending}
          className="w-full"
        >
          {taking ? "Ambil lead ini" : "Lepaskan lead"}
        </Button>
        <Feedback state={state} success="Penugasan disimpan." />
      </form>
    );
  }

  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="leadId" value={leadId} />
      <Label htmlFor="lead-assignee">Ditugaskan ke</Label>
      <div className="flex gap-2">
        <select
          id="lead-assignee"
          name="assignee"
          defaultValue={assignedToId ?? UNASSIGNED}
          key={assignedToId ?? UNASSIGNED}
          className={selectClass}
        >
          <option value={UNASSIGNED}>Belum ditugaskan</option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.fullName} {p.role === "admin" ? "(admin)" : ""}
            </option>
          ))}
        </select>
        <Button type="submit" variant="outline" disabled={pending}>
          {pending ? <Loader2Icon className="animate-spin" aria-label="Menyimpan" /> : "Simpan"}
        </Button>
      </div>
      <Feedback state={state} success="Penugasan disimpan." />
    </form>
  );
}

export function LeadNoteForm({ leadId }: { leadId: string }) {
  const [state, action, pending] = useActionState(addLeadNoteAction, {});
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);
  return (
    <form ref={formRef} action={action} className="space-y-2">
      <input type="hidden" name="leadId" value={leadId} />
      <Label htmlFor="lead-note">Tambah catatan</Label>
      <Textarea
        id="lead-note"
        name="body"
        rows={3}
        maxLength={2000}
        required
        placeholder="Mis. sudah ditelepon, minta jadwal survei Sabtu pagi."
      />
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan…" : "Simpan catatan"}
        </Button>
        <Feedback state={state} success="Catatan ditambahkan." />
      </div>
    </form>
  );
}
