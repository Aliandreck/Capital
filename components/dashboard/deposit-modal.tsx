"use client";

import { useEffect, useState } from "react";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Banknote,
  CreditCard,
  LoaderCircle,
  Smartphone,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAccount } from "@/lib/hooks/use-account";
import { cn, formatMoney } from "@/lib/utils";

type DepositTab = "deposit" | "withdraw";

const methods = [
  { id: "card", label: "Card", hint: "Visa / Mastercard", icon: CreditCard },
  { id: "bank", label: "Bank transfer", hint: "1–2 business days", icon: Banknote },
  { id: "mobile", label: "Mobile money", hint: "Instant", icon: Smartphone },
];

type DepositModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultTab?: DepositTab;
};

export function DepositModal({
  open,
  onOpenChange,
  defaultTab = "deposit",
}: DepositModalProps) {
  const { balance, deposit, withdraw, mode } = useAccount();
  const [tab, setTab] = useState<DepositTab>(defaultTab);
  const [amount, setAmount] = useState("500");
  const [method, setMethod] = useState("card");
  const [error, setError] = useState<string | null>(null);
  const [stage, setStage] = useState<"form" | "confirm" | "processing">("form");

  useEffect(() => {
    if (open) {
      setTab(defaultTab);
      setStage("form");
      setError(null);
      setAmount("500");
    }
  }, [open, defaultTab]);

  const amountValue = Number.parseFloat(amount);
  const validAmount =
    Number.isFinite(amountValue) && amountValue > 0 && amountValue <= 1_000_000;
  const methodLabel =
    methods.find((item) => item.id === method)?.label ?? "Bank transfer";

  function reset(nextTab: DepositTab) {
    setTab(nextTab);
    setStage("form");
    setError(null);
  }

  function handleSubmit() {
    if (!validAmount) {
      setError("Enter an amount between 1 and 1,000,000.");
      return;
    }
    if (tab === "withdraw" && mode !== "live" && amountValue > balance) {
      setError(`You can withdraw up to ${formatMoney(balance)}.`);
      return;
    }
    setError(null);
    if (tab === "withdraw") {
      setStage("confirm");
      return;
    }
    process();
  }

  async function process() {
    setStage("processing");

    const result =
      tab === "deposit"
        ? await deposit(amountValue, methodLabel)
        : await withdraw(amountValue, methodLabel);

    if (!result.ok) {
      setStage("form");
      if (result.reason === "PAYMENTS_NOT_ENABLED") {
        toast.error("Payments are not yet enabled.");
      } else {
        toast.error(tab === "deposit" ? "Deposit failed" : "Withdrawal failed", {
          description:
            result.reason === "INSUFFICIENT_FUNDS"
              ? "The amount exceeds your available balance."
              : "Check the amount and try again.",
        });
      }
      return;
    }

    if (tab === "deposit") {
      toast.success(`Deposit received`, {
        description: `${formatMoney(amountValue)} via ${methodLabel}. New balance ${formatMoney(balance + amountValue)}.`,
      });
    } else {
      toast.success("Withdrawal requested", {
        description: `${formatMoney(amountValue)} via ${methodLabel}. New balance ${formatMoney(balance - amountValue)}.`,
      });
    }
    setStage("form");
    onOpenChange(false);
  }

  const busy = stage === "processing";

  return (
    <Dialog open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Manage funds</DialogTitle>
          <DialogDescription>
            Balance {formatMoney(balance)} · movements update your account
            instantly.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 grid grid-cols-2 gap-1 rounded-lg border border-line bg-panel-soft p-1">
          {(
            [
              { id: "deposit", label: "Deposit", icon: ArrowDownToLine },
              { id: "withdraw", label: "Withdraw", icon: ArrowUpFromLine },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => reset(item.id)}
                aria-pressed={active}
                disabled={busy}
                className={cn(
                  "inline-flex h-9 items-center justify-center gap-1.5 rounded-md text-[12px] font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="mt-4 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="fund-amount">Amount (USD)</Label>
            <Input
              id="fund-amount"
              type="number"
              inputMode="decimal"
              min="1"
              step="1"
              value={amount}
              onChange={(event) => {
                setAmount(event.target.value);
                setError(null);
              }}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "fund-error" : undefined}
              disabled={busy}
              className="font-mono tabular-nums"
            />
            {error ? (
              <p id="fund-error" className="text-xs text-loss" role="alert">
                {error}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium">Method</p>
            <div className="space-y-1.5" role="radiogroup" aria-label="Funding method">
              {methods.map((item) => {
                const Icon = item.icon;
                const active = method === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setMethod(item.id)}
                    disabled={busy}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left text-[13px] transition-colors",
                      active
                        ? "border-primary/50 bg-primary/[0.07]"
                        : "border-line hover:bg-foreground/[0.025]",
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4",
                        active ? "text-brand" : "text-muted-foreground",
                      )}
                      aria-hidden="true"
                    />
                    <span className="flex-1 font-medium">{item.label}</span>
                    <span className="text-[10px] text-muted-foreground">
                      {item.hint}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {stage === "confirm" ? (
            <div className="rounded-lg border border-loss/30 bg-loss/[0.06] p-3 text-[12px]">
              Withdraw {formatMoney(amountValue)} via {methodLabel}? This cannot
              be reversed.
            </div>
          ) : null}
        </div>

        <DialogFooter>
          {stage === "confirm" ? (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => setStage("form")}
              >
                Back
              </Button>
              <Button type="button" variant="destructive" onClick={process}>
                Confirm withdrawal
              </Button>
            </>
          ) : (
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={busy || !validAmount}
              aria-busy={busy}
              className="w-full sm:w-auto"
            >
              {busy ? (
                <>
                  <LoaderCircle className="animate-spin" aria-hidden="true" />
                  Processing…
                </>
              ) : tab === "deposit" ? (
                `Deposit ${validAmount ? formatMoney(amountValue) : ""}`
              ) : (
                `Withdraw ${validAmount ? formatMoney(amountValue) : ""}`
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}