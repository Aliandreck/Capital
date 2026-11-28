// MOCK — replace with a real account/portfolio feed.

export type AccountSummary = {
  accountNumber: string;
  accountType: string;
  currency: string;
  leverage: number;
  balance: number;
  equity: number;
  usedMargin: number;
  freeMargin: number;
  marginLevel: number;
  dayPnl: number;
  dayPnlPct: number;
  openPositions: number;
};

export const demoAccount: AccountSummary = {
  accountNumber: "CT-1029-4471",
  accountType: "Standard · Demo",
  currency: "USD",
  leverage: 100,
  balance: 100000,
  equity: 100412.5,
  usedMargin: 12480,
  freeMargin: 87932.5,
  marginLevel: 804.59,
  dayPnl: 412.5,
  dayPnlPct: 0.41,
  openPositions: 0,
};