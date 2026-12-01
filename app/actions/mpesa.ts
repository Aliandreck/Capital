"use server";

import { minKesDeposit, usdFromKes } from "@/lib/currency";
import { getCallbackUrl, getDaraja } from "@/lib/mpesa/client";
import { MpesaConfigurationError } from "@/lib/mpesa/errors";
import type {
  DepositResult,
  DepositStatusResult,
} from "@/lib/services/types";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";

const MIN_AMOUNT = minKesDeposit();
const MAX_AMOUNT = 150_000;

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_ATTEMPTS = 3;

// In-memory only: per-instance and lost on deploy. Move this to Upstash
// Redis (or a shared store) before production traffic.
const attemptsByUser = new Map<string, number[]>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/**
 * Accepts 2547XXXXXXXX, 2541XXXXXXXX, 07XXXXXXXX and 01XXXXXXXX (spaces,
 * dashes, parentheses and a leading + are tolerated) and returns the
 * 254-prefixed form. Returns null for anything else.
 */
function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/[\s\-().+]/g, "");
  if (!/^(?:254|0)[71]\d{8}$/.test(digits)) {
    return null;
  }
  return digits.startsWith("0") ? `254${digits.slice(1)}` : digits;
}

/** Never log a full subscriber number. */
function maskPhone(phone: string): string {
  return `${phone.slice(0, 4)}***${phone.slice(-2)}`;
}

function isValidAmount(amount: number): boolean {
  return Number.isInteger(amount) && amount >= MIN_AMOUNT && amount <= MAX_AMOUNT;
}

function isRateLimited(userId: string): boolean {
  const now = Date.now();
  const recent = (attemptsByUser.get(userId) ?? []).filter(
    (timestamp) => now - timestamp < RATE_LIMIT_WINDOW_MS,
  );
  if (recent.length >= RATE_LIMIT_MAX_ATTEMPTS) {
    attemptsByUser.set(userId, recent);
    return true;
  }
  recent.push(now);
  attemptsByUser.set(userId, recent);
  return false;
}

/**
 * Starts an M-Pesa STK Push for the signed-in user. Creates a pending
 * `deposit_intents` row first so the callback can be matched and credited.
 * Live mode only — the demo adapter never calls this.
 */
export async function initiateDeposit(input: {
  phone: string;
  amount: number;
}): Promise<DepositResult> {
  const phone =
    typeof input.phone === "string" ? normalizePhone(input.phone) : null;
  if (!phone) {
    return { ok: false, reason: "INVALID_PHONE" };
  }
  if (typeof input.amount !== "number" || !isValidAmount(input.amount)) {
    return { ok: false, reason: "INVALID_AMOUNT" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    throw new Error("Sign in before making a deposit.");
  }

  if (isRateLimited(user.id)) {
    console.warn(
      `[mpesa] deposit rate limit hit for user ${user.id.slice(0, 8)}`,
    );
    return { ok: false, reason: "DARAJA_ERROR" };
  }

  const invoiceId = `dep_${user.id.slice(0, 8)}_${Date.now()}`;

  let service: ReturnType<typeof createServiceClient>;
  try {
    service = createServiceClient();
  } catch (error) {
    console.error(
      `[mpesa] service client unavailable for ${invoiceId}: ${
        error instanceof Error ? error.message : "unknown error"
      }`,
    );
    return { ok: false, reason: "PAYMENTS_NOT_ENABLED" };
  }

  const { error: insertError } = await service.from("deposit_intents").insert({
    user_id: user.id,
    invoice_id: invoiceId,
    amount: input.amount,
    credit_amount: usdFromKes(input.amount),
    phone,
    status: "pending",
  });
  if (insertError) {
    console.error(
      `[mpesa] failed to create deposit intent ${invoiceId}: ${insertError.message}`,
    );
    return { ok: false, reason: "UNKNOWN" };
  }

  try {
    const result = await getDaraja().collect.stkPush({
      phone,
      amount: input.amount,
      accountReference: invoiceId,
      description: "Deposit to Xelon Market",
      callbackUrl: getCallbackUrl(),
    });

    const { error: updateError } = await service
      .from("deposit_intents")
      .update({ checkout_request_id: result.checkoutRequestId })
      .eq("invoice_id", invoiceId);
    if (updateError) {
      console.error(
        `[mpesa] failed to store checkout id for ${invoiceId}: ${updateError.message}`,
      );
      await service
        .from("deposit_intents")
        .update({ status: "failed", failure_reason: "Could not store STK id" })
        .eq("invoice_id", invoiceId);
      return { ok: false, reason: "UNKNOWN" };
    }

    return {
      ok: true,
      invoiceId,
      checkoutRequestId: result.checkoutRequestId,
    };
  } catch (error) {
    const detail = error instanceof Error ? error.message : "unknown error";
    console.error(
      `[mpesa] STK push failed for ${invoiceId} (${maskPhone(phone)}): ${detail}`,
    );
    await service
      .from("deposit_intents")
      .update({ status: "failed", failure_reason: "STK push failed" })
      .eq("invoice_id", invoiceId);

    if (error instanceof MpesaConfigurationError) {
      return { ok: false, reason: "PAYMENTS_NOT_ENABLED" };
    }
    return { ok: false, reason: "DARAJA_ERROR" };
  }
}

/**
 * Poll target for the deposit modal. Scoped to the signed-in user, so one
 * account can never read another account's deposit intent.
 */
export async function checkDepositStatus(
  invoiceId: string,
): Promise<DepositStatusResult> {
  if (typeof invoiceId !== "string" || invoiceId.length === 0) {
    return { status: "not_found" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { status: "not_found" };
  }

  const { data, error } = await supabase
    .from("deposit_intents")
    .select("status, mpesa_receipt, failure_reason")
    .eq("invoice_id", invoiceId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !data) {
    return { status: "not_found" };
  }

  const row: unknown = data;
  if (!isRecord(row)) {
    return { status: "not_found" };
  }

  const status = typeof row.status === "string" ? row.status : "";

  if (status === "pending") {
    return { status: "pending" };
  }
  if (status === "completed") {
    return {
      status: "completed",
      receipt: typeof row.mpesa_receipt === "string" ? row.mpesa_receipt : "",
    };
  }

  return {
    status: "failed",
    reason:
      typeof row.failure_reason === "string" && row.failure_reason.length > 0
        ? row.failure_reason
        : "Payment was not completed.",
  };
}
