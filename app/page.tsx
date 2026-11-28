import { AccountTiers } from "@/components/landing/account-tiers";
import { Hero } from "@/components/landing/hero";
import { MarketsTable } from "@/components/landing/markets-table";
import { Navbar } from "@/components/landing/navbar";
import { SiteFooter } from "@/components/landing/site-footer";
import { TickerStrip } from "@/components/landing/ticker-strip";
import { TrustRow } from "@/components/landing/trust-row";
import { MarketProvider } from "@/components/market-provider";

export default function HomePage() {
  return (
    <MarketProvider>
      <div className="flex min-h-screen flex-col">
        <Navbar />
        <main id="main" className="flex-1">
          <Hero />
          <TickerStrip />
          <TrustRow />
          <AccountTiers />
          <MarketsTable />
        </main>
        <SiteFooter />
      </div>
    </MarketProvider>
  );
}