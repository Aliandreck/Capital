import Link from "next/link";
import { Check } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Tier = {
  name: string;
  tagline: string;
  minDeposit: string;
  spreads: string;
  leverage: string;
  features: string[];
  featured?: boolean;
};

const tiers: Tier[] = [
  {
    name: "Starter",
    tagline: "Learn the platform with zero pressure.",
    minDeposit: "$100",
    spreads: "1.2 pips",
    leverage: "1:30",
    features: [
      "All 12 forex & metals markets",
      "Web dashboard & watchlist",
      "Email support",
      "Daily market recap*",
    ],
  },
  {
    name: "Pro",
    tagline: "For active traders who want tighter pricing.",
    minDeposit: "$1,000",
    spreads: "0.4 pips",
    leverage: "1:100",
    features: [
      "Everything in Starter",
      "Priority support",
      "Advanced chart timeframes",
      "Multi-position trade ticket",
    ],
    featured: true,
  },
  {
    name: "Elite",
    tagline: "Raw spreads and room to scale.",
    minDeposit: "$10,000",
    spreads: "0.0 pips",
    leverage: "1:200",
    features: [
      "Everything in Pro",
      "Dedicated account manager*",
      "API access (coming soon)",
      "Custom watchlists",
    ],
  },
];

export function AccountTiers() {
  return (
    <section id="accounts" className="scroll-mt-20 border-b border-line/60">
      <div className="container py-20 sm:py-24">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div className="max-w-xl">
            <p className="eyebrow">Accounts</p>
            <h2 className="mt-3 text-[2rem] font-semibold leading-[1.05] sm:text-[2.5rem]">
              A tier for every stage.
            </h2>
            <p className="mt-4 text-pretty text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
              Start with a demo account and pick the profile that fits how you
              trade. Every tier uses the same simulated market feed.
            </p>
          </div>
          <p className="max-w-xs text-xs leading-relaxed text-muted-foreground/70">
            All tiers in this prototype are illustrative. No deposits, leverage,
            or live accounts are offered.
          </p>
        </div>

        <div className="mt-10 grid gap-4 lg:grid-cols-3 lg:gap-5">
          {tiers.map((tier) => (
            <article
              key={tier.name}
              className={cn(
                "relative flex flex-col rounded-2xl border p-6 sm:p-7",
                tier.featured
                  ? "border-primary/45 bg-[linear-gradient(180deg,rgba(255,207,1,0.09),rgba(255,207,1,0)_46%)] shadow-glow"
                  : "border-line bg-panel",
              )}
            >
              {tier.featured ? (
                <div className="absolute -top-3 left-6">
                  <Badge className="border-primary/40 bg-primary text-primary-foreground">
                    Most popular
                  </Badge>
                </div>
              ) : null}

              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">{tier.name}</h3>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {tier.leverage}
                </span>
              </div>
              <p className="mt-1.5 min-h-[2.5rem] text-xs leading-relaxed text-muted-foreground">
                {tier.tagline}
              </p>

              <div className="mt-5 flex items-baseline gap-1.5">
                <span className="font-mono text-[2rem] font-medium leading-none tracking-tight">
                  {tier.minDeposit}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  min deposit*
                </span>
              </div>

              <dl className="mt-5 grid grid-cols-2 gap-3 border-y border-line/70 py-4">
                <div>
                  <dt className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                    Spreads from
                  </dt>
                  <dd className="mt-1 font-mono text-sm text-foreground">
                    {tier.spreads}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                    Leverage
                  </dt>
                  <dd className="mt-1 font-mono text-sm text-foreground">
                    {tier.leverage}
                  </dd>
                </div>
              </dl>

              <ul className="mt-5 space-y-2.5">
                {tier.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-2 text-[13px] leading-relaxed text-foreground/85"
                  >
                    <Check
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand"
                      aria-hidden="true"
                    />
                    {feature}
                  </li>
                ))}
              </ul>

              <Button
                asChild
                variant={tier.featured ? "default" : "outline"}
                className="mt-7 w-full"
              >
                <Link href="/signup">Choose {tier.name}</Link>
              </Button>
            </article>
          ))}
        </div>

        <p className="mt-6 text-[11px] text-muted-foreground/60">
          *Illustrative tier details for this prototype only. Not a live offer.
        </p>
      </div>
    </section>
  );
}