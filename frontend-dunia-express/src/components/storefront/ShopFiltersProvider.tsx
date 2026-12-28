"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

export const MAX_PRICE = 500000;
const PRICE_DEBOUNCE_MS = 350;

export interface ActiveShopFilters {
  categoryId: string | null;
  brandId: string | null;
  minPrice: number | null;
  maxPrice: number | null;
}

export interface ShopFiltersContextValue {
  selectedCategory: string | null;
  setSelectedCategory: (categoryId: string | null) => void;
  selectedBrand: string | null;
  setSelectedBrand: (brandId: string | null) => void;
  minPrice: number;
  setMinPrice: (value: number) => void;
  maxPrice: number;
  setMaxPrice: (value: number) => void;
  committedFilters: ActiveShopFilters;
  filterChangeCount: number;
}

const ShopFiltersContext = createContext<ShopFiltersContextValue | null>(null);

function parsePriceParam(raw: string | null, maxLimit: number): number | null {
  if (!raw) return null;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return Math.min(maxLimit, Math.floor(parsed));
}

function readFiltersFromSearch(search: string): {
  categoryId: string | null;
  brandId: string | null;
  minPrice: number;
  maxPrice: number;
  committed: ActiveShopFilters;
} {
  const params = new URLSearchParams(search);
  const categoryId = params.get("categoryId")?.trim() || null;
  const brandId = params.get("brandId")?.trim() || null;
  const parsedMin = parsePriceParam(params.get("minPrice"), MAX_PRICE);
  const parsedMax = parsePriceParam(params.get("maxPrice"), MAX_PRICE);

  const minPrice = parsedMin !== null ? parsedMin : 0;
  const maxPrice = parsedMax !== null ? parsedMax : MAX_PRICE;

  return {
    categoryId,
    brandId,
    minPrice,
    maxPrice: maxPrice >= minPrice ? maxPrice : MAX_PRICE,
    committed: {
      categoryId,
      brandId,
      minPrice: parsedMin,
      maxPrice:
        parsedMax !== null && parsedMax >= minPrice ? parsedMax : null,
    },
  };
}

function pushFiltersToUrl(filters: ActiveShopFilters) {
  if (typeof window === "undefined") return;
  const params = new URLSearchParams(window.location.search);

  params.set("page", "1");

  if (filters.categoryId) {
    params.set("categoryId", filters.categoryId);
  } else {
    params.delete("categoryId");
  }

  if (filters.brandId) {
    params.set("brandId", filters.brandId);
  } else {
    params.delete("brandId");
  }

  if (filters.minPrice !== null && filters.minPrice > 0) {
    params.set("minPrice", String(filters.minPrice));
  } else {
    params.delete("minPrice");
  }

  if (filters.maxPrice !== null && filters.maxPrice < MAX_PRICE) {
    params.set("maxPrice", String(filters.maxPrice));
  } else {
    params.delete("maxPrice");
  }

  const query = params.toString();
  const nextUrl = query
    ? `${window.location.pathname}?${query}`
    : window.location.pathname;
  window.history.pushState(
    {
      page: 1,
      categoryId: filters.categoryId,
      brandId: filters.brandId,
      minPrice: filters.minPrice,
      maxPrice: filters.maxPrice,
    },
    "",
    nextUrl,
  );
}

export interface ShopFiltersProviderProps {
  children: ReactNode;
  initialCategory?: string | null;
  initialBrand?: string | null;
  initialMinPrice?: number;
  initialMaxPrice?: number;
}

