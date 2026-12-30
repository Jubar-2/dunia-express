"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useShopFilters } from "@/components/storefront/ShopFiltersProvider";
import { buildProductsApiParams, fetchProducts } from "../_api";
import {
  DEFAULT_PRODUCTS_LIMIT,
  EMPTY_FILTERS,
  MAX_PRODUCTS_LIMIT,
  readFiltersFromUrl,
} from "../_data";
import type {
  ActiveShopFilters,
  ApiProductItem,
  ProductsPaginationMeta,
} from "../_types";

export interface UseProductsOptions {
  initialProducts: ApiProductItem[];
  initialMeta: ProductsPaginationMeta;
  initialError: string | null;
  limit: number;
  initialFilters?: ActiveShopFilters;
}

export function useProducts({
  initialProducts,
  initialMeta,
  initialError,
  limit,
  initialFilters,
}: UseProductsOptions) {
  const sharedFilters = useShopFilters();
  const [products, setProducts] = useState<ApiProductItem[]>(initialProducts);
  const [meta, setMeta] = useState<ProductsPaginationMeta>(initialMeta);
  const [errorMessage, setErrorMessage] = useState<string | null>(initialError);
  const [isLoading, setIsLoading] = useState(false);

  const activeRequestRef = useRef<AbortController | null>(null);
  const activeFiltersRef = useRef<ActiveShopFilters>(
    initialFilters ?? EMPTY_FILTERS,
  );
  const lastFilterChangeCountRef = useRef<number>(
    sharedFilters?.filterChangeCount ?? 0,
  );

  const loadPage = useCallback(
    async (
      targetPage: number,
      targetLimit: number,
      filters: ActiveShopFilters,
      updateUrl: boolean,
    ) => {
      activeRequestRef.current?.abort();
      const controller = new AbortController();
      activeRequestRef.current = controller;
      activeFiltersRef.current = filters;

      setIsLoading(true);
      setErrorMessage(null);

      let urlParams: URLSearchParams | undefined;
      if (typeof window !== "undefined") {
        urlParams = new URLSearchParams(window.location.search);
        if (updateUrl) {
          urlParams.set("page", String(targetPage));
          urlParams.set("limit", String(targetLimit));
          if (filters.categoryId) {
            urlParams.set("categoryId", filters.categoryId);
          } else {
            urlParams.delete("categoryId");
          }
          if (filters.brandId) {
            urlParams.set("brandId", filters.brandId);
          } else {
            urlParams.delete("brandId");
          }
          if (filters.minPrice !== null && filters.minPrice > 0) {
            urlParams.set("minPrice", String(filters.minPrice));
          } else {
            urlParams.delete("minPrice");
          }
          if (filters.maxPrice !== null) {
            urlParams.set("maxPrice", String(filters.maxPrice));
          } else {
            urlParams.delete("maxPrice");
          }
          const nextUrl = `${window.location.pathname}?${urlParams.toString()}`;
          window.history.pushState(
            {
              page: targetPage,
              limit: targetLimit,
              ...filters,
            },
            "",
            nextUrl,
          );
        }
      }

      const result = await fetchProducts(
        buildProductsApiParams(targetPage, targetLimit, filters, urlParams),
        controller.signal,
      );

      if (controller.signal.aborted) {
        return;
      }

      if (result.ok) {
        setProducts(result.data.items);
        setMeta(result.data.meta);
        setErrorMessage(null);
      } else {
        setErrorMessage(result.error);
      }

      setIsLoading(false);
    },
    [],
  );

  // Trigger API fetch when sidebar filters change (never fires on initial SSR load)
  useEffect(() => {
    if (!sharedFilters) return;
    if (sharedFilters.filterChangeCount === lastFilterChangeCountRef.current) {
      return;
    }
    lastFilterChangeCountRef.current = sharedFilters.filterChangeCount;

    const urlParams =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search)
        : undefined;
    const parsedPage = urlParams
      ? Number.parseInt(urlParams.get("page") || "", 10)
      : NaN;
    const targetPage =
      Number.isInteger(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

    void loadPage(targetPage, limit, sharedFilters.committedFilters, false);
  }, [sharedFilters, limit, loadPage]);

  // Handle browser Back/Forward when used without ShopFiltersProvider
  useEffect(() => {
    if (sharedFilters) {
      return () => {
        activeRequestRef.current?.abort();
      };
    }

    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const parsedPage = Number.parseInt(params.get("page") || "", 10);
      const parsedLimit = Number.parseInt(params.get("limit") || "", 10);
      const nextPage =
        Number.isInteger(parsedPage) && parsedPage >= 1
          ? parsedPage
          : initialMeta.page;
      const nextLimit =
        Number.isInteger(parsedLimit) && parsedLimit >= 1
          ? Math.min(MAX_PRODUCTS_LIMIT, parsedLimit)
          : limit || DEFAULT_PRODUCTS_LIMIT;

      void loadPage(nextPage, nextLimit, readFiltersFromUrl(params), false);
    };

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
      activeRequestRef.current?.abort();
    };
  }, [sharedFilters, initialMeta.page, limit, loadPage]);

  const handlePageChange = useCallback(
    (nextPage: number) => {
      const filters = sharedFilters
        ? sharedFilters.committedFilters
        : activeFiltersRef.current;
      void loadPage(nextPage, limit, filters, true);
      if (typeof document !== "undefined") {
        const section = document.getElementById("products");
        section?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    },
    [sharedFilters, limit, loadPage],
  );

  const handleRetry = useCallback(() => {
    const filters = sharedFilters
      ? sharedFilters.committedFilters
      : activeFiltersRef.current;
    void loadPage(meta.page, limit, filters, false);
  }, [sharedFilters, limit, loadPage, meta.page]);

  return {
    products,
    meta,
    errorMessage,
    isLoading,
    handlePageChange,
    handleRetry,
  };
}
