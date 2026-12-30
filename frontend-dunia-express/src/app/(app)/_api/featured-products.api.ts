import {
  fetchFeaturedProducts,
  mapFeaturedProductToStorefrontProduct,
} from "@/lib/products.api";
import type {
  FetchFeaturedProductsParams,
  PaginatedFeaturedProductsResult,
} from "../_types";

export { fetchFeaturedProducts, mapFeaturedProductToStorefrontProduct };

export async function getFeaturedProducts(
  params?: FetchFeaturedProductsParams,
): Promise<PaginatedFeaturedProductsResult> {
  const result = await fetchFeaturedProducts(params);
  if (!result.ok) {
    throw new Error(result.error);
  }
  return result.data;
}

