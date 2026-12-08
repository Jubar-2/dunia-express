import { apiRequest } from "@/lib/api-client";

export interface ApiCollection {
  id: string;
  title: string;
  description: string | null;
  thumbnail: string | null;
  status: string;
  totalProductNumber: number;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedCollectionsResponse {
  success: boolean;
  data: ApiCollection[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export async function fetchCollections(params: {
  page: number;
  limit: number;
  search?: string;
  signal?: AbortSignal;
}): Promise<PaginatedCollectionsResponse> {
  const query = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  });
  if (params.search) query.set("search", params.search);

  return apiRequest<PaginatedCollectionsResponse>(`/api/collections?${query.toString()}`, {
    method: "GET",
    skipAuth: true,
    preserveEnvelope: true,
    signal: params.signal,
  });
}
