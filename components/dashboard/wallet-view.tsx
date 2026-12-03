"use client";

import { useState } from "react";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Banknote,
  CreditCard,
  Receipt,
  Smartphone,
} from "lucide-react";

import { DepositModal } from "@/components/dashboard/deposit-modal";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatKes, kesFromUsd } from "@/lib/currency";
import { useAccount } from "@/lib/hooks/use-account";
import { useFlash } from "@/lib/hooks/use-flash";
import { cn, formatMoney } from "@/lib/utils";

const methodIcons = {
  Card: CreditCard,
  "Bank transfer": Banknote,
  "Mobile money": Smartphone,
  "M-Pesa": Smartphone,
} as const;

export function WalletView() {
  const { balance, transactions, mode } = useAccount();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"deposit" | "withdraw">("deposit");
  const flash = useFlash(balance);

  const deposited = transactions
    .filter((item) => item.type === "deposit")
    .reduce((total, item) => total + item.amount, 0);
  const withdrawn = transactions
    .filter((item) => item.type === "withdraw")
    .reduce((total, item) => total + item.amount, 0);

  function openWith(nextTab: "deposit" | "withdraw") {
    setTab(nextTab);
    setOpen(true);
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="eyebrow">Wallet</p>
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight sm:text-[28px]">
          Funds &amp; transactions
        </h1>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Move money in and out of your trading account.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <Card className="relative overflow-hidden p-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(255,207,1,0.12),transparent_60%)]"
          />
          <div className="relative">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                Available balance
              </p>
              <Badge variant="outline" className="font-mono text-[9px]">
                USD
              </Badge>
            </div>
            <p
              className={cn(
                "mt-3 font-mono text-[34px] font-medium leading-none tracking-tight tabular-nums sm:text-[38px]",
                flash === "flash-up" && "animate-flash-up",
                flash === "flash-down" && "animate-flash-down",
              )}
            >
              {formatMoney(balance)}
            </p>
            <p className="mt-1.5 text-[12px] text-muted-foreground">
              ≈ {formatKes(kesFromUsd(balance))}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button type="button" onClick={() => openWith("deposit")}>
                <ArrowDownToLine aria-hidden="true" />
                Deposit
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => openWith("withdraw")}
              >
                <ArrowUpFromLine aria-hidden="true" />
                Withdraw
              </Button>
            </div>
            <p className="mt-4 text-[10px] text-muted-foreground/60">
              {mode === "live"
                ? "Live account. Deposits are processed through M-Pesa; withdrawals are not enabled yet."
                : "Demo funds. No live payment provider is connected."}
            </p>
          </div>
        </Card>

        <div className="grid grid-cols-2 gap-4">
          <Card className="p-5">
            <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              Total deposits
            </p>
            <p className="mt-2 font-mono text-xl font-medium tabular-nums text-brand">
              {formatMoney(deposited)}
            </p>
            <p className="mt-1 text-[10px] text-muted-foreground/60">
              {transactions.filter((item) => item.type === "deposit").length}{" "}
              movements
            </p>
          </Card>
          <Card className="p-5">
            <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              Total withdrawals
            </p>
            <p className="mt-2 font-mono text-xl font-medium tabular-nums">
              {formatMoney(withdrawn)}
            </p>
            <p className="mt-1 text-[10px] text-muted-foreground/60">
              {transactions.filter((item) => item.type === "withdraw").length}{" "}
              movements
            </p>
          </Card>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-line/70 px-5 py-4">
          <div>
            <p className="text-sm font-semibold">Transactions</p>
            <p className="text-[11px] text-muted-foreground">
              Deposits and withdrawals on this account
            </p>
          </div>
          <Badge variant="outline" className="text-[9px]">
            {transactions.length}
          </Badge>
        </div>

        {transactions.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="No transactions yet"
            description="Your deposits and withdrawals will be listed here with timestamps and methods."
            action={
              <Button type="button" size="sm" onClick={() => openWith("deposit")}>
                Make a deposit
              </Button>
            }
          />
        ) : (
          <ul className="divide-y divide-line/60">
            {transactions.map((item) => {
              const Icon =
                methodIcons[item.method as keyof typeof methodIcons] ?? Banknote;
              const positive = item.type === "deposit";
              return (
                <li
                  key={item.id}
                  className="flex items-center gap-3 px-5 py-3.5"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line bg-panel-soft">
                    <Icon className="h-4 w-4 text-brand" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium capitalize">
                      {item.type}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      {item.method}
                      {item.kesAmount !== undefined
                        ? ` · ${formatKes(item.kesAmount)}`
                        : ""}{" "}
                      ·{" "}
                      {new Intl.DateTimeFormat("en-US", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      }).format(item.createdAt)}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "font-mono text-[13px] font-medium tabular-nums",
                      positive ? "text-brand" : "text-loss",
                    )}
                  >
                    {positive ? "+" : "−"}
                    {formatMoney(item.amount)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <DepositModal open={open} onOpenChange={setOpen} defaultTab={tab} />
    </div>
  );
}