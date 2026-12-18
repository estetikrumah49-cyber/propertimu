"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Controller,
  useForm,
  useWatch,
  type FieldErrors,
  type Path,
  type UseFormReturn,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2Icon, Loader2Icon, SaveIcon } from "lucide-react";
import { cn } from "cn";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { savePropertyAction } from "@/app/admin/(panel)/properti/actions";
import { formatPrice, type PricePeriod } from "@/lib/format";
import { LISTING_MODE_LABELS } from "@/lib/property-status";
import {
  PROPERTY_TYPE_REGISTRY,
  type AttributeField,
  type ListingMode,
  type PropertyTypeCode,
} from "@/lib/property-types";
import {
  CERTIFICATES,
  CERTIFICATE_LABELS,
  PRICE_PERIOD_LABELS,
  priceDigits,
  propertyFormSchema,
  type PropertyFormValues,
} from "@/lib/validators/property-form";

// Listing form (PRD FR-13). Tabs not built yet are shown disabled so the final shape
// (Info Dasar → Lokasi → Spesifikasi → Foto → Data Internal → Publikasi) is visible.

type Props = {
  propertyId: string | null;
  initialValues: PropertyFormValues;
  typeCodes: PropertyTypeCode[];
  staff: { id: string; fullName: string }[] | null;
  submitLabel: string;
  /** Photo manager; only available once the listing exists (edit page). */
  photos?: React.ReactNode;
};

type Tab = "info" | "spesifikasi" | "foto";
type FormApi = UseFormReturn<PropertyFormValues, unknown, PropertyFormValues>;

const INFO_FIELDS = new Set([
  "title",
  "description",
  "listingMode",
  "type",
  "pricePeriod",
  "price",
  "priceNegotiable",
  "assignedToId",
]);

const UPCOMING_TABS = [
  { value: "lokasi", label: "Lokasi", after: "info" },
  { value: "internal", label: "Data Internal", after: "spesifikasi" },
  { value: "publikasi", label: "Publikasi", after: "spesifikasi" },
] as const;

const selectClass =
  "h-10 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive";

function errorKeys(errors: FieldErrors<PropertyFormValues>): string[] {
  const keys = Object.keys(errors).filter((k) => k !== "attributes" && k !== "root");
  const attrs = errors.attributes;
  if (attrs && typeof attrs === "object") {
    keys.push(...Object.keys(attrs).filter((k) => !["message", "type", "ref"].includes(k)));
  }
  return keys;
}

