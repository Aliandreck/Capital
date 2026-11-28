import { Info } from "lucide-react";

export function PrototypeBanner() {
  return (
    <div className="sticky top-0 z-50 flex h-9 items-center justify-center gap-2 border-b border-primary/20 bg-primary/[0.08] px-4 text-center dark:bg-[#071A15]">
      <Info className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
      <p className="truncate text-[11px] font-medium tracking-wide text-primary/90">
        Prototype — simulated data. No real trading.
      </p>
    </div>
  );
}