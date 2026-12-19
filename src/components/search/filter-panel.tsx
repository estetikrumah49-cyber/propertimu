"use client";

import { useState } from "react";
import { SlidersHorizontalIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Filter panel: always visible as a sidebar on large screens, behind a "Filter" button
// on phones (PRD 11 mobile-first) so results come first.

export function FilterPanel({
  activeCount,
  children,
}: {
  activeCount: number;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <Button
        type="button"
        variant="outline"
        className="w-full lg:hidden"
        aria-expanded={open}
        aria-controls="filter-panel"
        onClick={() => setOpen((o) => !o)}
      >
        {open ? <XIcon /> : <SlidersHorizontalIcon />}
        {open ? "Tutup filter" : "Filter"}
        {activeCount > 0 && (
          <span className="rounded-full bg-primary px-1.5 text-xs text-primary-foreground">
            {activeCount}
          </span>
        )}
      </Button>
      <div id="filter-panel" className={cn("mt-3 lg:mt-0 lg:block", !open && "hidden")}>
        {children}
      </div>
    </div>
  );
}
