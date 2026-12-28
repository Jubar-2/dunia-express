import { Skeleton } from "@/components/ui/skeleton";

export interface ProductCardSkeletonProps {
  className?: string;
}

export function ProductCardSkeleton({
  className = "w-full min-w-0",
}: ProductCardSkeletonProps) {
  return (
    <article
      aria-hidden="true"
      className={`relative box-border flex h-96 flex-col rounded-[9px] border border-[#ebebeb] bg-white p-3 ${className}`}
      style={{
        boxShadow: "0px 3px 6px 0px rgba(0, 0, 0, 0.08)",
      }}
    >
      {/* Discount badge placeholder */}
      <Skeleton className="absolute right-2 top-2 h-5.5 w-10.5 rounded-lg bg-[#efefef]" />

      {/* Product image placeholder */}
      <div className="mx-auto -mt-1 flex h-41 w-41 shrink-0 items-center justify-center">
        <Skeleton className="h-36 w-36 rounded-lg bg-[#f0f0f0]" />
      </div>

      {/* Content block matching ProductCard */}
      <div className="mt-auto flex flex-col px-1">
        {/* Title placeholder */}
        <Skeleton className="h-5 w-4/5 rounded-lg bg-[#e9e9e9]" />

        {/* Description placeholder */}
        <Skeleton className="mt-1.75 h-3.5 w-3/5 rounded-lg bg-[#f0f0f0]" />

        {/* Rating row placeholder */}
        <div className="mt-4 flex items-center gap-2">
          <div className="flex items-center gap-1.25">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton
                key={index}
                className="h-4.5 w-4.5 shrink-0 rounded-[3px] bg-[#efefef]"
              />
            ))}
          </div>
          <Skeleton className="h-3.5 w-13 rounded-lg bg-[#efefef]" />
        </div>

        {/* Price row placeholder */}
        <div className="mt-4 flex items-center justify-between gap-2">
          <Skeleton className="h-5.5 w-24 rounded-lg bg-[#e8e8e8]" />
          <Skeleton className="h-4 w-17 rounded-lg bg-[#f1f1f1]" />
        </div>

        {/* Add to Cart button placeholder */}
        <Skeleton className="mt-4.5 h-9 w-full rounded-[10px] bg-[#eaeaea]" />
      </div>
    </article>
  );
}

export interface ProductGridSkeletonProps {
  count?: number;
}

export function ProductGridSkeleton({ count = 10 }: ProductGridSkeletonProps) {
  return (
    <div
      role="status"
      aria-label="Loading products"
      aria-busy="true"
      className="grid min-w-0 grid-cols-[repeat(auto-fill,minmax(min(100%,216px),1fr))] content-start gap-x-3 gap-y-4.5"
    >
      <span className="sr-only">Loading products...</span>
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="@container min-w-0">
          <ProductCardSkeleton />
        </div>
      ))}
    </div>
  );
}

export interface ProductSkeletonProps {
  count?: number;
}

export function ProductSkeleton({ count = 10 }: ProductSkeletonProps) {
  return (
    <>
      <div
        role="status"
        aria-label="Loading products"
        aria-busy="true"
        className="grid min-w-0 grid-cols-[repeat(auto-fill,minmax(min(100%,216px),1fr))] content-start gap-x-3 gap-y-4.5"
      >
        <span className="sr-only">Loading products...</span>
        {Array.from({ length: count }).map((_, index) => (
          <div key={index} className="@container min-w-0">
            <ProductCardSkeleton />
          </div>
        ))}
      </div>

      {/* Pagination & trust badges skeleton matching ShopPaginationAndBadges */}
      <section
        aria-hidden="true"
        className="box-border w-full bg-white pb-3 pt-7 antialiased lg:col-span-2"
      >
        <div className="flex flex-wrap items-center justify-center gap-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton
              key={index}
              className="h-11 w-11 rounded-lg border border-[#ebebeb] bg-[#f2f2f2]"
            />
          ))}
        </div>
        <div className="mt-13 grid w-full grid-cols-1 rounded-[18px] bg-[#ffefef] sm:max-xl:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="flex min-h-26 items-center justify-start gap-3.5 px-6 py-5 xl:justify-center"
            >
              <Skeleton className="h-11 w-11 shrink-0 rounded-lg bg-[#f9dada]" />
              <div className="flex flex-col gap-1.5">
                <Skeleton className="h-3.75 w-31 rounded-lg bg-[#f9dada]" />
                <Skeleton className="h-3.25 w-22 rounded-lg bg-[#fce5e5]" />
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
