"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AddToCartAnimation } from "./AddToCartAnimation";
import { ProductInfoTabs } from "./ProductInfoTabs";
import { ProductLifestyleAndRelated } from "./ProductLifestyleAndRelated";
import { TrustBadgesStrip } from "./ShopPaginationAndBadges";

export interface ProductColorOption {
  id: string;
  label: string;
  imageSrc: string;
}

export interface ProductDetailsData {
  slug: string;
  categoryLabel: string;
  categoryHref: string;
  title: string;
  subtitle: string;
  rating: string;
  reviewsLabel: string;
  price: number;
  originalPrice: number;
  discountBadge: string;
  discountPill: string;
  inStock: boolean;
  images: { src: string; alt: string }[];
  colors: ProductColorOption[];
}

function TakaIcon({
  stroke = "#D20808",
  className = "h-[38px] w-[30px] shrink-0",
}: {
  stroke?: string;
  className?: string;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="28"
      height="35"
      viewBox="0 0 28 35"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M15.6042 22.6042C15.6042 22.991 15.7578 23.3619 16.0313 23.6354C16.3048 23.9089 16.6757 24.0625 17.0625 24.0625C17.4493 24.0625 17.8202 23.9089 18.0937 23.6354C18.3672 23.3619 18.5208 22.991 18.5208 22.6042C18.5208 22.2174 18.3672 21.8465 18.0937 21.573C17.8202 21.2995 17.4493 21.1459 17.0625 21.1459C16.6757 21.1459 16.3048 21.2995 16.0313 21.573C15.7578 21.8465 15.6042 22.2174 15.6042 22.6042Z"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
        stroke={stroke}
      />
      <path
        d="M3.20833 10.2084C3.20833 9.43487 3.51562 8.693 4.0626 8.14602C4.60958 7.59904 5.35145 7.29175 6.125 7.29175C6.89855 7.29175 7.64041 7.59904 8.18739 8.14602C8.73437 8.693 9.04167 9.43487 9.04167 10.2084V23.3334C9.04167 24.4937 9.5026 25.6065 10.3231 26.427C11.1435 27.2475 12.2563 27.7084 13.4167 27.7084C14.577 27.7084 15.6898 27.2475 16.5103 26.427C17.3307 25.6065 17.7917 24.4937 17.7917 23.3334V22.6042M4.66667 16.0417H13.4167"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
        stroke={stroke}
      />
    </svg>
  );
}

