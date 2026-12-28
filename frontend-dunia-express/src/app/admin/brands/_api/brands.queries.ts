import { queryOptions } from "@tanstack/react-query";
import {
  fetchBrandsPaginated,
  type ApiBrandFeatured,
  type ApiBrandStatus,
} from "./brands.api";

export const BRANDS_STALE_TIME_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
export const BRANDS_GC_TIME_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export interface AdminBrandsQueryParams {
  page: number;
  limit: number;
  search?: string;
  status?: ApiBrandStatus;
  featured?: ApiBrandFeatured;
  sortBy?: "name" | "status" | "featured" | "createdAt" | "updatedAt" | "productsCount";
  sortOrder?: "asc" | "desc";
}

export const adminBrandsQueryKeys = {
  all: ["admin-brands"] as const,
  lists: () => [...adminBrandsQueryKeys.all, "list"] as const,
  list: (params: AdminBrandsQueryParams) =>
    [...adminBrandsQueryKeys.lists(), params] as const,
};

export function adminBrandsQueryOptions(params: AdminBrandsQueryParams) {
  return queryOptions({
    queryKey: adminBrandsQueryKeys.list(params),
    queryFn: ({ signal }) =>
      fetchBrandsPaginated({
        ...params,
        signal,
      }),
    staleTime: BRANDS_STALE_TIME_MS,
    gcTime: BRANDS_GC_TIME_MS,
  });
}
