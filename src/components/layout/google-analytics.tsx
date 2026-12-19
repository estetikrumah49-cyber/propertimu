import Script from "next/script";
import { getSiteSettings } from "@/lib/services/site-settings";

// Google Analytics 4 on public pages only (PRD FR-20, optional): rendered when an ID is
// set in Pengaturan. The ID is validated (G-XXXX) before it is saved, so it is safe to
// place in the inline script.

export async function GoogleAnalytics() {
  const { gaId } = await getSiteSettings();
  if (!gaId) return null;
  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
        strategy="afterInteractive"
      />
      <Script id="ga4" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}');`}
      </Script>
    </>
  );
}
