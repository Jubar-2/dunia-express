"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchBrands, type ApiBrandItem } from "@/lib/brands.api";
import { fetchCategories, type ApiCategoryItem } from "@/lib/categories.api";
import { MAX_PRICE, useShopFilters } from "./ShopFiltersProvider";

function formatBDT(value: number) {
  return value.toLocaleString("en-IN");
}

function DarkTakaIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="22"
      viewBox="0 0 28 35"
      fill="none"
      aria-hidden="true"
      className="h-4.75 w-3.75 shrink-0"
    >
      <path
        d="M15.6042 22.6042C15.6042 22.991 15.7578 23.3619 16.0313 23.6354C16.3048 23.9089 16.6757 24.0625 17.0625 24.0625C17.4493 24.0625 17.8202 23.9089 18.0937 23.6354C18.3672 23.3619 18.5208 22.991 18.5208 22.6042C18.5208 22.2174 18.3672 21.8465 18.0937 21.573C17.8202 21.2995 17.4493 21.1459 17.0625 21.1459C16.6757 21.1459 16.3048 21.2995 16.0313 21.573C15.7578 21.8465 15.6042 22.2174 15.6042 22.6042Z"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        stroke="#000000"
      />
      <path
        d="M3.20833 10.2084C3.20833 9.43487 3.51562 8.693 4.0626 8.14602C4.60958 7.59904 5.35145 7.29175 6.125 7.29175C6.89855 7.29175 7.64041 7.59904 8.18739 8.14602C8.73437 8.693 9.04167 9.43487 9.04167 10.2084V23.3334C9.04167 24.4937 9.5026 25.6065 10.3231 26.427C11.1435 27.2475 12.2563 27.7084 13.4167 27.7084C14.577 27.7084 15.6898 27.2475 16.5103 26.427C17.3307 25.6065 17.7917 24.4937 17.7917 23.3334V22.6042M4.66667 16.0417H13.4167"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        stroke="#000000"
      />
    </svg>
  );
}

