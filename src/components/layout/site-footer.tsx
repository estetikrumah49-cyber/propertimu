import Link from "next/link";
import { buildWhatsAppUrl, formatPhoneDisplay } from "@/lib/format";
import { getSiteSettings, logoUrl } from "@/lib/services/site-settings";
import { SOCIAL_KEYS, SOCIAL_LABELS } from "@/lib/site-settings";
import { legalNav, mainNav } from "@/lib/site-config";
import { BrandLogo } from "./brand-logo";
import { Container } from "./container";

export async function SiteFooter() {
  const settings = await getSiteSettings();
  const socials = SOCIAL_KEYS.flatMap((k) => {
    const href = settings.social[k];
    return href ? [{ key: k, label: SOCIAL_LABELS[k], href }] : [];
  });
  const contacts = [
    {
      label: "WhatsApp",
      value: formatPhoneDisplay(settings.whatsappNumber),
      href: buildWhatsAppUrl(settings.whatsappNumber),
    },
    settings.phone && {
      label: "Telepon",
      value: formatPhoneDisplay(settings.phone),
      href: `tel:${settings.phone}`,
    },
    settings.email && {
      label: "Email",
      value: settings.email,
      href: `mailto:${settings.email}`,
    },
  ].filter((c): c is { label: string; value: string; href: string } => Boolean(c));

  return (
    <footer className="mt-auto border-t bg-secondary/60">
      <Container className="grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-3 lg:col-span-2">
          <BrandLogo name={settings.brandName} logoUrl={logoUrl(settings)} />
          <p className="max-w-sm text-sm text-muted-foreground">{settings.heroSubtitle}</p>
          {socials.length > 0 && (
            <ul className="flex flex-wrap gap-x-4 text-sm" aria-label="Media sosial">
              {socials.map((s) => (
                <li key={s.key}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-9 items-center text-muted-foreground hover:text-foreground"
                  >
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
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
            {settings.address && <li className="text-muted-foreground">{settings.address}</li>}
            {settings.officeHours && (
              <li className="text-muted-foreground">{settings.officeHours}</li>
            )}
          </ul>
        </div>
      </Container>

      <div className="border-t">
        <Container className="flex flex-col gap-2 py-5 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {settings.brandName}. Hak cipta dilindungi.</p>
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
