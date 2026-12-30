export type {
  ApiProductBrand,
  ApiProductCategory,
  ApiProductImage,
  ApiProductItem,
  ApiProductVariant,
  FetchProductsOutcome,
  FetchProductsParams,
  PaginatedProductsResult,
  ProductsPaginationMeta,
} from "@/lib/products.api";
export type { ApiBrandItem } from "@/lib/brands.api";
export type { ApiCategoryItem } from "@/lib/categories.api";
export type { StorefrontProduct } from "@/components/storefront/ProductCard";
export type { ActiveShopFilters } from "@/components/storefront/ShopFiltersProvider";

export type ShopSearchParamValue = string | string[] | undefined;

export interface ProductsPageProps {
  searchParams: Promise<Record<string, ShopSearchParamValue>>;
}

export interface ProductSectionProps {
  searchParams: Promise<Record<string, ShopSearchParamValue>>;
}

export interface ProductListProps {
  initialProducts: import("@/lib/products.api").ApiProductItem[];
  initialMeta: import("@/lib/products.api").ProductsPaginationMeta;
  initialError: string | null;
  limit: number;
  initialFilters?: import("@/components/storefront/ShopFiltersProvider").ActiveShopFilters;
}
