import { Suspense } from "react";
import { ShopCategoryToolbar } from "@/components/storefront/ShopCategoryToolbar";
import { ShopGadgetsHero } from "@/components/storefront/ShopGadgetsHero";
import {
  ProductFiltersSection,
  ProductFiltersSkeleton,
  ProductSection,
  ProductSkeleton,
  ShopFiltersProvider,
} from "./_components";
import { DEFAULT_PRODUCTS_LIMIT } from "./_data";
import type { ProductsPageProps } from "./_types";

export default function ProductsPage({ searchParams }: ProductsPageProps) {
  return (
    <main className="w-full pt-4">
      <ShopGadgetsHero currentCategory="Gadgets" />
      <ShopCategoryToolbar />

      <ShopFiltersProvider>
        <section
          id="products"
          aria-label="Shop Products"
          className="box-border grid w-full grid-cols-1 gap-4 bg-white px-5 pb-11 pt-1 antialiased lg:grid-cols-[292px_minmax(0,1fr)]"
        >
          <Suspense fallback={<ProductFiltersSkeleton />}>
            <ProductFiltersSection />
          </Suspense>

          <Suspense
            fallback={<ProductSkeleton count={DEFAULT_PRODUCTS_LIMIT} />}
          >
            <ProductSection searchParams={searchParams} />
          </Suspense>
        </section>
      </ShopFiltersProvider>
    </main>
  );
}
