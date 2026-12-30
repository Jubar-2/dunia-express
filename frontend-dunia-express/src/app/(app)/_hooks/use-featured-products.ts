"use client";

import { useMutation, type UseMutationOptions } from "@tanstack/react-query";
import { getFeaturedProducts } from "../_api";
import type {
  FetchFeaturedProductsParams,
  PaginatedFeaturedProductsResult,
} from "../_types";

export type UseFeaturedProductsMutationOptions = Omit<
  UseMutationOptions<
    PaginatedFeaturedProductsResult,
    Error,
    FetchFeaturedProductsParams | undefined
  >,
  "mutationFn"
>;

export function useFeaturedProductsMutation(
  options?: UseFeaturedProductsMutationOptions,
) {
  return useMutation<
    PaginatedFeaturedProductsResult,
    Error,
    FetchFeaturedProductsParams | undefined
  >({
    mutationKey: ["featured-products"],
    mutationFn: (params) => getFeaturedProducts(params),
    ...options,
  });
}

