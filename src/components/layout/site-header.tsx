import Link from "next/link";
import { MessageCircleIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildWhatsAppUrl } from "@/lib/format";
import { getSiteSettings, logoUrl } from "@/lib/services/site-settings";
import { mainNav } from "@/lib/site-config";
import { BrandLogo } from "./brand-logo";
import { Container } from "./container";
import { MobileNav } from "./mobile-nav";

export async function SiteHeader() {
  const settings = await getSiteSettings();
  const whatsappUrl = buildWhatsAppUrl(settings.whatsappNumber);

  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <Container className="flex h-16 items-center justify-between gap-4">
        <BrandLogo name={settings.brandName} logoUrl={logoUrl(settings)} />
        <nav aria-label="Navigasi utama" className="hidden items-center gap-1 md:flex">
          {mainNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-md px-3 py-2 text-sm font-medium text-foreground/80 transition-colors hover:bg-muted hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Button asChild className="hidden md:inline-flex">
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
              <MessageCircleIcon />
              Hubungi via WhatsApp
            </a>
          </Button>
          <MobileNav items={mainNav} brandName={settings.brandName} whatsappUrl={whatsappUrl} />
        </div>
      </Container>
    </header>
  );
}
