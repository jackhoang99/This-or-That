import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
// Accept either NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (current) or
// NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY (legacy) so existing
// Netlify / .env configs keep working while we migrate naming.
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY!;

export const supabase = createClient(supabaseUrl, supabaseKey);
