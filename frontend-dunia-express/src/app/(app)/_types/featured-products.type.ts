export type {
  ApiFeaturedProductItem,
  FetchFeaturedProductsOutcome,
  PaginatedFeaturedProductsResult,
} from "@/lib/products.api";
export type { StorefrontProduct } from "@/components/storefront/ProductCard";

export interface FetchFeaturedProductsParams {
  page?: number;
  limit?: number;
}

