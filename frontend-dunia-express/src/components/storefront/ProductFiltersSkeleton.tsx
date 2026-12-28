import { Skeleton } from "@/components/ui/skeleton";

export function ProductFiltersSkeleton() {
  return (
    <aside
      role="status"
      aria-label="Loading product filters"
      aria-busy="true"
      className="box-border flex h-fit min-w-0 flex-col rounded-[10px] border border-[#ededed] bg-white"
    >
      <span className="sr-only">Loading product filters...</span>

      {/* Categories section skeleton (8 placeholder rows) */}
      <div className="box-border border-b border-[#ededed] px-4.5 pb-6 pt-5">
        <Skeleton className="h-5.25 w-27 rounded-lg bg-[#e9e9e9]" />
        <div className="mt-4.5 space-y-3.5">
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="flex items-center justify-between gap-2"
            >
              <Skeleton className="h-3.75 w-3/5 rounded-lg bg-[#f0f0f0]" />
              <Skeleton className="h-3.5 w-7.5 rounded-lg bg-[#f0f0f0]" />
            </div>
          ))}
        </div>
      </div>

      {/* Price Range section skeleton */}
      <div className="box-border border-b border-[#ededed] px-4.5 pb-5.5 pt-5">
        <Skeleton className="h-5.25 w-28 rounded-lg bg-[#e9e9e9]" />
        <Skeleton className="mt-5.5 h-1.5 w-full rounded-full bg-[#ececec]" />
        <Skeleton className="mt-4 h-4 w-35 rounded-lg bg-[#f0f0f0]" />
      </div>

      {/* Brand section skeleton */}
      <div className="box-border px-4.5 pb-5.5 pt-5">
        <Skeleton className="h-5.25 w-18 rounded-lg bg-[#e9e9e9]" />
        <div className="mt-4.5 space-y-3.5">
          {Array.from({ length: 13 }).map((_, index) => (
            <div
              key={index}
              className="flex items-center justify-between gap-2"
            >
              <Skeleton className="h-3.75 w-1/2 rounded-lg bg-[#f0f0f0]" />
              <Skeleton className="h-3.5 w-7.5 rounded-lg bg-[#f0f0f0]" />
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
