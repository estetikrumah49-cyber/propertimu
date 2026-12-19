import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getSiteSettings } from "@/lib/services/site-settings";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Masuk" };

const NOTICES: Record<string, string> = {
  nonaktif: "Akun Anda tidak aktif atau belum terdaftar sebagai staff. Hubungi admin.",
  keluar: "Anda sudah keluar.",
};

export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-12">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-xl">
            Masuk ke panel <BrandName />
          </CardTitle>
          <CardDescription>Khusus admin dan staff.</CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<Skeleton className="h-56 w-full" />}>
            <LoginFormWithParams searchParams={searchParams} />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}

async function BrandName() {
  return (await getSiteSettings()).brandName;
}

async function LoginFormWithParams({
  searchParams,
}: {
  searchParams: PageProps<"/admin/login">["searchParams"];
}) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;
  const reason = typeof params.alasan === "string" ? params.alasan : undefined;
  return <LoginForm next={next} notice={reason ? NOTICES[reason] : undefined} />;
}
