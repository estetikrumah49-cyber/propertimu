import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { GoogleAnalytics } from "@/components/layout/google-analytics";

export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:shadow"
      >
        Langsung ke konten
      </a>
      <SiteHeader />
      <main id="konten" className="flex flex-1 flex-col">
        {children}
      </main>
      <SiteFooter />
      <GoogleAnalytics />
    </>
  );
}
