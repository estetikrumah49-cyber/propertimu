import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Page-width wrapper: full width on mobile, max ~1200px on desktop (PRD 11). */
export function Container({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("mx-auto w-full max-w-[1200px] px-4 sm:px-6", className)} {...props} />;
}
