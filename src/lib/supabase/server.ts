import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { isSupabaseConfigured, supabaseKey, supabaseUrl } from "@/lib/env";

export class SupabaseNotConfiguredError extends Error {
  constructor() {
    super("SUPABASE_NOT_CONFIGURED");
    this.name = "SupabaseNotConfiguredError";
  }
}

/**
 * Supabase client bound to the current request's cookies. All queries run as the
 * signed-in user (or anon), so Row Level Security always applies.
 */
export async function createClient() {
  if (!isSupabaseConfigured()) {
    throw new SupabaseNotConfiguredError();
  }
  // supabase-js reads the clock (Date.now) to check session expiry. With Cache
  // Components that must only happen at request time, never while prerendering or
  // prefetching a session shell — connection() guarantees that.
  await connection();
  const cookieStore = await cookies();

  return createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Called from a Server Component, where cookies are read-only.
          // Session refresh is handled by src/proxy.ts instead.
        }
      },
    },
  });
}
