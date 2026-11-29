"use client";

import { useSyncExternalStore } from "react";

import { getServices } from "@/lib/services";
import type {
  AccountSnapshot,
  DataMode,
  PaymentResult,
} from "@/lib/services/types";

export type AccountState = AccountSnapshot & {
  mode: DataMode;
  deposit: (amount: number, method: string) => Promise<PaymentResult>;
  withdraw: (amount: number, method: string) => Promise<PaymentResult>;
  toggleFavorite: (symbol: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (ids: string[]) => void;
  refresh: () => Promise<void>;
};

export function useAccount(): AccountState {
  const services = getServices();
  const snapshot = useSyncExternalStore(
    services.account.subscribe,
    services.account.getSnapshot,
    services.account.getServerSnapshot,
  );

  return {
    ...snapshot,
    mode: services.account.mode,
    deposit: services.account.deposit,
    withdraw: services.account.withdraw,
    toggleFavorite: services.account.toggleFavorite,
    markNotificationRead: services.account.markNotificationRead,
    markAllNotificationsRead: services.account.markAllNotificationsRead,
    refresh: services.account.refresh,
  };
}