import {
  createEmptyMeta,
  fetchProducts,
  mapApiProductToStorefrontProduct,
} from "@/lib/products.api";
import { fetchBrands } from "@/lib/brands.api";
import { fetchCategories } from "@/lib/categories.api";
import type { ActiveShopFilters, FetchProductsParams } from "../_types";

export {
  createEmptyMeta,
  fetchBrands,
  fetchCategories,
  fetchProducts,
  mapApiProductToStorefrontProduct,
};

export function buildProductsApiParams(
  page: number,
  limit: number,
  filters: ActiveShopFilters,
  searchParams?: URLSearchParams,
): FetchProductsParams {
  const params: FetchProductsParams = { page, limit };

  if (filters.categoryId) {
    params.categoryId = filters.categoryId;
  }
  if (filters.brandId) {
    params.brandId = filters.brandId;
  }
  if (filters.minPrice !== null && filters.minPrice >= 0) {
    params.minPrice = filters.minPrice;
  }
  if (filters.maxPrice !== null && filters.maxPrice >= 0) {
    params.maxPrice = filters.maxPrice;
  }

  if (searchParams) {
    const search = searchParams.get("search")?.trim();
    const sortBy = searchParams.get("sortBy")?.trim();
    const sortOrder = searchParams.get("sortOrder")?.trim();
    if (search) params.search = search;
    if (sortBy) params.sortBy = sortBy;
    if (sortOrder === "asc" || sortOrder === "desc") {
      params.sortOrder = sortOrder;
    }
  }

  return params;
}
