import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const kunci = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** null bila .env.local belum diisi: halaman memakai data demo. */
export const supabase = url && kunci ? createClient(url, kunci) : null;
