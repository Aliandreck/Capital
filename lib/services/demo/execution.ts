import { getInstrument } from "@/lib/mock/markets";
import { realizedPnl } from "@/lib/trading/calc";
import type { Position } from "@/lib/trading/types";
import type {
  ClosePositionResult,
  ExecutionService,
  PlaceOrderRequest,
  PlaceOrderResult,
} from "@/lib/services/types";
import type { DemoAccountService } from "@/lib/services/demo/account";

const PENDING_OPEN_MS = 400;

function makeId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createDemoExecutionService(
  account: DemoAccountService,
): ExecutionService {
  return {
    mode: "demo",

    placeOrder({ symbol, side, lots, price }: PlaceOrderRequest): PlaceOrderResult {
      const now = Date.now();
      const position: Position = {
        id: makeId(),
        symbol,
        side,
        lots,
        openPrice: price,
        openedAt: now,
        pendingUntil: now + PENDING_OPEN_MS,
      };
      account.addPosition(position);
      return { ok: true, position };
    },

    closePosition(id: string, price: number): ClosePositionResult {
      const position = account
        .getSnapshot()
        .positions.find((item) => item.id === id);
      if (!position) {
        return { ok: false, reason: "POSITION_NOT_FOUND" };
      }

      const instrument = getInstrument(position.symbol);
      const pnl = realizedPnl(
        position.side,
        position.lots,
        position.openPrice,
        price,
        instrument.contractSize,
      );
      const closed = account.closePositionRecord(position, price, pnl);
      return { ok: true, position: closed, realizedPnl: pnl };
    },
  };
}