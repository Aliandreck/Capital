"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { instruments } from "@/lib/mock/markets";
import { clamp } from "@/lib/utils";

export type Quote = {
  symbol: string;
  bid: number;
  ask: number;
  spread: number;
  changePct: number;
  precision: number;
};

export type Quotes = Record<string, Quote>;

function round(value: number, precision: number): number {
  return Number(value.toFixed(precision));
}

export function buildInitialQuotes(): Quotes {
  return Object.fromEntries(
    instruments.map((instrument) => {
      const previousClose =
        instrument.bid / (1 + instrument.changePct / 100);
      return [
        instrument.symbol,
        {
          symbol: instrument.symbol,
          bid: instrument.bid,
          ask: round(instrument.bid + instrument.spread, instrument.precision),
          spread: instrument.spread,
          changePct: instrument.changePct,
          precision: instrument.precision,
        },
      ];
    }),
  );
}

/**
 * Simulated live quotes with a gentle random walk.
 * MOCK — replace with a websocket/REST market feed in phase 2.
 */
export function useMockPrices(intervalMs = 2400): Quotes {
  const [quotes, setQuotes] = useState<Quotes>(buildInitialQuotes);
  const previousCloseRef = useRef<Record<string, number>>(
    Object.fromEntries(
      instruments.map((instrument) => [
        instrument.symbol,
        instrument.bid / (1 + instrument.changePct / 100),
      ]),
    ),
  );

  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === "hidden") {
        return;
      }

      setQuotes((current) => {
        const next: Quotes = {};

        for (const instrument of instruments) {
          const quote = current[instrument.symbol];
          if (!quote) {
            continue;
          }

          const previousClose = previousCloseRef.current[instrument.symbol];
          const drift = (Math.random() - 0.5) * instrument.tick * 1.7;
          const bid = round(
            clamp(
              quote.bid + drift,
              instrument.bid * 0.994,
              instrument.bid * 1.006,
            ),
            instrument.precision,
          );

          next[instrument.symbol] = {
            ...quote,
            bid,
            ask: round(bid + instrument.spread, instrument.precision),
            changePct: ((bid - previousClose) / previousClose) * 100,
          };
        }

        return next;
      });
    };

    const timer = window.setInterval(tick, intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);

  return quotes;
}

export function useQuoteMap(): Record<string, Quote> {
  const quotes = useMockPrices();
  return useMemo(() => quotes, [quotes]);
}