import type { Metadata } from "next";
import { Suspense } from "react";
import { LogoUpload } from "@/components/admin/logo-upload";
import { SettingsForm } from "@/components/admin/settings-form";
import { Skeleton } from "@/components/ui/skeleton";
import { requireRole } from "@/lib/auth";
import { getEnabledPropertyTypes } from "@/lib/env";
import { PROPERTY_TYPE_REGISTRY } from "@/lib/property-types";
import { getSiteSettingsFresh, logoUrl } from "@/lib/services/site-settings";
import { CONFIGURABLE_TYPES, settingsFormValues } from "@/lib/site-settings";

// Site settings (PRD FR-20), admin only.

export const metadata: Metadata = { title: "Pengaturan" };

export default function SettingsPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Pengaturan situs</h1>
        <p className="text-sm text-muted-foreground">
          Khusus admin. Perubahan langsung berlaku di situs.
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-[40rem] w-full max-w-3xl" />}>
        <Settings />
      </Suspense>
    </div>
  );
}

async function Settings() {
  await requireRole("admin");
  const settings = await getSiteSettingsFresh();
  const typeOptions = CONFIGURABLE_TYPES.map((code) => ({
    code,
    label: PROPERTY_TYPE_REGISTRY[code]?.label ?? code,
  }));
  return (
    <div className="space-y-6">
      <LogoUpload logoUrl={logoUrl(settings)} brandName={settings.brandName} />
      <SettingsForm
        initial={settingsFormValues(settings, getEnabledPropertyTypes())}
        typeOptions={typeOptions}
      />
    </div>
  );
}
