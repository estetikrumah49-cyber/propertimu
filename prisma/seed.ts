// Seeds 12 dummy listings (PRD M1.4) with generated placeholder photos (no downloaded images).
// Every dummy title starts with "[DUMMY]" so it is easy to find and remove before launch.
// Re-running replaces the previous dummy data.
//   npm run db:seed            -> (re)create dummy data
//   npm run db:seed -- --clean -> only remove dummy data (pre-launch checklist, PRD 14)
// Requires an active admin profile (npm run db:seed-admin) and the buckets (npm run db:setup-storage).
import { config } from "dotenv";
import sharp from "sharp";
import { PrismaPg } from "@prisma/adapter-pg";
import { createClient } from "@supabase/supabase-js";
import { PrismaClient, type Prisma } from "../src/generated/prisma/client";
import { getPropertyTypeDefinition, type PropertyTypeCode } from "../src/lib/property-types";
import { buildPropertySlug, generateShortId } from "../src/lib/slug";
import { PROPERTY_IMAGES_BUCKET, buildObjectPath } from "../src/lib/storage-rules";

config({ path: [".env.local", ".env"], quiet: true });

const DUMMY_PREFIX = "[DUMMY]";
const DUMMY_OWNER_NAME = "[DUMMY] Pemilik Contoh";

type Status = "draft" | "published" | "negotiating" | "sold" | "rented";

type Seed = {
  title: string;
  type: PropertyTypeCode;
  mode: "jual" | "sewa";
  status: Status;
  price: number;
  period: "sekali" | "bulanan" | "tahunan";
  location: {
    province: string;
    city: string;
    district: string;
    area: string;
    lat: number;
    lng: number;
  };
  land?: number;
  building?: number;
  bedrooms?: number;
  bathrooms?: number;
  certificate?: "shm" | "hgb" | "ajb";
  attributes: Record<string, unknown>;
  facilities: string[];
  featured?: boolean;
  verified?: boolean;
  internal?: { minPrice: number; commissionPercent: number };
};

// Names follow the official region list (src/lib/regions), as the listing form does.
const DEPOK = { province: "Jawa Barat", city: "Kota Depok" };
const TANGSEL = { province: "Banten", city: "Kota Tangerang Selatan" };
const BOGOR = { province: "Jawa Barat", city: "Kota Bogor" };
const JAKSEL = { province: "DKI Jakarta", city: "Jakarta Selatan" };

