"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRightLeft,
  ChartCandlestick,
  LayoutDashboard,
  Menu,
  Receipt,
  Settings,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Wordmark } from "@/components/wordmark";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { demoAccount } from "@/lib/mock/account";
import { cn } from "@/lib/utils";

type NavItem = {
  label: string;
  icon: LucideIcon;
  href?: string;
  soon?: boolean;
};

const navItems: NavItem[] = [
  { label: "Overview", icon: LayoutDashboard, href: "/dashboard" },
  { label: "Markets", icon: ChartCandlestick, soon: true },
  { label: "Trade", icon: ArrowRightLeft, soon: true },
  { label: "Wallet", icon: Wallet, soon: true },
  { label: "Positions", icon: Receipt, soon: true },
  { label: "Settings", icon: Settings, soon: true },
];

function announceComingSoon() {
  toast.info("Coming soon", {
    description: "This section isn't included in the Phase 1 prototype.",
  });
}

function AccountChip({ email }: { email: string }) {
  const initial = email.charAt(0).toUpperCase() || "D";

  return (
    <div className="mx-3 mt-4 rounded-xl border border-line bg-panel p-3">
      <div className="flex items-center gap-2.5">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-primary/20 bg-primary/10 text-[11px] font-semibold uppercase text-brand">
          {initial}
        </span>
        <div className="min-w-0">
          <p className="truncate text-xs font-medium">Demo account</p>
          <p className="truncate text-[10px] text-muted-foreground">{email}</p>
        </div>
      </div>
    </div>
  );
}

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Dashboard" className="space-y-1 px-3">
      <p className="eyebrow px-3 pb-2 pt-1">Workspace</p>
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = item.href === "/dashboard";

        if (item.soon) {
          return (
            <button
              key={item.label}
              type="button"
              onClick={announceComingSoon}
              className="group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13px] text-muted-foreground transition-colors hover:bg-foreground/[0.035] hover:text-foreground"
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="flex-1">{item.label}</span>
              <span className="rounded border border-line px-1.5 py-0.5 text-[9px] uppercase tracking-wide text-muted-foreground/60">
                Soon
              </span>
            </button>
          );
        }

        return (
          <Link
            key={item.label}
            href={item.href ?? "/dashboard"}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] transition-colors",
              active
                ? "bg-primary/[0.09] font-medium text-foreground ring-1 ring-inset ring-primary/20"
                : "text-muted-foreground hover:bg-foreground/[0.035] hover:text-foreground",
            )}
          >
            {active ? (
              <span
                aria-hidden="true"
                className="absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-full bg-primary"
              />
            ) : null}
            <Icon
              className={cn("h-4 w-4 shrink-0", active && "text-brand")}
              aria-hidden="true"
            />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarBody({
  email,
  onNavigate,
}: {
  email: string;
  onNavigate?: () => void;
}) {
  const marginUsedPct =
    (demoAccount.usedMargin / demoAccount.equity) * 100;

  return (
    <div className="flex h-full min-h-0 flex-col bg-panel-soft">
      <div className="flex h-16 shrink-0 items-center border-b border-line/70 px-5">
        <Link
          href="/"
          aria-label="capitalT home"
          className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onClick={onNavigate}
        >
          <Wordmark size="sm" />
        </Link>
      </div>

      <AccountChip email={email} />

      <div className="no-scrollbar mt-5 flex-1 overflow-y-auto pb-4">
        <SidebarNav onNavigate={onNavigate} />

        <div className="mx-3 mt-6">
          <p className="eyebrow px-3 pb-2">Account</p>
          <div className="rounded-xl border border-line bg-panel p-3">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-muted-foreground">Margin used</span>
              <span className="font-mono tabular-nums">
                {marginUsedPct.toFixed(1)}%
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-foreground/[0.06]">
              <div
                className="h-full rounded-full bg-primary/80"
                style={{ width: `${Math.min(100, marginUsedPct)}%` }}
              />
            </div>
            <p className="mt-2 text-[10px] text-muted-foreground/60">
              {demoAccount.accountNumber}
            </p>
          </div>
        </div>
      </div>

      <div className="shrink-0 border-t border-line/70 p-3">
        <div className="flex items-center gap-2 rounded-lg border border-primary/15 bg-primary/[0.06] px-3 py-2.5">
          <Badge variant="success" className="px-1.5 text-[9px]">
            Demo
          </Badge>
          <p className="text-[10px] leading-tight text-muted-foreground">
            No real funds or orders
          </p>
        </div>
      </div>
    </div>
  );
}

export function Sidebar({ email }: { email: string }) {
  return (
    <aside className="fixed bottom-0 left-0 top-0 z-30 hidden w-64 border-r border-line/70 lg:block">
      <SidebarBody email={email} />
    </aside>
  );
}

export function MobileSidebar({ email }: { email: string }) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          aria-label="Open dashboard navigation"
        >
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[17rem] p-0">
        <SheetHeader className="sr-only">
          <SheetTitle>Dashboard navigation</SheetTitle>
          <SheetDescription>Navigate the capitalT demo workspace.</SheetDescription>
        </SheetHeader>
        <SidebarBody email={email} onNavigate={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}