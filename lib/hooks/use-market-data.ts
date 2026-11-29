"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

import { useDataMode } from "@/lib/hooks/use-data-mode";
import { getServices } from "@/lib/services";
import type {
  Candle,
  CandleRequest,
  CandleResult,
  DataMode,
  Quotes,
} from "@/lib/services/types";

export type MarketDataState = {
  quotes: Quotes;
  mode: DataMode;
};

export type MarketCandlesState = CandleResult & {
  loading: boolean;
};

export function useMarketData(): MarketDataState {
  const mode = useDataMode();
  const services = getServices(mode);
  const quotes = useSyncExternalStore(
    services.marketData.subscribeQuotes,
    services.marketData.getQuotes,
    services.marketData.getServerQuotes,
  );

  return { quotes, mode };
}

export function useMarketCandles(request: CandleRequest): MarketCandlesState {
  const mode = useDataMode();
  const services = getServices(mode);
  const { symbol, lastPrice, count, intervalSec, volatility, granularity } =
    request;

  const fallback = useMemo(
    () =>
      services.marketData.getCandles({
        symbol,
        lastPrice,
        count,
        intervalSec,
        volatility,
        granularity,
      }),
    [services, symbol, lastPrice, count, intervalSec, volatility, granularity],
  );

  const [remote, setRemote] = useState<Candle[] | null>(null);
  const [live, setLive] = useState(false);
  const [loading, setLoading] = useState(services.mode === "live");

  useEffect(() => {
    let cancelled = false;
    setLoading(services.mode === "live");

    services.marketData
      .fetchCandles({
        symbol,
        lastPrice,
        count,
        intervalSec,
        volatility,
        granularity,
      })
      .then((result) => {
        if (cancelled) {
          return;
        }
        if (result.live) {
          setRemote(result.candles);
          setLive(true);
        }
      })
      .catch(() => {
        // Keep the deterministic fallback candles.
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [services, symbol, lastPrice, count, intervalSec, volatility, granularity]);

  return { candles: remote ?? fallback, live, loading };
}