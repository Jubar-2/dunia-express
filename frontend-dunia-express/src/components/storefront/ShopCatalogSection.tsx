"use client";

import { useState } from "react";
import { ProductCard, type StorefrontProduct } from "./ProductCard";

const SIDEBAR_CATEGORIES = [
  { id: "smartphones", label: "Smartphones", count: "29" },
  { id: "laptops", label: "Laptops", count: "18" },
  { id: "tablets", label: "Tablets", count: "07" },
  { id: "smartwatches", label: "Smartwatches", count: "13" },
  { id: "earbuds-headphones", label: "Earbuds & Headphones", count: "45" },
  { id: "gaming", label: "Gaming", count: "25" },
  { id: "cameras", label: "Cameras", count: "05" },
  { id: "others", label: "Others", count: "73" },
];

const SIDEBAR_BRANDS = [
  { id: "apple", label: "Apple", count: "29" },
  { id: "samsung", label: "Samsung", count: "18" },
  { id: "xiaomi", label: "Xiaomi", count: "07" },
  { id: "realme", label: "Realme", count: "13" },
  { id: "vivo", label: "Vivo", count: "45" },
  { id: "one-plus", label: "One Plus", count: "25" },
  { id: "oppo", label: "Oppo", count: "05" },
  { id: "tecno", label: "Tecno", count: "22" },
  { id: "itel", label: "Itel", count: "05" },
  { id: "nikon", label: "Nikon", count: "05" },
  { id: "canon", label: "Canon", count: "22" },
  { id: "sony", label: "Sony", count: "05" },
  { id: "others", label: "Others", count: "30" },
];

const BASE_FOUR_PRODUCTS: Omit<StorefrontProduct, "id">[] = [
  {
    title: "Mini Handheld Fan",
    description: "Fresh Air",
    rating: "4.9",
    reviewCount: 229,
    price: "990.00",
    originalPrice: "1200.00",
    discount: "20%",
    imageSrc: "/figma/645a924c13784fd5ba9f6d37e62c6e7b35489448.png",
    imageAlt: "Mini Handheld Fan",
    href: "/products/mini-handheld-fan",
    imageWrapperClassName:
      "mx-auto mt-[-4px] flex h-[170px] w-full max-w-[170px] shrink-0 items-center justify-center overflow-hidden",
    imageClassName: "h-full w-full scale-[1.06] select-none object-contain",
  },
  {
    title: "Anti-gravity Water Drop",
    description: "LED Digital Clock Display",
    rating: "4.9",
    reviewCount: 229,
    price: "1200.00",
    originalPrice: "1500.00",
    discount: "20%",
    imageSrc: "/figma/08a0eeabbab0c6b3e98c29f6f057ce949b8ae6d3.png",
    imageAlt: "Anti-gravity Water Drop",
    href: "/products/anti-gravity-water-drop",
    imageWrapperClassName:
      "mx-auto mt-[-4px] flex h-[172px] w-full max-w-[190px] shrink-0 items-center justify-center overflow-hidden",
    imageClassName: "h-full w-full scale-[1.18] select-none object-contain",
  },
  {
    title: "JISULIFE Neck Fan",
    description: "Hands-free Bladeless Neck Fan",
    rating: "4.9",
    reviewCount: 229,
    price: "1400.00",
    originalPrice: "1900.00",
    discount: "20%",
    imageSrc: "/figma/bb70831be9dd488a1ab9b422f7a82bf9d774d9c4.png",
    imageAlt: "JISULIFE Neck Fan",
    href: "/products/jisulife-neck-fan",
    imageWrapperClassName:
      "mx-auto mt-[-4px] flex h-[172px] w-full max-w-[206px] shrink-0 items-center justify-center overflow-hidden",
    imageClassName: "h-full w-full scale-[1.04] select-none object-contain",
  },
  {
    title: "Air Pods 2 pro (3rd gen)",
    description: "Active noise cancellation",
    rating: "4.9",
    reviewCount: 229,
    price: "1200.00",
    originalPrice: "1500.00",
    discount: "20%",
    imageSrc: "/figma/7a5700ad1fd0169f532c111cf5510cf41ef58b36.png",
    imageAlt: "Air Pods 2 pro (3rd gen)",
    href: "/products/airpods-2-pro-3rd-gen",
  },
];

const SHOP_PRODUCTS: StorefrontProduct[] = [0, 1, 2].flatMap((row) =>
  BASE_FOUR_PRODUCTS.map((item, idx) => ({
    ...item,
    id: `shop-product-r${row}-c${idx}`,
  })),
);

const MAX_PRICE = 500000;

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

const SHOP_CARD_CLASS = [
  "mr-0! w-full! min-w-0! max-w-none! shrink!",
  // Compact only when an auto-fitted grid track narrows below native 240px card comfort width
  "@max-[244px]:[&>div:last-child>div:nth-child(3)]:gap-[5px]",
  "@max-[244px]:[&>div:last-child>div:nth-child(3)>div:first-child]:gap-[3px]",
  "@max-[244px]:[&>div:last-child>div:nth-child(3)>div:first-child>img]:h-[17px]",
  "@max-[244px]:[&>div:last-child>div:nth-child(3)>div:first-child>img]:w-[17px]",
  "@max-[244px]:[&>div:last-child>div:nth-child(3)>div:last-child]:gap-[3px]",
  "@max-[244px]:[&>div:last-child>div:nth-child(3)>div:last-child>span:first-child]:text-[13.5px]",
  "@max-[244px]:[&>div:last-child>div:nth-child(3)>div:last-child>span:last-child]:text-[12px]",
  "@max-[244px]:[&>div:last-child>div:nth-child(4)]:gap-[4px]",
  "@max-[244px]:[&>div:last-child>div:nth-child(4)>div:first-child>div]:h-[26px]",
  "@max-[244px]:[&>div:last-child>div:nth-child(4)>div:first-child>div]:w-[21px]",
  "@max-[244px]:[&>div:last-child>div:nth-child(4)>div:first-child>span]:text-[16px]",
  "@max-[244px]:[&>div:last-child>div:nth-child(4)>div:last-child_svg]:h-[16px]",
  "@max-[244px]:[&>div:last-child>div:nth-child(4)>div:last-child_svg]:w-[13px]",
  "@max-[244px]:[&>div:last-child>div:nth-child(4)>div:last-child>div>span:first-of-type]:text-[13px]",
  "@max-[244px]:[&>div:last-child>button]:text-[14.5px]",
].join(" ");

