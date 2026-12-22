import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isConfigured = Boolean(url && anon);
export const supabase: SupabaseClient | null = isConfigured ? createClient(url!, anon!) : null;

/** Non-null client; only call after checking isConfigured (the app shell guarantees it). */
export const db = (): SupabaseClient => {
  if (!supabase) throw new Error("Supabase não configurado");
  return supabase;
};
