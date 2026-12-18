/**
 * Builds src/lib/regions/data.json (provinces → cities → districts) for the location tab
 * of the listing form (PRD FR-13). Run only when the official region list changes:
 *
 *   npx tsx scripts/build-regions.ts <wilayah.sql> <wilayah_level_1_2.sql>
 *
 * Source: https://github.com/cahyadsn/wilayah (MIT), Kepmendagri No 300.2.2-2138 Tahun 2025.
 * - db/wilayah.sql: codes and names (we keep levels 1–3; villages are dropped).
 * - db/wilayah_level_1_2.sql: coordinates of each province/city capital, used only to
 *   centre the map when a city is chosen.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const [namesPath, coordsPath] = process.argv.slice(2);
if (!namesPath || !coordsPath) {
  console.error("Usage: tsx scripts/build-regions.ts <wilayah.sql> <wilayah_level_1_2.sql>");
  process.exit(1);
}

const unquote = (s: string) => s.replace(/''/g, "'").replace(/\s+/g, " ").trim();

// Shorter display names for the few regions whose official name is unwieldy.
const PROVINCE_NAMES: Record<string, string> = {
  "Daerah Khusus Ibukota Jakarta": "DKI Jakarta",
  "Daerah Istimewa Yogyakarta": "DI Yogyakarta",
};
const cityName = (name: string) => name.replace(/^(Kota|Kabupaten) Administrasi /, "");
const provinceName = (name: string) => PROVINCE_NAMES[name] ?? name;

const names = new Map<string, string>();
for (const m of readFileSync(namesPath, "utf8").matchAll(
  /\('(\d{2}(?:\.\d{2}){0,2})','((?:[^']|'')*)'\)/g,
)) {
  names.set(m[1]!, unquote(m[2]!));
}

const coords = new Map<string, [number, number]>();
for (const m of readFileSync(coordsPath, "utf8").matchAll(
  /^\('(\d{2}(?:\.\d{2})?)','(?:[^']|'')*','(?:[^']|'')*', *(-?\d+(?:\.\d+)?), *(-?\d+(?:\.\d+)?)/gm,
)) {
  coords.set(m[1]!, [Number(m[2]), Number(m[3])]);
}

const round = (n: number) => Math.round(n * 10_000) / 10_000;
const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, "id");
const codes = [...names.keys()];
const children = (parent: string) =>
  codes.filter(
    (c) => c.startsWith(`${parent}.`) && c.split(".").length === parent.split(".").length + 1,
  );

function at(code: string) {
  const c = coords.get(code);
  if (!c) throw new Error(`No coordinates for ${code} ${names.get(code)}`);
  return { lat: round(c[0]), lng: round(c[1]) };
}

const provinces = codes
  .filter((c) => !c.includes("."))
  .map((p) => ({
    name: provinceName(names.get(p)!),
    ...at(p),
    cities: children(p)
      .map((c) => ({
        name: cityName(names.get(c)!),
        ...at(c),
        districts: children(c)
          .map((d) => names.get(d)!)
          .sort((a, b) => a.localeCompare(b, "id")),
      }))
      .sort(byName),
  }))
  .sort(byName);

const cityCount = provinces.reduce((n, p) => n + p.cities.length, 0);
const districtCount = provinces.reduce(
  (n, p) => n + p.cities.reduce((m, c) => m + c.districts.length, 0),
  0,
);
for (const p of provinces) {
  const dup = p.cities.find((c, i) => p.cities.findIndex((o) => o.name === c.name) !== i);
  if (dup) throw new Error(`Duplicate city name in ${p.name}: ${dup.name}`);
}

const out = resolve(import.meta.dirname, "../src/lib/regions/data.json");
writeFileSync(
  out,
  JSON.stringify({
    source: "cahyadsn/wilayah (MIT), Kepmendagri No 300.2.2-2138 Tahun 2025",
    provinces,
  }),
);
console.log(
  `${provinces.length} provinces, ${cityCount} cities, ${districtCount} districts → ${out}`,
);
