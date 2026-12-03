import { initiateDeposit } from "@/app/actions/mpesa";
import { createClient } from "@/lib/supabase/client";
import type {
  ClosedPosition,
  Favorites,
  Position,
  TradeSide,
  Transaction,
} from "@/lib/trading/types";
import type {
  AccountService,
  AccountSnapshot,
  DepositOptions,
  DepositResult,
  PaymentResult,
} from "@/lib/services/types";

const FAVORITES_KEY = "xelon.favorites";
const READ_NOTIFICATIONS_KEY = "xelon.read-notifications";

const EMPTY_SNAPSHOT: AccountSnapshot = {
  ready: false,
  balance: 0,
  positions: [],
  pendingOrders: [],
  closedPositions: [],
  transactions: [],
  favorites: {},
  readNotifications: [],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function readNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function readTimestamp(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? null : parsed;
  }
  return null;
}

function readSide(value: unknown): TradeSide | null {
  return value === "buy" || value === "sell" ? value : null;
}

function parsePosition(value: unknown): Position | null {
  if (!isRecord(value)) {
    return null;
  }
  const id = readString(value.id);
  const symbol = readString(value.symbol);
  const side = readSide(value.side);
  const lots = readNumber(value.lots);
  const openPrice = readNumber(value.open_price);
  const openedAt = readTimestamp(value.opened_at);
  if (!id || !symbol || !side || lots === null || openPrice === null || openedAt === null) {
    return null;
  }
  const stopLoss = readNumber(value.stop_loss) ?? undefined;
  const takeProfit = readNumber(value.take_profit) ?? undefined;
  return { id, symbol, side, lots, openPrice, openedAt, stopLoss, takeProfit };
}

function parseClosedPosition(value: unknown): ClosedPosition | null {
  if (!isRecord(value)) {
    return null;
  }
  const id = readString(value.id);
  const symbol = readString(value.symbol);
  const side = readSide(value.side);
  const lots = readNumber(value.lots);
  const openPrice = readNumber(value.open_price);
  const openedAt = readTimestamp(value.opened_at);
  const closePrice = readNumber(value.close_price);
  const closedAt = readTimestamp(value.closed_at);
  const realizedPnl = readNumber(value.realized_pnl);
  if (
    !id ||
    !symbol ||
    !side ||
    lots === null ||
    openPrice === null ||
    openedAt === null ||
    closePrice === null ||
    closedAt === null ||
    realizedPnl === null
  ) {
    return null;
  }
  return {
    id,
    symbol,
    side,
    lots,
    openPrice,
    openedAt,
    closePrice,
    closedAt,
    realizedPnl,
  };
}

function parseDepositTransaction(
  value: unknown,
  method = "M-Pesa",
): Transaction | null {
  if (!isRecord(value)) {
    return null;
  }
  const id = readString(value.id);
  const kesAmount = readNumber(value.amount);
  const creditAmount = readNumber(value.credit_amount);
  const createdAt = readTimestamp(value.created_at);
  if (!id || kesAmount === null || createdAt === null) {
    return null;
  }
  return {
    id,
    type: "deposit",
    amount: creditAmount ?? kesAmount,
    method,
    createdAt,
    kesAmount,
  };
}

function parseBalance(value: unknown): number {
  if (!isRecord(value)) {
    return 0;
  }
  return readNumber(value.balance) ?? 0;
}

function readStoredJson(key: string): unknown {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    return parsed;
  } catch {
    return null;
  }
}

function readStoredFavorites(): Favorites {
  const value = readStoredJson(FAVORITES_KEY);
  if (!isRecord(value)) {
    return {};
  }
  return Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, boolean] =>
      typeof entry[1] === "boolean",
    ),
  );
}

function readStoredNotifications(): string[] {
  const value = readStoredJson(READ_NOTIFICATIONS_KEY);
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item): item is string => typeof item === "string");
}

function storeJson(key: string, value: unknown): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Quota or privacy mode: preferences still work in memory.
  }
}

/**
 * Live account data from Supabase. Rows are scoped to the signed-in user by
 * RLS and by explicit `user_id` filters. Payments and live execution remain
 * disabled until their providers are wired.
 */
class LiveAccountService implements AccountService {
  readonly mode = "live" as const;

  private state: AccountSnapshot = EMPTY_SNAPSHOT;
  private readonly listeners = new Set<() => void>();
  private started = false;

  getSnapshot = (): AccountSnapshot => this.state;

