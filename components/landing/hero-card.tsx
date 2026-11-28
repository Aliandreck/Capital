import { ArrowUpRight, Clock } from "lucide-react";

import { MiniCandles } from "@/components/charts/mini-candles";
import { Badge } from "@/components/ui/badge";
import { demoAccount } from "@/lib/mock/account";
import { generateCandles } from "@/lib/mock/ohlc";
import { formatMoney, formatPrice } from "@/lib/utils";

// MOCK — fixed seed so the decorative chart is stable between renders.
const candles = generateCandles({
  symbol: "XAUUSD",
  lastPrice: 3378.4,
  count: 40,
  volatility: 0.00095,
  endTime: 1_780_000_000,
});

export function HeroCard() {
  return (
    <div className="relative mx-auto w-full max-w-[520px] lg:max-w-[540px] lg:scale-[1.04]">
      <div
        aria-hidden="true"
        className="absolute -inset-8 rounded-[2.5rem] bg-primary/[0.055] blur-3xl"
      />

      <div className="relative rounded-2xl border border-line bg-panel/95 p-4 shadow-float backdrop-blur sm:p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-pulse-dot rounded-full bg-primary" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-primary" />
              </span>
              Demo account
              <Badge variant="outline" className="px-1.5 py-0 text-[10px]">
                Standard
              </Badge>
            </div>

            <p className="mt-3.5 text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              Balance
            </p>
            <p className="mt-1 font-mono text-[28px] font-medium leading-none tabular-nums sm:text-[32px]">
              {formatMoney(demoAccount.balance)}
            </p>
            <p className="mt-2 flex items-center gap-1.5 text-xs">
              <span className="inline-flex items-center gap-0.5 font-medium text-brand">
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                {formatMoney(demoAccount.dayPnl)}
              </span>
              <span className="text-muted-foreground">today</span>
            </p>
          </div>

          <div
            aria-hidden="true"
            className="flex items-center gap-0.5 rounded-lg border border-line bg-panel-soft p-0.5 text-[10px]"
          >
            {["5m", "15m", "1h"].map((timeframe) => (
              <span
                key={timeframe}
                className={
                  timeframe === "1h"
                    ? "rounded-md bg-accent px-2 py-1 text-foreground"
                    : "px-2 py-1 text-muted-foreground/70"
                }
              >
                {timeframe}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span className="text-xs font-medium">XAUUSD</span>
            <span className="font-mono text-sm tabular-nums text-foreground/90">
              {formatPrice(3378.4, 2)}
            </span>
          </div>
          <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
            <span>Equity {formatMoney(demoAccount.equity)}</span>
            <span className="hidden sm:inline">
              Margin used {formatMoney(demoAccount.usedMargin)}
            </span>
          </div>
        </div>

        <div className="mt-2 h-36 sm:h-44">
          <MiniCandles
            candles={candles}
            ariaLabel="Illustrative XAUUSD candlestick chart with simulated prices"
          />
        </div>

        <div className="mt-4 rounded-xl border border-line bg-panel-soft p-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-brand/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-brand">
                BUY
              </span>
              <span className="text-xs font-medium">XAUUSD</span>
              <span className="text-[10px] text-muted-foreground">0.50 lots</span>
            </div>
            <span className="font-mono text-xs font-medium text-brand tabular-nums">
              +{formatMoney(412.5)}
            </span>
          </div>
          <div className="mt-2.5 grid grid-cols-3 gap-2 border-t border-line/70 pt-2.5 text-[10px]">
            <div>
              <p className="text-muted-foreground/70">Entry</p>
              <p className="mt-0.5 font-mono text-foreground/90 tabular-nums">
                3,361.20
              </p>
            </div>
            <div>
              <p className="text-muted-foreground/70">Current</p>
              <p className="mt-0.5 font-mono text-foreground/90 tabular-nums">
                3,378.40
              </p>
            </div>
            <div className="flex items-end justify-end gap-1 text-muted-foreground/60">
              <Clock className="h-3 w-3" aria-hidden="true" />
              Simulated
            </div>
          </div>
        </div>
      </div>

      <div className="absolute -left-5 top-40 hidden items-center gap-2.5 rounded-xl border border-line bg-panel/95 px-3 py-2 shadow-panel backdrop-blur md:flex">
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-foreground/[0.04] font-mono text-[9px] font-semibold text-muted-foreground">
          EU
        </span>
        <div>
          <p className="text-[10px] text-muted-foreground">EURUSD</p>
          <p className="font-mono text-xs font-medium tabular-nums">1.16425</p>
        </div>
        <span className="ml-1 font-mono text-[10px] text-brand">+0.11%</span>
      </div>

      <div className="absolute -bottom-5 right-6 hidden items-center gap-2 rounded-xl border border-primary/20 bg-primary/[0.08] px-3 py-2 shadow-panel backdrop-blur sm:flex">
        <span className="h-1.5 w-1.5 rounded-full bg-primary" />
        <p className="text-[11px] font-medium text-brand">
          Live demo feed · simulated
        </p>
      </div>
    </div>
  );
}