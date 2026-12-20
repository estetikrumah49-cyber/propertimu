import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { getSiteSettings } from "@/lib/services/site-settings";
import { googleSiteVerification, siteOrigin } from "@/lib/seo";
import "./globals.css";

// Plus Jakarta Sans: readable sans with good Latin coverage, base size 16px (PRD 11).
const fontSans = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

// Brand name comes from site_settings (PRD 16.1, FR-20).
export async function generateMetadata(): Promise<Metadata> {
  const { brandName } = await getSiteSettings();
  const google = googleSiteVerification(process.env.GOOGLE_SITE_VERIFICATION);
  return {
    metadataBase: new URL(siteOrigin()),
    // Google Search Console "HTML tag" ownership check (PRD M6.4).
    ...(google && { verification: { google } }),
    applicationName: brandName,
    openGraph: { siteName: brandName, locale: "id_ID", type: "website" },
    title: { default: brandName, template: `%s | ${brandName}` },
    description: "Cari rumah, kavling, kontrakan, dan kos yang sudah dicek tim kami.",
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${fontSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
