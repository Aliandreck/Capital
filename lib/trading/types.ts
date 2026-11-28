export type TradeSide = "buy" | "sell";

export type Position = {
  id: string;
  symbol: string;
  side: TradeSide;
  lots: number;
  openPrice: number;
  openedAt: number;
  /** Set briefly after opening for the optimistic "Opening…" state. */
  pendingUntil?: number;
};

export type ClosedPosition = {
  id: string;
  symbol: string;
  side: TradeSide;
  lots: number;
  openPrice: number;
  openedAt: number;
  closePrice: number;
  closedAt: number;
  realizedPnl: number;
};

export type Transaction = {
  id: string;
  type: "deposit" | "withdraw";
  amount: number;
  method: string;
  createdAt: number;
};

export type Favorites = Record<string, boolean>;

export const LEVERAGE = 100;
export const INITIAL_BALANCE = 100000;