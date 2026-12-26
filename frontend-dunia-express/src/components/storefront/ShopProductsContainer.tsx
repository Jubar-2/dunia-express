"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_PRODUCTS_LIMIT,
  fetchProducts,
  mapApiProductToStorefrontProduct,
  type ApiProductItem,
  type ProductsPaginationMeta,
} from "@/lib/products.api";
import { ShopCatalogSection } from "./ShopCatalogSection";
import { ShopPaginationAndBadges } from "./ShopPaginationAndBadges";

export interface ShopProductsContainerProps {
  initialProducts: ApiProductItem[];
  initialMeta: ProductsPaginationMeta;
  initialError: string | null;
  limit: number;
}

export function ShopProductsContainer({
  initialProducts,
  initialMeta,
  initialError,
  limit,
}: ShopProductsContainerProps) {
  const [products, setProducts] = useState<ApiProductItem[]>(initialProducts);
  const [meta, setMeta] = useState<ProductsPaginationMeta>(initialMeta);
  const [errorMessage, setErrorMessage] = useState<string | null>(initialError);
  const [isLoading, setIsLoading] = useState(false);
  const activeRequestRef = useRef<AbortController | null>(null);

  const loadPage = useCallback(
    async (targetPage: number, targetLimit: number, updateUrl: boolean) => {
      activeRequestRef.current?.abort();
      const controller = new AbortController();
      activeRequestRef.current = controller;

      setIsLoading(true);
      setErrorMessage(null);

      if (updateUrl && typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        params.set("page", String(targetPage));
        params.set("limit", String(targetLimit));
        const nextUrl = `${window.location.pathname}?${params.toString()}`;
        window.history.pushState({ page: targetPage, limit: targetLimit }, "", nextUrl);
      }

      const result = await fetchProducts(
        { page: targetPage, limit: targetLimit },
        controller.signal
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
    []
  );

  useEffect(() => {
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

      void loadPage(nextPage, nextLimit, false);
    };

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
      activeRequestRef.current?.abort();
    };
  }, [initialMeta.page, limit, loadPage]);

  const handlePageChange = useCallback(
    (nextPage: number) => {
      void loadPage(nextPage, limit, true);
      if (typeof document !== "undefined") {
        const section = document.getElementById("products");
        section?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    },
    [limit, loadPage]
  );

  const handleRetry = useCallback(() => {
    void loadPage(meta.page, limit, false);
  }, [limit, loadPage, meta.page]);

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
      />
    </>
  );
}
