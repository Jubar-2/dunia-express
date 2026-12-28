import { apiRequest } from "@/lib/api-client";
export { loginAdmin } from "@/app/auth/_api/auth.api";

export type ApiProductStatus = "ACTIVE" | "DRAFT" | "ARCHIVED";
export type ApiProductType = "DIGITAL" | "PHYSICAL";

export interface CreateProductVariantPayload {
  id?: number;
  sku?: string | null;
  barcode?: string | null;
  price: number;
  compareAtPrice?: number | null;
  quantity?: number;
  buyAmount?: number;
  taxAmount?: number;
  locationId?: string;
  onHand?: number;
  image?: string | null;
  altText?: string;
  optionValues?: Array<{ name: string; value: string }>;
  unitPrice?: {
    totalAmount: number;
    baseMeasureAmount: number;
    unit: string;
    subUnit: string;
  } | null;
}

export type UpdateProductPayload = Omit<
  Partial<CreateProductPayload>,
  | "description"
  | "brandId"
  | "categoryId"
  | "metaTitle"
  | "metaDescription"
  | "metaKeywords"
  | "ogTitle"
  | "ogDescription"
  | "ogImage"
> & {
  description?: string | null;
  brandId?: string | null;
  categoryId?: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  metaKeywords?: string | null;
  ogTitle?: string | null;
  ogDescription?: string | null;
  ogImage?: string | null;
};

export interface ProductOptionPayload {
  name: string;
  values: string[];
}

export interface CreateProductImagePayload {
  url: string;
  altText?: string;
  isThumbnail?: boolean;
  position?: number;
}

export interface CreateProductPayload {
  title: string;
  slug?: string;
  description?: string;
  price: number;
  compareAtPrice?: number;
  sku?: string | null;
  featured?: boolean;
  status?: ApiProductStatus;
  productType?: ApiProductType;
  brandId?: string;
  categoryId?: string;
  collectionIds?: string[];
  variants?: CreateProductVariantPayload[];
  images?: CreateProductImagePayload[];
  tags?: string[];
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string;
  canonicalUrl?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
}

export interface ApiProductVariant {
  id: number;
  productId: number;
  sku: string | null;
  barcode?: string | null;
  price: string;
  compareAtPrice: string | null;
  buyAmount?: string;
  taxAmount?: string;
  quantity?: number;
  onHand?: number;
  locationId?: string;
  inventory?: Array<{
    locationId: string;
    onHand: number;
    available: number;
    committed: number;
    unavailable: number;
  }>;
  image?: string | null;
  altText?: string | null;
  optionValues?: Array<{ name: string; value: string }>;
  unitPrice?: {
    totalAmount: string;
    baseMeasureAmount: string;
    unit: string;
    subUnit: string;
  } | null;
}

export interface ApiProductImage {
  id: number;
  productId: number;
  url: string;
  altText: string | null;
  isThumbnail: boolean;
  position: number;
}

export interface ApiCategory {
  id: string;
  label?: string;
  color?: string | null;
  image?: string | null;
  layer?: number;
  productsCount?: number;
  childrenCount?: number;
  name?: string;
  title?: string;
  slug?: string;
  parentId?: string | null;
}

export interface ApiBrand {
  id: string;
  name: string;
  logo?: string | null;
  siteUrl?: string | null;
  status?: "active" | "inactive";
  featured?: "featured" | "standard";
  slug?: string;
  image?: string | null;
  isActive?: boolean;
}

export interface ApiCollection {
  id: string;
  title?: string;
  name?: string;
  slug?: string;
  thumbnail?: string | null;
  Thumbnail?: string | null;
  image?: string | null;
}

export interface ApiTag {
  id: number;
  value: string;
}

export interface ApiProductDetail {
  id: number;
  userId: string;
  title: string;
  slug: string;
  description: string | null;
  /** Legacy fields retained for existing read pages; current backend stores prices per variant. */
  regularPrice?: string;
  offerPrice?: string | null;
  featured?: boolean;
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
  options?: ProductOptionPayload[];
  tags?: Array<{ id: number; value: string }>;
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

export async function updateProduct(
  id: number | string,
  payload: UpdateProductPayload
): Promise<ApiProductDetail> {
  return apiRequest<ApiProductDetail>(`/api/products/${encodeURIComponent(String(id))}`, {
    method: "PUT",
    body: payload,
  });
}

export async function fetchProducts(params?: {
  page?: number;
  limit?: number;
  search?: string;
  status?: ApiProductStatus;
  signal?: AbortSignal;
}): Promise<PaginatedProductsResponse> {
  const query = new URLSearchParams();
  if (params?.page) query.set("page", String(params.page));
  if (params?.limit) query.set("limit", String(params.limit));
  if (params?.search) query.set("search", params.search);
  if (params?.status) query.set("status", params.status);
  const qs = query.toString();
  return apiRequest<PaginatedProductsResponse>(
    `/api/products${qs ? `?${qs}` : ""}`,
    { method: "GET", signal: params?.signal }
  );
}

export async function fetchProductByIdOrSlug(
  idOrSlug: number | string
): Promise<ApiProductDetail> {
  return apiRequest<ApiProductDetail>(
    `/api/products/${encodeURIComponent(String(idOrSlug))}`,
    { method: "GET" }
  );
}

export async function fetchCategories(): Promise<ApiCategory[]> {
  const res = await apiRequest<ApiCategory[] | { items?: ApiCategory[] }>(
    "/api/categories/options",
    { method: "GET", skipAuth: true }
  );
  if (Array.isArray(res)) return res;
  if (res && Array.isArray(res.items)) return res.items;
  return [];
}

export async function fetchBrands(): Promise<ApiBrand[]> {
  const res = await apiRequest<ApiBrand[] | { items?: ApiBrand[] }>(
    "/api/brands/options?status=active",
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

export async function fetchTags(): Promise<ApiTag[]> {
  const result = await apiRequest<ApiTag[] | { items?: ApiTag[] }>(
    "/api/products/tags",
    { method: "GET", skipAuth: true }
  );
  if (Array.isArray(result)) return result;
  return Array.isArray(result?.items) ? result.items : [];
}

export async function createTag(value: string): Promise<ApiTag> {
  return apiRequest<ApiTag>("/api/products/tags", {
    method: "POST",
    body: { value },
  });
}
