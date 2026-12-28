"use client";

import { ProductCard, type StorefrontProduct } from "./ProductCard";
import { ProductGridSkeleton } from "./ProductSkeleton";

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

const SHOP_CARD_CLASS = [
  "mr-0! w-full! min-w-0! max-w-none! shrink!",
  // Compact only when an auto-filled grid track narrows below native 240px card comfort width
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
  const isDynamicMode = products !== undefined;
  const displayedProducts = isDynamicMode ? products : SHOP_PRODUCTS;

  if (isDynamicMode && errorMessage) {
    return (
      <div
        role="alert"
        className="flex min-h-96 flex-col items-center justify-center rounded-[10px] border border-[#ededed] bg-[#fff9f9] px-6 py-12 text-center"
      >
        <p className="font-sans text-[18px] font-semibold text-[#b00909]">
          Unable to load products
        </p>
        <p className="mt-2 max-w-105 font-sans text-[14.5px] text-[#555555]">
          {errorMessage}
        </p>
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="mt-5 inline-flex h-10 cursor-pointer items-center justify-center rounded-[8px] bg-[#d20808] px-6 font-sans text-[14.5px] font-medium text-white transition-opacity hover:opacity-90"
          >
            Try Again
          </button>
        ) : null}
      </div>
    );
  }

  if (isDynamicMode && isLoading) {
    return (
      <ProductGridSkeleton
        count={displayedProducts.length > 0 ? displayedProducts.length : 10}
      />
    );
  }

  if (isDynamicMode && displayedProducts.length === 0) {
    return (
      <div
        role="status"
        className="flex min-h-96 flex-col items-center justify-center rounded-[10px] border border-[#ededed] bg-white px-6 py-12 text-center"
      >
        <p className="font-sans text-[18px] font-semibold text-[#222222]">
          No products found
        </p>
        <p className="mt-2 max-w-105 font-sans text-[14.5px] text-[#666666]">
          There are no products matching your current filters on this page.
        </p>
      </div>
    );
  }

  return (
    <div className="grid min-w-0 grid-cols-[repeat(auto-fill,minmax(min(100%,216px),1fr))] content-start gap-x-3 gap-y-4.5">
      {displayedProducts.map((product) => (
        <div key={product.id} className="@container min-w-0">
          <ProductCard product={product} className={SHOP_CARD_CLASS} />
        </div>
      ))}
    </div>
  );
}
