// MOCK — replace with a real market-data feed.
// Prices are illustrative and do not represent live quotes from any venue.

export type MarketCategory = "Forex" | "Metals" | "Crypto" | "Indices" | "Energies";

export type Instrument = {
  symbol: string;
  name: string;
  category: MarketCategory;
  /** Reference bid used to seed the simulated feed. */
  bid: number;
  /** Absolute spread between bid and ask, in quote currency. */
  spread: number;
  /** Simulated 24h change at seed time. */
  changePct: number;
  /** Decimal places used to display the quote. */
  precision: number;
  /** Typical random-walk step for the simulated feed. */
  tick: number;
  /** Contract size used for the prototype's margin estimate. */
  contractSize: number;
};

export const instruments: Instrument[] = [
  {
    symbol: "XAUUSD",
    name: "Gold vs US Dollar",
    category: "Metals",
    bid: 3378.4,
    spread: 0.34,
    changePct: 0.42,
    precision: 2,
    tick: 0.14,
    contractSize: 100,
  },
  {
    symbol: "EURUSD",
    name: "Euro vs US Dollar",
    category: "Forex",
    bid: 1.16425,
    spread: 0.00012,
    changePct: 0.11,
    precision: 5,
    tick: 0.00004,
    contractSize: 100000,
  },
  {
    symbol: "GBPUSD",
    name: "British Pound vs US Dollar",
    category: "Forex",
    bid: 1.33284,
    spread: 0.00016,
    changePct: -0.08,
    precision: 5,
    tick: 0.00005,
    contractSize: 100000,
  },
  {
    symbol: "USDJPY",
    name: "US Dollar vs Japanese Yen",
    category: "Forex",
    bid: 154.622,
    spread: 0.012,
    changePct: 0.23,
    precision: 3,
    tick: 0.006,
    contractSize: 100000,
  },
  {
    symbol: "BTCUSD",
    name: "Bitcoin vs US Dollar",
    category: "Crypto",
    bid: 104820.5,
    spread: 42,
    changePct: 1.84,
    precision: 2,
    tick: 16,
    contractSize: 1,
  },
  {
    symbol: "NAS100",
    name: "US Tech 100 Index",
    category: "Indices",
    bid: 21478.6,
    spread: 1.6,
    changePct: 0.67,
    precision: 1,
    tick: 1.1,
    contractSize: 1,
  },
  {
    symbol: "XAGUSD",
    name: "Silver vs US Dollar",
    category: "Metals",
    bid: 38.24,
    spread: 0.024,
    changePct: -0.31,
    precision: 3,
    tick: 0.008,
    contractSize: 5000,
  },
  {
    symbol: "USOIL",
    name: "WTI Crude Oil",
    category: "Energies",
    bid: 74.28,
    spread: 0.03,
    changePct: -1.12,
    precision: 2,
    tick: 0.03,
    contractSize: 1000,
  },
];

export const watchlistSymbols = [
  "XAUUSD",
  "EURUSD",
  "GBPUSD",
  "USDJPY",
  "BTCUSD",
] as const;

export const tickerSymbols = watchlistSymbols;

export function getInstrument(symbol: string): Instrument {
  const instrument = instruments.find((item) => item.symbol === symbol);
  if (!instrument) {
    throw new Error(`Unknown instrument: ${symbol}`);
  }
  return instrument;
}

export function getInitialChangePct(symbol: string): number {
  return getInstrument(symbol).changePct;
}