// MOCK — replace with a real market-data feed.
// Prices are illustrative and do not represent live quotes from any venue.

export type MarketCategory = "Forex" | "Metals";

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
  /** Units per 1.00 lot. */
  contractSize: number;
  /** Price movement that counts as one pip. */
  pipSize: number;
};

export const instruments: Instrument[] = [
  {
    symbol: "EURUSD",
    name: "Euro / US Dollar",
    category: "Forex",
    bid: 1.08425,
    spread: 0.00012,
    changePct: 0.11,
    precision: 5,
    tick: 0.00004,
    contractSize: 100000,
    pipSize: 0.0001,
  },
  {
    symbol: "GBPUSD",
    name: "Pound / US Dollar",
    category: "Forex",
    bid: 1.27184,
    spread: 0.00016,
    changePct: -0.08,
    precision: 5,
    tick: 0.00005,
    contractSize: 100000,
    pipSize: 0.0001,
  },
  {
    symbol: "USDJPY",
    name: "US Dollar / Yen",
    category: "Forex",
    bid: 151.422,
    spread: 0.012,
    changePct: 0.23,
    precision: 3,
    tick: 0.006,
    contractSize: 100000,
    pipSize: 0.01,
  },
  {
    symbol: "AUDUSD",
    name: "Australian Dollar / US Dollar",
    category: "Forex",
    bid: 0.65842,
    spread: 0.00014,
    changePct: 0.06,
    precision: 5,
    tick: 0.00004,
    contractSize: 100000,
    pipSize: 0.0001,
  },
  {
    symbol: "USDCAD",
    name: "US Dollar / Canadian Dollar",
    category: "Forex",
    bid: 1.36712,
    spread: 0.00016,
    changePct: 0.14,
    precision: 5,
    tick: 0.00005,
    contractSize: 100000,
    pipSize: 0.0001,
  },
  {
    symbol: "USDCHF",
    name: "US Dollar / Swiss Franc",
    category: "Forex",
    bid: 0.88514,
    spread: 0.00016,
    changePct: -0.05,
    precision: 5,
    tick: 0.00004,
    contractSize: 100000,
    pipSize: 0.0001,
  },
  {
    symbol: "NZDUSD",
    name: "New Zealand Dollar / US Dollar",
    category: "Forex",
    bid: 0.60428,
    spread: 0.00018,
    changePct: 0.09,
    precision: 5,
    tick: 0.00004,
    contractSize: 100000,
    pipSize: 0.0001,
  },
  {
    symbol: "EURGBP",
    name: "Euro / Pound",
    category: "Forex",
    bid: 0.85248,
    spread: 0.00016,
    changePct: 0.18,
    precision: 5,
    tick: 0.00004,
    contractSize: 100000,
    pipSize: 0.0001,
  },
  {
    symbol: "EURJPY",
    name: "Euro / Yen",
    category: "Forex",
    bid: 164.182,
    spread: 0.014,
    changePct: 0.31,
    precision: 3,
    tick: 0.007,
    contractSize: 100000,
    pipSize: 0.01,
  },
  {
    symbol: "GBPJPY",
    name: "Pound / Yen",
    category: "Forex",
    bid: 192.564,
    spread: 0.018,
    changePct: 0.27,
    precision: 3,
    tick: 0.009,
    contractSize: 100000,
    pipSize: 0.01,
  },
  {
    symbol: "XAUUSD",
    name: "Gold / US Dollar",
    category: "Metals",
    bid: 2418.32,
    spread: 0.3,
    changePct: 0.42,
    precision: 2,
    tick: 0.14,
    contractSize: 100,
    pipSize: 0.1,
  },
  {
    symbol: "XAGUSD",
    name: "Silver / US Dollar",
    category: "Metals",
    bid: 30.42,
    spread: 0.024,
    changePct: -0.31,
    precision: 3,
    tick: 0.008,
    contractSize: 100,
    pipSize: 0.01,
  },
];

export const watchlistSymbols = instruments.map((instrument) => instrument.symbol);

export const tickerSymbols = watchlistSymbols;

export function getInstrument(symbol: string): Instrument {
  const instrument = instruments.find((item) => item.symbol === symbol);
  if (!instrument) {
    throw new Error(`Unknown instrument: ${symbol}`);
  }
  return instrument;
}

export function isKnownSymbol(symbol: string | null | undefined): boolean {
  return Boolean(symbol) && instruments.some((item) => item.symbol === symbol);
}

export function getInitialChangePct(symbol: string): number {
  return getInstrument(symbol).changePct;
}