import { apiRequest } from "@/lib/api-client";

export type ApiBrandStatus = "active" | "inactive";
export type ApiBrandFeatured = "featured" | "standard";

export interface ApiBrandRecord {
  id: string;
  name: string;
  logo: string | null;
  siteUrl: string | null;
  status: ApiBrandStatus;
  featured: ApiBrandFeatured;
  createdAt: string;
  updatedAt: string;
  productsCount: number;
}

export interface ApiBrandOption {
  id: string;
  name: string;
  logo: string | null;
  status: ApiBrandStatus;
  featured: ApiBrandFeatured;
  productsCount: number;
}

export interface PaginatedBrandsResponse {
  items: ApiBrandRecord[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface CreateBrandPayload {
  name: string;
  logo?: string | null;
  siteUrl?: string | null;
  status?: ApiBrandStatus;
  featured?: ApiBrandFeatured;
}

export type UpdateBrandPayload = Partial<CreateBrandPayload>;

export async function fetchBrandsPaginated(params: {
  page: number;
  limit: number;
  search?: string;
  status?: ApiBrandStatus;
  featured?: ApiBrandFeatured;
  sortBy?: "name" | "status" | "featured" | "createdAt" | "updatedAt" | "productsCount";
  sortOrder?: "asc" | "desc";
  signal?: AbortSignal;
}): Promise<PaginatedBrandsResponse> {
  const query = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  });
  if (params.search?.trim()) query.set("search", params.search.trim());
  if (params.status) query.set("status", params.status);
  if (params.featured) query.set("featured", params.featured);
  if (params.sortBy) query.set("sortBy", params.sortBy);
  if (params.sortOrder) query.set("sortOrder", params.sortOrder);

  return apiRequest<PaginatedBrandsResponse>(
    `/api/brands?${query.toString()}`,
    {
      method: "GET",
      signal: params.signal,
    },
  );
}

export async function fetchBrandOptions(params?: {
  status?: ApiBrandStatus;
  search?: string;
  signal?: AbortSignal;
}): Promise<ApiBrandOption[]> {
  const query = new URLSearchParams();
  if (params?.status) query.set("status", params.status);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const qs = query.toString();

  return apiRequest<ApiBrandOption[]>(
    `/api/brands/options${qs ? `?${qs}` : ""}`,
    {
      method: "GET",
      skipAuth: true,
      signal: params?.signal,
    },
  );
}

export async function createBrand(
  payload: CreateBrandPayload,
): Promise<ApiBrandRecord> {
  return apiRequest<ApiBrandRecord>("/api/brands", {
    method: "POST",
    body: payload,
  });
}

export async function updateBrand(
  id: string,
  payload: UpdateBrandPayload,
): Promise<ApiBrandRecord> {
  return apiRequest<ApiBrandRecord>(`/api/brands/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: payload,
  });
}

export async function deleteBrand(id: string): Promise<{
  id: string;
  message: string;
}> {
  return apiRequest<{ id: string; message: string }>(
    `/api/brands/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
    },
  );
}