export function ProductFiltersSidebar() {
  const sharedFilters = useShopFilters();

  const [localCategory, setLocalCategory] = useState<string | null>(null);
  const [localBrand, setLocalBrand] = useState<string | null>(null);
  const [localMinPrice, setLocalMinPrice] = useState(0);
  const [localMaxPrice, setLocalMaxPrice] = useState(MAX_PRICE);

  const selectedCategory = sharedFilters
    ? sharedFilters.selectedCategory
    : localCategory;
  const setSelectedCategory = sharedFilters
    ? sharedFilters.setSelectedCategory
    : setLocalCategory;

  const selectedBrand = sharedFilters
    ? sharedFilters.selectedBrand
    : localBrand;
  const setSelectedBrand = sharedFilters
    ? sharedFilters.setSelectedBrand
    : setLocalBrand;

  const minPrice = sharedFilters ? sharedFilters.minPrice : localMinPrice;
  const setMinPrice = sharedFilters
    ? sharedFilters.setMinPrice
    : setLocalMinPrice;

  const maxPrice = sharedFilters ? sharedFilters.maxPrice : localMaxPrice;
  const setMaxPrice = sharedFilters
    ? sharedFilters.setMaxPrice
    : setLocalMaxPrice;

  const {
    data: categories = [],
    isPending: isCategoriesPending,
    isError: isCategoriesError,
    error: categoriesError,
    refetch: refetchCategories,
  } = useQuery<ApiCategoryItem[], Error>({
    queryKey: ["shop-categories"],
    queryFn: fetchCategories,
    staleTime: 5 * 60 * 1000,
  });

  const {
    data: brands = [],
    isPending: isBrandsPending,
    isError: isBrandsError,
    error: brandsError,
    refetch: refetchBrands,
  } = useQuery<ApiBrandItem[], Error>({
    queryKey: ["shop-brands"],
    queryFn: fetchBrands,
    staleTime: 5 * 60 * 1000,
  });

  const minPercent = (minPrice / MAX_PRICE) * 100;
  const maxPercent = (maxPrice / MAX_PRICE) * 100;

  return (
    <aside
      aria-label="Product filters"
      className="box-border flex h-fit min-w-0 flex-col rounded-[10px] border border-[#ededed] bg-white"
    >
      {/* Categories section */}
      <div className="box-border border-b border-[#ededed] px-4.5 pb-6 pt-5">
        <h2 className="font-sans text-[18px] font-bold leading-[1.2] tracking-[-0.01em] text-black">
          Categories
        </h2>
        {isCategoriesPending ? (
          <div
            role="status"
            aria-label="Loading categories"
            className="mt-4.5 space-y-3.5"
          >
            <span className="sr-only">Loading categories...</span>
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className="flex items-center justify-between gap-2"
              >
                <Skeleton className="h-4 w-3/5 rounded-lg bg-bg-admin" />
                <Skeleton className="h-3.5 w-7.5 rounded-lg bg-bg-admin" />
              </div>
            ))}
          </div>
        ) : isCategoriesError ? (
          <div
            role="alert"
            className="mt-4.5 rounded-lg border border-[#ededed] bg-[#fff9f9] p-3 font-sans text-[13.5px] text-[#b00909]"
          >
            <p>{categoriesError?.message || "Failed to load categories."}</p>
            <button
              type="button"
              onClick={() => {
                void refetchCategories();
              }}
              className="mt-2.5 cursor-pointer rounded-md border border-[#d20808] bg-white px-3 py-1 text-[12.5px] font-medium text-[#d20808] transition-colors hover:bg-[#d20808] hover:text-white"
            >
              Retry
            </button>
          </div>
        ) : categories.length === 0 ? (
          <p className="mt-4.5 font-sans text-[14px] text-[#666666]">
            No categories found.
          </p>
        ) : (
          <ul className="mt-4.5 list-none space-y-3.5 p-0">
            {categories.map((category) => {
              const isActive = selectedCategory === category.id;
              const label = category.label || category.title;
              const count = Number(category.productsCount) || 0;
              return (
                <li key={category.id}>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedCategory(isActive ? null : category.id)
                    }
                    aria-pressed={isActive}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 text-left font-sans text-[14.5px] leading-[1.35] transition-colors hover:text-[#b00909] ${
                      isActive
                        ? "font-medium text-[#b00909]"
                        : "font-normal text-[#222222]"
                    }`}
                  >
                    <span>{label}</span>
                    <span className="shrink-0 tabular-nums text-[14px]">
                      ({count})
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Price Range section */}
      <div className="box-border border-b border-[#ededed] px-4.5 pb-5.5 pt-5">
        <h2 className="font-sans text-[18px] font-bold leading-[1.2] tracking-[-0.01em] text-black">
          Price Range
        </h2>

        {/* Interactive dual-range slider */}
        <div className="relative mt-5.5 flex h-5 items-center">
          <div className="relative h-1.25 w-full rounded-full bg-[#e5e5e5]">
            <div
              aria-hidden="true"
              className="absolute top-0 h-full rounded-full bg-[#c60808]"
              style={{
                left: `${minPercent}%`,
                right: `${100 - maxPercent}%`,
              }}
            />
          </div>

          <input
            type="range"
            min={0}
            max={MAX_PRICE}
            step={5000}
            value={minPrice}
            aria-label="Minimum price"
            onChange={(event) => {
              const next = Math.min(Number(event.target.value), maxPrice - 5000);
              setMinPrice(next);
            }}
            className="pointer-events-none absolute inset-0 m-0 h-full w-full appearance-none bg-transparent [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-4.25 [&::-moz-range-thumb]:w-4.25 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-[#c60808] [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-[17px] [&::-webkit-slider-thumb]:w-[17px] [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#c60808]"
          />

          <input
            type="range"
            min={0}
            max={MAX_PRICE}
            step={5000}
            value={maxPrice}
            aria-label="Maximum price"
            onChange={(event) => {
              const next = Math.max(Number(event.target.value), minPrice + 5000);
              setMaxPrice(next);
            }}
            className="pointer-events-none absolute inset-0 m-0 h-full w-full appearance-none bg-transparent [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-4.25 [&::-moz-range-thumb]:w-4.25 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-[#c60808] [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-[17px] [&::-webkit-slider-thumb]:w-[17px] [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#c60808]"
          />
        </div>

        <div className="mt-3.5 flex items-center gap-1 font-sans text-[14.5px] font-medium leading-none text-[#222222] tabular-nums">
          <DarkTakaIcon />
          <span>
            {formatBDT(minPrice)} - {formatBDT(maxPrice)}
          </span>
        </div>
      </div>

      {/* Brand section */}
      <div className="box-border px-4.5 pb-5.5 pt-5">
        <h2 className="font-sans text-[18px] font-bold leading-[1.2] tracking-[-0.01em] text-black">
          Brand
        </h2>
        {isBrandsPending ? (
          <div
            role="status"
            aria-label="Loading brands"
            className="mt-4.5 space-y-3.5"
          >
            <span className="sr-only">Loading brands...</span>
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className="flex items-center justify-between gap-2"
              >
                <Skeleton className="h-4 w-1/2 rounded-lg bg-bg-admin" />
                <Skeleton className="h-3.5 w-7.5 rounded-lg bg-bg-admin" />
              </div>
            ))}
          </div>
        ) : isBrandsError ? (
          <div
            role="alert"
            className="mt-4.5 rounded-lg border border-[#ededed] bg-[#fff9f9] p-3 font-sans text-[13.5px] text-[#b00909]"
          >
            <p>{brandsError?.message || "Failed to load brands."}</p>
            <button
              type="button"
              onClick={() => {
                void refetchBrands();
              }}
              className="mt-2.5 cursor-pointer rounded-md border border-[#d20808] bg-white px-3 py-1 text-[12.5px] font-medium text-[#d20808] transition-colors hover:bg-[#d20808] hover:text-white"
            >
              Retry
            </button>
          </div>
        ) : brands.length === 0 ? (
          <p className="mt-4.5 font-sans text-[14px] text-[#666666]">
            No brands found.
          </p>
        ) : (
          <ul className="mt-4.5 list-none space-y-3.5 p-0">
            {brands.map((brand) => {
              const isActive = selectedBrand === brand.id;
              const count = Number(brand.productsCount) || 0;
              return (
                <li key={brand.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedBrand(isActive ? null : brand.id)}
                    aria-pressed={isActive}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 text-left font-sans text-[14.5px] leading-[1.35] transition-colors hover:text-[#b00909] ${
                      isActive
                        ? "font-medium text-[#b00909]"
                        : "font-normal text-[#222222]"
                    }`}
                  >
                    <span>{brand.name}</span>
                    <span className="shrink-0 tabular-nums text-[14px]">
                      ({count})
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}
