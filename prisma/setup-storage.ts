// Creates or updates the two storage buckets (PRD 8). Idempotent.
// Run: npm run db:setup-storage
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import {
  DOCUMENT_MIME_TYPES,
  IMAGE_MIME_TYPES,
  MAX_DOCUMENT_BYTES,
  MAX_IMAGE_BYTES,
  OWNER_DOCUMENTS_BUCKET,
  PROPERTY_IMAGES_BUCKET,
} from "../src/lib/storage-rules";

config({ path: [".env.local", ".env"], quiet: true });

const BUCKETS = [
  {
    id: PROPERTY_IMAGES_BUCKET,
    public: true,
    fileSizeLimit: MAX_IMAGE_BYTES,
    allowedMimeTypes: [...IMAGE_MIME_TYPES],
  },
  {
    id: OWNER_DOCUMENTS_BUCKET,
    public: false,
    fileSizeLimit: MAX_DOCUMENT_BYTES,
    allowedMimeTypes: [...DOCUMENT_MIME_TYPES],
  },
];

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase credentials missing in .env.local");
  const supabase = createClient(url, key, { auth: { persistSession: false } });

  const { data: existing, error } = await supabase.storage.listBuckets();
  if (error) throw error;

  for (const { id, ...options } of BUCKETS) {
    const exists = existing.some((b) => b.id === id);
    const result = exists
      ? await supabase.storage.updateBucket(id, options)
      : await supabase.storage.createBucket(id, options);
    if (result.error) throw result.error;
    console.log(
      `${exists ? "Updated" : "Created"} bucket ${id} (${options.public ? "public" : "private"})`,
    );
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
