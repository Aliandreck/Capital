/**
 * Only allow same-origin relative paths for post-auth redirects.
 * Prevents open-redirect abuse via ?next=https://evil.example
 */
export function sanitizeNextPath(
  value: string | string[] | undefined,
  fallback = "/dashboard",
): string {
  const raw = Array.isArray(value) ? value[0] : value;

  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) {
    return fallback;
  }

  return raw;
}

export function authCallbackUrl(
  origin: string,
  nextPath: string,
): string {
  return `${origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
}