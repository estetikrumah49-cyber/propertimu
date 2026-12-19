// Cache tags for public listing data (PRD FR-16 "revalidasi cache"). Public pages (M3)
// tag their cached queries with these; admin mutations expire them.

/** Every public list of listings: home page, search pages, sitemap. */
export const LISTINGS_TAG = "listings";

/** One listing's detail page data. */
export const listingTag = (propertyId: string) => `listing:${propertyId}`;

/** Site settings (PRD FR-20): brand, contact, hero text, active property types. */
export const SITE_SETTINGS_TAG = "site-settings";
