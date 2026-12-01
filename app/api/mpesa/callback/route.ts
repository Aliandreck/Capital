import { timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { isMpesaCallbackBody } from "@/lib/mpesa/guards";
import type { MpesaCallbackItem } from "@/lib/services/types";
import { createServiceClient } from "@/lib/supabase/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ACCEPTED = { ResultCode: 0, ResultDesc: "Accepted" };

function accepted(): NextResponse {
  return NextResponse.json(ACCEPTED, { status: 200 });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function callbackTokenMatches(provided: string | null): boolean {
  const expected = process.env.MPESA_CALLBACK_SECRET;
  if (!expected || !provided) {
    return false;
  }
  const expectedBuffer = Buffer.from(expected, "utf8");
  const providedBuffer = Buffer.from(provided, "utf8");
  if (expectedBuffer.length !== providedBuffer.length) {
    return false;
  }
  return timingSafeEqual(expectedBuffer, providedBuffer);
}

function readItem(
  items: MpesaCallbackItem[],
  name: string,
): string | number | undefined {
  for (const item of items) {
    if (item.Name === name) {
      return item.Value;
    }
  }
  return undefined;
}

/**
 * Public Safaricom callback for Lipa na M-Pesa Online (STK Push).
 *
 * This endpoint is publicly reachable. Security comes from three layers:
 * (a) the callback token in the URL, (b) the guard-validated body shape, and
 * (c) the idempotency check against `deposit_intents`. Never credit a user's
 * balance without all three passing. For production, also allowlist
 * Safaricom's IP ranges if they publish them for your region.
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  // Layer (a): the shared secret token. A mismatch gets a bare 404 so the
  // endpoint's existence is not revealed.
  if (!callbackTokenMatches(request.nextUrl.searchParams.get("token"))) {
    return new NextResponse(null, { status: 404 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    console.warn("[mpesa] callback body was not valid JSON");
    return accepted();
  }

  // Layer (b): validate the shape before touching it.
  if (!isMpesaCallbackBody(payload)) {
    console.warn("[mpesa] callback body did not match the expected shape");
    return accepted();
  }

  const callback = payload.Body.stkCallback;

  try {
    const service = createServiceClient();

    const { data, error } = await service
      .from("deposit_intents")
      .select("id, status")
      .eq("checkout_request_id", callback.CheckoutRequestID)
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }

    const intent: unknown = data;
    if (!isRecord(intent) || typeof intent.id !== "string") {
      console.warn(
        `[mpesa] no deposit intent for checkout ${callback.CheckoutRequestID}`,
      );
      return accepted();
    }

    // Layer (c): Safaricom retries callbacks. A completed intent is final.
    if (intent.status === "completed") {
      return accepted();
    }

    if (callback.ResultCode !== 0) {
      const { error: failureError } = await service
        .from("deposit_intents")
        .update({
          status: "failed",
          failure_reason: callback.ResultDesc.slice(0, 500),
        })
        .eq("id", intent.id);
      if (failureError) {
        throw new Error(failureError.message);
      }
      console.info(
        `[mpesa] ${callback.CheckoutRequestID} failed with code ${callback.ResultCode}`,
      );
      return accepted();
    }

    const items = callback.CallbackMetadata?.Item ?? [];
    const amountValue = readItem(items, "Amount");
    const receiptValue = readItem(items, "MpesaReceiptNumber");

    const amount =
      typeof amountValue === "number"
        ? amountValue
        : Number.parseFloat(String(amountValue ?? ""));
    const receipt =
      typeof receiptValue === "string" ? receiptValue : "";

    if (!Number.isFinite(amount) || receipt.length === 0) {
      const { error: metaError } = await service
        .from("deposit_intents")
        .update({
          status: "mismatch",
          failure_reason: "Missing callback metadata",
        })
        .eq("id", intent.id);
      if (metaError) {
        throw new Error(metaError.message);
      }
      console.warn(
        `[mpesa] ${callback.CheckoutRequestID} missing amount or receipt`,
      );
      return accepted();
    }

    // Single transaction: status check + receipt + balance credit happen
    // atomically inside the security-definer function.
    const { data: outcome, error: rpcError } = await service.rpc(
      "finalize_deposit",
      {
        p_checkout_request_id: callback.CheckoutRequestID,
        p_receipt: receipt,
        p_amount: amount,
      },
    );
    if (rpcError) {
      throw new Error(rpcError.message);
    }

    const label = typeof outcome === "string" ? outcome : "unknown";
    if (label === "mismatch") {
      console.warn(
        `[mpesa] amount mismatch for ${callback.CheckoutRequestID}; not credited`,
      );
    } else {
      console.info(`[mpesa] ${callback.CheckoutRequestID} -> ${label}`);
    }

    return accepted();
  } catch (error) {
    // Unexpected failure (DB/config). Return 500 so Safaricom retries; the
    // idempotent RPC keeps retries from double-crediting.
    console.error(
      "[mpesa] callback handling failed",
      error instanceof Error ? error.message : "unknown error",
    );
    return NextResponse.json(ACCEPTED, { status: 500 });
  }
}
