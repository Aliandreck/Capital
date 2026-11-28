// MOCK — replace with real OHLC candles from your market-data provider.

export type Candle = {
  /** Unix timestamp in seconds (candle open time). */
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
};

function hashSeed(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let state = seed;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type GenerateCandlesArgs = {
  symbol: string;
  lastPrice: number;
  count?: number;
  intervalSec?: number;
  volatility?: number;
  endTime?: number;
};

/**
 * Deterministic pseudo-random candles ending exactly at `lastPrice`
 * so the simulated chart lines up with the simulated quote.
 */
export function generateCandles({
  symbol,
  lastPrice,
  count = 96,
  intervalSec = 300,
  volatility = 0.0014,
  endTime,
}: GenerateCandlesArgs): Candle[] {
  const random = mulberry32(hashSeed(symbol) ^ count ^ intervalSec);
  const alignedEnd =
    Math.floor((endTime ?? Date.now() / 1000) / intervalSec) * intervalSec;

  const closes: number[] = [lastPrice];
  for (let index = 1; index < count; index += 1) {
    const drifted = closes[index - 1] / (1 + (random() - 0.5) * volatility * 2);
    closes.push(drifted);
  }
  closes.reverse();

  const candles: Candle[] = [];
  for (let index = 0; index < count; index += 1) {
    const open = index === 0 ? closes[0] * (1 - random() * volatility) : closes[index - 1];
    const close = closes[index];
    const high = Math.max(open, close) * (1 + random() * volatility * 0.55);
    const low = Math.min(open, close) * (1 - random() * volatility * 0.55);

    candles.push({
      time: alignedEnd - (count - 1 - index) * intervalSec,
      open,
      high,
      low,
      close,
    });
  }

  return candles;
}