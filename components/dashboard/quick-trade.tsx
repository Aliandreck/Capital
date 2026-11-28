"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Quote } from "@/lib/hooks/use-mock-prices";
import { getInstrument } from "@/lib/mock/markets";
import { cn, formatMoney, formatPrice } from "@/lib/utils";

const lotPresets = ["0.01", "0.10", "0.50", "1.00"];
const LEVERAGE = 100;

type QuickTradeProps = {
  symbol: string;
  quote: Quote;
};

export function QuickTrade({ symbol, quote }: QuickTradeProps) {
  const instrument = getInstrument(symbol);
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [lots, setLots] = useState("0.10");
  const [stopLoss, setStopLoss] = useState("");
  const [takeProfit, setTakeProfit] = useState("");
  const [lotError, setLotError] = useState<string | null>(null);

  const lotsValue = Number.parseFloat(lots);
  const validLots = Number.isFinite(lotsValue) && lotsValue > 0;
  const exposure = validLots
    ? lotsValue * instrument.contractSize * quote.ask
    : 0;
  const margin = exposure / LEVERAGE;
  const spreadCost = validLots
    ? lotsValue * instrument.contractSize * quote.spread
    : 0;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!Number.isFinite(lotsValue) || lotsValue <= 0) {
      setLotError("Enter a lot size greater than 0.");
      return;
    }
    if (lotsValue > 50) {
      setLotError("Maximum 50 lots.");
      return;
    }
    setLotError(null);

    toast("Trading isn't enabled in this demo", {
      description: `${side === "buy" ? "Buy" : "Sell"} ${lotsValue.toFixed(2)} lots of ${symbol} was not sent to any broker.`,
    });
  }

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="flex-row items-start justify-between space-y-0 pb-4">
        <div className="space-y-1">
          <CardTitle>Quick trade</CardTitle>
          <CardDescription className="text-xs">
            Draft an order ticket (not executed)
          </CardDescription>
        </div>
        <Badge variant="outline" className="text-[9px]">
          Demo
        </Badge>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="flex items-center justify-between gap-3 rounded-lg border border-line bg-panel-soft px-3 py-2.5">
            <div>
              <p className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                Instrument
              </p>
              <p className="mt-0.5 text-[13px] font-medium">{symbol}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                Bid / Ask
              </p>
              <p className="mt-0.5 font-mono text-[11px] tabular-nums text-foreground/85">
                {formatPrice(quote.bid, instrument.precision)} /{" "}
                {formatPrice(quote.ask, instrument.precision)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Order side">
            <button
              type="button"
              onClick={() => setSide("buy")}
              aria-pressed={side === "buy"}
              className={cn(
                "h-10 rounded-lg border text-[13px] font-semibold transition-colors",
                side === "buy"
                  ? "border-primary bg-primary text-primary-foreground shadow-[0_4px_16px_-6px_rgba(255,207,1,0.6)]"
                  : "border-line text-muted-foreground hover:border-line/80 hover:text-foreground",
              )}
            >
              Buy / Long
            </button>
            <button
              type="button"
              onClick={() => setSide("sell")}
              aria-pressed={side === "sell"}
              className={cn(
                "h-10 rounded-lg border text-[13px] font-semibold transition-colors",
                side === "sell"
                  ? "border-loss bg-loss text-background shadow-[0_4px_16px_-6px_rgba(255,90,90,0.55)]"
                  : "border-line text-muted-foreground hover:border-line/80 hover:text-foreground",
              )}
            >
              Sell / Short
            </button>
          </div>

          <div className="space-y-2">
            <Label htmlFor="lot-size">Lot size</Label>
            <div className="relative">
              <Input
                id="lot-size"
                name="lot-size"
                type="number"
                inputMode="decimal"
                min="0.01"
                step="0.01"
                value={lots}
                onChange={(event) => {
                  setLots(event.target.value);
                  if (lotError) {
                    setLotError(null);
                  }
                }}
                aria-invalid={Boolean(lotError)}
                aria-describedby={lotError ? "lot-error" : undefined}
                className="pr-14 font-mono tabular-nums"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-muted-foreground">
                lots
              </span>
            </div>
            <div className="flex gap-1.5">
              {lotPresets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setLots(preset);
                    setLotError(null);
                  }}
                  className={cn(
                    "rounded-md border px-2 py-1 font-mono text-[10px] transition-colors",
                    lots === preset
                      ? "border-primary/40 bg-primary/10 text-brand"
                      : "border-line text-muted-foreground hover:text-foreground",
                  )}
                >
                  {preset}
                </button>
              ))}
            </div>
            {lotError ? (
              <p id="lot-error" className="text-xs text-loss" role="alert">
                {lotError}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-2">
              <Label htmlFor="stop-loss" className="text-xs">
                Stop loss
              </Label>
              <Input
                id="stop-loss"
                name="stop-loss"
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                placeholder="Optional"
                value={stopLoss}
                onChange={(event) => setStopLoss(event.target.value)}
                className="font-mono text-xs tabular-nums"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="take-profit" className="text-xs">
                Take profit
              </Label>
              <Input
                id="take-profit"
                name="take-profit"
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                placeholder="Optional"
                value={takeProfit}
                onChange={(event) => setTakeProfit(event.target.value)}
                className="font-mono text-xs tabular-nums"
              />
            </div>
          </div>

          <dl className="space-y-1.5 rounded-lg border border-line/80 bg-panel-soft/60 p-3 text-[11px]">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Est. notional</dt>
              <dd className="font-mono tabular-nums text-foreground/90">
                {formatMoney(exposure)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">
                Est. margin (1:{LEVERAGE})
              </dt>
              <dd className="font-mono tabular-nums text-foreground/90">
                {formatMoney(margin)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Spread cost</dt>
              <dd className="font-mono tabular-nums text-foreground/90">
                {formatMoney(spreadCost)}
              </dd>
            </div>
          </dl>

          <Button
            type="submit"
            variant={side === "buy" ? "default" : "destructive"}
            className="h-10 w-full"
          >
            {side === "buy" ? "Place buy order" : "Place sell order"} ·{" "}
            {validLots ? lotsValue.toFixed(2) : "0.00"} lots
          </Button>

          <p className="text-center text-[10px] leading-relaxed text-muted-foreground/60">
            Demo only — no order is sent to a broker. SL / TP are not enforced.
          </p>
        </form>
      </CardContent>
    </Card>
  );
}