const SEEDS: Seed[] = [
  {
    title: "Rumah 2 Lantai Dekat Stasiun Depok Baru",
    type: "rumah",
    mode: "jual",
    status: "published",
    price: 1_250_000_000,
    period: "sekali",
    location: {
      ...DEPOK,
      district: "Pancoran Mas",
      area: "Jl. Nusantara, Pancoran Mas",
      lat: -6.3911,
      lng: 106.8186,
    },
    land: 120,
    building: 150,
    bedrooms: 4,
    bathrooms: 3,
    certificate: "shm",
    attributes: {
      carports: 1,
      electricity_watt: 2200,
      water_source: "pdam",
      orientation: "utara",
      furnished: "semi",
      condition: "bekas",
      year_built: 2015,
      kpr_available: true,
    },
    facilities: ["Dekat stasiun", "Dapur", "Taman kecil"],
    featured: true,
    verified: true,
    internal: { minPrice: 1_150_000_000, commissionPercent: 2.5 },
  },
  {
    title: "Rumah Minimalis Siap Huni di Cluster Serpong",
    type: "rumah",
    mode: "jual",
    status: "published",
    price: 875_000_000,
    period: "sekali",
    location: {
      ...TANGSEL,
      district: "Serpong",
      area: "Rawa Buntu, Serpong",
      lat: -6.3205,
      lng: 106.6731,
    },
    land: 90,
    building: 70,
    bedrooms: 2,
    bathrooms: 1,
    certificate: "shm",
    attributes: {
      carports: 1,
      electricity_watt: 1300,
      water_source: "pdam",
      furnished: "tidak",
      condition: "baru",
      year_built: 2024,
      kpr_available: true,
    },
    facilities: ["One gate system", "Keamanan 24 jam"],
    verified: true,
  },
  {
    title: "Rumah Hook Luas Dekat Tol Cimanggis",
    type: "rumah",
    mode: "jual",
    status: "negotiating",
    price: 2_100_000_000,
    period: "sekali",
    location: {
      ...DEPOK,
      district: "Cimanggis",
      area: "Tugu, Cimanggis",
      lat: -6.3699,
      lng: 106.8648,
    },
    land: 240,
    building: 200,
    bedrooms: 5,
    bathrooms: 4,
    certificate: "shm",
    attributes: {
      carports: 2,
      electricity_watt: 3500,
      water_source: "keduanya",
      orientation: "timur",
      furnished: "full",
      condition: "bekas",
      year_built: 2010,
      kpr_available: false,
    },
    facilities: ["Posisi hook", "Taman", "Gudang"],
  },
  {
    title: "Rumah Disewakan Dekat Kampus UI",
    type: "rumah",
    mode: "sewa",
    status: "published",
    price: 45_000_000,
    period: "tahunan",
    location: { ...DEPOK, district: "Beji", area: "Kukusan, Beji", lat: -6.3645, lng: 106.8197 },
    land: 100,
    building: 80,
    bedrooms: 3,
    bathrooms: 2,
    attributes: { carports: 1, electricity_watt: 2200, water_source: "sumur", furnished: "semi" },
    facilities: ["Dekat kampus", "Akses angkot"],
    featured: true,
    verified: true,
  },
  {
    title: "Kavling Siap Bangun di Bogor Tengah",
    type: "kavling",
    mode: "jual",
    status: "published",
    price: 600_000_000,
    period: "sekali",
    location: {
      ...BOGOR,
      district: "Bogor Tengah",
      area: "Sempur, Bogor Tengah",
      lat: -6.5888,
      lng: 106.7996,
    },
    land: 200,
    certificate: "shm",
    attributes: {
      land_shape: "Persegi panjang",
      road_width_m: 6,
      frontage_m: 10,
      soil_status: "matang",
      contour: "Datar",
      zoning: "Perumahan",
      has_siteplan: true,
    },
    facilities: ["Akses mobil", "Lingkungan tenang"],
    verified: true,
    internal: { minPrice: 560_000_000, commissionPercent: 3 },
  },
  {
    title: "Tanah Kavling Pinggir Jalan Raya Pamulang",
    type: "kavling",
    mode: "jual",
    status: "published",
    price: 1_800_000_000,
    period: "sekali",
    location: {
      ...TANGSEL,
      district: "Pamulang",
      area: "Pamulang Barat",
      lat: -6.3428,
      lng: 106.7386,
    },
    land: 450,
    certificate: "hgb",
    attributes: {
      land_shape: "Persegi",
      road_width_m: 10,
      frontage_m: 20,
      soil_status: "matang",
      contour: "Datar",
      zoning: "Komersial",
    },
    facilities: ["Pinggir jalan raya", "Cocok untuk usaha"],
  },
  {
    title: "Kavling Murah Dekat Gerbang Tol Sawangan",
    type: "kavling",
    mode: "jual",
    status: "sold",
    price: 350_000_000,
    period: "sekali",
    location: {
      ...DEPOK,
      district: "Sawangan",
      area: "Bedahan, Sawangan",
      lat: -6.4192,
      lng: 106.7553,
    },
    land: 120,
    certificate: "ajb",
    attributes: { soil_status: "belum", contour: "Sedikit miring", has_siteplan: false },
    facilities: ["Dekat tol"],
  },
  {
    title: "Kontrakan 2 Kamar Dekat Pasar Sukmajaya",
    type: "kontrakan",
    mode: "sewa",
    status: "published",
    price: 1_800_000,
    period: "bulanan",
    location: {
      ...DEPOK,
      district: "Sukmajaya",
      area: "Mekarjaya, Sukmajaya",
      lat: -6.3902,
      lng: 106.8332,
    },
    building: 36,
    bedrooms: 2,
    bathrooms: 1,
    attributes: {
      deposit: 1_800_000,
      min_rental_months: 6,
      occupant_rule: "keluarga",
      pets_allowed: false,
      electricity_watt: 900,
      water_source: "pdam",
      payment_term: "bulanan",
    },
    facilities: ["Dekat pasar", "Parkir motor"],
    verified: true,
  },
  {
    title: "Kontrakan Petak Bersih untuk Karyawan",
    type: "kontrakan",
    mode: "sewa",
    status: "draft",
    price: 1_200_000,
    period: "bulanan",
    location: {
      ...JAKSEL,
      district: "Jagakarsa",
      area: "Lenteng Agung, Jagakarsa",
      lat: -6.3317,
      lng: 106.8355,
    },
    building: 24,
    bedrooms: 1,
    bathrooms: 1,
    attributes: {
      deposit: 1_200_000,
      min_rental_months: 3,
      occupant_rule: "karyawan",
      pets_allowed: false,
      payment_term: "bulanan",
    },
    facilities: ["Dekat stasiun Lenteng Agung"],
  },
  {
    title: "Kos Putri AC Kamar Mandi Dalam Margonda",
    type: "kos",
    mode: "sewa",
    status: "published",
    price: 2_500_000,
    period: "bulanan",
    location: { ...DEPOK, district: "Beji", area: "Margonda, Beji", lat: -6.3687, lng: 106.8316 },
    attributes: {
      gender: "putri",
      bathroom: "dalam",
      ac: true,
      wifi: true,
      electricity_included: true,
      water_included: true,
      curfew: "22.00",
      total_rooms: 20,
      available_rooms: 3,
      room_size_m2: 12,
      deposit: 500_000,
      parking: "motor",
      min_stay_months: 3,
    },
    facilities: ["Dapur bersama", "Laundry", "CCTV"],
    featured: true,
    verified: true,
  },
  {
    title: "Kos Putra Murah Dekat Kampus Gunadarma",
    type: "kos",
    mode: "sewa",
    status: "published",
    price: 850_000,
    period: "bulanan",
    location: {
      ...DEPOK,
      district: "Beji",
      area: "Kemiri Muka, Beji",
      lat: -6.3554,
      lng: 106.8418,
    },
    attributes: {
      gender: "putra",
      bathroom: "luar",
      ac: false,
      wifi: true,
      electricity_included: false,
      water_included: true,
      total_rooms: 15,
      available_rooms: 5,
      room_size_m2: 9,
      parking: "motor",
      min_stay_months: 1,
    },
    facilities: ["Dapur bersama"],
  },
  {
    title: "Kos Campur Eksklusif Bintaro",
    type: "kos",
    mode: "sewa",
    status: "published",
    price: 3_200_000,
    period: "bulanan",
    location: {
      ...TANGSEL,
      district: "Pondok Aren",
      area: "Bintaro Sektor 3A, Pondok Aren",
      lat: -6.2724,
      lng: 106.7264,
    },
    attributes: {
      gender: "campur",
      bathroom: "dalam",
      ac: true,
      wifi: true,
      electricity_included: false,
      water_included: true,
      total_rooms: 12,
      available_rooms: 1,
      room_size_m2: 16,
      deposit: 1_000_000,
      parking: "motor_mobil",
      min_stay_months: 6,
    },
    facilities: ["Kasur & lemari", "Housekeeping", "Rooftop"],
    verified: true,
  },
];

