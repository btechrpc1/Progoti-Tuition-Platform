import "server-only";

import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

if (!supabaseUrl || !supabaseSecretKey) {
  throw new Error(
    "Missing SUPABASE_URL or SUPABASE_SECRET_KEY server configuration."
  );
}

export const CERTIFICATE_BUCKET = "tutor-certificates";
export const ASSIGNMENT_MATERIAL_BUCKET = CERTIFICATE_BUCKET;
export const ASSIGNMENT_MATERIAL_ROOT = "assignment-materials";
export const ASSIGNMENT_MATERIAL_MAX_FILE_SIZE = 10 * 1024 * 1024;

export const supabaseStorage = createClient(
  supabaseUrl,
  supabaseSecretKey,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  }
);
