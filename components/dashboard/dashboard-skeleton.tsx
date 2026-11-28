import { Skeleton } from "@/components/ui/skeleton";

export function DashboardSkeleton() {
  return (
    <div
      className="space-y-4 sm:space-y-5"
      aria-busy="true"
      aria-live="polite"
    >
      <span className="sr-only">Loading dashboard</span>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2.5">
          <Skeleton className="h-2.5 w-20" />
          <Skeleton className="h-8 w-64 max-w-full" />
          <Skeleton className="h-3 w-80 max-w-full" />
        </div>
        <Skeleton className="h-7 w-32 rounded-full" />
      </div>

      <Skeleton className="h-[212px] w-full rounded-xl" />

      <div className="grid gap-4 xl:grid-cols-12 xl:gap-5">
        <div className="xl:col-span-8">
          <Skeleton className="h-[440px] w-full rounded-xl" />
        </div>
        <div className="xl:col-span-4">
          <Skeleton className="h-[600px] w-full rounded-xl" />
        </div>
        <div className="xl:col-span-7">
          <Skeleton className="h-[380px] w-full rounded-xl" />
        </div>
        <div className="xl:col-span-5">
          <Skeleton className="h-[380px] w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}