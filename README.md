# Darsatara — Website Agensi Properti

Situs pencarian properti (rumah, kavling, kontrakan, kos, dll.) dengan panel admin untuk agensi.
Spesifikasi lengkap: [`docs/PRD.md`](docs/PRD.md).

## Tech stack

Next.js (App Router) + TypeScript strict, Tailwind CSS + shadcn/ui, Zod, Prisma + PostgreSQL (Supabase),
Supabase Auth & Storage, Leaflet/OpenStreetMap, Vitest + Playwright. Detail: PRD bagian 8.

## Prasyarat

- Node.js 20.9 atau lebih baru (dikembangkan dengan Node 26)
- npm

## Menjalankan secara lokal

```bash
npm install
cp .env.example .env.local   # isi nilainya; jangan commit .env.local
npm run dev                   # http://localhost:3000
```

## Perintah

| Perintah                          | Fungsi                  |
| --------------------------------- | ----------------------- |
| `npm run dev`                     | Server pengembangan     |
| `npm run build`                   | Build produksi          |
| `npm run start`                   | Menjalankan hasil build |
| `npm run lint`                    | ESLint                  |
| `npm run format` / `format:check` | Prettier                |
| `npm run typecheck`               | Pemeriksaan TypeScript  |
| `npm run test`                    | Unit test (Vitest)      |

## Struktur folder

Lihat PRD bagian 8.2. Ringkasnya: `src/app` (rute publik, `admin/`, `api/`), `src/components`,
`src/lib` (registry jenis properti, validator Zod, services, klien Supabase), `prisma/`, `tests/`.

## Progres

Lihat PRD bagian 15 (Progress Tracker).
