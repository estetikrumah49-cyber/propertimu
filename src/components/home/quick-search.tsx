"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SearchIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { ListingMode } from "@/lib/property-types";
import { MODE_SEGMENTS, listingPath } from "@/lib/public-urls";

// Hero quick search (PRD FR-01): mode, type, city, "Cari". Navigates to the listing URL
// pattern of PRD 10.1. Without JavaScript the form still submits to /dijual or /disewa.

export type QuickSearchType = { code: string; label: string; modes: ListingMode[] };
export type QuickSearchCity = { slug: string; name: string };

const selectClass =
  "h-11 w-full rounded-lg border border-input bg-background px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 sm:text-sm";

export function QuickSearch({
  types,
  cities,
}: {
  types: QuickSearchType[];
  cities: QuickSearchCity[];
}) {
  const router = useRouter();
  const [mode, setMode] = useState<ListingMode>("jual");
  const [type, setType] = useState("");
  const [city, setCity] = useState("");
  const typeOptions = types.filter((t) => t.modes.includes(mode));

  function onModeChange(next: ListingMode) {
    setMode(next);
    if (type && !types.find((t) => t.code === type)?.modes.includes(next)) setType("");
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (type) router.push(listingPath(mode, type, city || undefined));
    else router.push(city ? `${listingPath(mode)}?kota=${city}` : listingPath(mode));
  }

  return (
    <form
      action={`/${MODE_SEGMENTS[mode]}`}
      method="get"
      onSubmit={onSubmit}
      className="space-y-4 rounded-2xl bg-background p-4 text-foreground shadow-lg sm:p-5"
    >
      <fieldset>
        <legend className="sr-only">Saya ingin</legend>
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
          {(["jual", "sewa"] as const).map((m) => (
            <label
              key={m}
              className={cn(
                "flex min-h-11 cursor-pointer items-center justify-center rounded-md text-sm font-medium transition-colors has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50",
                mode === m ? "bg-background shadow-sm" : "text-muted-foreground",
              )}
            >
              <input
                type="radio"
                name="mode"
                value={m}
                checked={mode === m}
                onChange={() => onModeChange(m)}
                className="sr-only"
              />
              {m === "jual" ? "Beli" : "Sewa"}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <div className="space-y-1.5">
          <Label htmlFor="qs-type">Jenis properti</Label>
          <select
            id="qs-type"
            name="jenis"
            value={type}
            onChange={(e) => setType(e.target.value)}
            className={selectClass}
          >
            <option value="">Semua jenis</option>
            {typeOptions.map((t) => (
              <option key={t.code} value={t.code}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="qs-city">Kota/kabupaten</Label>
          <select
            id="qs-city"
            name="kota"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className={selectClass}
          >
            <option value="">Semua lokasi</option>
            {cities.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" size="lg" className="h-11 w-full sm:w-auto sm:px-6">
          <SearchIcon /> Cari
        </Button>
      </div>
    </form>
  );
}