  getServerSnapshot = (): AccountSnapshot => EMPTY_SNAPSHOT;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    if (!this.started) {
      this.started = true;
      void this.load();
    }
    return () => {
      this.listeners.delete(listener);
    };
  };

  refresh = async (): Promise<void> => {
    await this.load();
  };

  deposit = async (
    amount: number,
    options?: DepositOptions,
  ): Promise<DepositResult> => {
    const phone = options?.phone?.trim();
    if (!phone) {
      return { ok: false, reason: "INVALID_PHONE" };
    }
    return initiateDeposit({ phone, amount });
  };

  withdraw = async (): Promise<PaymentResult> => ({
    ok: false,
    reason: "PAYMENTS_NOT_ENABLED",
  });

  toggleFavorite = (symbol: string): void => {
    const favorites = {
      ...this.state.favorites,
      [symbol]: !this.state.favorites[symbol],
    };
    storeJson(FAVORITES_KEY, favorites);
    this.setState({ ...this.state, favorites });
  };

  markNotificationRead = (id: string): void => {
    if (this.state.readNotifications.includes(id)) {
      return;
    }
    const readNotifications = [...this.state.readNotifications, id];
    storeJson(READ_NOTIFICATIONS_KEY, readNotifications);
    this.setState({ ...this.state, readNotifications });
  };

  markAllNotificationsRead = (ids: string[]): void => {
    const readNotifications = Array.from(
      new Set([...this.state.readNotifications, ...ids]),
    );
    storeJson(READ_NOTIFICATIONS_KEY, readNotifications);
    this.setState({ ...this.state, readNotifications });
  };

  private async load(): Promise<void> {
    const favorites = readStoredFavorites();
    const readNotifications = readStoredNotifications();

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        this.setState({
          ...EMPTY_SNAPSHOT,
          ready: true,
          favorites,
          readNotifications,
        });
        return;
      }

      const [
        profileResult,
        positionsResult,
        historyResult,
        depositResult,
        manualDepositResult,
      ] = await Promise.all([
          supabase
            .from("profiles")
            .select("balance")
            .eq("id", user.id)
            .maybeSingle(),
          supabase
            .from("positions")
            .select("*")
            .eq("user_id", user.id)
            .order("opened_at", { ascending: false }),
          supabase
            .from("trade_history")
            .select(
              "id, symbol, side, lots, open_price, opened_at, close_price, closed_at, realized_pnl",
            )
            .eq("user_id", user.id)
            .order("closed_at", { ascending: false }),
          supabase
            .from("deposit_intents")
            .select("id, amount, credit_amount, created_at")
            .eq("user_id", user.id)
            .eq("status", "completed")
            .order("created_at", { ascending: false }),
          supabase
            .from("manual_deposits")
            .select("id, amount, credit_amount, created_at")
            .eq("user_id", user.id)
            .eq("status", "approved")
            .order("created_at", { ascending: false }),
        ]);

      const profileRow: unknown = profileResult.data;
      const positionRows: unknown = positionsResult.data;
      const historyRows: unknown = historyResult.data;
      const depositRows: unknown = depositResult.data;
      const manualDepositRows: unknown = manualDepositResult.data;

      const positions = Array.isArray(positionRows)
        ? positionRows
            .map((row) => parsePosition(row))
            .filter((row): row is Position => row !== null)
        : [];

      const closedPositions = Array.isArray(historyRows)
        ? historyRows
            .map((row) => parseClosedPosition(row))
            .filter((row): row is ClosedPosition => row !== null)
        : [];

      const transactions = [
        ...(Array.isArray(depositRows)
          ? depositRows
              .map((row) => parseDepositTransaction(row))
              .filter((row): row is Transaction => row !== null)
          : []),
        ...(Array.isArray(manualDepositRows)
          ? manualDepositRows
              .map((row) => parseDepositTransaction(row, "M-Pesa till"))
              .filter((row): row is Transaction => row !== null)
          : []),
      ].sort((a, b) => b.createdAt - a.createdAt);

      this.setState({
        ready: true,
        balance: parseBalance(profileRow),
        positions,
        pendingOrders: [],
        closedPositions,
        transactions,
        favorites,
        readNotifications,
      });
    } catch {
      this.setState({
        ...EMPTY_SNAPSHOT,
        ready: true,
        favorites,
        readNotifications,
      });
    }
  }

  private setState(next: AccountSnapshot): void {
    this.state = next;
    for (const listener of this.listeners) {
      listener();
    }
  }
}

export function createLiveAccountService(): AccountService {
  return new LiveAccountService();
}