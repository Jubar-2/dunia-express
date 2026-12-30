import { Skeleton } from "@/components/ui/skeleton";
import { ProductCardSkeleton } from "./ProductSkeleton";

export interface FeaturedProductsSkeletonProps {
  count?: number;
}

export function FeaturedProductsSkeleton({
  count = 6,
}: FeaturedProductsSkeletonProps) {
  return (
    <section
      role="status"
      aria-label="Loading featured products"
      aria-busy="true"
      className="box-border w-full overflow-x-clip bg-white pb-[32px] pt-[20px] antialiased"
    >
      <span className="sr-only">Loading featured products...</span>

      {/* Heading row matching FeaturedProducts */}
      <div className="mb-[24px] flex items-center justify-between px-[20px]">
        <div>
          <Skeleton className="h-8 w-56 rounded-lg bg-[#e9e9e9]" />
          <Skeleton className="mt-[10px] h-[3px] w-[140px] rounded-full bg-[#ffd4d4]" />
        </div>
        <Skeleton className="h-[28px] w-[56px] rounded-full bg-[#f0f0f0]" />
      </div>

      {/* Horizontal cards row matching Embla carousel */}
      <div className="w-full overflow-hidden pb-[12px] pt-[2px]">
        <div className="flex pl-[20px]">
          {Array.from({ length: count }).map((_, index) => (
            <ProductCardSkeleton
              key={index}
              className="mr-[16px] w-[264px] shrink-0 last:mr-[20px]"
            />
          ))}
        </div>
      </div>
    </section>
  );
}
