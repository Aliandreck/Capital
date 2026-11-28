import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

import { getSupabaseEnv, SUPABASE_SETUP_MESSAGE } from "./config";

/**
 * Cookie-aware Supabase client for Server Components, Server Actions,
 * and Route Handlers. Must be created per request.
 */
export async function createClient(): Promise<SupabaseClient> {
  const cookieStore = await cookies();

  const env = getSupabaseEnv();
  if (!env) {
    throw new Error(SUPABASE_SETUP_MESSAGE);
  }

  return createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Called from a Server Component where cookies are read-only.
          // Session refresh is handled by middleware in that case.
        }
      },
    },
  });
}