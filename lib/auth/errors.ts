import type { AuthError } from "@supabase/supabase-js";

type AuthErrorContext = "login" | "signup" | "email" | "password" | "generic";

function isRateLimit(error: AuthError): boolean {
  return (
    error.status === 429 ||
    error.code === "over_email_send_rate_limit" ||
    error.code === "over_request_rate_limit" ||
    /rate limit|too many/i.test(error.message)
  );
}

function isNetworkError(error: AuthError): boolean {
  return /fetch|network|timeout/i.test(error.message);
}

/**
 * Maps Supabase errors to human-readable copy.
 * Never echoes whether a given email address exists.
 */
export function getAuthErrorMessage(
  error: AuthError,
  context: AuthErrorContext,
): string {
  if (isRateLimit(error)) {
    return "Too many attempts. Please wait a minute and try again.";
  }

  if (isNetworkError(error)) {
    return "We couldn't reach the authentication service. Check your connection and try again.";
  }

  if (context === "login") {
    if (
      error.code === "email_not_confirmed" ||
      /email not confirmed/i.test(error.message)
    ) {
      return "Your email isn't confirmed yet. Check your inbox for the confirmation link.";
    }
    return "Incorrect email or password.";
  }

  if (context === "password") {
    if (
      error.code === "same_password" ||
      /same password/i.test(error.message)
    ) {
      return "Choose a password you haven't used before.";
    }
    if (
      error.code === "weak_password" ||
      /weak password/i.test(error.message)
    ) {
      return "Please choose a stronger password with at least 8 characters.";
    }
    return "We couldn't update your password. Your reset link may have expired — request a new one.";
  }

  if (context === "email") {
    return "We couldn't send the email right now. Please try again in a moment.";
  }

  if (context === "signup") {
    return "We couldn't complete sign-up right now. Please try again.";
  }

  return "Something went wrong. Please try again.";
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}