import { cn } from "@/lib/utils";

type WordmarkProps = {
  className?: string;
  size?: "sm" | "md" | "lg";
  showMark?: boolean;
};

const sizeStyles = {
  sm: {
    mark: "h-6 w-6 rounded-[7px]",
    markText: "text-[12px]",
    text: "text-[15px]",
    gap: "gap-2",
  },
  md: {
    mark: "h-8 w-8 rounded-[10px]",
    markText: "text-base",
    text: "text-[19px]",
    gap: "gap-2.5",
  },
  lg: {
    mark: "h-10 w-10 rounded-xl",
    markText: "text-xl",
    text: "text-2xl",
    gap: "gap-3",
  },
} as const;

export function Wordmark({
  className,
  size = "md",
  showMark = true,
}: WordmarkProps) {
  const styles = sizeStyles[size];

  return (
    <span className={cn("inline-flex items-center", styles.gap, className)}>
      {showMark ? (
        <span
          aria-hidden="true"
          className={cn(
            "relative grid shrink-0 place-items-center overflow-hidden border border-primary/35 bg-[linear-gradient(145deg,rgba(0,200,150,0.18),rgba(0,200,150,0.04))] shadow-[0_0_22px_-8px_rgba(0,200,150,0.55)]",
            styles.mark,
          )}
        >
          <span
            className={cn(
              "font-mono font-semibold leading-none tracking-tight text-primary",
              styles.markText,
            )}
          >
            T
          </span>
          <span className="pointer-events-none absolute inset-x-0 top-0 h-px bg-primary/40" />
        </span>
      ) : null}
      <span
        className={cn(
          "font-semibold leading-none tracking-tight text-foreground",
          styles.text,
        )}
      >
        capital
        <span className="text-primary">T</span>
      </span>
    </span>
  );
}