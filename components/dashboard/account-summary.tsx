import { ArrowUpRight, Banknote, Plus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tooltip } from "@/components/ui/tooltip";
import { demoAccount } from "@/lib/mock/account";
import { formatMoney, formatSignedPercent } from "@/lib/utils";

function Metric({
  label,
  value,
  hint,
  valueClassName,
}: {
  label: string;
  value: string;
  hint: string;
  valueClassName?: string;
}) {
  return (
    <div className="flex flex-col justify-center gap-1.5 bg-panel p-4 sm:p-5">
      <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </p>
      <p
        className={`font-mono text-xl font-medium tabular-nums text-foreground ${valueClassName ?? ""}`}
      >
        {value}
      </p>
      <p className="text-[10px] text-muted-foreground/70">{hint}</p>
    </div>
  );
}

export function AccountSummary() {
  const account = demoAccount;
  const marginUsedPct = (account.usedMargin / account.equity) * 100;

  return (
    <Card className="overflow-hidden">
      <div className="lg:grid lg:grid-cols-[1.45fr_repeat(4,1fr)] lg:divide-x lg:divide-line/70">
        <div className="relative bg-[radial-gradient(ellipse_at_top_left,rgba(255,207,1,0.09),transparent_65%)] p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              Total balance
            </p>
            <Badge variant="outline" className="font-mono text-[9px]">
              {account.currency} · 1:{account.leverage}
            </Badge>
          </div>

          <p className="mt-3 font-mono text-[30px] font-medium leading-none tracking-tight tabular-nums sm:text-[32px]">
            {formatMoney(account.balance)}
          </p>
          <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
            <span className="inline-flex items-center gap-0.5 font-medium text-brand">
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              {formatMoney(account.dayPnl)} (
              {formatSignedPercent(account.dayPnlPct)})
            </span>
            <span className="text-muted-foreground">today</span>
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <Tooltip content="Deposits are disabled in the demo">
              <span tabIndex={0} className="inline-flex rounded-lg">
                <Button size="sm" disabled aria-describedby="deposit-note">
                  <Plus aria-hidden="true" />
                  Deposit
                </Button>
              </span>
            </Tooltip>
            <Button size="sm" variant="outline" disabled>
              <Banknote aria-hidden="true" />
              Withdraw
            </Button>
            <span
              id="deposit-note"
              className="text-[10px] text-muted-foreground/60"
            >
              Demo funds
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-px border-t border-line/70 bg-line/70 sm:grid-cols-4 lg:contents">
          <Metric
            label="Equity"
            value={formatMoney(account.equity)}
            hint={`+${formatSignedPercent(account.dayPnlPct)} today`}
            valueClassName="text-brand"
          />
          <Metric
            label="Free margin"
            value={formatMoney(account.freeMargin)}
            hint="Available to trade"
          />
          <Metric
            label="Margin used"
            value={formatMoney(account.usedMargin)}
            hint={`${marginUsedPct.toFixed(1)}% of equity`}
          />
          <Metric
            label="Margin level"
            value={`${account.marginLevel.toFixed(2)}%`}
            hint="Healthy"
          />
        </div>
      </div>
    </Card>
  );
}