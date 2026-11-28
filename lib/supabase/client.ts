import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

import { getSupabaseEnv, SUPABASE_SETUP_MESSAGE } from "./config";

let browserClient: SupabaseClient | null = null;

const REMEMBER_ME_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

type CreateClientOptions = {
  /**
   * true (default): persist the session for 30 days with a Max-Age cookie.
   * false: use a session cookie that ends when the browser closes.
   */
  remember?: boolean;
};

/**
 * Cookie-aware Supabase client for Client Components.
 * Pass `remember` from the login form; otherwise a shared singleton is reused.
 */
export function createClient(options?: CreateClientOptions): SupabaseClient {
  const env = getSupabaseEnv();
  if (!env) {
    throw new Error(SUPABASE_SETUP_MESSAGE);
  }

  if (options) {
    return createBrowserClient(
      env.url,
      env.anonKey,
      options.remember === false
        ? undefined
        : { cookieOptions: { maxAge: REMEMBER_ME_MAX_AGE_SECONDS } },
    );
  }

  if (!browserClient) {
    browserClient = createBrowserClient(env.url, env.anonKey);
  }

  return browserClient;
}