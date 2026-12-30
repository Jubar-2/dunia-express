"use client";

import { ShopCatalogSection } from "@/components/storefront/ShopCatalogSection";
import { ShopPaginationAndBadges } from "@/components/storefront/ShopPaginationAndBadges";
import { mapApiProductToStorefrontProduct } from "../_api";
import { useProducts } from "../_hooks";
import type { ProductListProps } from "../_types";

export function ProductList({
  initialProducts,
  initialMeta,
  initialError,
  limit,
  initialFilters,
}: ProductListProps) {
  const {
    products,
    meta,
    errorMessage,
    isLoading,
    handlePageChange,
    handleRetry,
  } = useProducts({
    initialProducts,
    initialMeta,
    initialError,
    limit,
    initialFilters,
  });

  const mappedProducts = products.map(mapApiProductToStorefrontProduct);

  return (
    <>
      <ShopCatalogSection
        products={mappedProducts}
        isLoading={isLoading}
        errorMessage={errorMessage}
        onRetry={handleRetry}
      />
      <ShopPaginationAndBadges
        meta={meta}
        isLoading={isLoading}
        onPageChange={handlePageChange}
        className="box-border w-full bg-white pb-3 pt-7 antialiased lg:col-span-2"
      />
    </>
  );
}