export function ProductDetailsView({
  product,
}: {
  product: ProductDetailsData;
}) {
  const router = useRouter();
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedColorId, setSelectedColorId] = useState(
    product.colors[0]?.id ?? "",
  );
  const [quantity, setQuantity] = useState(1);
  const [addedToCart, setAddedToCart] = useState(false);
  const [animKey, setAnimKey] = useState(0);

  const selectedColor = product.colors.find((c) => c.id === selectedColorId);
  const activeImage =
    selectedImageIdx >= 0
      ? (product.images[selectedImageIdx] ?? product.images[0])
      : {
          src: selectedColor?.imageSrc ?? product.images[0].src,
          alt: `${product.title} — ${selectedColor?.label ?? ""}`,
        };

  function handleSelectThumb(index: number) {
    setSelectedImageIdx(index);
  }

  function handleSelectColor(colorId: string) {
    setSelectedColorId(colorId);
    const matchingIdx = product.images.findIndex(
      (img) =>
        img.src === product.colors.find((c) => c.id === colorId)?.imageSrc,
    );
    setSelectedImageIdx(matchingIdx >= 0 ? matchingIdx : -1);
  }

  function handleAddToCart() {
    setAnimKey((k) => k + 1);
    setAddedToCart(true);
    window.setTimeout(() => setAddedToCart(false), 1600);
  }

  return (
    <div className="w-full bg-white antialiased">
      {/* Breadcrumb bar aligned to shared 20px page gutter */}
      <nav
        aria-label="Breadcrumb"
        className="box-border flex w-full items-center px-[20px] pb-[24px] pt-[18px] font-sans text-[14px] font-medium leading-[1.2] text-[#737373]"
      >
        <ol className="m-0 flex list-none flex-wrap items-center p-0">
          <li className="inline-flex items-center">
            <Link
              href="/"
              className="text-[#737373] transition-colors hover:text-[#fc0e0e]"
            >
              Home
            </Link>
            <span aria-hidden="true" className="mx-[10px] inline-flex items-center">
              <svg width="5" height="9" viewBox="0 0 5 9" fill="none" aria-hidden="true">
                <path
                  d="M1 1L4 4.5L1 8"
                  stroke="#737373"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </li>
          <li className="inline-flex items-center">
            <Link
              href={product.categoryHref}
              className="text-[#737373] transition-colors hover:text-[#fc0e0e]"
            >
              {product.categoryLabel}
            </Link>
            <span aria-hidden="true" className="mx-[10px] inline-flex items-center">
              <svg width="5" height="9" viewBox="0 0 5 9" fill="none" aria-hidden="true">
                <path
                  d="M1 1L4 4.5L1 8"
                  stroke="#737373"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </li>
          <li aria-current="page" className="text-[#404040]">
            {product.title}
          </li>
        </ol>
      </nav>

      {/* Main 2-column Product Details layout */}
      <section
        aria-label={product.title}
        className="box-border grid w-full grid-cols-1 gap-[28px] px-[20px] pb-[32px] lg:grid-cols-[minmax(0,1.26fr)_minmax(380px,1fr)] xl:gap-[44px]"
      >
        {/* Left Column: Thumbnail Strip + Main Image */}
        <div className="flex min-w-0 flex-col-reverse gap-[14px] sm:flex-row sm:items-stretch">
          {/* 5 Vertical Thumbnails (horizontal row on < sm mobile) */}
          <div
            role="listbox"
            aria-label="Product gallery thumbnails"
            className="grid shrink-0 grid-cols-5 gap-[10px] sm:flex sm:w-[116px] sm:flex-col sm:justify-between sm:gap-[12px] xl:w-[138px]"
          >
            {product.images.map((image, index) => {
              const isSelected = selectedImageIdx === index;
              return (
                <button
                  key={`${image.src}-${index}`}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  aria-label={`View image ${index + 1}`}
                  onClick={() => handleSelectThumb(index)}
                  className={`box-border flex aspect-square w-full cursor-pointer items-center justify-center overflow-hidden rounded-[10px] border bg-white p-[6px] transition-colors ${
                    isSelected
                      ? "border-[1.5px] border-[#cf0908]"
                      : "border-[#dedede] hover:border-[#b5b5b5]"
                  }`}
                >
                  <Image
                    src={image.src}
                    alt={image.alt}
                    width={160}
                    height={160}
                    unoptimized
                    className="h-full w-full select-none object-contain"
                  />
                </button>
              );
            })}
          </div>

          {/* Main Product Image Card */}
          <div className="relative flex min-h-[340px] flex-1 items-center justify-center overflow-hidden rounded-[12px] border border-[#e6e6e6] bg-white p-[16px] sm:min-h-[500px] sm:p-[20px] lg:min-h-[580px] xl:min-h-[680px]">
            <span className="absolute right-[14px] top-[14px] z-10 inline-flex items-center justify-center rounded-[6px] bg-[#cf0908] px-[14px] py-[7px] font-sans text-[19px] font-bold leading-none text-white sm:right-[16px] sm:top-[16px] sm:text-[22px]">
              {product.discountBadge}
            </span>

            <Image
              src={activeImage.src}
              alt={activeImage.alt}
              width={720}
              height={720}
              priority
              unoptimized
              className="h-auto max-h-[600px] w-full max-w-[92%] select-none object-contain"
            />
          </div>
        </div>

        {/* Right Column: Product Title, Rating, Price, Stock, Color, Actions */}
        <div className="flex min-w-0 flex-col pt-[4px] lg:pt-[20px]">
          <h1 className="font-sans text-[28px] font-bold leading-[1.18] tracking-[-0.02em] text-black sm:text-[34px] xl:text-[38px]">
            {product.title}
          </h1>

          <p className="mt-[8px] font-sans text-[16px] font-normal leading-[1.4] text-[#777777] sm:text-[18px]">
            {product.subtitle}
          </p>

          {/* Rating & Reviews */}
          <div className="mt-[18px] flex flex-wrap items-center gap-y-2">
            <div
              aria-label={`${product.rating} out of 5 stars`}
              className="flex items-center gap-[5px]"
            >
              {Array.from({ length: 5 }).map((_, starIdx) => (
                <Image
                  key={starIdx}
                  src="/figma/duniya-vector-20.svg"
                  alt=""
                  width={24}
                  height={24}
                  unoptimized
                  aria-hidden="true"
                  className="h-[24px] w-[24px] shrink-0"
                />
              ))}
            </div>

            <span className="ml-[12px] font-sans text-[20px] font-bold leading-none text-black tabular-nums">
              ({product.rating})
            </span>

            <span
              aria-hidden="true"
              className="mx-[14px] h-[22px] w-px bg-[#7a7a7a]"
            />

            <span className="font-sans text-[17.5px] font-medium leading-none text-[#222222]">
              {product.reviewsLabel}
            </span>
          </div>

          {/* Price Row */}
          <div className="mt-[34px] flex flex-wrap items-center gap-x-[12px] gap-y-3 sm:mt-[42px] xl:gap-x-[18px]">
            <span className="inline-flex items-center font-sans text-[30px] font-bold leading-none text-[#d20808] tabular-nums xl:text-[40px]">
              <TakaIcon
                stroke="#D20808"
                className="mr-[2px] h-[36px] w-[29px] shrink-0 xl:h-[46px] xl:w-[37px]"
              />
              {product.price.toFixed(2)}
            </span>

            <span className="relative inline-flex items-center font-sans text-[20px] font-medium leading-none text-[#bebebe] tabular-nums xl:text-[26px]">
              <TakaIcon
                stroke="#BEBEBE"
                className="h-[24px] w-[19px] shrink-0 xl:h-[30px] xl:w-[24px]"
              />
              <span>{product.originalPrice.toFixed(2)}</span>
              <span
                aria-hidden="true"
                className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-[#bebebe]"
              />
            </span>

            <span className="inline-flex shrink-0 items-center rounded-[5px] bg-[#be0404] px-[10px] py-[6px] font-sans text-[12.5px] font-bold leading-none text-white xl:text-[13px]">
              {product.discountPill}
            </span>
          </div>

          {/* Stock Status */}
          <div className="mt-[28px] flex items-center gap-[10px]">
            <span
              aria-hidden="true"
              className="inline-flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full bg-[#4ecb71]"
            >
              <svg
                width="13"
                height="10"
                viewBox="0 0 13 10"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M1.5 5L4.8 8.3L11.5 1.5"
                  stroke="#FFFFFF"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span className="font-sans text-[18px] font-medium leading-none text-[#333333]">
              {product.inStock ? "In Stock" : "Out of Stock"}
            </span>
          </div>

          {/* Color Swatches */}
          <div className="mt-[36px]">
            <p className="font-sans text-[19px] font-bold leading-none text-black">
              Color
            </p>
            <div
              role="radiogroup"
              aria-label="Select product color"
              className="mt-[16px] flex flex-wrap items-center gap-[20px]"
            >
              {product.colors.map((color) => {
                const isSelected = selectedColorId === color.id;
                return (
                  <button
                    key={color.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    aria-label={color.label}
                    onClick={() => handleSelectColor(color.id)}
                    className={`relative box-border flex h-[80px] w-[80px] cursor-pointer items-center justify-center overflow-hidden rounded-[6px] border bg-white p-[6px] transition-colors ${
                      isSelected
                        ? "border-[1.5px] border-[#cf0908]"
                        : "border-[#dadada] hover:border-[#b0b0b0]"
                    }`}
                  >
                    <Image
                      src={color.imageSrc}
                      alt={color.label}
                      width={96}
                      height={96}
                      unoptimized
                      className="h-full w-full select-none object-contain"
                    />

                    {isSelected && (
                      <>
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute bottom-0 right-0 h-0 w-0 border-b-[28px] border-l-[28px] border-b-[#cf0908] border-l-transparent"
                        />
                        <Image
                          src="/figma/Vector (3).svg"
                          alt=""
                          width={11}
                          height={11}
                          unoptimized
                          aria-hidden="true"
                          className="pointer-events-none absolute bottom-[3px] right-[3px] h-[11px] w-[11px]"
                        />
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity + Add to Cart Row */}
          <div className="mt-[28px] flex flex-col gap-[14px] sm:flex-row sm:items-center">
            <div className="inline-flex h-[50px] w-full shrink-0 items-center overflow-hidden rounded-[6px] border border-[#dadada] bg-white sm:w-[178px]">
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQuantity((q) => q + 1)}
                className="inline-flex h-full w-[50px] cursor-pointer items-center justify-center font-sans text-[22px] font-medium leading-none text-black transition-colors hover:bg-neutral-50"
              >
                +
              </button>
              <span
                aria-live="polite"
                className="inline-flex h-full flex-1 items-center justify-center border-x border-[#e5e5e5] font-sans text-[20px] font-medium leading-none text-black tabular-nums"
              >
                {quantity}
              </span>
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="inline-flex h-full w-[50px] cursor-pointer items-center justify-center font-sans text-[22px] font-medium leading-none text-[#777777] transition-colors hover:bg-neutral-50 hover:text-black disabled:cursor-not-allowed disabled:opacity-40"
              >
                −
              </button>
            </div>

            <div className="relative w-full shrink-0 sm:w-auto sm:flex-1">
              <AddToCartAnimation triggerKey={animKey} scale={1.15} />
              <button
                type="button"
                onClick={handleAddToCart}
                className="inline-flex h-[50px] w-full cursor-pointer items-center justify-center gap-[12px] rounded-[6px] bg-[#cf0908] px-[20px] font-sans text-[19px] font-bold leading-none text-white transition-opacity hover:opacity-95 sm:text-[21px]"
              >
                <Image
                  src="/figma/duniya-vector-13.svg"
                  alt=""
                  width={26}
                  height={25}
                  unoptimized
                  aria-hidden="true"
                  className="h-[25px] w-[26px] shrink-0"
                />
                <span>{addedToCart ? "Added to Cart" : "Add to Cart"}</span>
              </button>
            </div>
          </div>

          {/* Buy Now Button */}
          <button
            type="button"
            onClick={() => router.push("/cart")}
            className="mt-[20px] inline-flex h-[50px] w-full cursor-pointer items-center justify-center rounded-[6px] bg-[#cf0908] px-[20px] font-sans text-[20px] font-bold leading-none text-white transition-opacity hover:opacity-95 sm:text-[22px]"
          >
            Buy Now
          </button>
        </div>
      </section>

      {/* Reusable Trust Badges Strip */}
      <section
        aria-label="Service guarantees"
        className="box-border w-full px-[20px] pb-[32px]"
      >
        <TrustBadgesStrip className="mt-0" />
      </section>

      {/* Description, Specifications & Reviews Tabs */}
      <ProductInfoTabs
        productTitle={product.title}
        subtitle={product.subtitle}
        rating={product.rating}
        reviewsCount={parseInt(product.reviewsLabel, 10) || 320}
      />

      {/* Full-width Lifestyle Banner + Related Products Carousel */}
      <ProductLifestyleAndRelated />
    </div>
  );
}
