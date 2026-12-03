import {
  INITIAL_BALANCE,
  type ClosedPosition,
  type Favorites,
  type Position,
  type TradeSide,
  type Transaction,
} from "@/lib/trading/types";
import type {
  AccountService,
  AccountSnapshot,
  DepositOptions,
  DepositResult,
  PaymentResult,
} from "@/lib/services/types";

const BALANCE_KEY = "capitalt.balance";
const POSITIONS_KEY = "capitalt.positions";
const CLOSED_KEY = "capitalt.closed-positions";
const TRANSACTIONS_KEY = "capitalt.transactions";
const FAVORITES_KEY = "capitalt.favorites";
const READ_NOTIFICATIONS_KEY = "capitalt.read-notifications";

const PAYMENT_DELAY_MS = 2000;
const SETTLE_DELAY_MS = 400;

const SERVER_SNAPSHOT: AccountSnapshot = {
  ready: false,
  balance: INITIAL_BALANCE,
  positions: [],
  closedPositions: [],
  transactions: [],
  favorites: {},
  readNotifications: [],
};

export type DemoAccountService = AccountService & {
  addPosition(position: Position): void;
  settlePosition(id: string): void;
  closePositionRecord(
    position: Position,
    closePrice: number,
    realizedPnl: number,
  ): ClosedPosition;
};

function makeId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isTradeSide(value: unknown): value is TradeSide {
  return value === "buy" || value === "sell";
}

function isPosition(value: unknown): value is Position {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.id === "string" &&
    typeof value.symbol === "string" &&
    isTradeSide(value.side) &&
    isFiniteNumber(value.lots) &&
    isFiniteNumber(value.openPrice) &&
    isFiniteNumber(value.openedAt) &&
    (value.pendingUntil === undefined || isFiniteNumber(value.pendingUntil))
  );
}

function isClosedPosition(value: unknown): value is ClosedPosition {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.id === "string" &&
    typeof value.symbol === "string" &&
    isTradeSide(value.side) &&
    isFiniteNumber(value.lots) &&
    isFiniteNumber(value.openPrice) &&
    isFiniteNumber(value.openedAt) &&
    isFiniteNumber(value.closePrice) &&
    isFiniteNumber(value.closedAt) &&
    isFiniteNumber(value.realizedPnl)
  );
}

function isTransaction(value: unknown): value is Transaction {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.id === "string" &&
    (value.type === "deposit" || value.type === "withdraw") &&
    isFiniteNumber(value.amount) &&
    typeof value.method === "string" &&
    isFiniteNumber(value.createdAt)
  );
}

function isFavorites(value: unknown): value is Favorites {
  if (!isRecord(value)) {
    return false;
  }
  return Object.values(value).every((item) => typeof item === "boolean");
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function parseJson(raw: string | null): unknown {
  if (raw === null) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed;
  } catch {
    return null;
  }
}

function readArray<T>(
  raw: string | null,
  guard: (value: unknown) => value is T,
): T[] {
  const parsed = parseJson(raw);
  if (!Array.isArray(parsed)) {
    return [];
  }
  return parsed.filter(guard);
}

/**
 * localStorage-backed demo account. One instance is shared by the demo
 * account and execution adapters so orders and balances stay in sync.
 */
class DemoAccountStore implements DemoAccountService {
  readonly mode = "demo" as const;

  private state: AccountSnapshot = SERVER_SNAPSHOT;
  private readonly listeners = new Set<() => void>();
  private started = false;

  getSnapshot = (): AccountSnapshot => this.state;

