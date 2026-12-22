import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Accept the URL with or without a trailing "/rest/v1/" (a common copy-paste from the dashboard).
const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim().replace(/\/rest\/v1\/?$/, "").replace(/\/+$/, "");
const anon = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

export const isConfigured = Boolean(url && anon);
export const supabase: SupabaseClient | null = isConfigured ? createClient(url!, anon!) : null;

/** Non-null client; only call after checking isConfigured (the app shell guarantees it). */
export const db = (): SupabaseClient => {
  if (!supabase) throw new Error("Supabase não configurado");
  return supabase;
};
