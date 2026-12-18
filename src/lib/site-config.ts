// Placeholder site settings. From M1 onward these values come from the `site_settings`
// table (PRD 6.2, 16); this file is only the fallback until then.
// Contact details are NOT known yet (PRD 16.4): keep placeholders, never invent real data.

export const siteConfig = {
  brandName: "Darsatara",
  tagline: "Properti terverifikasi, dibantu tim yang siap mendampingi Anda.",
  /** Placeholder number from PRD 0.1, replace once the owner provides the real one. */
  whatsappNumber: "6281234567890",
  /** Unknown yet (PRD 16.4). Null values are hidden in the UI. */
  phone: null as string | null,
  email: null as string | null,
  address: null as string | null,
  officeHours: null as string | null,
} as const;

export type NavItem = { href: string; label: string };

export const mainNav: NavItem[] = [
  { href: "/dijual", label: "Dijual" },
  { href: "/disewa", label: "Disewa" },
  { href: "/titip-properti", label: "Titip Properti" },
  { href: "/tentang", label: "Tentang" },
  { href: "/kontak", label: "Kontak" },
];

export const legalNav: NavItem[] = [
  { href: "/kebijakan-privasi", label: "Kebijakan Privasi" },
  { href: "/syarat-ketentuan", label: "Syarat & Ketentuan" },
];