  getServerSnapshot = (): AccountSnapshot => SERVER_SNAPSHOT;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    this.hydrate();
    return () => {
      this.listeners.delete(listener);
    };
  };

  refresh = async (): Promise<void> => {
    // Demo state is local; nothing to reload from a server.
  };

  deposit = async (
    amount: number,
    options?: DepositOptions,
  ): Promise<DepositResult> => {
    if (!Number.isFinite(amount) || amount <= 0) {
      return { ok: false, reason: "INVALID_AMOUNT" };
    }
    await wait(PAYMENT_DELAY_MS);
    this.setState({
      ...this.state,
      balance: roundMoney(this.state.balance + amount),
      transactions: [
        {
          id: makeId(),
          type: "deposit",
          amount,
          method: options?.method ?? "Card",
          createdAt: Date.now(),
        },
        ...this.state.transactions,
      ],
    });
    return {
      ok: true,
      invoiceId: `demo-invoice-${makeId()}`,
      checkoutRequestId: `demo-${makeId()}`,
    };
  };

  withdraw = async (amount: number, method: string): Promise<PaymentResult> => {
    if (!Number.isFinite(amount) || amount <= 0) {
      return { ok: false, reason: "INVALID_AMOUNT" };
    }
    await wait(PAYMENT_DELAY_MS);
    if (amount > this.state.balance) {
      return { ok: false, reason: "INSUFFICIENT_FUNDS" };
    }
    this.setState({
      ...this.state,
      balance: roundMoney(this.state.balance - amount),
      transactions: [
        {
          id: makeId(),
          type: "withdraw",
          amount,
          method,
          createdAt: Date.now(),
        },
        ...this.state.transactions,
      ],
    });
    return { ok: true };
  };

  toggleFavorite = (symbol: string): void => {
    this.setState({
      ...this.state,
      favorites: {
        ...this.state.favorites,
        [symbol]: !this.state.favorites[symbol],
      },
    });
  };

  markNotificationRead = (id: string): void => {
    if (this.state.readNotifications.includes(id)) {
      return;
    }
    this.setState({
      ...this.state,
      readNotifications: [...this.state.readNotifications, id],
    });
  };

  markAllNotificationsRead = (ids: string[]): void => {
    this.setState({
      ...this.state,
      readNotifications: Array.from(
        new Set([...this.state.readNotifications, ...ids]),
      ),
    });
  };

  addPosition = (position: Position): void => {
    this.setState({
      ...this.state,
      positions: [...this.state.positions, position],
    });
    window.setTimeout(() => {
      this.settlePosition(position.id);
    }, SETTLE_DELAY_MS);
  };

  settlePosition = (id: string): void => {
    this.setState({
      ...this.state,
      positions: this.state.positions.map((item) =>
        item.id === id ? { ...item, pendingUntil: undefined } : item,
      ),
    });
  };

  closePositionRecord = (
    position: Position,
    closePrice: number,
    realizedPnl: number,
  ): ClosedPosition => {
    const closed: ClosedPosition = {
      id: position.id,
      symbol: position.symbol,
      side: position.side,
      lots: position.lots,
      openPrice: position.openPrice,
      openedAt: position.openedAt,
      closePrice,
      closedAt: Date.now(),
      realizedPnl,
    };
    this.setState({
      ...this.state,
      positions: this.state.positions.filter((item) => item.id !== position.id),
      closedPositions: [closed, ...this.state.closedPositions],
      balance: roundMoney(this.state.balance + realizedPnl),
    });
    return closed;
  };

  private hydrate(): void {
    if (this.started || typeof window === "undefined") {
      return;
    }
    this.started = true;

    const storage = window.localStorage;

    let balance = INITIAL_BALANCE;
    const parsedBalance = parseJson(storage.getItem(BALANCE_KEY));
    if (isFiniteNumber(parsedBalance)) {
      balance = parsedBalance;
    }

    const favoritesRaw = parseJson(storage.getItem(FAVORITES_KEY));
    const readRaw = parseJson(storage.getItem(READ_NOTIFICATIONS_KEY));

    this.state = {
      ready: true,
      balance,
      positions: readArray(storage.getItem(POSITIONS_KEY), isPosition),
      closedPositions: readArray(
        storage.getItem(CLOSED_KEY),
        isClosedPosition,
      ),
      transactions: readArray(
        storage.getItem(TRANSACTIONS_KEY),
        isTransaction,
      ),
      favorites: isFavorites(favoritesRaw) ? favoritesRaw : {},
      readNotifications: isStringArray(readRaw) ? readRaw : [],
    };

    this.emit();
    this.persist();
  }

  private setState(next: AccountSnapshot): void {
    this.state = next;
    this.persist();
    this.emit();
  }

  private emit(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }

  private persist(): void {
    if (typeof window === "undefined") {
      return;
    }
    try {
      const storage = window.localStorage;
      storage.setItem(BALANCE_KEY, JSON.stringify(this.state.balance));
      storage.setItem(POSITIONS_KEY, JSON.stringify(this.state.positions));
      storage.setItem(
        CLOSED_KEY,
        JSON.stringify(this.state.closedPositions),
      );
      storage.setItem(
        TRANSACTIONS_KEY,
        JSON.stringify(this.state.transactions),
      );
      storage.setItem(FAVORITES_KEY, JSON.stringify(this.state.favorites));
      storage.setItem(
        READ_NOTIFICATIONS_KEY,
        JSON.stringify(this.state.readNotifications),
      );
    } catch {
      // Quota or privacy mode: state still works in memory.
    }
  }
}

export function createDemoAccountService(): DemoAccountService {
  return new DemoAccountStore();
}