"use client";

import { useSyncExternalStore } from "react";

import { useDataMode } from "@/lib/hooks/use-data-mode";
import { getServices } from "@/lib/services";
import type {
  AccountSnapshot,
  DataMode,
  DepositOptions,
  DepositResult,
  PaymentResult,
  WithdrawOptions,
} from "@/lib/services/types";

export type AccountState = AccountSnapshot & {
  mode: DataMode;
  deposit: (amount: number, options?: DepositOptions) => Promise<DepositResult>;
  withdraw: (amount: number, options?: WithdrawOptions) => Promise<PaymentResult>;
  toggleFavorite: (symbol: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (ids: string[]) => void;
  deleteNotification: (id: string) => void;
  deleteAllNotifications: (ids: string[]) => void;
  refresh: () => Promise<void>;
};

export function useAccount(): AccountState {
  const mode = useDataMode();
  const services = getServices(mode);
  const snapshot = useSyncExternalStore(
    services.account.subscribe,
    services.account.getSnapshot,
    services.account.getServerSnapshot,
  );

  return {
    ...snapshot,
    mode,
    deposit: services.account.deposit,
    withdraw: services.account.withdraw,
    toggleFavorite: services.account.toggleFavorite,
    markNotificationRead: services.account.markNotificationRead,
    markAllNotificationsRead: services.account.markAllNotificationsRead,
    deleteNotification: services.account.deleteNotification,
    deleteAllNotifications: services.account.deleteAllNotifications,
    refresh: services.account.refresh,
  };
}