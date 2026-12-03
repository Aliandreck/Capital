import "server-only";

import { Daraja } from "@kepas/daraja-js";

import { MpesaConfigurationError } from "./errors";

type MpesaEnvironment = "sandbox" | "production";

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new MpesaConfigurationError(name);
  }
  return value;
}

function environment(): MpesaEnvironment {
  return process.env.MPESA_ENVIRONMENT === "production"
    ? "production"
    : "sandbox";
}

let client: Daraja | null = null;

/**
 * Lazy Daraja client. Building it on demand means a missing credential fails
 * with a typed error at call time instead of crashing the build.
 */
export function getDaraja(): Daraja {
  if (!client) {
    client = new Daraja({
      consumerKey: required("MPESA_CONSUMER_KEY"),
      consumerSecret: required("MPESA_CONSUMER_SECRET"),
      shortcode: required("MPESA_SHORTCODE"),
      passkey: required("MPESA_PASSKEY"),
      environment: environment(),
    });
  }
  return client;
}

/**
 * Origin Safaricom calls back to. Prefers NEXT_PUBLIC_APP_URL; on Vercel it
 * falls back to the platform-provided URL so a missing env var does not
 * silently break deposits after deploy.
 */
function appBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL;
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  const vercel =
    process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
  if (vercel) {
    return `https://${vercel}`.replace(/\/+$/, "");
  }
  throw new MpesaConfigurationError("NEXT_PUBLIC_APP_URL");
}

/** Callback URL handed to Safaricom, carrying the shared secret token. */
export function getCallbackUrl(): string {
  const token = required("MPESA_CALLBACK_SECRET");
  return `${appBaseUrl()}/api/mpesa/callback?token=${encodeURIComponent(token)}`;
}
