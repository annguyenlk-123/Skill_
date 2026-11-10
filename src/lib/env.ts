/**
 * Public Supabase configuration. Only the project URL and the publishable (anon)
 * key are used by this app — both are safe to expose to the browser because every
 * table is protected by Row Level Security.
 *
 * The service-role key is NOT used anywhere in Phase 1: privileged operations run
 * inside SECURITY DEFINER database functions instead.
 */
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export function isSupabaseConfigured() {
  return /^https?:\/\//.test(supabaseUrl) && supabaseKey.length > 20;
}
