import axios from "axios";
import { axiosInstance, resolveApiMediaUrl } from "./axios";
import type { StorefrontProduct } from "@/components/storefront/ProductCard";

export interface ApiProductImage {
  id: number;
  productId?: number;
  url: string;
  altText?: string | null;
  isThumbnail?: boolean;
  position?: number;
}

export interface ApiProductVariant {
  id: number;
  productId?: number;
  sku?: string | null;
  price?: string | number | null;
  compareAtPrice?: string | number | null;
  image?: string | null;
  altText?: string | null;
}

export interface ApiProductBrand {
  id: string;
  name: string;
  logo?: string | null;
}

export interface ApiProductCategory {
  id: string;
  label?: string;
  name?: string;
  title?: string;
  slug?: string;
}

export interface ApiProductItem {
  id: number;
  title: string;
  slug: string;
  description?: string | null;
  regularPrice?: string | number | null;
  offerPrice?: string | number | null;
  status?: string;
  productType?: string;
  brand?: ApiProductBrand | null;
  category?: ApiProductCategory | null;
  images?: ApiProductImage[];
  variants?: ApiProductVariant[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductsPaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface PaginatedProductsResult {
  items: ApiProductItem[];
  meta: ProductsPaginationMeta;
}

interface ProductsApiEnvelope {
  success?: boolean;
  data?: {
    items?: ApiProductItem[];
    meta?: Partial<ProductsPaginationMeta>;
  };
  items?: ApiProductItem[];
  meta?: Partial<ProductsPaginationMeta>;
}

export interface FetchProductsParams {
  page?: number;
  limit?: number;
  categoryId?: string;
  brandId?: string;
  minPrice?: number;
  maxPrice?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export type FetchProductsOutcome =
  | {
      ok: true;
      data: PaginatedProductsResult;
    }
  | {
      ok: false;
      error: string;
    };

export const DEFAULT_PRODUCTS_PAGE = 1;
export const DEFAULT_PRODUCTS_LIMIT = 10;
export const INITIAL_SHOP_PAGE = 2;

export function createEmptyMeta(
  page = DEFAULT_PRODUCTS_PAGE,
  limit = DEFAULT_PRODUCTS_LIMIT
): ProductsPaginationMeta {
  return {
    total: 0,
    page,
    limit,
    totalPages: 1,
    hasNextPage: false,
    hasPreviousPage: false,
  };
}

function sanitizeErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const status = err.response?.status;
    if (status === 404) {
      return "Products could not be found right now.";
    }
    if (status === 400 || status === 422) {
      return "Invalid pagination parameters requested.";
    }
    if (status && status >= 500) {
      return "We are having trouble loading products right now. Please try again shortly.";
    }
    if (err.code === "ECONNABORTED") {
      return "The request timed out while loading products. Please try again.";
    }
    if (!err.response) {
      return "Unable to reach the product catalog service. Please try again shortly.";
    }
  }
  return "Failed to load products. Please try again.";
}

function normalizeMeta(
  rawMeta: Partial<ProductsPaginationMeta> | undefined,
  fallbackPage: number,
  fallbackLimit: number,
  itemCount: number
): ProductsPaginationMeta {
  const total =
    typeof rawMeta?.total === "number" && Number.isFinite(rawMeta.total)
      ? Math.max(0, Math.floor(rawMeta.total))
      : itemCount;
  const limit =
    typeof rawMeta?.limit === "number" && rawMeta.limit > 0
      ? Math.floor(rawMeta.limit)
      : fallbackLimit;
  const page =
    typeof rawMeta?.page === "number" && rawMeta.page > 0
      ? Math.floor(rawMeta.page)
      : fallbackPage;
  const totalPages =
    typeof rawMeta?.totalPages === "number" && rawMeta.totalPages > 0
      ? Math.floor(rawMeta.totalPages)
      : Math.max(1, Math.ceil(total / limit) || 1);
  const hasNextPage =
    typeof rawMeta?.hasNextPage === "boolean"
      ? rawMeta.hasNextPage
      : page < totalPages;
  const hasPreviousPage =
    typeof rawMeta?.hasPreviousPage === "boolean"
      ? rawMeta.hasPreviousPage
      : page > 1;

  return {
    total,
    page,
    limit,
    totalPages,
    hasNextPage,
    hasPreviousPage,
  };
}

export async function fetchProducts(
  params: FetchProductsParams = {},
  signal?: AbortSignal
): Promise<FetchProductsOutcome> {
  const page =
    Number.isInteger(params.page) && (params.page ?? 0) >= 1
      ? (params.page as number)
      : DEFAULT_PRODUCTS_PAGE;
  const limit =
    Number.isInteger(params.limit) && (params.limit ?? 0) >= 1
      ? Math.min(100, params.limit as number)
      : DEFAULT_PRODUCTS_LIMIT;

  try {
    const apiParams: Record<string, string | number> = { page, limit };

    if (params.categoryId) {
      apiParams.categoryId = params.categoryId;
    }
    if (params.brandId) {
      apiParams.brandId = params.brandId;
    }
    if (
      typeof params.minPrice === "number" &&
      Number.isFinite(params.minPrice) &&
      params.minPrice >= 0
    ) {
      apiParams.minPrice = params.minPrice;
    }
    if (
      typeof params.maxPrice === "number" &&
      Number.isFinite(params.maxPrice) &&
      params.maxPrice >= 0
    ) {
      apiParams.maxPrice = params.maxPrice;
    }
    if (params.search && params.search.trim()) {
      apiParams.search = params.search.trim();
    }
    if (params.sortBy && params.sortBy.trim()) {
      apiParams.sortBy = params.sortBy.trim();
    }
    if (params.sortOrder === "asc" || params.sortOrder === "desc") {
      apiParams.sortOrder = params.sortOrder;
    }

    const response = await axiosInstance.get<ProductsApiEnvelope>("/products", {
      params: apiParams,
      signal,
    });

    const payload = response.data;
    const container =
      payload && typeof payload === "object" && payload.data
        ? payload.data
        : payload;

    const items = Array.isArray(container?.items) ? container.items : [];
    const meta = normalizeMeta(container?.meta, page, limit, items.length);

    return {
      ok: true,
      data: {
        items,
        meta,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: sanitizeErrorMessage(err),
    };
  }
}

function toNumericPrice(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

function formatPrice(value: number): string {
  return value.toFixed(2);
}

function stripHtml(text: string): string {
  return text.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

export interface ApiFeaturedProductItem {
  id: number;
  title: string;
  slug: string;
  description: string | null;
  thumbnail: string | null;
  thumbnailAlt: string | null;
  price: number | null;
  compareAtPrice: number | null;
  brand: ApiProductBrand | null;
}

export interface PaginatedFeaturedProductsResult {
  items: ApiFeaturedProductItem[];
  meta: ProductsPaginationMeta;
}

interface FeaturedProductsApiEnvelope {
  success?: boolean;
  data?: {
    items?: ApiFeaturedProductItem[];
    meta?: Partial<ProductsPaginationMeta>;
  };
  items?: ApiFeaturedProductItem[];
  meta?: Partial<ProductsPaginationMeta>;
}

export type FetchFeaturedProductsOutcome =
  | {
      ok: true;
      data: PaginatedFeaturedProductsResult;
    }
  | {
      ok: false;
      error: string;
    };

export async function fetchFeaturedProducts(
  params: { page?: number; limit?: number } = {},
  signal?: AbortSignal,
): Promise<FetchFeaturedProductsOutcome> {
  const page =
    Number.isInteger(params.page) && (params.page ?? 0) >= 1
      ? (params.page as number)
      : DEFAULT_PRODUCTS_PAGE;
  const limit =
    Number.isInteger(params.limit) && (params.limit ?? 0) >= 1
      ? Math.min(100, params.limit as number)
      : DEFAULT_PRODUCTS_LIMIT;

  try {
    const response = await axiosInstance.get<FeaturedProductsApiEnvelope>(
      "/products/featured",
      {
        params: { page, limit },
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
          Pragma: "no-cache",
        },
        signal,
      },
    );
    const payload = response.data;
    const container =
      payload && typeof payload === "object" && payload.data
        ? payload.data
        : payload;

    const items = Array.isArray(container?.items) ? container.items : [];
    const meta = normalizeMeta(container?.meta, page, limit, items.length);

    return {
      ok: true,
      data: {
        items,
        meta,
      },
    };
  } catch (err) {
    if (typeof window === "undefined") {
      if (axios.isAxiosError(err)) {
        console.error("[SSR] Failed to fetch featured products:", {
          baseURL: err.config?.baseURL,
          url: err.config?.url,
          status: err.response?.status,
          code: err.code,
          message: err.message,
        });
      } else {
        console.error(
          "[SSR] Unexpected error fetching featured products:",
          err instanceof Error ? err.message : String(err),
        );
      }
    }
    return {
      ok: false,
      error: sanitizeErrorMessage(err),
    };
  }
}

export function mapFeaturedProductToStorefrontProduct(
  product: ApiFeaturedProductItem,
): StorefrontProduct {
  const currentPrice = toNumericPrice(product.price);
  const compareAt = toNumericPrice(product.compareAtPrice);
  const originalPrice =
    compareAt !== null && currentPrice !== null && compareAt > currentPrice
      ? compareAt
      : null;

  let discount = "";
  if (
    currentPrice !== null &&
    originalPrice !== null &&
    originalPrice > currentPrice &&
    originalPrice > 0
  ) {
    const percent = Math.round(
      ((originalPrice - currentPrice) / originalPrice) * 100,
    );
    if (percent > 0) {
      discount = `${percent}%`;
    }
  }

  const rawDescription = product.description
    ? stripHtml(product.description)
    : "";
  const description = rawDescription || product.brand?.name || "";

  return {
    id: String(product.id),
    title: product.title || "Untitled Product",
    description,
    rating: "4.9",
    reviewCount: 0,
    price: currentPrice !== null ? formatPrice(currentPrice) : "0.00",
    originalPrice: originalPrice !== null ? formatPrice(originalPrice) : "",
    discount,
    imageSrc: resolveApiMediaUrl(product.thumbnail),
    imageAlt: product.thumbnailAlt || product.title || "Product image",
    href: `/products/${encodeURIComponent(product.slug || String(product.id))}`,
  };
}

export function mapApiProductToStorefrontProduct(
  product: ApiProductItem
): StorefrontProduct {
  const sortedImages = [...(product.images ?? [])].sort((a, b) => {
    if (a.isThumbnail && !b.isThumbnail) return -1;
    if (!a.isThumbnail && b.isThumbnail) return 1;
    return (a.position ?? 0) - (b.position ?? 0);
  });

  const primaryImage = sortedImages[0];
  const primaryVariant = product.variants?.[0];

  const rawImageUrl = primaryImage?.url || primaryVariant?.image || "";
  const imageSrc = resolveApiMediaUrl(rawImageUrl);

  const variantPrice = toNumericPrice(primaryVariant?.price);
  const variantCompareAt = toNumericPrice(primaryVariant?.compareAtPrice);
  const legacyRegular = toNumericPrice(product.regularPrice);
  const legacyOffer = toNumericPrice(product.offerPrice);

  let currentPrice: number | null = variantPrice;
  let originalPrice: number | null =
    variantCompareAt && variantPrice !== null && variantCompareAt > variantPrice
      ? variantCompareAt
      : null;

  if (currentPrice === null) {
    if (legacyOffer !== null && legacyRegular !== null && legacyOffer < legacyRegular) {
      currentPrice = legacyOffer;
      originalPrice = legacyRegular;
    } else if (legacyRegular !== null) {
      currentPrice = legacyRegular;
    }
  }

  let discount = "";
  if (
    currentPrice !== null &&
    originalPrice !== null &&
    originalPrice > currentPrice &&
    originalPrice > 0
  ) {
    const percent = Math.round(((originalPrice - currentPrice) / originalPrice) * 100);
    if (percent > 0) {
      discount = `${percent}%`;
    }
  }

  const rawDescription = product.description ? stripHtml(product.description) : "";
  const description =
    rawDescription ||
    product.brand?.name ||
    product.category?.label ||
    product.category?.name ||
    product.productType ||
    "";

  const productHref = `/products/${encodeURIComponent(product.slug || String(product.id))}`;

  return {
    id: String(product.id),
    title: product.title || "Untitled Product",
    description,
    rating: "4.9",
    reviewCount: 0,
    price: currentPrice !== null ? formatPrice(currentPrice) : "0.00",
    originalPrice: originalPrice !== null ? formatPrice(originalPrice) : "",
    discount,
    imageSrc,
    imageAlt: primaryImage?.altText || primaryVariant?.altText || product.title || "Product image",
    href: productHref,
  };
}
