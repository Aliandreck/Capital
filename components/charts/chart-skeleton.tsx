import { cn } from "@/lib/utils";

const bars = [
  38, 52, 44, 64, 58, 72, 48, 61, 76, 55, 67, 84, 70, 62, 79, 58, 86, 74, 90,
  68, 81, 64, 88, 76, 92, 70, 84, 95, 78, 88,
];

export function ChartSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "relative flex h-full w-full flex-col justify-between py-4",
        className,
      )}
      aria-hidden="true"
    >
      {[0, 1, 2, 3, 4].map((line) => (
        <div key={line} className="h-px w-full bg-line/40" />
      ))}
      <div className="absolute inset-x-4 bottom-4 top-6 flex items-end gap-[3px]">
        {bars.map((height, index) => (
          <div
            key={index}
            className="flex-1 animate-pulse rounded-[1px] bg-foreground/[0.06]"
            style={{
              height: `${height}%`,
              animationDelay: `${(index % 6) * 90}ms`,
            }}
          />
        ))}
      </div>
    </div>
  );
}