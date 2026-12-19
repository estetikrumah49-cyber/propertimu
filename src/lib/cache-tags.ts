// Cache tags for public listing data (PRD FR-16 "revalidasi cache"). Public pages (M3)
// tag their cached queries with these; admin mutations expire them.

/** Every public list of listings: home page, search pages, sitemap. */
export const LISTINGS_TAG = "listings";

/** One listing's detail page data. */
export const listingTag = (propertyId: string) => `listing:${propertyId}`;
