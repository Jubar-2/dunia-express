import { createEmptyMeta, fetchProducts } from "../_api";
import {
  DEFAULT_PRODUCTS_LIMIT,
  INITIAL_SHOP_PAGE,
  MAX_PRODUCTS_LIMIT,
  getSingleSearchParam,
  parseOptionalPriceParam,
  parsePositiveIntParam,
  serializeProductSectionKey,
} from "../_data";
import type { ProductSectionProps } from "../_types";
import { ProductList } from "./product-list";

export async function ProductSection({ searchParams }: ProductSectionProps) {
  const resolvedParams = await searchParams;
  const page = parsePositiveIntParam(resolvedParams.page, INITIAL_SHOP_PAGE);
  const limit = parsePositiveIntParam(
    resolvedParams.limit,
    DEFAULT_PRODUCTS_LIMIT,
    MAX_PRODUCTS_LIMIT,
  );
  const categoryId = getSingleSearchParam(resolvedParams.categoryId);
  const brandId = getSingleSearchParam(resolvedParams.brandId);
  const minPrice = parseOptionalPriceParam(resolvedParams.minPrice);
  const maxPrice = parseOptionalPriceParam(resolvedParams.maxPrice);
  const search = getSingleSearchParam(resolvedParams.search);
  const sortBy = getSingleSearchParam(resolvedParams.sortBy);
  const rawSortOrder = getSingleSearchParam(resolvedParams.sortOrder);
  const sortOrder =
    rawSortOrder === "asc" || rawSortOrder === "desc"
      ? rawSortOrder
      : undefined;

  const result = await fetchProducts({
    page,
    limit,
    categoryId,
    brandId,
    minPrice,
    maxPrice,
    search,
    sortBy,
    sortOrder,
  });

  const initialProducts = result.ok ? result.data.items : [];
  const initialMeta = result.ok
    ? result.data.meta
    : createEmptyMeta(page, limit);
  const initialError = result.ok ? null : result.error;

  const sectionKey = serializeProductSectionKey({
    page,
    limit,
    categoryId,
    brandId,
    minPrice,
    maxPrice,
    search,
    sortBy,
    sortOrder,
  });

  return (
    <ProductList
      key={sectionKey}
      initialProducts={initialProducts}
      initialMeta={initialMeta}
      initialError={initialError}
      limit={limit}
      initialFilters={{
        categoryId: categoryId ?? null,
        brandId: brandId ?? null,
        minPrice: minPrice ?? null,
        maxPrice: maxPrice ?? null,
      }}
    />
  );
}
