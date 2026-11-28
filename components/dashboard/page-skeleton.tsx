import { Skeleton } from "@/components/ui/skeleton";

export function PageSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div
      className="space-y-4 sm:space-y-5"
      aria-busy="true"
      aria-live="polite"
    >
      <span className="sr-only">Loading page</span>

      <div className="space-y-2.5">
        <Skeleton className="h-2.5 w-20" />
        <Skeleton className="h-8 w-56 max-w-full" />
        <Skeleton className="h-3 w-72 max-w-full" />
      </div>

      <Skeleton className="h-[148px] w-full rounded-xl" />

      {Array.from({ length: rows }).map((_, index) => (
        <Skeleton
          key={index}
          className="h-16 w-full rounded-xl"
        />
      ))}
    </div>
  );
}