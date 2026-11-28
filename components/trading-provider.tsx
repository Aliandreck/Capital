"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from "react";

import { useLocalStorage } from "@/lib/hooks/use-local-storage";
import { getInstrument } from "@/lib/mock/markets";
import { realizedPnl } from "@/lib/trading/calc";
import {
  INITIAL_BALANCE,
  type ClosedPosition,
  type Favorites,
  type Position,
  type TradeSide,
  type Transaction,
} from "@/lib/trading/types";

type OpenPositionInput = {
  symbol: string;
  side: TradeSide;
  lots: number;
  price: number;
};

type TradingContextValue = {
  ready: boolean;
  balance: number;
  positions: Position[];
  closedPositions: ClosedPosition[];
  transactions: Transaction[];
  favorites: Favorites;
  readNotifications: string[];
  openPosition: (input: OpenPositionInput) => Position;
  closePosition: (id: string, price: number) => number | null;
  deposit: (amount: number, method: string) => void;
  withdraw: (amount: number, method: string) => boolean;
  toggleFavorite: (symbol: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (ids: string[]) => void;
};

const TradingContext = createContext<TradingContextValue | null>(null);

function makeId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function TradingProvider({ children }: { children: ReactNode }) {
  const [balance, setBalance, balanceReady] = useLocalStorage(
    "capitalt.balance",
    INITIAL_BALANCE,
  );
  const [positions, setPositions, positionsReady] = useLocalStorage<Position[]>(
    "capitalt.positions",
    [],
  );
  const [closedPositions, setClosedPositions] = useLocalStorage<
    ClosedPosition[]
  >("capitalt.closed-positions", []);
  const [transactions, setTransactions] = useLocalStorage<Transaction[]>(
    "capitalt.transactions",
    [],
  );
  const [favorites, setFavorites] = useLocalStorage<Favorites>(
    "capitalt.favorites",
    {},
  );
  const [readNotifications, setReadNotifications] = useLocalStorage<string[]>(
    "capitalt.read-notifications",
    [],
  );

  const openPosition = useCallback(
    ({ symbol, side, lots, price }: OpenPositionInput) => {
      const now = Date.now();
      const position: Position = {
        id: makeId(),
        symbol,
        side,
        lots,
        openPrice: price,
        openedAt: now,
        pendingUntil: now + 400,
      };
      setPositions((current) => [...current, position]);
      window.setTimeout(() => {
        setPositions((current) =>
          current.map((item) =>
            item.id === position.id
              ? { ...item, pendingUntil: undefined }
              : item,
          ),
        );
      }, 400);
      return position;
    },
    [setPositions],
  );

  const closePosition = useCallback(
    (id: string, price: number) => {
      const position = positions.find((item) => item.id === id);
      if (!position) {
        return null;
      }
      const instrument = getInstrument(position.symbol);
      const pnl = realizedPnl(
        position.side,
        position.lots,
        position.openPrice,
        price,
        instrument.contractSize,
      );
      setPositions((current) => current.filter((item) => item.id !== id));
      setClosedPositions((current) => [
        {
          ...position,
          pendingUntil: undefined,
          closePrice: price,
          closedAt: Date.now(),
          realizedPnl: pnl,
        },
        ...current,
      ]);
      setBalance((current) => roundMoney(current + pnl));
      return pnl;
    },
    [positions, setBalance, setClosedPositions, setPositions],
  );

  const deposit = useCallback(
    (amount: number, method: string) => {
      setBalance((current) => roundMoney(current + amount));
      setTransactions((current) => [
        {
          id: makeId(),
          type: "deposit",
          amount,
          method,
          createdAt: Date.now(),
        },
        ...current,
      ]);
    },
    [setBalance, setTransactions],
  );

  const withdraw = useCallback(
    (amount: number, method: string) => {
      if (amount <= 0 || amount > balance) {
        return false;
      }
      setBalance((current) => roundMoney(current - amount));
      setTransactions((current) => [
        {
          id: makeId(),
          type: "withdraw",
          amount,
          method,
          createdAt: Date.now(),
        },
        ...current,
      ]);
      return true;
    },
    [balance, setBalance, setTransactions],
  );

  const toggleFavorite = useCallback(
    (symbol: string) => {
      setFavorites((current) => ({ ...current, [symbol]: !current[symbol] }));
    },
    [setFavorites],
  );

  const markNotificationRead = useCallback(
    (id: string) => {
      setReadNotifications((current) =>
        current.includes(id) ? current : [...current, id],
      );
    },
    [setReadNotifications],
  );

  const markAllNotificationsRead = useCallback(
    (ids: string[]) => {
      setReadNotifications((current) =>
        Array.from(new Set([...current, ...ids])),
      );
    },
    [setReadNotifications],
  );

  const value = useMemo<TradingContextValue>(
    () => ({
      ready: balanceReady && positionsReady,
      balance,
      positions,
      closedPositions,
      transactions,
      favorites,
      readNotifications,
      openPosition,
      closePosition,
      deposit,
      withdraw,
      toggleFavorite,
      markNotificationRead,
      markAllNotificationsRead,
    }),
    [
      balanceReady,
      positionsReady,
      balance,
      positions,
      closedPositions,
      transactions,
      favorites,
      readNotifications,
      openPosition,
      closePosition,
      deposit,
      withdraw,
      toggleFavorite,
      markNotificationRead,
      markAllNotificationsRead,
    ],
  );

  return (
    <TradingContext.Provider value={value}>{children}</TradingContext.Provider>
  );
}

export function useTrading(): TradingContextValue {
  const context = useContext(TradingContext);
  if (!context) {
    throw new Error("useTrading must be used inside a TradingProvider");
  }
  return context;
}