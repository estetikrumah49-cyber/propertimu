import Link from "next/link";
import { SearchIcon } from "lucide-react";
import { Container } from "@/components/layout/container";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// Shared body of the 404 and 500 pages (PRD FR-08): what happened, a search box (plain
// GET form, works without JavaScript) and links back into the site.

export function ErrorContent({
  code,
  title,
  message,
  action,
}: {
  code: string;
  title: string;
  message: string;
  action?: React.ReactNode;
}) {
  return (
    <Container className="flex flex-1 flex-col items-center justify-center py-16 text-center">
      <p className="text-sm font-semibold tracking-widest text-primary">{code}</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
      <p className="mt-3 max-w-md text-muted-foreground">{message}</p>
      <form action="/dijual" method="get" role="search" className="mt-6 flex w-full max-w-md gap-2">
        <label htmlFor="cari-error" className="sr-only">
          Cari properti
        </label>
        <Input
          id="cari-error"
          name="q"
          placeholder="Cari judul, kota, atau kecamatan"
          className="h-11"
        />
        <Button type="submit" size="lg">
          <SearchIcon /> Cari
        </Button>
      </form>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {action}
        <Button asChild variant="outline">
          <Link href="/">Ke beranda</Link>
        </Button>
        <Button asChild variant="ghost">
          <Link href="/dijual">Properti dijual</Link>
        </Button>
        <Button asChild variant="ghost">
          <Link href="/disewa">Properti disewa</Link>
        </Button>
      </div>
    </Container>
  );
}
