"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import {
  DownloadIcon,
  ExternalLinkIcon,
  FilePlusIcon,
  FileTextIcon,
  Loader2Icon,
  LockIcon,
  PencilIcon,
  SaveIcon,
  SearchIcon,
  Trash2Icon,
  UserPlusIcon,
  UserXIcon,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { selectClass } from "@/components/admin/form-field";
import { RupiahInput } from "@/components/admin/rupiah-input";
import {
  confirmDocumentUploadAction,
  deleteDocumentAction,
  getDocumentLinkAction,
  linkOwnerAction,
  requestDocumentUploadAction,
  saveAgreementAction,
  saveOwnerAction,
  searchOwnersAction,
  type FormResult,
} from "@/app/admin/(panel)/properti/internal-actions";
import type {
  DocumentView,
  InternalData,
  OwnerOption,
  OwnerView,
} from "@/lib/services/property-internal";
import { MAX_DOCUMENT_BYTES } from "@/lib/storage-rules";
import {
  AGREEMENT_TYPES,
  AGREEMENT_TYPE_LABELS,
  DOCUMENT_ACCEPT,
  OWNER_DOC_TYPES,
  OWNER_DOC_TYPE_LABELS,
  agreementFormSchema,
  documentExtension,
  emptyOwnerForm,
  ownerFormSchema,
  type AgreementFormValues,
  type OwnerDocType,
  type OwnerFormValues,
} from "@/lib/validators/property-internal";

// "Data Internal" tab (PRD FR-15): owner, agreement details and private documents.
// Each section saves on its own, separate from the listing form. Nothing here is ever
// shown on the public site (PRD 9.2).

type Errors = Record<string, string>;

function zodErrors(issues: { path: PropertyKey[]; message: string }[]): Errors {
  const out: Errors = {};
  for (const issue of issues) out[issue.path.join(".")] ??= issue.message;
  return out;
}

function resultErrors(result: FormResult<unknown>): Errors {
  return !result.ok && "fieldErrors" in result ? result.fieldErrors : {};
}

/** "628123456789" -> "0812-3456-789" for display. */
function displayPhone(phone: string): string {
  const local = phone.startsWith("62") ? `0${phone.slice(2)}` : phone;
  return local.replace(/^(\d{4})(\d{4})(\d+)$/, "$1-$2-$3");
}

const dateTime = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" });

export function PropertyInternal({
  propertyId,
  initial,
}: {
  propertyId: string;
  initial: InternalData;
}) {
  return (
    <div className="mt-3 space-y-4">
      <p className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
        <LockIcon className="mt-0.5 size-4 shrink-0" />
        Data di tab ini hanya untuk tim internal dan tidak pernah tampil di situs. Tiap bagian
        disimpan terpisah.
      </p>
      <OwnerSection propertyId={propertyId} initialOwner={initial.owner} />
      <AgreementSection propertyId={propertyId} initialValues={initial.agreement} />
      <DocumentsSection propertyId={propertyId} initialDocuments={initial.documents} />
    </div>
  );
}

function Card({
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
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{title}</h2>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  );
}

function TextField({
  id,
  label,
  error,
  hint,
  required,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className="space-y-1.5 data-invalid:[&_input]:border-destructive data-invalid:[&_select]:border-destructive data-invalid:[&_textarea]:border-destructive"
      data-invalid={error ? true : undefined}
    >
      <Label htmlFor={id}>
        {label}
        {required && <span className="text-destructive"> *</span>}
      </Label>
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p className="text-xs font-medium text-destructive">{error}</p>}
    </div>
  );
}

