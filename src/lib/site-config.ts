// Placeholder site settings. From M1 onward these values come from the `site_settings`
// table (PRD 6.2, 16); this file is only the fallback until then.
// Contact details (PRD 16.4): only use values the owner has provided; never invent data.

export const siteConfig = {
  brandName: "Darsatara",
  tagline: "Properti terverifikasi, dibantu tim yang siap mendampingi Anda.",
  /** Agency WhatsApp number, provided by the owner (19 Dec 2026). E.164 without "+". */
  whatsappNumber: "6282143632347",
  /** Phone for "Telepon" buttons; the owner gave one number for WhatsApp and calls. */
  phone: "6282143632347" as string | null,
  /** Unknown yet (PRD 16.4). Null values are hidden in the UI. */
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
