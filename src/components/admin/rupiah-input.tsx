"use client";

import { Input } from "@/components/ui/input";
import { priceDigits } from "@/lib/validators/property-form";

// Rupiah amount input that groups thousands while typing ("1.250.000.000", PRD FR-13).
// The value is the plain digit string.

const groupDigits = (digits: string) =>
  digits ? new Intl.NumberFormat("id-ID").format(BigInt(digits)) : "";

export function RupiahInput({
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
