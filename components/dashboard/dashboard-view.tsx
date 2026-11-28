"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";

import { useMarkets } from "@/components/market-provider";
import { AccountSummary } from "./account-summary";
import { ChartPanel } from "./chart-panel";
import { OpenPositions } from "./open-positions";
import { QuickTrade } from "./quick-trade";
import { Watchlist } from "./watchlist";

export function DashboardView() {
  const quotes = useMarkets();
  const [selectedSymbol, setSelectedSymbol] = useState("XAUUSD");

  const quote = quotes[selectedSymbol];

  if (!quote) {
    return null;
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Dashboard</p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight sm:text-[28px]">
            Your trading overview
          </h1>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Demo account · simulated prices refresh every few seconds.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-panel px-3 py-1.5 text-[11px] text-muted-foreground">
            <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-primary" />
            Demo feed
          </span>
          <Badge variant="outline" className="text-[9px]">
            USD
          </Badge>
        </div>
      </div>

      <AccountSummary />

      <div className="grid gap-4 xl:grid-cols-12 xl:gap-5">
        <div className="xl:col-span-8">
          <ChartPanel symbol={selectedSymbol} quote={quote} />
        </div>
        <div className="xl:col-span-4">
          <QuickTrade symbol={selectedSymbol} quote={quote} />
        </div>
        <div className="xl:col-span-7">
          <Watchlist
            quotes={quotes}
            selectedSymbol={selectedSymbol}
            onSelect={setSelectedSymbol}
          />
        </div>
        <div className="xl:col-span-5">
          <OpenPositions />
        </div>
      </div>

      <p className="px-1 text-[10px] leading-relaxed text-muted-foreground/60">
        Demo environment — balances, prices, and trades are simulated and not
        real market data. Nothing here is investment advice. Trading involves
        significant risk.
      </p>
    </div>
  );
}