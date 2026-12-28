import { Suspense } from "react";
import { ProductFiltersSection } from "@/components/storefront/ProductFiltersSection";
import { ProductFiltersSkeleton } from "@/components/storefront/ProductFiltersSkeleton";
import { ProductGridSkeleton } from "@/components/storefront/ProductSkeleton";
import { ShopCatalogSection } from "@/components/storefront/ShopCatalogSection";
import { ShopCategoryToolbar } from "@/components/storefront/ShopCategoryToolbar";
import { ShopFiltersProvider } from "@/components/storefront/ShopFiltersProvider";
import { ShopGadgetsHero } from "@/components/storefront/ShopGadgetsHero";
import { ShopPaginationAndBadges } from "@/components/storefront/ShopPaginationAndBadges";

export default function ShopGadgetsPage() {
  return (
    <main className="w-full" style={{ paddingTop: "16px" }}>
      <ShopGadgetsHero currentCategory="Gadgets" />
      <ShopCategoryToolbar />
      <ShopFiltersProvider>
        <section
          id="products"
          aria-label="Shop Products"
          className="box-border grid w-full grid-cols-1 gap-4 bg-white px-5 pb-11 pt-1 antialiased lg:grid-cols-[292px_minmax(0,1fr)]"
          style={{ transform: "translateZ(0)" }}
        >
          <Suspense fallback={<ProductFiltersSkeleton />}>
            <ProductFiltersSection />
          </Suspense>

          <Suspense fallback={<ProductGridSkeleton count={12} />}>
            <ShopCatalogSection />
          </Suspense>
        </section>
      </ShopFiltersProvider>
      <ShopPaginationAndBadges />
    </main>
  );
}
