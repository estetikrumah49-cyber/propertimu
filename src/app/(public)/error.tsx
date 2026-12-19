"use client";

import { useEffect } from "react";
import { ErrorContent } from "@/components/content/error-content";
import { Button } from "@/components/ui/button";

// 500 for public pages (PRD FR-08). Header and footer stay; only the page body failed.

export default function PublicError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <ErrorContent
      code="500"
      title="Terjadi kesalahan"
      message="Maaf, halaman ini gagal dimuat. Silakan coba lagi sebentar lagi."
      action={
        <Button type="button" onClick={() => retry()}>
          Coba lagi
        </Button>
      }
    />
  );
}
