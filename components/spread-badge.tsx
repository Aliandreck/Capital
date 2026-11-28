import type { Instrument } from "@/lib/mock/markets";
import { spreadPips } from "@/lib/trading/calc";
import { cn } from "@/lib/utils";

type SpreadBadgeProps = {
  instrument: Instrument;
  spread: number;
  className?: string;
};

export function SpreadBadge({ instrument, spread, className }: SpreadBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded border border-line px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-muted-foreground",
        className,
      )}
    >
      {spreadPips(instrument, spread).toFixed(1)} pips
    </span>
  );
}