export function PropertyForm({
  propertyId,
  initialValues,
  typeCodes,
  staff,
  submitLabel,
  photos,
}: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("info");
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  const form = useForm<PropertyFormValues, unknown, PropertyFormValues>({
    defaultValues: initialValues,
    resolver: zodResolver(propertyFormSchema, undefined, { raw: true }),
    mode: "onTouched",
  });
  const { register, handleSubmit, control, setValue, setError, reset, formState } = form;

  const [type, mode, price, pricePeriod] = useWatch({
    control,
    name: ["type", "listingMode", "price", "pricePeriod"],
  }) as [PropertyTypeCode, ListingMode, string, PricePeriod];
  const def = PROPERTY_TYPE_REGISTRY[type];
  const modes = def ? (Object.keys(def.modes) as ListingMode[]) : [];
  const periods: readonly PricePeriod[] = def?.modes[mode] ?? [];

  const errorList = errorKeys(formState.errors);
  const infoErrors = errorList.filter((k) => INFO_FIELDS.has(k)).length;
  const specErrors = errorList.length - infoErrors;

  function onTypeChange(next: PropertyTypeCode) {
    const nextDef = PROPERTY_TYPE_REGISTRY[next];
    if (!nextDef) return;
    // Attributes belong to one type; start clean so stale keys never get saved.
    setValue("attributes", {}, { shouldDirty: true });
    const nextMode = nextDef.modes[mode] ? mode : (Object.keys(nextDef.modes)[0] as ListingMode);
    onModeChange(nextMode, next);
  }

  function onModeChange(nextMode: ListingMode, forType: PropertyTypeCode = type) {
    const allowed = PROPERTY_TYPE_REGISTRY[forType]?.modes[nextMode] ?? [];
    setValue("listingMode", nextMode, { shouldDirty: true });
    const period = form.getValues("pricePeriod") as PricePeriod;
    if (!allowed.includes(period) && allowed[0]) {
      setValue("pricePeriod", allowed[0], { shouldDirty: true });
    }
  }

  const onValid = (values: PropertyFormValues) => {
    setFormError(null);
    setSaved(false);
    startTransition(async () => {
      const result = await savePropertyAction(propertyId, values);
      if (!result.ok) {
        setFormError(result.error);
        const keys = Object.keys(result.fieldErrors ?? {});
        for (const key of keys) {
          setError(key as Path<PropertyFormValues>, { message: result.fieldErrors?.[key] });
        }
        const firstKey = keys[0]?.split(".")[0];
        if (firstKey) setTab(INFO_FIELDS.has(firstKey) ? "info" : "spesifikasi");
        return;
      }
      if (propertyId === null) {
        router.push(`/admin/properti/${result.id}?baru=1`);
        return;
      }
      reset(values);
      setSaved(true);
      router.refresh();
    });
  };

  const onInvalid = (errors: FieldErrors<PropertyFormValues>) => {
    setSaved(false);
    setFormError("Periksa kembali isian yang ditandai.");
    const first = errorKeys(errors)[0];
    if (first) setTab(INFO_FIELDS.has(first) ? "info" : "spesifikasi");
  };

  return (
    <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)} className="space-y-4">
      <div className="overflow-x-auto">
        <TabsList>
          <TabTrigger value="info" label="Info Dasar" errors={infoErrors} />
          {UPCOMING_TABS.filter((t) => t.after === "info").map((t) => (
            <UpcomingTab key={t.value} {...t} />
          ))}
          <TabTrigger value="spesifikasi" label="Spesifikasi" errors={specErrors} />
          {photos ? (
            <TabsTrigger value="foto" className="min-h-9">
              Foto
            </TabsTrigger>
          ) : (
            <TabsTrigger
              value="foto"
              disabled
              title="Simpan draf dulu untuk menambah foto"
              className="min-h-9"
            >
              Foto
            </TabsTrigger>
          )}
          {UPCOMING_TABS.filter((t) => t.after === "spesifikasi").map((t) => (
            <UpcomingTab key={t.value} {...t} />
          ))}
        </TabsList>
      </div>

      <form
        onSubmit={handleSubmit(onValid, onInvalid)}
        noValidate
        className={cn("space-y-4", tab === "foto" && "hidden")}
      >
        <TabsContent value="info" forceMount className="data-[state=inactive]:hidden">
          <Section>
            <Field form={form} name="title" label="Judul listing" required>
              <Input
                {...register("title")}
                id="title"
                maxLength={120}
                placeholder="Contoh: Rumah 2 lantai dekat stasiun"
                className="h-10"
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field form={form} name="type" label="Jenis properti" required>
                <select
                  id="type"
                  className={selectClass}
                  {...register("type", {
                    onChange: (e) => onTypeChange(e.target.value as PropertyTypeCode),
                  })}
                >
                  {typeCodes.map((code) => (
                    <option key={code} value={code}>
                      {PROPERTY_TYPE_REGISTRY[code]?.label ?? code}
                    </option>
                  ))}
                </select>
              </Field>
              <Field form={form} name="listingMode" label="Dijual atau disewa" required>
                <select
                  id="listingMode"
                  className={selectClass}
                  {...register("listingMode", {
                    onChange: (e) => onModeChange(e.target.value as ListingMode),
                  })}
                >
                  {modes.map((m) => (
                    <option key={m} value={m}>
                      {LISTING_MODE_LABELS[m]}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                form={form}
                name="price"
                label="Harga"
                hint="Boleh dikosongkan saat draf, wajib sebelum dipublikasikan."
              >
                <Controller
                  control={form.control}
                  name="price"
                  render={({ field }) => (
                    <RupiahInput
                      id="price"
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      invalid={Boolean(formState.errors.price)}
                    />
                  )}
                />
                <PricePreview value={price} period={pricePeriod} />
              </Field>
              <Field form={form} name="pricePeriod" label="Periode harga" required>
                <select id="pricePeriod" className={selectClass} {...register("pricePeriod")}>
                  {periods.map((p) => (
                    <option key={p} value={p}>
                      {PRICE_PERIOD_LABELS[p]}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <label className="flex min-h-11 items-center gap-3 text-sm">
              <input
                type="checkbox"
                className="size-5 accent-primary"
                {...register("priceNegotiable")}
              />
              Harga bisa dinegosiasikan
            </label>
            <Field
              form={form}
              name="description"
              label="Deskripsi"
              hint="Teks biasa. Ceritakan keunggulan, akses, dan lingkungan sekitar."
            >
              <Textarea
                id="description"
                rows={8}
                maxLength={5000}
                className="min-h-40"
                {...register("description")}
              />
            </Field>
            {staff && (
              <Field
                form={form}
                name="assignedToId"
                label="Staff yang ditugaskan"
                hint="Nomor WhatsApp staff ini yang dipakai di halaman listing."
              >
                <select id="assignedToId" className={selectClass} {...register("assignedToId")}>
                  <option value="">Belum ditugaskan (pakai nomor utama)</option>
                  {staff.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName}
                    </option>
                  ))}
                </select>
              </Field>
            )}
          </Section>
        </TabsContent>

        <TabsContent value="spesifikasi" forceMount className="data-[state=inactive]:hidden">
          <Section>
            {def ? (
              <SpecFields key={type} form={form} typeCode={type} />
            ) : (
              <p className="text-sm text-muted-foreground">Pilih jenis properti terlebih dahulu.</p>
            )}
          </Section>
        </TabsContent>

        {formError && (
          <Alert variant="destructive" role="alert">
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        )}
        {saved && !formState.isDirty && (
          <p role="status" className="flex items-center gap-2 text-sm text-primary">
            <CheckCircle2Icon className="size-4" /> Perubahan tersimpan.
          </p>
        )}

        <div className="sticky bottom-0 -mx-4 flex items-center gap-3 border-t bg-background/95 px-4 py-3 backdrop-blur lg:-mx-6 lg:px-6">
          <Button type="submit" size="lg" disabled={pending}>
            {pending ? <Loader2Icon className="animate-spin" /> : <SaveIcon />}
            {pending ? "Menyimpan…" : submitLabel}
          </Button>
          {formState.isDirty && !pending && (
            <span className="text-sm text-muted-foreground">
              Ada perubahan yang belum disimpan.
            </span>
          )}
        </div>
      </form>

      {photos && (
        <TabsContent value="foto">
          <Section>{photos}</Section>
        </TabsContent>
      )}
    </Tabs>
  );
}

function TabTrigger({ value, label, errors }: { value: Tab; label: string; errors: number }) {
  return (
    <TabsTrigger value={value} className="min-h-9">
      {label}
      {errors > 0 && (
        <span
          className="ml-1 rounded-full bg-destructive px-1.5 text-xs text-white"
          aria-label={`${errors} isian bermasalah`}
        >
          {errors}
        </span>
      )}
    </TabsTrigger>
  );
}

function UpcomingTab({ value, label }: { value: string; label: string }) {
  return (
    <TabsTrigger value={value} disabled title="Segera tersedia" className="min-h-9">
      {label}
    </TabsTrigger>
  );
}

function Section({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-3 space-y-4 rounded-xl border bg-background p-4 sm:p-6">{children}</div>
  );
}

function getError(form: FormApi, name: string): string | undefined {
  const parts = name.split(".");
  let node: unknown = form.formState.errors;
  for (const part of parts) {
    if (!node || typeof node !== "object") return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  const message = (node as { message?: unknown } | undefined)?.message;
  return typeof message === "string" ? message : undefined;
}

function Field({
  form,
  name,
  label,
  hint,
  required,
  unit,
  children,
}: {
  form: FormApi;
  name: string;
  label: string;
  hint?: string;
  required?: boolean;
  unit?: string;
  children: React.ReactNode;
}) {
  const error = getError(form, name);
  const id = name.replace(".", "-");
  return (
    <div
      className="space-y-1.5 data-invalid:[&_input]:border-destructive data-invalid:[&_select]:border-destructive data-invalid:[&_textarea]:border-destructive"
      data-invalid={error ? true : undefined}
    >
      <Label htmlFor={id}>
        {label}
        {required && <span className="text-destructive"> *</span>}
        {unit && <span className="font-normal text-muted-foreground"> ({unit})</span>}
      </Label>
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

const groupDigits = (digits: string) =>
  digits ? new Intl.NumberFormat("id-ID").format(BigInt(digits)) : "";

function RupiahInput({
  id,
  value,
  onChange,
  onBlur,
  invalid,
}: {
  id: string;
  value: string;
  onChange: (digits: string) => void;
  onBlur?: () => void;
  invalid?: boolean;
}) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted-foreground">
        Rp
      </span>
      <Input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        value={groupDigits(value)}
        onChange={(e) => onChange(priceDigits(e.target.value).slice(0, 16))}
        onBlur={onBlur}
        aria-invalid={invalid || undefined}
        className="h-10 pl-9 tabular-nums"
      />
    </div>
  );
}

function PricePreview({ value, period }: { value: string; period: PricePeriod }) {
  if (!value || value === "0") return null;
  return (
    <p className="text-xs text-muted-foreground">
      Tampil sebagai: {formatPrice(Number(value), period)}
    </p>
  );
}

function SpecFields({ form, typeCode }: { form: FormApi; typeCode: PropertyTypeCode }) {
  const def = PROPERTY_TYPE_REGISTRY[typeCode];
  if (!def) return null;
  const { register } = form;
  const c = def.commonFields;
  const numberProps = { inputMode: "decimal" as const, autoComplete: "off", className: "h-10" };

  return (
    <>
      {(c.landArea || c.buildingArea || c.bedrooms || c.bathrooms || c.certificate) && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {c.landArea && (
            <Field form={form} name="landAreaM2" label="Luas tanah" unit="m²">
              <Input
                id="landAreaM2"
                placeholder="Contoh: 120 atau 120,5"
                {...numberProps}
                {...register("landAreaM2")}
              />
            </Field>
          )}
          {c.buildingArea && (
            <Field form={form} name="buildingAreaM2" label="Luas bangunan" unit="m²">
              <Input id="buildingAreaM2" {...numberProps} {...register("buildingAreaM2")} />
            </Field>
          )}
          {c.bedrooms && (
            <Field form={form} name="bedrooms" label="Kamar tidur">
              <Input id="bedrooms" {...numberProps} inputMode="numeric" {...register("bedrooms")} />
            </Field>
          )}
          {c.bathrooms && (
            <Field form={form} name="bathrooms" label="Kamar mandi">
              <Input
                id="bathrooms"
                {...numberProps}
                inputMode="numeric"
                {...register("bathrooms")}
              />
            </Field>
          )}
          {c.certificate && (
            <Field form={form} name="certificate" label="Sertifikat">
              <select id="certificate" className={selectClass} {...register("certificate")}>
                <option value="">Belum diisi</option>
                {CERTIFICATES.map((cert) => (
                  <option key={cert} value={cert}>
                    {CERTIFICATE_LABELS[cert]}
                  </option>
                ))}
              </select>
            </Field>
          )}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {def.fields.map((field) => (
          <AttributeInput key={field.key} form={form} field={field} />
        ))}
      </div>

      <Field
        form={form}
        name="facilities"
        label="Fasilitas"
        hint="Satu fasilitas per baris, misalnya: Dekat stasiun."
      >
        <Textarea id="facilities" rows={5} {...register("facilities")} />
      </Field>
    </>
  );
}

function AttributeInput({ form, field }: { form: FormApi; field: AttributeField }) {
  const name = `attributes.${field.key}` as const;
  const id = `attributes-${field.key}`;
  const invalid = Boolean(getError(form, name)) || undefined;
  const common = {
    form,
    name,
    label: field.label,
    hint: field.helpText,
    required: field.required,
    unit: "unit" in field ? field.unit : undefined,
  };

  switch (field.kind) {
    case "currency":
      return (
        <Field {...common}>
          <Controller
            control={form.control}
            name={name}
            render={({ field: f }) => (
              <RupiahInput
                id={id}
                value={priceDigits(f.value ?? "")}
                onChange={f.onChange}
                onBlur={f.onBlur}
                invalid={invalid}
              />
            )}
          />
        </Field>
      );
    case "integer":
    case "decimal":
      return (
        <Field {...common}>
          <Input
            id={id}
            inputMode={field.kind === "integer" ? "numeric" : "decimal"}
            autoComplete="off"
            className="h-10"
            aria-invalid={invalid}
            {...form.register(name)}
          />
        </Field>
      );
    case "boolean":
      return (
        <Field {...common}>
          <select id={id} className={selectClass} aria-invalid={invalid} {...form.register(name)}>
            <option value="">Belum diisi</option>
            <option value="true">Ya</option>
            <option value="false">Tidak</option>
          </select>
        </Field>
      );
    case "select":
      return (
        <Field {...common}>
          <select
            id={id}
            className={cn(selectClass)}
            aria-invalid={invalid}
            {...form.register(name)}
          >
            <option value="">{field.required ? "Pilih…" : "Belum diisi"}</option>
            {field.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </Field>
      );
    case "text":
      return (
        <Field {...common}>
          <Input
            id={id}
            maxLength={field.maxLength ?? 200}
            className="h-10"
            aria-invalid={invalid}
            {...form.register(name)}
          />
        </Field>
      );
  }
}
