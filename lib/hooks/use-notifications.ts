"use client";

import { useMemo } from "react";

import { useAccount } from "@/lib/hooks/use-account";
import { buildNotifications, type NotificationItem } from "@/lib/notifications";

export function useNotifications(): {
  items: NotificationItem[];
  unread: number;
  unreadIds: string[];
  markRead: (id: string) => void;
  markAllRead: () => void;
  remove: (id: string) => void;
  removeAll: () => void;
} {
  const {
    requests,
    readNotifications,
    deletedNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
    deleteAllNotifications,
  } = useAccount();

  const items = useMemo(
    () =>
      buildNotifications(requests).filter(
        (item) => !deletedNotifications.includes(item.id),
      ),
    [requests, deletedNotifications],
  );

  const unreadIds = items
    .filter((item) => !readNotifications.includes(item.id))
    .map((item) => item.id);

  return {
    items,
    unread: unreadIds.length,
    unreadIds,
    markRead: markNotificationRead,
    markAllRead: () => markAllNotificationsRead(items.map((item) => item.id)),
    remove: deleteNotification,
    removeAll: () => deleteAllNotifications(items.map((item) => item.id)),
  };
}