export function ShopFiltersProvider({
  children,
  initialCategory = null,
  initialBrand = null,
  initialMinPrice = 0,
  initialMaxPrice = MAX_PRICE,
}: ShopFiltersProviderProps) {
  const [selectedCategory, setSelectedCategoryState] = useState<string | null>(
    initialCategory,
  );
  const [selectedBrand, setSelectedBrandState] = useState<string | null>(
    initialBrand,
  );
  const [minPrice, setMinPriceState] = useState<number>(initialMinPrice);
  const [maxPrice, setMaxPriceState] = useState<number>(initialMaxPrice);

  const [committedFilters, setCommittedFilters] = useState<ActiveShopFilters>({
    categoryId: initialCategory,
    brandId: initialBrand,
    minPrice: initialMinPrice > 0 ? initialMinPrice : null,
    maxPrice: initialMaxPrice < MAX_PRICE ? initialMaxPrice : null,
  });

  const [filterChangeCount, setFilterChangeCount] = useState(0);
  const committedRef = useRef<ActiveShopFilters>(committedFilters);
  const priceDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    committedRef.current = committedFilters;
  }, [committedFilters]);

  const commitFilters = useCallback(
    (next: ActiveShopFilters, updateUrl: boolean) => {
      if (priceDebounceRef.current) {
        clearTimeout(priceDebounceRef.current);
        priceDebounceRef.current = null;
      }
      committedRef.current = next;
      setCommittedFilters(next);
      if (updateUrl) {
        pushFiltersToUrl(next);
      }
      setFilterChangeCount((count) => count + 1);
    },
    [],
  );

  // Sync sidebar state from URL on initial mount and browser Back/Forward
  useEffect(() => {
    const syncFromUrl = (bumpChangeCount: boolean) => {
      const urlState = readFiltersFromSearch(window.location.search);
      setSelectedCategoryState(urlState.categoryId);
      setSelectedBrandState(urlState.brandId);
      setMinPriceState(urlState.minPrice);
      setMaxPriceState(urlState.maxPrice);
      committedRef.current = urlState.committed;
      setCommittedFilters(urlState.committed);
      if (bumpChangeCount) {
        setFilterChangeCount((count) => count + 1);
      }
    };

    syncFromUrl(false);

    const handlePopState = () => {
      syncFromUrl(true);
    };

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
      if (priceDebounceRef.current) {
        clearTimeout(priceDebounceRef.current);
      }
    };
  }, []);

  const setSelectedCategory = useCallback(
    (categoryId: string | null) => {
      setSelectedCategoryState(categoryId);
      commitFilters(
        {
          ...committedRef.current,
          categoryId,
        },
        true,
      );
    },
    [commitFilters],
  );

  const setSelectedBrand = useCallback(
    (brandId: string | null) => {
      setSelectedBrandState(brandId);
      commitFilters(
        {
          ...committedRef.current,
          brandId,
        },
        true,
      );
    },
    [commitFilters],
  );

  const schedulePriceCommit = useCallback(
    (nextMin: number, nextMax: number) => {
      if (priceDebounceRef.current) {
        clearTimeout(priceDebounceRef.current);
      }
      priceDebounceRef.current = setTimeout(() => {
        commitFilters(
          {
            ...committedRef.current,
            minPrice: nextMin > 0 ? nextMin : null,
            maxPrice: nextMax < MAX_PRICE ? nextMax : null,
          },
          true,
        );
      }, PRICE_DEBOUNCE_MS);
    },
    [commitFilters],
  );

  const maxPriceRef = useRef(maxPrice);
  const minPriceRef = useRef(minPrice);
  useEffect(() => {
    maxPriceRef.current = maxPrice;
  }, [maxPrice]);
  useEffect(() => {
    minPriceRef.current = minPrice;
  }, [minPrice]);

  const setMinPrice = useCallback(
    (value: number) => {
      setMinPriceState(value);
      schedulePriceCommit(value, maxPriceRef.current);
    },
    [schedulePriceCommit],
  );

  const setMaxPrice = useCallback(
    (value: number) => {
      setMaxPriceState(value);
      schedulePriceCommit(minPriceRef.current, value);
    },
    [schedulePriceCommit],
  );

  return (
    <ShopFiltersContext.Provider
      value={{
        selectedCategory,
        setSelectedCategory,
        selectedBrand,
        setSelectedBrand,
        minPrice,
        setMinPrice,
        maxPrice,
        setMaxPrice,
        committedFilters,
        filterChangeCount,
      }}
    >
      {children}
    </ShopFiltersContext.Provider>
  );
}

export function useShopFilters(): ShopFiltersContextValue | null {
  return useContext(ShopFiltersContext);
}
