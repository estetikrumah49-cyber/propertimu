import Link from "next/link";
import { buildWhatsAppUrl } from "@/lib/format";
import { legalNav, mainNav, siteConfig } from "@/lib/site-config";
import { BrandLogo } from "./brand-logo";
import { Container } from "./container";

export function SiteFooter() {
  const contacts = [
    {
      label: "WhatsApp",
      value: `+${siteConfig.whatsappNumber}`,
      href: buildWhatsAppUrl(siteConfig.whatsappNumber),
    },
    siteConfig.phone && {
      label: "Telepon",
      value: siteConfig.phone,
      href: `tel:${siteConfig.phone}`,
    },
    siteConfig.email && {
      label: "Email",
      value: siteConfig.email,
      href: `mailto:${siteConfig.email}`,
    },
  ].filter((c): c is { label: string; value: string; href: string } => Boolean(c));

  return (
    <footer className="mt-auto border-t bg-secondary/60">
      <Container className="grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-3 lg:col-span-2">
          <BrandLogo />
          <p className="max-w-sm text-sm text-muted-foreground">{siteConfig.tagline}</p>
        </div>

        <nav aria-label="Navigasi footer" className="space-y-3">
          <h2 className="text-sm font-semibold">Jelajahi</h2>
          <ul className="space-y-1">
            {mainNav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="inline-flex min-h-9 items-center text-sm text-muted-foreground hover:text-foreground"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold">Hubungi Kami</h2>
          <ul className="space-y-1 text-sm">
            {contacts.map((c) => (
              <li key={c.label}>
                <a
                  href={c.href}
                  className="inline-flex min-h-9 items-center text-muted-foreground hover:text-foreground"
                  {...(c.href.startsWith("https") && {
                    target: "_blank",
                    rel: "noopener noreferrer",
                  })}
                >
                  {c.label}: {c.value}
                </a>
              </li>
            ))}
            {siteConfig.address && <li className="text-muted-foreground">{siteConfig.address}</li>}
            {siteConfig.officeHours && (
              <li className="text-muted-foreground">{siteConfig.officeHours}</li>
            )}
          </ul>
        </div>
      </Container>

      <div className="border-t">
        <Container className="flex flex-col gap-2 py-5 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {siteConfig.brandName}. Hak cipta dilindungi.</p>
          <ul className="flex flex-wrap gap-x-4">
            {legalNav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="inline-flex min-h-9 items-center hover:text-foreground"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </div>
    </footer>
  );
}
