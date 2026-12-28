"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_PRODUCTS_LIMIT,
  fetchProducts,
  mapApiProductToStorefrontProduct,
  type ApiProductItem,
  type FetchProductsParams,
  type ProductsPaginationMeta,
} from "@/lib/products.api";
import { ShopCatalogSection } from "./ShopCatalogSection";
import {
  useShopFilters,
  type ActiveShopFilters,
} from "./ShopFiltersProvider";
import { ShopPaginationAndBadges } from "./ShopPaginationAndBadges";

export interface ShopProductsContainerProps {
  initialProducts: ApiProductItem[];
  initialMeta: ProductsPaginationMeta;
  initialError: string | null;
  limit: number;
  initialFilters?: ActiveShopFilters;
}

function buildApiParams(
  page: number,
  limit: number,
  filters: ActiveShopFilters,
  searchParams?: URLSearchParams,
): FetchProductsParams {
  const params: FetchProductsParams = { page, limit };

  if (filters.categoryId) {
    params.categoryId = filters.categoryId;
  }
  if (filters.brandId) {
    params.brandId = filters.brandId;
  }
  if (filters.minPrice !== null && filters.minPrice >= 0) {
    params.minPrice = filters.minPrice;
  }
  if (filters.maxPrice !== null && filters.maxPrice >= 0) {
    params.maxPrice = filters.maxPrice;
  }

  if (searchParams) {
    const search = searchParams.get("search")?.trim();
    const sortBy = searchParams.get("sortBy")?.trim();
    const sortOrder = searchParams.get("sortOrder")?.trim();
    if (search) params.search = search;
    if (sortBy) params.sortBy = sortBy;
    if (sortOrder === "asc" || sortOrder === "desc") {
      params.sortOrder = sortOrder;
    }
  }

  return params;
}

function readFiltersFromUrl(params: URLSearchParams): ActiveShopFilters {
  const categoryId = params.get("categoryId")?.trim() || null;
  const brandId = params.get("brandId")?.trim() || null;
  const rawMin = params.get("minPrice");
  const rawMax = params.get("maxPrice");
  const parsedMin = rawMin !== null && rawMin !== "" ? Number(rawMin) : NaN;
  const parsedMax = rawMax !== null && rawMax !== "" ? Number(rawMax) : NaN;

  return {
    categoryId,
    brandId,
    minPrice: Number.isFinite(parsedMin) && parsedMin >= 0 ? Math.floor(parsedMin) : null,
    maxPrice: Number.isFinite(parsedMax) && parsedMax >= 0 ? Math.floor(parsedMax) : null,
  };
}

export function ShopProductsContainer({
  initialProducts,
  initialMeta,
  initialError,
  limit,
  initialFilters,
}: ShopProductsContainerProps) {
  const sharedFilters = useShopFilters();
  const [products, setProducts] = useState<ApiProductItem[]>(initialProducts);
  const [meta, setMeta] = useState<ProductsPaginationMeta>(initialMeta);
  const [errorMessage, setErrorMessage] = useState<string | null>(initialError);
  const [isLoading, setIsLoading] = useState(false);

  const activeRequestRef = useRef<AbortController | null>(null);
  const activeFiltersRef = useRef<ActiveShopFilters>(
    initialFilters ?? {
      categoryId: null,
      brandId: null,
      minPrice: null,
      maxPrice: null,
    },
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
        buildApiParams(targetPage, targetLimit, filters, urlParams),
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
          ? Math.min(100, parsedLimit)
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

  const mappedProducts = products.map(mapApiProductToStorefrontProduct);

  return (
    <>
      <ShopCatalogSection
        products={mappedProducts}
        isLoading={isLoading}
        errorMessage={errorMessage}
        onRetry={handleRetry}
      />
      <ShopPaginationAndBadges
        meta={meta}
        isLoading={isLoading}
        onPageChange={handlePageChange}
        className="box-border w-full bg-white pb-3 pt-7 antialiased lg:col-span-2"
      />
    </>
  );
}
