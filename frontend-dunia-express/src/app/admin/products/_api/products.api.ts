import { apiRequest, setAccessToken } from "@/lib/api-client";

export type ApiProductStatus = "ACTIVE" | "DRAFT" | "ARCHIVED";
export type ApiProductType = "DIGITAL" | "PHYSICAL";

export interface CreateProductVariantPayload {
  sku: string;
  price: number;
  compareAtPrice?: number;
  quantity?: number;
}

export interface CreateProductImagePayload {
  url: string;
  altText?: string;
  isThumbnail?: boolean;
  position?: number;
  variantId?: string;
}

export interface CreateProductPayload {
  title: string;
  slug?: string;
  description?: string;
  regularPrice: number;
  offerPrice?: number;
  status?: ApiProductStatus;
  productType?: ApiProductType;
  brandId?: string;
  categoryId?: string;
  collectionIds?: string[];
  variants?: CreateProductVariantPayload[];
  images?: CreateProductImagePayload[];
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string;
  canonicalUrl?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
}

export interface ApiProductVariant {
  id: string;
  productId: string;
  sku: string;
  price: string;
  compareAtPrice: string | null;
  quantity: number;
}

export interface ApiProductImage {
  id: string;
  productId: string;
  variantId: string | null;
  url: string;
  altText: string | null;
  isThumbnail: boolean;
  position: number;
}

export interface ApiCategory {
  id: string;
  name?: string;
  title?: string;
  slug?: string;
  parentId?: string | null;
}

export interface ApiBrand {
  id: string;
  name: string;
  slug?: string;
  image?: string | null;
  isActive?: boolean;
}

export interface ApiCollection {
  id: string;
  title?: string;
  name?: string;
  slug?: string;
}

export interface ApiProductDetail {
  id: string;
  userId: string;
  title: string;
  slug: string;
  description: string | null;
  regularPrice: string;
  offerPrice: string | null;
  status: ApiProductStatus;
  productType: ApiProductType;
  brandId: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  metaKeywords: string | null;
  canonicalUrl: string | null;
  ogTitle: string | null;
  ogDescription: string | null;
  ogImage: string | null;
  createdAt: string;
  updatedAt: string;
  brand?: ApiBrand | null;
  variants: ApiProductVariant[];
  images: ApiProductImage[];
  category?: ApiCategory | null;
  collections?: ApiCollection[];
}

export interface PaginatedProductsResponse {
  items: ApiProductDetail[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface UploadedImageResult {
  url: string;
  filename: string;
  originalName: string;
  mimetype: string;
  size: number;
}

export async function uploadProductImages(
  files: File[]
): Promise<UploadedImageResult[]> {
  const formData = new FormData();
  for (const file of files) {
    formData.append("files", file);
  }
  return apiRequest<UploadedImageResult[]>("/api/products/upload", {
    method: "POST",
    body: formData,
  });
}

export async function createProduct(
  payload: CreateProductPayload
): Promise<ApiProductDetail> {
  return apiRequest<ApiProductDetail>("/api/products", {
    method: "POST",
    body: payload,
  });
}

export async function fetchProducts(params?: {
  page?: number;
  limit?: number;
  search?: string;
  status?: ApiProductStatus;
}): Promise<PaginatedProductsResponse> {
  const query = new URLSearchParams();
  if (params?.page) query.set("page", String(params.page));
  if (params?.limit) query.set("limit", String(params.limit));
  if (params?.search) query.set("search", params.search);
  if (params?.status) query.set("status", params.status);
  const qs = query.toString();
  return apiRequest<PaginatedProductsResponse>(
    `/api/products${qs ? `?${qs}` : ""}`,
    { method: "GET" }
  );
}

export async function fetchProductByIdOrSlug(
  idOrSlug: string
): Promise<ApiProductDetail> {
  return apiRequest<ApiProductDetail>(
    `/api/products/${encodeURIComponent(idOrSlug)}`,
    { method: "GET" }
  );
}

export async function fetchCategories(): Promise<ApiCategory[]> {
  const res = await apiRequest<ApiCategory[] | { items?: ApiCategory[] }>(
    "/api/categories",
    { method: "GET", skipAuth: true }
  );
  if (Array.isArray(res)) return res;
  if (res && Array.isArray(res.items)) return res.items;
  return [];
}

export async function fetchBrands(): Promise<ApiBrand[]> {
  const res = await apiRequest<ApiBrand[] | { items?: ApiBrand[] }>(
    "/api/brands",
    { method: "GET", skipAuth: true }
  );
  if (Array.isArray(res)) return res;
  if (res && Array.isArray(res.items)) return res.items;
  return [];
}

export async function fetchCollections(): Promise<ApiCollection[]> {
  const res = await apiRequest<ApiCollection[] | { items?: ApiCollection[] }>(
    "/api/collections",
    { method: "GET", skipAuth: true }
  );
  if (Array.isArray(res)) return res;
  if (res && Array.isArray(res.items)) return res.items;
  return [];
}

export async function loginAdmin(
  email: string,
  password: string
): Promise<{ access_token: string }> {
  const res = await apiRequest<{ access_token: string }>("/api/auth/login", {
    method: "POST",
    body: { email, password },
    skipAuth: true,
  });
  if (res?.access_token) {
    setAccessToken(res.access_token);
  }
  return res;
}

