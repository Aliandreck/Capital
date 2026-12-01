import type {
  MpesaCallbackBody,
  MpesaCallbackItem,
} from "@/lib/services/types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isCallbackItem(value: unknown): value is MpesaCallbackItem {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.Name === "string" &&
    (typeof value.Value === "string" || typeof value.Value === "number")
  );
}

/**
 * Validates the shape Safaricom posts to the STK callback URL. The endpoint
 * is public, so nothing is trusted until this guard passes.
 */
export function isMpesaCallbackBody(value: unknown): value is MpesaCallbackBody {
  if (!isRecord(value) || !isRecord(value.Body)) {
    return false;
  }

  const callback = value.Body.stkCallback;
  if (!isRecord(callback)) {
    return false;
  }

  if (
    typeof callback.MerchantRequestID !== "string" ||
    typeof callback.CheckoutRequestID !== "string" ||
    typeof callback.ResultCode !== "number" ||
    typeof callback.ResultDesc !== "string"
  ) {
    return false;
  }

  if (callback.CallbackMetadata === undefined) {
    return true;
  }

  const metadata = callback.CallbackMetadata;
  return (
    isRecord(metadata) &&
    Array.isArray(metadata.Item) &&
    metadata.Item.every(isCallbackItem)
  );
}
