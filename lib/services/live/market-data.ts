import { getInstrument, instruments } from "@/lib/mock/markets";
import { generateCandles } from "@/lib/mock/ohlc";
import {
  buildInitialQuotes,
  createDemoMarketDataService,
} from "@/lib/services/demo/market-data";
import type {
  Candle,
  CandleRequest,
  CandleResult,
  MarketDataService,
  Quote,
  Quotes,
} from "@/lib/services/types";

// Legacy host (ws.derivws.com) is retired: it now answers 520 at the edge.
const DERIV_WS_URL = "wss://api.derivws.com/trading/v1/options/ws/public";
const MAX_FAILURES = 3;
const MAX_BACKOFF_MS = 30_000;

const INITIAL_QUOTES = buildInitialQuotes();

const INITIAL_PREVIOUS_CLOSE: Record<string, number> = Object.fromEntries(
  instruments.map((instrument) => [
    instrument.symbol,
    instrument.bid / (1 + instrument.changePct / 100),
  ]),
);

type DerivTick = {
  symbol: string;
  quote: number;
};

type DerivTickMessage = {
  tick: DerivTick;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** Type guard for a Deriv tick payload — no unchecked casts. */
function isDerivTickMessage(value: unknown): value is DerivTickMessage {
  if (!isRecord(value)) {
    return false;
  }
  const tick = value.tick;
  if (!isRecord(tick)) {
    return false;
  }
  return typeof tick.symbol === "string" && typeof tick.quote === "number";
}

function round(value: number, precision: number): number {
  return Number(value.toFixed(precision));
}

/**
 * Live quotes from the Deriv tick stream. Falls back to the demo simulator
 * after three consecutive connection failures so the UI never goes blank.
 */
class LiveMarketDataService implements MarketDataService {
  readonly mode = "live" as const;

  private quotes: Quotes = INITIAL_QUOTES;
  private liveQuotes: Quotes = {};
  private readonly previousClose: Record<string, number> = {
    ...INITIAL_PREVIOUS_CLOSE,
  };
  private readonly listeners = new Set<(quotes: Quotes) => void>();
  private socket: WebSocket | null = null;
  private retryTimer: number | null = null;
  private failures = 0;
  private warned = false;
  private fallback: MarketDataService | null = null;
  private unsubscribeFallback: (() => void) | null = null;

  getQuotes = (): Quotes => this.quotes;

  getServerQuotes = (): Quotes => INITIAL_QUOTES;

  subscribeQuotes = (listener: (quotes: Quotes) => void): (() => void) => {
    this.listeners.add(listener);
    if (this.listeners.size === 1) {
      this.start();
    }
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0) {
        this.stop();
      }
    };
  };

  getCandles = (request: CandleRequest): Candle[] =>
    generateCandles({
      symbol: request.symbol,
      lastPrice: request.lastPrice,
      count: request.count,
      intervalSec: request.intervalSec,
      volatility: request.volatility,
    });

  fetchCandles = async (request: CandleRequest): Promise<CandleResult> => {
    // The OANDA practice API (see app/api/candles/route.ts) is the intended
    // future source. Until execution and entitlements land, live mode uses
    // the same deterministic candles as demo mode.
    return { candles: this.getCandles(request), live: false };
  };

  private start(): void {
    if (typeof window === "undefined") {
      return;
    }
    this.failures = 0;
    this.warned = false;
    this.connect();
  }

  private connect(): void {
    if (typeof window === "undefined" || this.fallback) {
      return;
    }

    let socket: WebSocket;
    try {
      socket = new WebSocket(DERIV_WS_URL);
    } catch {
      this.handleFailure();
      return;
    }
    this.socket = socket;

    socket.onopen = () => {
      this.failures = 0;
      socket.send(
        JSON.stringify({
          ticks: instruments.map((instrument) => `frx${instrument.symbol}`),
          subscribe: 1,
        }),
      );
    };

    socket.onmessage = (event) => {
      let payload: unknown;
      try {
        payload = JSON.parse(String(event.data));
      } catch {
        return;
      }
      if (!isDerivTickMessage(payload)) {
        return;
      }

      const tick = payload.tick;
      if (!tick.symbol.startsWith("frx")) {
        return;
      }

      const symbol = tick.symbol.slice(3);
      let instrument;
      try {
        instrument = getInstrument(symbol);
      } catch {
        return;
      }

      const bid = tick.quote;
      const previous = this.previousClose[symbol] ?? bid;
      const quote: Quote = {
        symbol,
        bid,
        ask: round(bid + instrument.spread, instrument.precision),
        spread: instrument.spread,
        changePct: ((bid - previous) / previous) * 100,
        precision: instrument.precision,
      };

      this.liveQuotes = { ...this.liveQuotes, [symbol]: quote };
      this.quotes = { ...INITIAL_QUOTES, ...this.liveQuotes };
      this.emit();
    };

    socket.onerror = () => {
      socket.close();
    };

    socket.onclose = () => {
      if (this.socket === socket) {
        this.socket = null;
      }
      this.handleFailure();
    };
  }

  private handleFailure(): void {
    if (typeof window === "undefined" || this.fallback) {
      return;
    }

    this.failures += 1;

    if (this.failures >= MAX_FAILURES) {
      this.startFallback();
      return;
    }

    const delay = Math.min(MAX_BACKOFF_MS, 1000 * 2 ** (this.failures - 1));
    this.retryTimer = window.setTimeout(() => {
      this.retryTimer = null;
      this.connect();
    }, delay);
  }

  private startFallback(): void {
    if (this.fallback) {
      return;
    }
    if (!this.warned) {
      this.warned = true;
      console.warn(
        "Live market data is unavailable; falling back to simulated pricing.",
      );
    }
    const demo = createDemoMarketDataService();
    this.fallback = demo;
    this.unsubscribeFallback = demo.subscribeQuotes((quotes) => {
      this.quotes = quotes;
      this.emit();
    });
    this.quotes = demo.getQuotes();
    this.emit();
  }

  private stop(): void {
    if (typeof window === "undefined") {
      return;
    }
    if (this.retryTimer !== null) {
      window.clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    if (this.unsubscribeFallback) {
      this.unsubscribeFallback();
      this.unsubscribeFallback = null;
    }
    this.fallback = null;
    const socket = this.socket;
    if (socket) {
      socket.onopen = null;
      socket.onmessage = null;
      socket.onerror = null;
      socket.onclose = null;
      socket.close();
      this.socket = null;
    }
    this.failures = 0;
    this.warned = false;
  }

  private emit(): void {
    for (const listener of this.listeners) {
      listener(this.quotes);
    }
  }
}

export function createLiveMarketDataService(): MarketDataService {
  return new LiveMarketDataService();
}