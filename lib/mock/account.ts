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

export type MockNotification = {
  id: string;
  title: string;
  body: string;
  time: string;
};

export const mockNotifications: MockNotification[] = [
  {
    id: "n-1",
    title: "Welcome to capitalT",
    body: "This dashboard is a frontend prototype running on simulated data.",
    time: "Just now",
  },
  {
    id: "n-2",
    title: "Market data is simulated",
    body: "Prices tick locally in your browser. No broker feed is connected.",
    time: "2 h ago",
  },
];