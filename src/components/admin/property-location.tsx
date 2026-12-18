"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useWatch } from "react-hook-form";
import { Loader2Icon, MapPinOffIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Field, getError, selectClass, type FormApi } from "@/components/admin/form-field";
import type { MapView } from "@/components/admin/location-map";
import type { ProvinceOption } from "@/lib/regions";
import {
  INDONESIA_BOUNDS,
  parseCoordinate,
  splitCoordinatePair,
} from "@/lib/validators/property-form";

// Tab "Lokasi" of the listing form (PRD FR-13): province → city → district from the
// official list, a public area text, and a pin on the map for the coordinates.

const LocationMap = dynamic(() => import("@/components/admin/location-map"), {
  ssr: false,
  loading: () => <Skeleton className="h-72 w-full rounded-lg sm:h-96" />,
});

const INDONESIA_VIEW: MapView = { lat: -2.5, lng: 118, zoom: 4 };

type Districts = { key: string; list: string[] | null; error: boolean };

const dirty = { shouldDirty: true, shouldValidate: true } as const;
const asCoordinate = (n: number) => String(Math.round(n * 1_000_000) / 1_000_000);

function toPin(latRaw: string, lngRaw: string): { lat: number; lng: number } | null {
  const lat = parseCoordinate(latRaw);
  const lng = parseCoordinate(lngRaw);
  const b = INDONESIA_BOUNDS;
  if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
  if (lat < b.minLat || lat > b.maxLat || lng < b.minLng || lng > b.maxLng) return null;
  return { lat, lng };
}

