"use client";

import { Bell, Check, Newspaper, ShieldCheck, TrendingUp } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useTrading } from "@/components/trading-provider";
import { cn } from "@/lib/utils";

export const notifications = [
  {
    id: "welcome",
    title: "Welcome to Xelon Market",
    body: "Your workspace is ready. Set up your profile and explore the markets.",
    time: "Just now",
    icon: ShieldCheck,
  },
  {
    id: "profile",
    title: "Your profile is set up",
    body: "Your account details and preferences are stored securely.",
    time: "2 hours ago",
    icon: Check,
  },
  {
    id: "metals",
    title: "New metal CFDs added: XAGUSD",
    body: "Silver is now available alongside gold with live bid/ask pricing.",
    time: "Yesterday",
    icon: TrendingUp,
  },
  {
    id: "calendar",
    title: "Economic calendar updated",
    body: "This week's forex and metals events are available on the Markets page.",
    time: "2 days ago",
    icon: Newspaper,
  },
] as const;

export function NotificationsPanel({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { readNotifications, markNotificationRead, markAllNotificationsRead } =
    useTrading();
  const unread = notifications.filter(
    (item) => !readNotifications.includes(item.id),
  ).length;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-[min(90vw,24rem)] gap-0 p-0">
        <SheetHeader className="border-b border-line p-5 pr-12">
          <div className="flex items-center justify-between gap-3">
            <SheetTitle>Notifications</SheetTitle>
            <Badge variant="outline" className="text-[9px]">
              {unread} unread
            </Badge>
          </div>
          <SheetDescription className="text-xs">
            Account and market updates.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto">
          <ul className="divide-y divide-line/60">
            {notifications.map((item) => {
              const Icon = item.icon;
              const read = readNotifications.includes(item.id);
              return (
                <li
                  key={item.id}
                  className={cn(
                    "flex gap-3 p-4 transition-colors",
                    !read && "bg-primary/[0.04]",
                  )}
                >
                  <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-line bg-panel-soft">
                    <Icon className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[13px] font-medium">{item.title}</p>
                      {!read ? (
                        <span
                          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
                          aria-label="Unread"
                        />
                      ) : null}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                      {item.body}
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="text-[10px] text-muted-foreground/60">
                        {item.time}
                      </span>
                      {!read ? (
                        <button
                          type="button"
                          onClick={() => markNotificationRead(item.id)}
                          className="text-[10px] font-medium text-brand transition-colors hover:text-brand/80"
                        >
                          Mark as read
                        </button>
                      ) : (
                        <span className="text-[10px] text-muted-foreground/50">
                          Read
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="border-t border-line p-4">
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => markAllNotificationsRead(notifications.map((item) => item.id))}
            disabled={unread === 0}
          >
            <Bell aria-hidden="true" />
            {unread === 0 ? "All caught up" : "Mark all as read"}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}