import { Container } from "@/components/layout/container";
import { siteConfig } from "@/lib/site-config";

// Empty home page for M0 (DoD: home renders with layout). Real content comes in M3.1.
export default function HomePage() {
  return (
    <Container className="flex flex-1 flex-col justify-center py-16">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{siteConfig.brandName}</h1>
      <p className="mt-3 max-w-prose text-muted-foreground">Situs sedang dalam pengembangan.</p>
    </Container>
  );
}
