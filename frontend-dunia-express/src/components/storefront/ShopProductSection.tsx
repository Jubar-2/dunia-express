import {
  DEFAULT_PRODUCTS_LIMIT,
  INITIAL_SHOP_PAGE,
  createEmptyMeta,
  fetchProducts,
} from "@/lib/products.api";
import { ShopProductsContainer } from "./ShopProductsContainer";

export type ShopSearchParamValue = string | string[] | undefined;

export interface ShopProductSectionProps {
  searchParams: Promise<Record<string, ShopSearchParamValue>>;
}

function getSingleParam(value: ShopSearchParamValue): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  const trimmed = raw?.trim();
  return trimmed ? trimmed : undefined;
}

function parsePositiveInt(
  value: ShopSearchParamValue,
  fallback: number,
  max?: number,
): number {
  const raw = getSingleParam(value);
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isInteger(parsed) || parsed < 1) return fallback;
  return max ? Math.min(max, parsed) : parsed;
}

function parseOptionalPrice(value: ShopSearchParamValue): number | undefined {
  const raw = getSingleParam(value);
  if (!raw) return undefined;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) return undefined;
  return Math.floor(parsed);
}

export async function ShopProductSection({
  searchParams,
}: ShopProductSectionProps) {
  const resolvedParams = await searchParams;
  const page = parsePositiveInt(resolvedParams.page, INITIAL_SHOP_PAGE);
  const limit = parsePositiveInt(
    resolvedParams.limit,
    DEFAULT_PRODUCTS_LIMIT,
    100,
  );
  const categoryId = getSingleParam(resolvedParams.categoryId);
  const brandId = getSingleParam(resolvedParams.brandId);
  const minPrice = parseOptionalPrice(resolvedParams.minPrice);
  const maxPrice = parseOptionalPrice(resolvedParams.maxPrice);
  const search = getSingleParam(resolvedParams.search);
  const sortBy = getSingleParam(resolvedParams.sortBy);
  const rawSortOrder = getSingleParam(resolvedParams.sortOrder);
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

  const keyParts = [
    page,
    limit,
    categoryId ?? "",
    brandId ?? "",
    minPrice ?? "",
    maxPrice ?? "",
    search ?? "",
    sortBy ?? "",
    sortOrder ?? "",
  ].join("|");

  return (
    <ShopProductsContainer
      key={keyParts}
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
