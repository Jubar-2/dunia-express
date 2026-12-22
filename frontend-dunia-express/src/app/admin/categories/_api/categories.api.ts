import { apiRequest } from "@/lib/api-client";

export interface ApiCategoryRecord {
  id: string;
  title: string;
  image: string | null;
  color: string | null;
  parentId: string | null;
  layer: number;
  metaTitle: string | null;
  metaDescription: string | null;
  metaKeywords: string | null;
  label: string;
  productsCount: number;
  childrenCount: number;
}

export interface ApiCategoryOption {
  id: string;
  title: string;
  label: string;
  color: string | null;
  image: string | null;
  parentId: string | null;
  layer: number;
  productsCount: number;
  childrenCount: number;
}

export interface PaginatedCategoriesResponse {
  items: ApiCategoryRecord[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface CreateCategoryPayload {
  title: string;
  image?: string | null;
  color?: string | null;
  parentId?: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  metaKeywords?: string | null;
}

export type UpdateCategoryPayload = Partial<CreateCategoryPayload>;

export async function fetchCategoriesPaginated(params: {
  page: number;
  limit: number;
  search?: string;
  parentId?: string;
  sortBy?: "id" | "title" | "color" | "layer" | "productsCount";
  sortOrder?: "asc" | "desc";
  signal?: AbortSignal;
}): Promise<PaginatedCategoriesResponse> {
  const query = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  });
  if (params.search?.trim()) query.set("search", params.search.trim());
  if (params.parentId !== undefined) query.set("parentId", params.parentId);
  if (params.sortBy) query.set("sortBy", params.sortBy);
  if (params.sortOrder) query.set("sortOrder", params.sortOrder);

  return apiRequest<PaginatedCategoriesResponse>(
    `/api/categories?${query.toString()}`,
    {
      method: "GET",
      signal: params.signal,
    },
  );
}

export async function fetchCategoryOptions(
  search?: string,
  signal?: AbortSignal,
): Promise<ApiCategoryOption[]> {
  const qs = search?.trim()
    ? `?search=${encodeURIComponent(search.trim())}`
    : "";
  return apiRequest<ApiCategoryOption[]>(`/api/categories/options${qs}`, {
    method: "GET",
    skipAuth: true,
    signal,
  });
}

export async function fetchCategoryById(
  id: string,
  signal?: AbortSignal,
): Promise<ApiCategoryRecord> {
  return apiRequest<ApiCategoryRecord>(
    `/api/categories/${encodeURIComponent(id)}`,
    {
      method: "GET",
      signal,
    },
  );
}

export async function createCategory(
  payload: CreateCategoryPayload,
): Promise<ApiCategoryRecord> {
  return apiRequest<ApiCategoryRecord>("/api/categories", {
    method: "POST",
    body: payload,
  });
}

export async function updateCategory(
  id: string,
  payload: UpdateCategoryPayload,
): Promise<ApiCategoryRecord> {
  return apiRequest<ApiCategoryRecord>(
    `/api/categories/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: payload,
    },
  );
}

export async function deleteCategory(id: string): Promise<{
  id: string;
  message: string;
}> {
  return apiRequest<{
    id: string;
    message: string;
  }>(`/api/categories/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
