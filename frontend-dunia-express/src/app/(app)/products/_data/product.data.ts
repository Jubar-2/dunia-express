import {
  DEFAULT_PRODUCTS_LIMIT,
  DEFAULT_PRODUCTS_PAGE,
  INITIAL_SHOP_PAGE,
} from "@/lib/products.api";
import type { ActiveShopFilters, ShopSearchParamValue } from "../_types";

export {
  DEFAULT_PRODUCTS_LIMIT,
  DEFAULT_PRODUCTS_PAGE,
  INITIAL_SHOP_PAGE,
};

export const MAX_PRODUCTS_LIMIT = 100;

export const EMPTY_FILTERS: ActiveShopFilters = {
  categoryId: null,
  brandId: null,
  minPrice: null,
  maxPrice: null,
};

export function getSingleSearchParam(
  value: ShopSearchParamValue,
): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  const trimmed = raw?.trim();
  return trimmed ? trimmed : undefined;
}

export function parsePositiveIntParam(
  value: ShopSearchParamValue,
  fallback: number,
  max?: number,
): number {
  const raw = getSingleSearchParam(value);
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isInteger(parsed) || parsed < 1) return fallback;
  return max ? Math.min(max, parsed) : parsed;
}

export function parseOptionalPriceParam(
  value: ShopSearchParamValue,
): number | undefined {
  const raw = getSingleSearchParam(value);
  if (!raw) return undefined;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) return undefined;
  return Math.floor(parsed);
}

export function readFiltersFromUrl(params: URLSearchParams): ActiveShopFilters {
  const categoryId = params.get("categoryId")?.trim() || null;
  const brandId = params.get("brandId")?.trim() || null;
  const rawMin = params.get("minPrice");
  const rawMax = params.get("maxPrice");
  const parsedMin = rawMin !== null && rawMin !== "" ? Number(rawMin) : NaN;
  const parsedMax = rawMax !== null && rawMax !== "" ? Number(rawMax) : NaN;

  return {
    categoryId,
    brandId,
    minPrice:
      Number.isFinite(parsedMin) && parsedMin >= 0
        ? Math.floor(parsedMin)
        : null,
    maxPrice:
      Number.isFinite(parsedMax) && parsedMax >= 0
        ? Math.floor(parsedMax)
        : null,
  };
}

export function serializeProductSectionKey(parts: {
  page: number;
  limit: number;
  categoryId?: string;
  brandId?: string;
  minPrice?: number;
  maxPrice?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}): string {
  return [
    parts.page,
    parts.limit,
    parts.categoryId ?? "",
    parts.brandId ?? "",
    parts.minPrice ?? "",
    parts.maxPrice ?? "",
    parts.search ?? "",
    parts.sortBy ?? "",
    parts.sortOrder ?? "",
  ].join("|");
}