export function PropertyLocation({
  form,
  provinces,
  active,
}: {
  form: FormApi;
  provinces: ProvinceOption[];
  /** Whether the tab is showing; the map (and Leaflet) loads on the first visit. */
  active: boolean;
}) {
  const { register, setValue, control } = form;
  const [visited, setVisited] = useState(active);
  if (active && !visited) setVisited(true);
  const [province, city, district, latitude, longitude, showExact] = useWatch({
    control,
    name: ["province", "city", "district", "latitude", "longitude", "showExactLocation"],
  }) as [string, string, string, string, string, boolean];

  const provinceOption = provinces.find((p) => p.name === province);
  const cityOption = provinceOption?.cities.find((c) => c.name === city);
  const districts = useDistricts(provinceOption ? province : "", cityOption ? city : "");

  const pin = toPin(latitude, longitude);
  const fallback: MapView = cityOption
    ? { lat: cityOption.lat, lng: cityOption.lng, zoom: 12 }
    : provinceOption
      ? { lat: provinceOption.lat, lng: provinceOption.lng, zoom: 8 }
      : INDONESIA_VIEW;

  function onPick(lat: number, lng: number) {
    setValue("latitude", asCoordinate(lat), dirty);
    setValue("longitude", asCoordinate(lng), dirty);
  }

  // "-6.39, 106.82" pasted into either box fills both (the format Google Maps copies).
  function onCoordinatePaste(e: React.ClipboardEvent<HTMLInputElement>) {
    const pair = splitCoordinatePair(e.clipboardData.getData("text"));
    if (!pair) return;
    e.preventDefault();
    setValue("latitude", pair[0], dirty);
    setValue("longitude", pair[1], dirty);
  }

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field form={form} name="province" label="Provinsi">
          <select
            id="province"
            className={selectClass}
            {...register("province", {
              onChange: () => {
                setValue("city", "", dirty);
                setValue("district", "", dirty);
              },
            })}
          >
            <option value="">Pilih provinsi…</option>
            {!provinceOption && province && <option value={province}>{province} (lama)</option>}
            {provinces.map((p) => (
              <option key={p.name} value={p.name}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>
        <Field form={form} name="city" label="Kota/kabupaten" hint="Wajib sebelum dipublikasikan.">
          <select
            id="city"
            className={selectClass}
            disabled={!province}
            {...register("city", { onChange: () => setValue("district", "", dirty) })}
          >
            <option value="">{province ? "Pilih kota/kabupaten…" : "Pilih provinsi dulu"}</option>
            {!cityOption && city && <option value={city}>{city} (lama)</option>}
            {provinceOption?.cities.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field form={form} name="district" label="Kecamatan">
          <div className="relative">
            <select
              id="district"
              className={selectClass}
              disabled={!city || districts.loading}
              aria-busy={districts.loading || undefined}
              {...register("district")}
            >
              <option value="">{city ? "Pilih kecamatan…" : "Pilih kota/kabupaten dulu"}</option>
              {district && !districts.list?.includes(district) && (
                <option value={district}>
                  {district}
                  {districts.list ? " (lama)" : ""}
                </option>
              )}
              {districts.list?.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            {districts.loading && (
              <Loader2Icon className="absolute top-1/2 right-8 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
            )}
          </div>
          {districts.error && (
            <p className="text-xs text-destructive">
              Daftar kecamatan gagal dimuat. Pilih ulang kota/kabupaten untuk mencoba lagi.
            </p>
          )}
        </Field>
      </div>

      <Field
        form={form}
        name="addressPublic"
        label="Alamat area (tampil di publik)"
        hint="Nama jalan atau kawasan saja, misalnya: Jl. Margonda, Beji. Jangan tulis nomor rumah."
      >
        <Input id="addressPublic" maxLength={200} className="h-10" {...register("addressPublic")} />
      </Field>

      <div className="space-y-2">
        <div>
          <p className="text-sm font-medium">Titik lokasi di peta</p>
          <p className="text-xs text-muted-foreground">
            Klik peta untuk menaruh pin, lalu geser pin ke lokasi yang tepat. Koordinat wajib
            sebelum dipublikasikan.
          </p>
        </div>
        {visited ? (
          <LocationMap pin={pin} fallback={fallback} showExact={showExact} onPick={onPick} />
        ) : (
          <Skeleton className="h-72 w-full rounded-lg sm:h-96" />
        )}
        {pin && cityOption && distanceKm(pin, cityOption) > 80 && (
          <p role="status" className="text-xs text-amber-700 dark:text-amber-400">
            Pin berada jauh dari {cityOption.name}. Pastikan lokasinya benar.
          </p>
        )}
      </div>

      <div className="grid items-start gap-4 sm:grid-cols-[1fr_1fr_auto]">
        <Field form={form} name="latitude" label="Lintang (latitude)">
          <Input
            id="latitude"
            inputMode="decimal"
            autoComplete="off"
            placeholder="-6.391100"
            className="h-10 tabular-nums"
            aria-invalid={Boolean(getError(form, "latitude")) || undefined}
            onPaste={onCoordinatePaste}
            {...register("latitude")}
          />
        </Field>
        <Field form={form} name="longitude" label="Bujur (longitude)">
          <Input
            id="longitude"
            inputMode="decimal"
            autoComplete="off"
            placeholder="106.819700"
            className="h-10 tabular-nums"
            aria-invalid={Boolean(getError(form, "longitude")) || undefined}
            onPaste={onCoordinatePaste}
            {...register("longitude")}
          />
        </Field>
        <Button
          type="button"
          variant="outline"
          className="sm:mt-6"
          disabled={!latitude && !longitude}
          onClick={() => {
            setValue("latitude", "", dirty);
            setValue("longitude", "", dirty);
          }}
        >
          <MapPinOffIcon /> Hapus pin
        </Button>
      </div>
      <p className="-mt-2 text-xs text-muted-foreground">
        Bisa juga menempelkan koordinat dari Google Maps, misalnya “-6.3911, 106.8197”.
      </p>

      <label className="flex min-h-11 items-start gap-3 text-sm">
        <input
          type="checkbox"
          className="mt-0.5 size-5 shrink-0 accent-primary"
          {...register("showExactLocation")}
        />
        <span>
          Tampilkan titik lokasi persis di halaman publik
          <span className="block text-xs text-muted-foreground">
            Jika tidak dicentang, pengunjung hanya melihat lingkaran area ±500 m (seperti di peta di
            atas).
          </span>
        </span>
      </label>
    </>
  );
}

/** Loads the districts of one city from the server, remembering earlier answers. */
const districtCache = new Map<string, string[]>();

function useDistricts(province: string, city: string) {
  const key = province && city ? `${province}\u0000${city}` : "";
  const [result, setResult] = useState<Districts>({ key: "", list: null, error: false });

  useEffect(() => {
    if (!key || districtCache.has(key)) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ provinsi: province, kota: city });
    fetch(`/api/admin/wilayah?${params}`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        const body = (await res.json()) as { districts: string[] };
        districtCache.set(key, body.districts);
        setResult({ key, list: body.districts, error: false });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ key, list: null, error: true });
      });
    return () => controller.abort();
  }, [key, province, city]);

  const cached = key ? districtCache.get(key) : undefined;
  if (!key) return { list: null, loading: false, error: false };
  if (cached) return { list: cached, loading: false, error: false };
  const current = result.key === key;
  return { list: null, loading: !current, error: current && result.error };
}

/** Great-circle distance, good enough to flag a pin dropped in the wrong city. */
function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 12_742 * Math.asin(Math.sqrt(h));
}
