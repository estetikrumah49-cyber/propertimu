import { trackHandler } from "@/app/api/track/handler";

// POST /api/track/view (PRD FR-04): fire-and-forget counter from the detail page.
export const POST = trackHandler("view");
