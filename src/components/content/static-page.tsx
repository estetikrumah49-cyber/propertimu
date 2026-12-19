import { Container } from "@/components/layout/container";

// Layout for the static pages (PRD FR-07): title, optional draft notice, readable prose.

export function StaticPage({
  title,
  intro,
  updated,
  draftNotice,
  children,
}: {
  title: string;
  intro?: string;
  updated?: string;
  draftNotice?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Container className="py-10 sm:py-14">
      <article className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        {intro && <p className="mt-3 text-lg text-muted-foreground">{intro}</p>}
        {updated && (
          <p className="mt-2 text-sm text-muted-foreground">Terakhir diperbarui: {updated}</p>
        )}
        {draftNotice && (
          <p
            role="note"
            className="mt-5 rounded-lg border border-amber-500/40 bg-amber-50 p-3 text-sm text-amber-950 dark:bg-amber-950/30 dark:text-amber-100"
          >
            Draf awal, perlu ditinjau konsultan hukum sebelum dianggap final.
          </p>
        )}
        <div className="prose-static mt-8 space-y-6 text-base leading-relaxed [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">
          {children}
        </div>
      </article>
    </Container>
  );
}
