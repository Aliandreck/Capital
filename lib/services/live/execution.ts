import type {
  CancelPendingOrderResult,
  ClosePositionResult,
  ExecutionService,
  PendingOrderResult,
  PlaceOrderResult,
  PositionResult,
} from "@/lib/services/types";

const blocked = { ok: false, reason: "LIVE_EXECUTION_NOT_ENABLED" } as const;

/**
 * Live order routing is intentionally disabled until a broker integration
 * and server-side risk checks exist. The UI surfaces a clear message when
 * an order is attempted in live mode.
 */
export function createLiveExecutionService(): ExecutionService {
  return {
    mode: "live",

    placeOrder(): PlaceOrderResult {
      return blocked;
    },

    placePendingOrder(): PendingOrderResult {
      return blocked;
    },

    modifyPosition(): PositionResult {
      return blocked;
    },

    modifyPendingOrder(): PendingOrderResult {
      return blocked;
    },

    cancelPendingOrder(): CancelPendingOrderResult {
      return blocked;
    },

    closePosition(): ClosePositionResult {
      return blocked;
    },
  };
}
