import { NextResponse } from "next/server";

import { isKnownSymbol } from "@/lib/mock/markets";

export const dynamic = "force-dynamic";

const OANDA_HOST = "https://api-fxpractice.oanda.com";

const ALLOWED_GRANULARITIES = new Set([
  "M5",
  "M15",
  "H1",
  "H4",
  "D",
]);

type OandaCandle = {
  time: string;
  complete: boolean;
  mid?: { o: string; h: string; l: string; c: string };
};

type OandaResponse = {
  candles?: OandaCandle[];
  errorMessage?: string;
};

function toOandaInstrument(symbol: string): string {
  return `${symbol.slice(0, 3)}_${symbol.slice(3)}`;
}

/**
 * Proxies OANDA practice candles so the API token stays server-side.
 * Returns 503 when no token is configured; clients fall back to
 * synthetic candles.
 */
export async function GET(request: Request) {
  const token = process.env.OANDA_API_TOKEN;
  if (!token) {
    return NextResponse.json(
      { error: "Live candles are not configured." },
      { status: 503 },
    );
  }

  const url = new URL(request.url);
  const symbol = (url.searchParams.get("symbol") ?? "").toUpperCase();
  const granularity = url.searchParams.get("granularity") ?? "H1";
  const countParam = Number(url.searchParams.get("count") ?? 110);
  const count = Number.isFinite(countParam)
    ? Math.min(Math.max(Math.trunc(countParam), 20), 300)
    : 110;

  if (!isKnownSymbol(symbol) || !ALLOWED_GRANULARITIES.has(granularity)) {
    return NextResponse.json(
      { error: "Unsupported instrument or granularity." },
      { status: 400 },
    );
  }

  const instrument = toOandaInstrument(symbol);

  try {
    const response = await fetch(
      `${OANDA_HOST}/v3/instruments/${instrument}/candles?granularity=${granularity}&count=${count}&price=M`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        cache: "no-store",
      },
    );

    if (!response.ok) {
      return NextResponse.json(
        { error: "Candle provider request failed." },
        { status: 502 },
      );
    }

    const payload = (await response.json()) as OandaResponse;
    const candles = (payload.candles ?? [])
      .filter((candle) => candle.complete && candle.mid)
      .map((candle) => ({
        time: Math.floor(new Date(candle.time).getTime() / 1000),
        open: Number(candle.mid!.o),
        high: Number(candle.mid!.h),
        low: Number(candle.mid!.l),
        close: Number(candle.mid!.c),
      }));

    if (candles.length === 0) {
      return NextResponse.json(
        { error: "No candles returned." },
        { status: 502 },
      );
    }

    return NextResponse.json(
      { candles },
      {
        headers: {
          "Cache-Control": "public, max-age=30, stale-while-revalidate=60",
        },
      },
    );
  } catch {
    return NextResponse.json(
      { error: "Candle provider unavailable." },
      { status: 502 },
    );
  }
}