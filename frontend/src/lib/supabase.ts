import { createClient } from "@supabase/supabase-js";

// Hanya dipakai untuk login staf (Supabase Auth). Semua data lewat API FastAPI.
export const supabase = createClient(
  (import.meta.env.VITE_SUPABASE_URL as string) || "http://localhost:54321",
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string) || "anon-key-belum-diisi",
);

export const supabaseConfigured = Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);
