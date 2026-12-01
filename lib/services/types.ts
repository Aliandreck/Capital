import type {
  ClosedPosition,
  Favorites,
  Position,
  TradeSide,
  Transaction,
} from "@/lib/trading/types";

export type DataMode = "demo" | "live";

export type Candle = {
  /** Unix timestamp in seconds (candle open time). */
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
};

export type Quote = {
  symbol: string;
  bid: number;
  ask: number;
  spread: number;
  changePct: number;
  precision: number;
};

export type Quotes = Record<string, Quote>;

export type CandleRequest = {
  symbol: string;
  lastPrice: number;
  count: number;
  intervalSec: number;
  volatility: number;
  granularity: string;
};

export type CandleResult = {
  candles: Candle[];
  live: boolean;
};

export type PlaceOrderRequest = {
  symbol: string;
  side: TradeSide;
  lots: number;
  price: number;
};

export type TradeFailureReason =
  | "POSITION_NOT_FOUND"
  | "LIVE_EXECUTION_NOT_ENABLED";

export type PlaceOrderResult =
  | { ok: true; position: Position }
  | { ok: false; reason: TradeFailureReason };

export type ClosePositionResult =
  | { ok: true; position: ClosedPosition; realizedPnl: number }
  | { ok: false; reason: TradeFailureReason };

export type PaymentFailureReason =
  | "PAYMENTS_NOT_ENABLED"
  | "INSUFFICIENT_FUNDS"
  | "INVALID_AMOUNT";

export type PaymentResult =
  | { ok: true }
  | { ok: false; reason: PaymentFailureReason };

/** Options accepted by {@link AccountService.deposit}. */
export type DepositOptions = {
  /** Kenyan MSISDN; required by the live adapter, ignored by the demo one. */
  phone?: string;
  /** Funding method label kept for the demo transaction log. */
  method?: string;
};

export type DepositFailureReason =
  | "PAYMENTS_NOT_ENABLED"
  | "INVALID_PHONE"
  | "INVALID_AMOUNT"
  | "DARAJA_ERROR"
  | "UNKNOWN";

/**
 * Result of starting a deposit. `invoiceId` is what the client polls with
 * `checkDepositStatus`; `checkoutRequestId` is Safaricom's STK handle.
 */
export type DepositResult =
  | { ok: true; invoiceId: string; checkoutRequestId: string }
  | { ok: false; reason: DepositFailureReason };

export type DepositStatusResult =
  | { status: "pending" }
  | { status: "completed"; receipt: string }
  | { status: "failed"; reason: string }
  | { status: "not_found" };

export type MpesaCallbackItem = {
  Name: string;
  Value: string | number;
};

/** Body Safaricom POSTs to the Lipa na M-Pesa callback URL. */
export type MpesaCallbackBody = {
  Body: {
    stkCallback: {
      MerchantRequestID: string;
      CheckoutRequestID: string;
      ResultCode: number;
      ResultDesc: string;
      CallbackMetadata?: { Item: MpesaCallbackItem[] };
    };
  };
};

export type AccountSnapshot = {
  ready: boolean;
  balance: number;
  positions: Position[];
  closedPositions: ClosedPosition[];
  transactions: Transaction[];
  favorites: Favorites;
  readNotifications: string[];
};

export interface MarketDataService {
  readonly mode: DataMode;
  /** Current quotes; the same reference is returned until the next tick. */
  getQuotes(): Quotes;
  /** Stable snapshot for server rendering and hydration. */
  getServerQuotes(): Quotes;
  subscribeQuotes(listener: (quotes: Quotes) => void): () => void;
  /** Deterministic fallback candles, available synchronously. */
  getCandles(request: CandleRequest): Candle[];
  /** Preferred candles for the active mode. */
  fetchCandles(request: CandleRequest): Promise<CandleResult>;
}

export interface ExecutionService {
  readonly mode: DataMode;
  placeOrder(request: PlaceOrderRequest): PlaceOrderResult;
  closePosition(id: string, price: number): ClosePositionResult;
}

export interface AccountService {
  readonly mode: DataMode;
  getSnapshot(): AccountSnapshot;
  getServerSnapshot(): AccountSnapshot;
  subscribe(listener: () => void): () => void;
  /** Reload server-side account data (no-op for the demo adapter). */
  refresh(): Promise<void>;
  deposit(amount: number, options?: DepositOptions): Promise<DepositResult>;
  withdraw(amount: number, method: string): Promise<PaymentResult>;
  toggleFavorite(symbol: string): void;
  markNotificationRead(id: string): void;
  markAllNotificationsRead(ids: string[]): void;
}

export type Services = {
  mode: DataMode;
  marketData: MarketDataService;
  execution: ExecutionService;
  account: AccountService;
};