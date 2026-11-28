"use client";

import { createContext, useContext, type ReactNode } from "react";

import { useMockPrices, type Quotes } from "@/lib/hooks/use-mock-prices";

const MarketContext = createContext<Quotes | null>(null);

export function MarketProvider({ children }: { children: ReactNode }) {
  const quotes = useMockPrices();

  return (
    <MarketContext.Provider value={quotes}>{children}</MarketContext.Provider>
  );
}

export function useMarkets(): Quotes {
  const context = useContext(MarketContext);
  if (!context) {
    throw new Error("useMarkets must be used inside a MarketProvider");
  }
  return context;
}