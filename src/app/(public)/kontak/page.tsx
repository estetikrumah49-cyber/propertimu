import type { Metadata } from "next";
import { MailIcon, MapPinIcon, MessageCircleIcon, PhoneIcon, ClockIcon } from "lucide-react";
import { StaticPage } from "@/components/content/static-page";
import { Button } from "@/components/ui/button";
import { buildWhatsAppUrl, formatPhoneDisplay } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";
import { getSiteSettings } from "@/lib/services/site-settings";
import { SOCIAL_KEYS, SOCIAL_LABELS } from "@/lib/site-settings";

// /kontak (PRD FR-07): contact details from Pengaturan (FR-20). Fields that are not set
// are hidden. The map is a link to Google Maps for the address (no office coordinates
// are stored, and an embedded map would slow the page down).

export async function generateMetadata(): Promise<Metadata> {
  const { brandName } = await getSiteSettings();
  return pageMetadata({
    title: "Kontak",
    description: `Hubungi ${brandName} lewat WhatsApp, telepon, atau email untuk bertanya tentang properti atau menitipkan properti Anda.`,
    path: "/kontak",
  });
}

export default async function ContactPage() {
  const s = await getSiteSettings();
  const wa = buildWhatsAppUrl(s.whatsappNumber, `Halo ${s.brandName}, saya ingin bertanya.`);
  const socials = SOCIAL_KEYS.flatMap((k) => (s.social[k] ? [{ k, href: s.social[k]! }] : []));
  const row = "flex items-start gap-3";
  const icon = "mt-0.5 size-5 shrink-0 text-primary";
  return (
    <StaticPage
      title="Hubungi Kami"
      intro="Cara tercepat menghubungi tim kami adalah lewat WhatsApp."
    >
      <Button asChild size="lg">
        <a href={wa} target="_blank" rel="noopener noreferrer">
          <MessageCircleIcon /> Chat WhatsApp
        </a>
      </Button>
      <ul className="space-y-4 [&>li]:ml-0 [&>li]:list-none">
        <li className={row}>
          <MessageCircleIcon className={icon} aria-hidden />
          <span>
            <span className="block text-sm text-muted-foreground">WhatsApp</span>
            <a
              href={wa}
              className="font-medium hover:text-primary"
              target="_blank"
              rel="noopener noreferrer"
            >
              {formatPhoneDisplay(s.whatsappNumber)}
            </a>
          </span>
        </li>
        {s.phone && (
          <li className={row}>
            <PhoneIcon className={icon} aria-hidden />
            <span>
              <span className="block text-sm text-muted-foreground">Telepon</span>
              <a href={`tel:+${s.phone}`} className="font-medium hover:text-primary">
                {formatPhoneDisplay(s.phone)}
              </a>
            </span>
          </li>
        )}
        {s.email && (
          <li className={row}>
            <MailIcon className={icon} aria-hidden />
            <span>
              <span className="block text-sm text-muted-foreground">Email</span>
              <a href={`mailto:${s.email}`} className="font-medium hover:text-primary">
                {s.email}
              </a>
            </span>
          </li>
        )}
        {s.officeHours && (
          <li className={row}>
            <ClockIcon className={icon} aria-hidden />
            <span>
              <span className="block text-sm text-muted-foreground">Jam kerja</span>
              <span className="font-medium">{s.officeHours}</span>
            </span>
          </li>
        )}
        {s.address && (
          <li className={row}>
            <MapPinIcon className={icon} aria-hidden />
            <span>
              <span className="block text-sm text-muted-foreground">Alamat</span>
              <span className="block font-medium whitespace-pre-line">{s.address}</span>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.address)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-primary underline"
              >
                Buka di Google Maps
              </a>
            </span>
          </li>
        )}
      </ul>
      {socials.length > 0 && (
        <>
          <h2>Media sosial</h2>
          <ul className="flex flex-wrap gap-2 [&>li]:ml-0 [&>li]:list-none">
            {socials.map(({ k, href }) => (
              <li key={k}>
                <Button asChild variant="outline">
                  <a href={href} target="_blank" rel="noopener noreferrer">
                    {SOCIAL_LABELS[k]}
                  </a>
                </Button>
              </li>
            ))}
          </ul>
        </>
      )}
    </StaticPage>
  );
}
