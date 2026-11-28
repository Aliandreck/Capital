"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import {
  buildInitialQuotes,
  useMockPrices,
  type Quote,
  type Quotes,
} from "@/lib/hooks/use-mock-prices";
import { getInstrument, instruments } from "@/lib/mock/markets";

const DERIV_WS_URL = "wss://ws.derivws.com/websockets/v3?app_id=1089";
const MAX_RECONNECT_ATTEMPTS = 3;
const MAX_BACKOFF_MS = 30_000;

function round(value: number, precision: number): number {
  return Number(value.toFixed(precision));
}

type DerivTick = {
  symbol: string;
  quote: number;
};

type DerivMessage = {
  msg_type?: string;
  tick?: DerivTick;
  error?: { message?: string };
};

/**
 * Live quotes from the Deriv tick stream, with the same shape as the
 * simulated feed. Disabled unless NEXT_PUBLIC_USE_LIVE_DATA=true.
 * Falls back to the simulated feed after repeated connection failures.
 */
export function useLivePrices(): Quotes {
  const enabled = process.env.NEXT_PUBLIC_USE_LIVE_DATA === "true";
  const mockQuotes = useMockPrices();
  const [liveQuotes, setLiveQuotes] = useState<Quotes>({});
  const [streamFailed, setStreamFailed] = useState(false);
  const socketRef = useRef<WebSocket | null>(null);

  const previousClose = useMemo(
    () =>
      Object.fromEntries(
        instruments.map((instrument) => [
          instrument.symbol,
          instrument.bid / (1 + instrument.changePct / 100),
        ]),
      ),
    [],
  );

  useEffect(() => {
    if (!enabled) {
      return;
    }

    let disposed = false;
    let attempts = 0;
    let retryTimer: number | undefined;
    let announcedReconnect = false;

    const connect = () => {
      if (disposed) {
        return;
      }

      let socket: WebSocket;
      try {
        socket = new WebSocket(DERIV_WS_URL);
      } catch {
        scheduleReconnect();
        return;
      }
      socketRef.current = socket;

      socket.onopen = () => {
        attempts = 0;
        announcedReconnect = false;
        socket.send(
          JSON.stringify({
            ticks: instruments.map((instrument) => `frx${instrument.symbol}`),
            subscribe: 1,
          }),
        );
      };

      socket.onmessage = (event) => {
        let payload: DerivMessage;
        try {
          payload = JSON.parse(String(event.data)) as DerivMessage;
        } catch {
          return;
        }

        const tick = payload.tick;
        if (!tick || !tick.symbol.startsWith("frx")) {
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
        const previous = previousClose[symbol] ?? bid;
        const quote: Quote = {
          symbol,
          bid,
          ask: round(bid + instrument.spread, instrument.precision),
          spread: instrument.spread,
          changePct: ((bid - previous) / previous) * 100,
          precision: instrument.precision,
        };

        setLiveQuotes((current) => ({ ...current, [symbol]: quote }));
      };

      socket.onerror = () => {
        socket.close();
      };

      socket.onclose = () => {
        if (socketRef.current === socket) {
          socketRef.current = null;
        }
        scheduleReconnect();
      };
    };

    const scheduleReconnect = () => {
      if (disposed) {
        return;
      }

      attempts += 1;

      if (attempts > MAX_RECONNECT_ATTEMPTS) {
        setStreamFailed(true);
        return;
      }

      if (!announcedReconnect) {
        announcedReconnect = true;
        toast.info("Reconnecting to live prices…", {
          description: "Showing simulated quotes until the feed returns.",
        });
      }

      const delay = Math.min(
        MAX_BACKOFF_MS,
        1000 * 2 ** (attempts - 1),
      );
      retryTimer = window.setTimeout(connect, delay);
    };

    connect();

    return () => {
      disposed = true;
      if (retryTimer) {
        window.clearTimeout(retryTimer);
      }
      const socket = socketRef.current;
      if (socket) {
        socket.onopen = null;
        socket.onmessage = null;
        socket.onerror = null;
        socket.onclose = null;
        socket.close();
        socketRef.current = null;
      }
    };
  }, [enabled, previousClose]);

  if (!enabled || streamFailed) {
    return mockQuotes;
  }

  return { ...buildInitialQuotes(), ...mockQuotes, ...liveQuotes };
}