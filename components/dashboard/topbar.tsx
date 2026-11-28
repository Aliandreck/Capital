"use client";

import type { FormEvent } from "react";
import Link from "next/link";
import {
  Bell,
  ChevronDown,
  LogOut,
  Search,
  Settings,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";

import { Wordmark } from "@/components/wordmark";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { mockNotifications } from "@/lib/mock/account";
import { MobileSidebar } from "./sidebar";

function comingSoon() {
  toast.info("Coming soon", {
    description: "This section isn't included in the Phase 1 prototype.",
  });
}

export function Topbar({ email }: { email: string }) {
  const initial = email.charAt(0).toUpperCase() || "D";

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    toast.info("Market search is coming soon", {
      description: "Use the watchlist to switch instruments for now.",
    });
  }

  return (
    <div className="sticky top-9 z-30 flex h-16 items-center gap-2 border-b border-line/70 bg-background/85 px-3 backdrop-blur-xl sm:gap-3 sm:px-6 lg:px-8">
      <MobileSidebar email={email} />

      <Link
        href="/"
        aria-label="capitalT home"
        className="rounded-md lg:hidden"
      >
        <Wordmark size="sm" showMark={false} />
      </Link>

      <form
        onSubmit={handleSearch}
        role="search"
        className="relative hidden w-full max-w-sm md:block"
      >
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          placeholder="Search markets…"
          aria-label="Search markets"
          className="h-9 rounded-lg bg-panel pl-9 pr-14 text-[13px]"
        />
        <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-line bg-panel-soft px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground/70">
          ⌘K
        </kbd>
      </form>

      <div className="ml-auto flex items-center gap-1 sm:gap-1.5">
        <Badge
          variant="outline"
          className="mr-1 hidden items-center gap-1.5 md:inline-flex"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
          Simulated
        </Badge>

        <ThemeToggle />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              aria-label="Notifications"
            >
              <Bell />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-primary ring-2 ring-background" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[19rem]">
            <DropdownMenuLabel className="flex items-center justify-between">
              <span>Notifications</span>
              <span className="text-[10px] font-normal text-muted-foreground/60">
                Sample
              </span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <div className="space-y-1">
              {mockNotifications.map((notification) => (
                <div
                  key={notification.id}
                  className="rounded-lg px-2.5 py-2.5 transition-colors hover:bg-accent/60"
                >
                  <div className="flex items-start gap-2.5">
                    <span className="mt-1 grid h-6 w-6 shrink-0 place-items-center rounded-md border border-line bg-panel-soft">
                      <ShieldCheck
                        className="h-3 w-3 text-primary"
                        aria-hidden="true"
                      />
                    </span>
                    <div>
                      <p className="text-[13px] font-medium">
                        {notification.title}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                        {notification.body}
                      </p>
                      <p className="mt-1 text-[10px] text-muted-foreground/60">
                        {notification.time}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex h-9 items-center gap-1.5 rounded-full border border-line bg-foreground/[0.03] py-1 pl-1 pr-1.5 text-xs transition-colors hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:pr-2.5"
              aria-label="Account menu"
            >
              <span className="grid h-7 w-7 place-items-center rounded-full bg-primary/15 text-[11px] font-semibold uppercase text-primary">
                {initial}
              </span>
              <ChevronDown
                className="hidden h-3 w-3 text-muted-foreground sm:block"
                aria-hidden="true"
              />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuLabel className="space-y-0.5">
              <p className="truncate text-[13px] font-medium text-foreground">
                {email}
              </p>
              <p className="text-[10px] font-normal text-muted-foreground">
                Demo account · Standard
              </p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={comingSoon}>
              <Settings aria-hidden="true" />
              Account settings
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={comingSoon}>
              <ShieldCheck aria-hidden="true" />
              Security &amp; sessions
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <form action="/auth/signout" method="post">
              <DropdownMenuItem asChild>
                <button
                  type="submit"
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-loss outline-none transition-colors hover:bg-loss/10 focus:bg-loss/10"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign out
                </button>
              </DropdownMenuItem>
            </form>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}