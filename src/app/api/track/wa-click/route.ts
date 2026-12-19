import { trackHandler } from "@/app/api/track/handler";

// POST /api/track/wa-click (PRD FR-04): fire-and-forget counter from the detail page.
export const POST = trackHandler("wa-click");