export interface ShopCatalogSectionProps {
  products?: StorefrontProduct[];
  isLoading?: boolean;
  errorMessage?: string | null;
  onRetry?: () => void;
}

export function ShopCatalogSection({
  products,
  isLoading = false,
  errorMessage = null,
  onRetry,
}: ShopCatalogSectionProps = {}) {
  const [selectedCategory, setSelectedCategory] = useState("smartphones");
  const [selectedBrand, setSelectedBrand] = useState("apple");
  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState(MAX_PRICE);

  const minPercent = (minPrice / MAX_PRICE) * 100;
  const maxPercent = (maxPrice / MAX_PRICE) * 100;

  const isDynamicMode = products !== undefined;
  const displayedProducts = isDynamicMode ? products : SHOP_PRODUCTS;

  return (
    <section
      id="products"
      aria-label="Shop Products"
      className="box-border grid w-full grid-cols-1 gap-4 bg-white px-5 pb-11 pt-1 antialiased lg:grid-cols-[292px_minmax(0,1fr)]"
      style={{ transform: "translateZ(0)" }}
    >
      {/* Left Sidebar: Unified card with Categories, Price Range, and Brand */}
      <aside
        aria-label="Product filters"
        className="box-border flex h-fit min-w-0 flex-col rounded-[10px] border border-[#ededed] bg-white"
      >
        {/* Categories section */}
        <div className="box-border border-b border-[#ededed] px-4.5 pb-6 pt-5">
          <h2 className="font-sans text-[18px] font-bold leading-[1.2] tracking-[-0.01em] text-black">
            Categories
          </h2>
          <ul className="mt-4.5 list-none space-y-3.5 p-0">
            {SIDEBAR_CATEGORIES.map((category) => {
              const isActive = selectedCategory === category.id;
              return (
                <li key={category.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedCategory(category.id)}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 text-left font-sans text-[14.5px] leading-[1.35] transition-colors hover:text-[#b00909] ${
                      isActive ? "font-medium text-[#b00909]" : "font-normal text-[#222222]"
                    }`}
                  >
                    <span>{category.label}</span>
                    <span className="shrink-0 tabular-nums text-[14px]">({category.count})</span>
                  </button>
                </li>
              );
            })}
          </ul>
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
          <ul className="mt-4.5 list-none space-y-3.5 p-0">
            {SIDEBAR_BRANDS.map((brand) => {
              const isActive = selectedBrand === brand.id;
              return (
                <li key={brand.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedBrand(brand.id)}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 text-left font-sans text-[14.5px] leading-[1.35] transition-colors hover:text-[#b00909] ${
                      isActive ? "font-medium text-[#b00909]" : "font-normal text-[#222222]"
                    }`}
                  >
                    <span>{brand.label}</span>
                    <span className="shrink-0 tabular-nums text-[14px]">({brand.count})</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </aside>

      {/* Right Product Grid: fluid auto-fit CSS Grid responsive across all viewports */}
      {isDynamicMode && errorMessage ? (
        <div
          role="alert"
          className="flex min-h-[384px] flex-col items-center justify-center rounded-[10px] border border-[#ededed] bg-[#fff9f9] px-6 py-12 text-center"
        >
          <p className="font-sans text-[18px] font-semibold text-[#b00909]">
            Unable to load products
          </p>
          <p className="mt-2 max-w-[420px] font-sans text-[14.5px] text-[#555555]">
            {errorMessage}
          </p>
          {onRetry ? (
            <button
              type="button"
              onClick={onRetry}
              className="mt-5 inline-flex h-[40px] cursor-pointer items-center justify-center rounded-[8px] bg-[#d20808] px-6 font-sans text-[14.5px] font-medium text-white transition-opacity hover:opacity-90"
            >
              Try Again
            </button>
          ) : null}
        </div>
      ) : isDynamicMode && !isLoading && displayedProducts.length === 0 ? (
        <div
          role="status"
          className="flex min-h-[384px] flex-col items-center justify-center rounded-[10px] border border-[#ededed] bg-white px-6 py-12 text-center"
        >
          <p className="font-sans text-[18px] font-semibold text-[#222222]">
            No products found
          </p>
          <p className="mt-2 max-w-[420px] font-sans text-[14.5px] text-[#666666]">
            There are no products available on this page right now.
          </p>
        </div>
      ) : (
        <div
          aria-busy={isLoading || undefined}
          className={`grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] content-start gap-x-3 gap-y-4.5 transition-opacity ${
            isLoading ? "pointer-events-none opacity-60" : "opacity-100"
          }`}
        >
          {displayedProducts.map((product) => (
            <div key={product.id} className="@container min-w-0">
              <ProductCard product={product} className={SHOP_CARD_CLASS} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
