"use client";

import type { UseFormReturn } from "react-hook-form";
import { Label } from "@/components/ui/label";
import type { PropertyFormValues } from "@/lib/validators/property-form";

// Shared pieces of the listing form tabs (PRD FR-13).

export type FormApi = UseFormReturn<PropertyFormValues, unknown, PropertyFormValues>;

export const selectClass =
  "h-10 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive";

export function getError(form: FormApi, name: string): string | undefined {
  const parts = name.split(".");
  let node: unknown = form.formState.errors;
  for (const part of parts) {
    if (!node || typeof node !== "object") return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  const message = (node as { message?: unknown } | undefined)?.message;
  return typeof message === "string" ? message : undefined;
}

export function Field({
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
