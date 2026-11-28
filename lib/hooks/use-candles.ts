"use client";

import { useEffect, useMemo, useState } from "react";

import type { Candle } from "@/lib/mock/ohlc";
import { generateCandles } from "@/lib/mock/ohlc";

const CACHE_PREFIX = "capitalt.candles.";
const CACHE_TTL = 60_000;

type UseCandlesArgs = {
  symbol: string;
  lastPrice: number;
  count: number;
  intervalSec: number;
  volatility: number;
  granularity: string;
};

type Cached = { at: number; candles: Candle[] };

type CandlePayload = { candles?: Candle[] };

/**
 * Live OHLC candles through the /api/candles proxy, falling back to
 * deterministic synthetic candles. Disabled unless
 * NEXT_PUBLIC_USE_LIVE_DATA=true.
 */
export function useCandles({
  symbol,
  lastPrice,
  count,
  intervalSec,
  volatility,
  granularity,
}: UseCandlesArgs) {
  const enabled = process.env.NEXT_PUBLIC_USE_LIVE_DATA === "true";
  const [liveCandles, setLiveCandles] = useState<Candle[] | null>(null);
  const [loading, setLoading] = useState(enabled);

  const synthetic = useMemo(
    () =>
      generateCandles({
        symbol,
        lastPrice,
        count,
        intervalSec,
        volatility,
      }),
    [symbol, lastPrice, count, intervalSec, volatility],
  );

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const cacheKey = `${CACHE_PREFIX}${symbol}.${granularity}.${count}`;

    try {
      const cached = window.sessionStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached) as Cached;
        if (Date.now() - parsed.at < CACHE_TTL && parsed.candles.length > 0) {
          setLiveCandles(parsed.candles);
          setLoading(false);
          return () => controller.abort();
        }
      }
    } catch {
      // Ignore storage failures.
    }

    setLoading(true);
    fetch(
      `/api/candles?symbol=${symbol}&granularity=${granularity}&count=${count}`,
      { signal: controller.signal },
    )
      .then((response) => (response.ok ? response.json() : null))
      .then((payload: CandlePayload | null) => {
        if (payload?.candles && payload.candles.length > 0) {
          setLiveCandles(payload.candles);
          window.sessionStorage.setItem(
            cacheKey,
            JSON.stringify({
              at: Date.now(),
              candles: payload.candles,
            } satisfies Cached),
          );
        }
      })
      .catch(() => {
        // Keep synthetic candles.
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [enabled, symbol, granularity, count]);

  return {
    candles: liveCandles ?? synthetic,
    live: Boolean(liveCandles),
    loading: enabled && loading,
  };
}