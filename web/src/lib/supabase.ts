import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
// Menerima nama variabel lama (ANON_KEY) maupun nama dari tombol "Connect" Supabase (PUBLISHABLE...)
const kunci =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** null bila web/.env.local belum diisi: aplikasi memakai mode demo. */
export const supabase = url && kunci ? createClient(url, kunci) : null;