function ErrorAlert({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <Alert variant="destructive" role="alert">
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}

// --- Owner ---------------------------------------------------------------------------

type OwnerMode = "view" | "pick" | "create" | "edit";

function OwnerSection({
  propertyId,
  initialOwner,
}: {
  propertyId: string;
  initialOwner: OwnerView | null;
}) {
  const [owner, setOwner] = useState(initialOwner);
  const [mode, setMode] = useState<OwnerMode>(initialOwner ? "view" : "pick");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function link(ownerId: string | null) {
    setError(null);
    startTransition(async () => {
      const result = await linkOwnerAction(propertyId, ownerId);
      if (!result.ok) return setError(result.error);
      setOwner(result.data);
      setMode(result.data ? "view" : "pick");
    });
  }

  return (
    <Card
      title="Pemilik"
      description="Pilih pemilik yang sudah ada atau buat baru. Satu pemilik bisa punya banyak listing."
    >
      <ErrorAlert message={error} />
      {mode === "view" && owner && (
        <div className="space-y-3">
          <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
            <dt className="text-muted-foreground">Nama</dt>
            <dd className="font-medium">{owner.fullName}</dd>
            <dt className="text-muted-foreground">Telepon</dt>
            <dd>
              <a href={`tel:+${owner.phone}`} className="underline-offset-4 hover:underline">
                {displayPhone(owner.phone)}
              </a>
            </dd>
            {owner.email && (
              <>
                <dt className="text-muted-foreground">Email</dt>
                <dd className="break-all">{owner.email}</dd>
              </>
            )}
            {owner.notes && (
              <>
                <dt className="text-muted-foreground">Catatan</dt>
                <dd className="whitespace-pre-line">{owner.notes}</dd>
              </>
            )}
          </dl>
          {owner.propertyCount > 1 && (
            <p className="text-xs text-muted-foreground">
              Pemilik ini terhubung ke {owner.propertyCount} listing.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={() => setMode("edit")}>
              <PencilIcon /> Ubah data
            </Button>
            <Button type="button" variant="outline" onClick={() => setMode("pick")}>
              <SearchIcon /> Ganti pemilik
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={pending}
              onClick={() => {
                if (confirm("Lepas pemilik dari listing ini? Data pemiliknya tidak dihapus.")) {
                  link(null);
                }
              }}
            >
              {pending ? <Loader2Icon className="animate-spin" /> : <UserXIcon />} Lepas
            </Button>
          </div>
        </div>
      )}
      {mode === "pick" && (
        <OwnerPicker
          propertyId={propertyId}
          pending={pending}
          onPick={link}
          onCreate={() => setMode("create")}
          onCancel={owner ? () => setMode("view") : undefined}
        />
      )}
      {(mode === "create" || (mode === "edit" && owner)) && (
        <OwnerForm
          key={mode}
          propertyId={propertyId}
          owner={mode === "edit" ? owner : null}
          onSaved={(saved) => {
            setOwner(saved);
            setMode("view");
          }}
          onCancel={() => setMode(owner ? "view" : "pick")}
        />
      )}
    </Card>
  );
}

function OwnerPicker({
  propertyId,
  pending,
  onPick,
  onCreate,
  onCancel,
}: {
  propertyId: string;
  pending: boolean;
  onPick: (ownerId: string) => void;
  onCreate: () => void;
  onCancel?: () => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<OwnerOption[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      const result = await searchOwnersAction(propertyId, query);
      if (!active) return;
      setLoading(false);
      if (result.ok) {
        setResults(result.data);
        setError(null);
      } else {
        setError(result.error);
      }
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [propertyId, query]);

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor="owner-search">Cari pemilik</Label>
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="owner-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Nama atau nomor telepon"
            autoComplete="off"
            maxLength={60}
            className="h-10 pl-9"
          />
        </div>
      </div>
      <ErrorAlert message={error} />
      <div aria-live="polite">
        {loading && !results ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2Icon className="size-4 animate-spin" /> Memuat…
          </p>
        ) : results && results.length > 0 ? (
          <ul className="divide-y rounded-lg border">
            {results.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-3 p-2 pl-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{o.fullName}</p>
                  <p className="text-xs text-muted-foreground">{displayPhone(o.phone)}</p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  disabled={pending}
                  onClick={() => onPick(o.id)}
                >
                  Pilih
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            {query ? "Tidak ada pemilik yang cocok." : "Belum ada data pemilik."}
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={onCreate}>
          <UserPlusIcon /> Buat pemilik baru
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Batal
          </Button>
        )}
      </div>
    </div>
  );
}

function OwnerForm({
  propertyId,
  owner,
  onSaved,
  onCancel,
}: {
  propertyId: string;
  owner: OwnerView | null;
  onSaved: (owner: OwnerView) => void;
  onCancel: () => void;
}) {
  const [values, setValues] = useState<OwnerFormValues>(
    owner
      ? {
          fullName: owner.fullName,
          phone: displayPhone(owner.phone),
          email: owner.email,
          notes: owner.notes,
        }
      : emptyOwnerForm,
  );
  const [errors, setErrors] = useState<Errors>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const set = (key: keyof OwnerFormValues) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = ownerFormSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(zodErrors(parsed.error.issues));
      setError(null);
      return;
    }
    setErrors({});
    setError(null);
    startTransition(async () => {
      const result = await saveOwnerAction(propertyId, owner?.id ?? null, values);
      if (!result.ok) {
        setErrors(resultErrors(result));
        setError(result.error);
        return;
      }
      onSaved(result.data);
    });
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {owner && owner.propertyCount > 1 && (
        <p className="text-sm text-muted-foreground">
          Perubahan berlaku di semua {owner.propertyCount} listing milik pemilik ini.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField id="owner-name" label="Nama pemilik" required error={errors.fullName}>
          <Input
            id="owner-name"
            value={values.fullName}
            onChange={set("fullName")}
            maxLength={100}
            autoComplete="off"
            className="h-10"
          />
        </TextField>
        <TextField id="owner-phone" label="Telepon / WhatsApp" required error={errors.phone}>
          <Input
            id="owner-phone"
            type="tel"
            inputMode="tel"
            value={values.phone}
            onChange={set("phone")}
            placeholder="0812 3456 7890"
            maxLength={20}
            autoComplete="off"
            className="h-10"
          />
        </TextField>
        <TextField id="owner-email" label="Email" error={errors.email}>
          <Input
            id="owner-email"
            type="email"
            inputMode="email"
            value={values.email}
            onChange={set("email")}
            maxLength={120}
            autoComplete="off"
            className="h-10"
          />
        </TextField>
      </div>
      <TextField id="owner-notes" label="Catatan tentang pemilik" error={errors.notes}>
        <Textarea
          id="owner-notes"
          value={values.notes}
          onChange={set("notes")}
          maxLength={1000}
          rows={3}
        />
      </TextField>
      <ErrorAlert message={error} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2Icon className="animate-spin" /> : <SaveIcon />}
          {owner ? "Simpan pemilik" : "Simpan & hubungkan"}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel} disabled={pending}>
          Batal
        </Button>
      </div>
    </form>
  );
}

// --- Agreement -----------------------------------------------------------------------

function AgreementSection({
  propertyId,
  initialValues,
}: {
  propertyId: string;
  initialValues: AgreementFormValues;
}) {
  const [values, setValues] = useState(initialValues);
  const [savedValues, setSavedValues] = useState(initialValues);
  const [errors, setErrors] = useState<Errors>({});
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();
  const dirty = JSON.stringify(values) !== JSON.stringify(savedValues);
  const set = (key: keyof AgreementFormValues) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaved(false);
    setError(null);
    const parsed = agreementFormSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(zodErrors(parsed.error.issues));
      return;
    }
    setErrors({});
    startTransition(async () => {
      const result = await saveAgreementAction(propertyId, values);
      if (!result.ok) {
        setErrors(resultErrors(result));
        setError(result.error);
        return;
      }
      setSavedValues(values);
      setSaved(true);
    });
  }

  return (
    <Card title="Detail kesepakatan">
      <form onSubmit={submit} noValidate className="space-y-4">
        <TextField
          id="addressFull"
          label="Alamat lengkap"
          hint="Termasuk nomor rumah. Hanya untuk internal; situs memakai alamat area di tab Lokasi."
          error={errors.addressFull}
        >
          <Textarea
            id="addressFull"
            value={values.addressFull}
            onChange={set("addressFull")}
            maxLength={300}
            rows={2}
          />
        </TextField>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            id="minPrice"
            label="Harga minimal"
            hint="Batas bawah negosiasi dari pemilik."
            error={errors.minPrice}
          >
            <RupiahInput
              id="minPrice"
              value={values.minPrice}
              onChange={(digits) => setValues((v) => ({ ...v, minPrice: digits }))}
              invalid={Boolean(errors.minPrice)}
            />
          </TextField>
          <TextField
            id="commissionPercent"
            label="Komisi (%)"
            hint="Contoh: 2,5"
            error={errors.commissionPercent}
          >
            <Input
              id="commissionPercent"
              inputMode="decimal"
              value={values.commissionPercent}
              onChange={set("commissionPercent")}
              maxLength={6}
              autoComplete="off"
              className="h-10"
            />
          </TextField>
          <TextField id="agreementType" label="Jenis perjanjian" error={errors.agreementType}>
            <select
              id="agreementType"
              value={values.agreementType}
              onChange={set("agreementType")}
              className={selectClass}
            >
              <option value="">Belum diisi</option>
              {AGREEMENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {AGREEMENT_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </TextField>
          <div className="grid grid-cols-2 gap-3">
            <TextField id="agreementStart" label="Mulai" error={errors.agreementStart}>
              <Input
                id="agreementStart"
                type="date"
                value={values.agreementStart}
                onChange={set("agreementStart")}
                className="h-10"
              />
            </TextField>
            <TextField id="agreementEnd" label="Berakhir" error={errors.agreementEnd}>
              <Input
                id="agreementEnd"
                type="date"
                value={values.agreementEnd}
                min={values.agreementStart || undefined}
                onChange={set("agreementEnd")}
                className="h-10"
              />
            </TextField>
          </div>
        </div>
        <TextField id="internalNotes" label="Catatan internal" error={errors.internalNotes}>
          <Textarea
            id="internalNotes"
            value={values.internalNotes}
            onChange={set("internalNotes")}
            maxLength={2000}
            rows={4}
          />
        </TextField>
        <ErrorAlert message={error} />
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={pending}>
            {pending ? <Loader2Icon className="animate-spin" /> : <SaveIcon />}
            Simpan kesepakatan
          </Button>
          {dirty && !pending && (
            <span className="text-sm text-muted-foreground">
              Ada perubahan yang belum disimpan.
            </span>
          )}
          {saved && !dirty && (
            <span role="status" className="text-sm text-primary">
              Kesepakatan tersimpan.
            </span>
          )}
        </div>
      </form>
    </Card>
  );
}

// --- Documents -----------------------------------------------------------------------

type Upload = { name: string; progress: number };

/** PUT straight to the one-time Storage URL, reporting progress. */
function putWithProgress(url: string, file: File, onProgress: (p: number) => void) {
  return new Promise<boolean>((resolve) => {
    const ext = documentExtension(file.name);
    const type = ext === "pdf" ? "application/pdf" : ext === "jpg" ? "image/jpeg" : `image/${ext}`;
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("content-type", type);
    xhr.setRequestHeader("x-upsert", "false");
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => resolve(xhr.status >= 200 && xhr.status < 300);
    xhr.onerror = () => resolve(false);
    xhr.send(file);
  });
}

function DocumentsSection({
  propertyId,
  initialDocuments,
}: {
  propertyId: string;
  initialDocuments: DocumentView[];
}) {
  const [documents, setDocuments] = useState(initialDocuments);
  const [docType, setDocType] = useState<OwnerDocType>("sertifikat");
  const [upload, setUpload] = useState<Upload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function uploadFiles(files: File[]) {
    setError(null);
    for (const file of files) {
      if (!documentExtension(file.name)) {
        setError(`${file.name}: format tidak didukung. Gunakan PDF, JPG, PNG, atau WebP.`);
        continue;
      }
      if (file.size > MAX_DOCUMENT_BYTES) {
        setError(`${file.name}: terlalu besar (maks. ${MAX_DOCUMENT_BYTES / 1024 / 1024} MB).`);
        continue;
      }
      setUpload({ name: file.name, progress: 0 });
      const ticket = await requestDocumentUploadAction({
        propertyId,
        docType,
        fileName: file.name,
        size: file.size,
      });
      if (!ticket.ok) {
        setError(`${file.name}: ${ticket.error}`);
        continue;
      }
      const sent = await putWithProgress(ticket.data.uploadUrl, file, (progress) =>
        setUpload({ name: file.name, progress }),
      );
      if (!sent) {
        setError(`${file.name}: gagal mengunggah. Periksa koneksi lalu coba lagi.`);
        continue;
      }
      const result = await confirmDocumentUploadAction({
        propertyId,
        docType,
        fileName: file.name,
        path: ticket.data.path,
      });
      if (result.ok) setDocuments(result.data);
      else setError(`${file.name}: ${result.error}`);
    }
    setUpload(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function open(doc: DocumentView, download: boolean) {
    setError(null);
    // Open the tab synchronously so popup blockers allow it, then point it at the link.
    const tab = download ? null : window.open("about:blank", "_blank");
    setBusyId(doc.id);
    const result = await getDocumentLinkAction(propertyId, doc.id, download);
    setBusyId(null);
    if (!result.ok) {
      tab?.close();
      setError(result.error);
      return;
    }
    if (tab) {
      tab.opener = null;
      tab.location.href = result.data;
    } else {
      window.location.assign(result.data);
    }
  }

  async function remove(doc: DocumentView) {
    if (!confirm(`Hapus dokumen "${doc.fileName}"? Tindakan ini tidak bisa dibatalkan.`)) return;
    setError(null);
    setBusyId(doc.id);
    const result = await deleteDocumentAction(propertyId, doc.id);
    setBusyId(null);
    if (result.ok) setDocuments(result.data);
    else setError(result.error);
  }

  return (
    <Card
      title="Dokumen"
      description="Sertifikat, PBB, PBG/IMB, KTP, dan lainnya. Disimpan privat; tautan lihat/unduh hanya berlaku 60 detik."
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="space-y-1.5 sm:w-48">
          <Label htmlFor="docType">Jenis dokumen</Label>
          <select
            id="docType"
            value={docType}
            onChange={(e) => setDocType(e.target.value as OwnerDocType)}
            className={selectClass}
            disabled={upload !== null}
          >
            {OWNER_DOC_TYPES.map((t) => (
              <option key={t} value={t}>
                {OWNER_DOC_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept={DOCUMENT_ACCEPT}
          multiple
          className="sr-only"
          id="doc-file"
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            if (files.length) void uploadFiles(files);
          }}
        />
        <Button
          type="button"
          variant="outline"
          disabled={upload !== null}
          onClick={() => inputRef.current?.click()}
        >
          {upload ? <Loader2Icon className="animate-spin" /> : <FilePlusIcon />}
          Pilih file
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        PDF, JPG, PNG, atau WebP, maks. {MAX_DOCUMENT_BYTES / 1024 / 1024} MB per file.
      </p>
      {upload && (
        <div className="space-y-1" role="status">
          <p className="truncate text-sm">
            Mengunggah {upload.name}… {upload.progress}%
          </p>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-primary" style={{ width: `${upload.progress}%` }} />
          </div>
        </div>
      )}
      <ErrorAlert message={error} />
      {documents.length === 0 ? (
        <p className="text-sm text-muted-foreground">Belum ada dokumen.</p>
      ) : (
        <ul className="divide-y rounded-lg border">
          {documents.map((doc) => (
            <li key={doc.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 p-3">
              <FileTextIcon className="size-5 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium" title={doc.fileName}>
                  {doc.fileName}
                </p>
                <p className="text-xs text-muted-foreground">
                  {OWNER_DOC_TYPE_LABELS[doc.docType]} · {dateTime.format(new Date(doc.createdAt))}
                  {doc.uploadedBy && ` · ${doc.uploadedBy}`}
                </p>
              </div>
              <div className="flex gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Lihat ${doc.fileName}`}
                  title="Lihat"
                  disabled={busyId === doc.id}
                  onClick={() => void open(doc, false)}
                >
                  <ExternalLinkIcon />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Unduh ${doc.fileName}`}
                  title="Unduh"
                  disabled={busyId === doc.id}
                  onClick={() => void open(doc, true)}
                >
                  <DownloadIcon />
                </Button>
                {doc.canDelete && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Hapus ${doc.fileName}`}
                    title="Hapus"
                    disabled={busyId === doc.id}
                    onClick={() => void remove(doc)}
                  >
                    <Trash2Icon className="text-destructive" />
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
