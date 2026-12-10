import { createClient } from "@supabase/supabase-js";

// Config comes from env vars at build time (Vercel project settings, or a local
// .env file for development). The fallbacks keep a plain clone working, and
// both values are public by design, they ship in the client bundle anyway.
export const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL || "https://rpqaudusgcpeezgabtaj.supabase.co";
const supabaseKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  "sb_publishable_owchzyl5vx4M13tj4CQ5NQ_-ZQNzea2";

const supabase = createClient(supabaseUrl, supabaseKey);

export default supabase;
