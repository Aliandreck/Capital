import type {
  ClosePositionResult,
  ExecutionService,
  PlaceOrderResult,
} from "@/lib/services/types";

/**
 * Live order routing is intentionally disabled until a broker integration
 * and server-side risk checks exist. The UI surfaces a clear message when
 * an order is attempted in live mode.
 */
export function createLiveExecutionService(): ExecutionService {
  return {
    mode: "live",

    placeOrder(): PlaceOrderResult {
      return { ok: false, reason: "LIVE_EXECUTION_NOT_ENABLED" };
    },

    closePosition(): ClosePositionResult {
      return { ok: false, reason: "LIVE_EXECUTION_NOT_ENABLED" };
    },
  };
}