const PALETTES = [
  ["#1f5c46", "#7fb89d"],
  ["#2b4c6f", "#8fb3d9"],
  ["#6b4a2b", "#d9b48f"],
];

/** Abstract placeholder "photo", clearly labeled; generated locally, no copyright. */
async function placeholderImage(label: string, index: number): Promise<Uint8Array> {
  const [from, to] = PALETTES[index % PALETTES.length]!;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs>
    <rect width="1200" height="800" fill="url(#g)"/>
    <path d="M420 470 L600 330 L780 470 L780 620 L420 620 Z" fill="none" stroke="white" stroke-opacity="0.55" stroke-width="14" stroke-linejoin="round"/>
    <rect x="565" y="520" width="70" height="100" fill="white" fill-opacity="0.4"/>
    <text x="600" y="700" font-family="Arial, sans-serif" font-size="40" fill="white" fill-opacity="0.9" text-anchor="middle">Foto contoh · ${label}</text>
  </svg>`;
  return new Uint8Array(await sharp(Buffer.from(svg)).webp({ quality: 80 }).toBuffer());
}

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set in .env.local`);
  return value;
}

async function main() {
  const cleanOnly = process.argv.includes("--clean");
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: env("DATABASE_URL") }),
  });
  const supabase = createClient(env("NEXT_PUBLIC_SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false },
  });

  try {
    // 1. Remove previous dummy data (DB rows cascade to images/internal; storage objects explicitly).
    const old = await prisma.property.findMany({
      where: { title: { startsWith: DUMMY_PREFIX } },
      select: { id: true, images: { select: { storagePath: true } } },
    });
    const oldPaths = old.flatMap((p) => p.images.map((i) => i.storagePath));
    if (oldPaths.length > 0) {
      const { error } = await supabase.storage.from(PROPERTY_IMAGES_BUCKET).remove(oldPaths);
      if (error) throw error;
    }
    await prisma.property.updateMany({
      where: { id: { in: old.map((p) => p.id) } },
      data: { coverImageId: null },
    });
    await prisma.property.deleteMany({ where: { id: { in: old.map((p) => p.id) } } });
    await prisma.owner.deleteMany({ where: { fullName: DUMMY_OWNER_NAME } });
    console.log(`Removed ${old.length} dummy listings and ${oldPaths.length} photos.`);
    if (cleanOnly) return;

    // 2. Create fresh dummy data.
    const admin = await prisma.profile.findFirst({
      where: { role: "admin", isActive: true },
      orderBy: { createdAt: "asc" },
      select: { id: true },
    });
    if (!admin) throw new Error("No active admin found. Run `npm run db:seed-admin` first.");

    const owner = await prisma.owner.create({
      data: {
        fullName: DUMMY_OWNER_NAME,
        phone: "6281200000000",
        notes: "Data contoh, hapus sebelum rilis.",
      },
    });

    for (const [n, s] of SEEDS.entries()) {
      const def = getPropertyTypeDefinition(s.type);
      const attributes = def.attributesSchema.parse(s.attributes);
      if (!(s.mode in def.modes)) throw new Error(`${s.type} does not allow mode ${s.mode}`);

      const title = `${DUMMY_PREFIX} ${s.title}`;
      const shortId = generateShortId();
      const publishedAt =
        s.status === "draft" ? null : new Date(Date.now() - (SEEDS.length - n) * 86_400_000);

      const property = await prisma.property.create({
        data: {
          shortId,
          slug: buildPropertySlug(s.title, shortId),
          title,
          description: `${s.title}. Ini adalah listing contoh untuk pengembangan dan akan dihapus sebelum situs dirilis.\n\nLokasi di ${s.location.area}, ${s.location.city}.`,
          listingMode: s.mode,
          type: s.type,
          status: s.status,
          price: BigInt(s.price),
          pricePeriod: s.period,
          priceNegotiable: s.mode === "jual",
          province: s.location.province,
          city: s.location.city,
          district: s.location.district,
          addressPublic: s.location.area,
          latitude: s.location.lat,
          longitude: s.location.lng,
          landAreaM2: s.land,
          buildingAreaM2: s.building,
          bedrooms: s.bedrooms,
          bathrooms: s.bathrooms,
          certificate: s.certificate,
          attributes: attributes as Prisma.InputJsonObject,
          facilities: s.facilities,
          isFeatured: s.featured ?? false,
          isVerified: s.verified ?? false,
          verifiedAt: s.verified ? new Date() : null,
          ownerId: s.internal ? owner.id : null,
          assignedToId: admin.id,
          createdById: admin.id,
          publishedAt,
          viewCount: (n * 37) % 200,
          waClickCount: (n * 7) % 25,
          internal: s.internal
            ? {
                create: {
                  minPrice: BigInt(s.internal.minPrice),
                  commissionPercent: s.internal.commissionPercent,
                  agreementType: "non_eksklusif",
                  internalNotes: "Catatan internal contoh.",
                },
              }
            : undefined,
        },
        select: { id: true },
      });

      const imageIds: string[] = [];
      for (let i = 0; i < 3; i++) {
        const bytes = await placeholderImage(def.label, n + i);
        const path = buildObjectPath(property.id, "image/webp");
        const { error } = await supabase.storage
          .from(PROPERTY_IMAGES_BUCKET)
          .upload(path, bytes, { contentType: "image/webp", cacheControl: "31536000" });
        if (error) throw error;
        const image = await prisma.propertyImage.create({
          data: {
            propertyId: property.id,
            storagePath: path,
            altText: `Foto contoh ${i + 1} untuk ${s.title}`,
            sortOrder: i,
            width: 1200,
            height: 800,
          },
          select: { id: true },
        });
        imageIds.push(image.id);
      }
      await prisma.property.update({
        where: { id: property.id },
        data: { coverImageId: imageIds[0] },
      });
      console.log(`✓ ${s.status.padEnd(11)} ${s.type.padEnd(9)} ${title}`);
    }
    console.log(`Created ${SEEDS.length} dummy listings.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
