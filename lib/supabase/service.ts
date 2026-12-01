import "server-only";

import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";

export class SupabaseServiceConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SupabaseServiceConfigurationError";
  }
}

let serviceClient: SupabaseClient | null = null;

/**
 * Service-role client. Only importable from route handlers that perform
 * privileged writes (it bypasses RLS). Never expose this key to the browser.
 */
export function createServiceClient(): SupabaseClient {
  if (serviceClient) {
    return serviceClient;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new SupabaseServiceConfigurationError(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. The M-Pesa callback needs the service-role key to write deposit state.",
    );
  }

  serviceClient = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  return serviceClient;
}
