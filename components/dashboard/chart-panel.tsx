"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";

import { ChartSkeleton } from "@/components/charts/chart-skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useMarketCandles } from "@/lib/hooks/use-market-data";
import type { Quote } from "@/lib/services/types";
import { getInstrument } from "@/lib/mock/markets";
import { formatPips, spreadPips } from "@/lib/trading/calc";
import { cn, formatPrice, formatSignedPercent } from "@/lib/utils";

const PriceChart = dynamic(
  () =>
    import("@/components/charts/price-chart").then((mod) => mod.PriceChart),
  {
    ssr: false,
    loading: () => <ChartSkeleton />,
  },
);

const timeframes = [
  { label: "5m", seconds: 300, volatility: 0.0007, granularity: "M5" },
  { label: "15m", seconds: 900, volatility: 0.001, granularity: "M15" },
  { label: "1h", seconds: 3600, volatility: 0.0015, granularity: "H1" },
  { label: "4h", seconds: 14400, volatility: 0.0022, granularity: "H4" },
  { label: "1D", seconds: 86400, volatility: 0.0032, granularity: "D" },
] as const;

type Timeframe = (typeof timeframes)[number];

type ChartPanelProps = {
  symbol: string;
  quote: Quote;
};

export function ChartPanel({ symbol, quote }: ChartPanelProps) {
  const instrument = getInstrument(symbol);
  const [timeframeLabel, setTimeframeLabel] = useState<Timeframe["label"]>("1h");

  const timeframe =
    timeframes.find((item) => item.label === timeframeLabel) ?? timeframes[2];

  const candles = useMarketCandles({
    symbol,
    lastPrice: instrument.bid,
    count: 110,
    intervalSec: timeframe.seconds,
    volatility: timeframe.volatility,
    granularity: timeframe.granularity,
  });

  const positive = quote.changePct >= 0;
  const ChangeIcon = positive ? ArrowUpRight : ArrowDownRight;

  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <CardHeader className="gap-4 pb-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <CardTitle className="text-lg">{symbol}</CardTitle>
              <Badge variant="outline" className="text-[9px]">
                {instrument.category}
              </Badge>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {instrument.name}
            </p>

            <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-mono text-[26px] font-medium leading-none tabular-nums">
                {formatPrice(quote.bid, instrument.precision)}
              </span>
              <span
                className={cn(
                  "inline-flex items-center gap-0.5 font-mono text-xs font-medium tabular-nums",
                  positive ? "text-brand" : "text-loss",
                )}
              >
                <ChangeIcon className="h-3.5 w-3.5" aria-hidden="true" />
                {formatSignedPercent(quote.changePct)}
              </span>
              <span className="text-[10px] text-muted-foreground">
                Spread {formatPips(spreadPips(instrument, quote.spread))}
              </span>
            </div>
          </div>

          <div
            role="group"
            aria-label="Chart timeframe"
            className="flex items-center gap-0.5 rounded-lg border border-line bg-panel-soft p-0.5"
          >
            {timeframes.map((item) => {
              const active = item.label === timeframeLabel;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setTimeframeLabel(item.label)}
                  aria-pressed={active}
                  className={cn(
                    "rounded-md px-2 py-1 font-mono text-[10px] transition-colors",
                    active
                      ? "bg-accent text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col px-2 pb-3 sm:px-3">
        <div className="min-h-[300px] flex-1">
          <PriceChart
            candles={candles.candles}
            livePrice={quote.bid}
            precision={instrument.precision}
            intervalSec={timeframe.seconds}
          />
        </div>
        <div className="flex items-center justify-between gap-3 px-2 pt-2 text-[10px] text-muted-foreground/60">
          <span>
            OHLC · {timeframe.label} candles
          </span>
          <span className="hidden sm:inline">
            {candles.loading
              ? "Loading candles…"
              : candles.live
                ? "Live candles · last bar updates"
                : "Synthetic candles · last bar updates"}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}