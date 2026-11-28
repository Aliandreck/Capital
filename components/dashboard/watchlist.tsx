"use client";

import { ArrowDownRight, ArrowUpRight, Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tooltip } from "@/components/ui/tooltip";
import type { Quotes } from "@/lib/hooks/use-mock-prices";
import { getInstrument, watchlistSymbols } from "@/lib/mock/markets";
import { cn, formatPrice, formatSignedPercent } from "@/lib/utils";

type WatchlistProps = {
  quotes: Quotes;
  selectedSymbol: string;
  onSelect: (symbol: string) => void;
};

export function Watchlist({
  quotes,
  selectedSymbol,
  onSelect,
}: WatchlistProps) {
  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <CardHeader className="flex-row items-start justify-between space-y-0 pb-4">
        <div className="space-y-1">
          <CardTitle>Watchlist</CardTitle>
          <CardDescription className="text-xs">
            Select an instrument to load the chart
          </CardDescription>
        </div>
        <Tooltip content="Custom watchlists are coming soon">
          <span tabIndex={0} className="inline-flex">
            <Button
              variant="outline"
              size="icon"
              disabled
              aria-label="Add instrument (coming soon)"
            >
              <Plus aria-hidden="true" />
            </Button>
          </span>
        </Tooltip>
      </CardHeader>

      <CardContent className="flex-1 px-0 pb-0">
        <div className="divide-y divide-line/60 border-t border-line/60">
          {watchlistSymbols.map((symbol) => {
            const instrument = getInstrument(symbol);
            const quote = quotes[symbol];
            if (!quote) {
              return null;
            }

            const selected = selectedSymbol === symbol;
            const positive = quote.changePct >= 0;
            const ChangeIcon = positive ? ArrowUpRight : ArrowDownRight;

            return (
              <button
                key={symbol}
                type="button"
                onClick={() => onSelect(symbol)}
                aria-pressed={selected}
                className={cn(
                  "flex w-full items-center gap-3 border-l-2 px-5 py-3 text-left transition-colors",
                  selected
                    ? "border-primary bg-primary/[0.045]"
                    : "border-transparent hover:bg-foreground/[0.025]",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "grid h-8 w-8 shrink-0 place-items-center rounded-lg border font-mono text-[10px] font-semibold",
                    selected
                      ? "border-primary/30 bg-primary/10 text-primary"
                      : "border-line bg-foreground/[0.03] text-foreground/60",
                  )}
                >
                  {symbol.slice(0, 2)}
                </span>

                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="text-[13px] font-medium">{symbol}</span>
                    {selected ? (
                      <span className="text-[9px] uppercase tracking-wide text-primary">
                        Selected
                      </span>
                    ) : null}
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                    {instrument.name}
                  </span>
                </span>

                <span className="text-right">
                  <span className="block font-mono text-[13px] tabular-nums text-foreground/90">
                    {formatPrice(quote.bid, instrument.precision)}
                  </span>
                  <span
                    className={cn(
                      "mt-0.5 flex items-center justify-end gap-0.5 font-mono text-[10px] tabular-nums",
                      positive ? "text-brand" : "text-loss",
                    )}
                  >
                    <ChangeIcon className="h-3 w-3" aria-hidden="true" />
                    {formatSignedPercent(quote.changePct)}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-line/60 px-5 py-3">
          <span className="flex items-center gap-1.5 text-[10px] text-muted-foreground/70">
            <span className="h-1 w-1 animate-pulse-dot rounded-full bg-primary" />
            Prices simulate locally
          </span>
          <button
            type="button"
            onClick={() =>
              toast.info("Market explorer is coming soon", {
                description: "Only the five demo instruments are available.",
              })
            }
            className="text-[10px] font-medium text-primary/80 transition-colors hover:text-primary"
          >
            Explore markets
          </button>
        </div>
      </CardContent>
    </Card>
  );
}