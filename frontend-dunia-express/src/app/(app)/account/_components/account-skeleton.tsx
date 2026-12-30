import { Skeleton } from "@/components/ui/skeleton";

export function AccountSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading account dashboard"
      aria-busy="true"
      className="flex flex-col gap-5"
    >
      <span className="sr-only">Loading your account dashboard...</span>

      {/* Welcome card skeleton */}
      <div className="flex flex-col gap-4 rounded-[14px] border border-[#e0e0e0] bg-white p-6 shadow-[0_1px_3px_rgba(0,0,0,0.03)] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Skeleton className="h-16 w-16 shrink-0 rounded-full bg-[#efefef]" />
          <div className="flex flex-col gap-2">
            <Skeleton className="h-7 w-56 rounded-lg bg-[#e9e9e9]" />
            <Skeleton className="h-4 w-44 rounded-md bg-[#f0f0f0]" />
          </div>
        </div>
        <Skeleton className="h-10 w-28 rounded-lg bg-[#f0f0f0]" />
      </div>

      {/* Summary cards skeleton */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="flex items-center gap-4 rounded-[14px] border border-[#e0e0e0] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]"
          >
            <Skeleton className="h-14 w-14 shrink-0 rounded-full bg-[#f0f0f0]" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-24 rounded-md bg-[#efefef]" />
              <Skeleton className="h-7 w-14 rounded-md bg-[#e9e9e9]" />
              <Skeleton className="h-3.5 w-36 rounded-md bg-[#f3f3f3]" />
            </div>
          </div>
        ))}
      </div>

      {/* Content grid skeleton */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)]">
        <div className="rounded-[14px] border border-[#e0e0e0] bg-white p-6 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <Skeleton className="h-6 w-44 rounded-lg bg-[#e9e9e9]" />
          <div className="mt-5 flex flex-col gap-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="flex flex-col gap-1.5">
                <Skeleton className="h-3.5 w-28 rounded-md bg-[#f0f0f0]" />
                <Skeleton className="h-5 w-48 rounded-md bg-[#e9e9e9]" />
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[14px] border border-[#e0e0e0] bg-white p-6 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <Skeleton className="h-6 w-40 rounded-lg bg-[#e9e9e9]" />
          <Skeleton className="mt-2 h-4 w-64 rounded-md bg-[#f0f0f0]" />
          <div className="mt-8 flex flex-col items-center gap-3 py-8">
            <Skeleton className="h-14 w-14 rounded-full bg-[#f0f0f0]" />
            <Skeleton className="h-5 w-48 rounded-md bg-[#e9e9e9]" />
            <Skeleton className="h-4 w-72 rounded-md bg-[#f2f2f2]" />
            <Skeleton className="mt-2 h-10 w-40 rounded-lg bg-[#efefef]" />
          </div>
        </div>
      </div>
    </div>
  );
}
