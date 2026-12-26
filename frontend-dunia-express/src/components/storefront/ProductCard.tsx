"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { AddToCartAnimation } from "./AddToCartAnimation";

export interface StorefrontProduct {
  id: string;
  title: string;
  description: string;
  rating: string;
  reviewCount: number;
  price: string;
  originalPrice: string;
  discount: string;
  imageSrc: string;
  imageAlt: string;
  href: string;
  imageWrapperClassName?: string;
  imageClassName?: string;
}

function PriceTakaIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="28"
      height="35"
      viewBox="0 0 28 35"
      fill="none"
      aria-hidden="true"
      className="h-full w-full"
    >
      <path
        d="M15.6042 22.6042C15.6042 22.991 15.7578 23.3619 16.0313 23.6354C16.3048 23.9089 16.6757 24.0625 17.0625 24.0625C17.4493 24.0625 17.8202 23.9089 18.0937 23.6354C18.3672 23.3619 18.5208 22.991 18.5208 22.6042C18.5208 22.2174 18.3672 21.8465 18.0937 21.573C17.8202 21.2995 17.4493 21.1459 17.0625 21.1459C16.6757 21.1459 16.3048 21.2995 16.0313 21.573C15.7578 21.8465 15.6042 22.2174 15.6042 22.6042Z"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        stroke="#D20808"
      />
      <path
        d="M3.20833 10.2084C3.20833 9.43487 3.51562 8.693 4.0626 8.14602C4.60958 7.59904 5.35145 7.29175 6.125 7.29175C6.89855 7.29175 7.64041 7.59904 8.18739 8.14602C8.73437 8.693 9.04167 9.43487 9.04167 10.2084V23.3334C9.04167 24.4937 9.5026 25.6065 10.3231 26.427C11.1435 27.2475 12.2563 27.7084 13.4167 27.7084C14.577 27.7084 15.6898 27.2475 16.5103 26.427C17.3307 25.6065 17.7917 24.4937 17.7917 23.3334V22.6042M4.66667 16.0417H13.4167"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        stroke="#D20808"
      />
    </svg>
  );
}

function MutedTakaIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="25"
      viewBox="0 0 28 35"
      fill="none"
      aria-hidden="true"
      className="h-[20px] w-[16px] shrink-0"
    >
      <path
        d="M15.6042 22.6042C15.6042 22.991 15.7578 23.3619 16.0313 23.6354C16.3048 23.9089 16.6757 24.0625 17.0625 24.0625C17.4493 24.0625 17.8202 23.9089 18.0937 23.6354C18.3672 23.3619 18.5208 22.991 18.5208 22.6042C18.5208 22.2174 18.3672 21.8465 18.0937 21.573C17.8202 21.2995 17.4493 21.1459 17.0625 21.1459C16.6757 21.1459 16.3048 21.2995 16.0313 21.573C15.7578 21.8465 15.6042 22.2174 15.6042 22.6042Z"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        stroke="#BEBEBE"
      />
      <path
        d="M3.20833 10.2084C3.20833 9.43487 3.51562 8.693 4.0626 8.14602C4.60958 7.59904 5.35145 7.29175 6.125 7.29175C6.89855 7.29175 7.64041 7.59904 8.18739 8.14602C8.73437 8.693 9.04167 9.43487 9.04167 10.2084V23.3334C9.04167 24.4937 9.5026 25.6065 10.3231 26.427C11.1435 27.2475 12.2563 27.7084 13.4167 27.7084C14.577 27.7084 15.6898 27.2475 16.5103 26.427C17.3307 25.6065 17.7917 24.4937 17.7917 23.3334V22.6042M4.66667 16.0417H13.4167"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        stroke="#BEBEBE"
      />
    </svg>
  );
}

export function ProductCard({
  product,
  className = "mr-[10px] last:mr-[9px]",
}: {
  product: StorefrontProduct;
  className?: string;
}) {
  const [isAdded, setIsAdded] = useState(false);
  const [animKey, setAnimKey] = useState(0);
  const [failedImageSrc, setFailedImageSrc] = useState<string | null>(null);

  const hasValidImage =
    Boolean(product.imageSrc && product.imageSrc.trim()) &&
    failedImageSrc !== product.imageSrc;
  const isRemoteImage =
    hasValidImage &&
    (product.imageSrc.startsWith("http://") ||
      product.imageSrc.startsWith("https://"));

  const handleAddToCart = () => {
    setAnimKey((k) => k + 1);
    setIsAdded(true);
    window.setTimeout(() => {
      setIsAdded(false);
    }, 1250);
  };

  return (
    <article
      className={`relative box-border flex h-[384px] w-[264px] shrink-0 flex-col rounded-[9px] border border-[#ebebeb] bg-white p-[12px] ${className}`}
      style={{
        boxShadow: "0px 3px 6px 0px rgba(0, 0, 0, 0.08)",
      }}
    >
      {/* Discount badge */}
      {product.discount ? (
        <div className="absolute right-[8px] top-[8px] z-10 inline-flex h-[22px] min-w-[40px] items-center justify-center rounded-[4px] bg-[#d20808] px-[6px]">
          <span className="whitespace-nowrap text-center text-[13px] font-semibold leading-none tracking-[0em] text-white tabular-nums">
            {product.discount}
          </span>
        </div>
      ) : null}

      {/* Product image */}
      <Link
        href={product.href}
        aria-label={product.title}
        className={
          product.imageWrapperClassName ??
          "mx-auto mt-[-4px] flex h-[164px] w-[164px] shrink-0 items-center justify-center"
        }
      >
        {hasValidImage ? (
          <Image
            src={product.imageSrc}
            alt={product.imageAlt}
            width={220}
            height={220}
            draggable={false}
            unoptimized={isRemoteImage}
            onError={() => setFailedImageSrc(product.imageSrc)}
            className={
              product.imageClassName ??
              "h-[164px] w-[164px] select-none object-contain"
            }
          />
        ) : (
          <div
            role="img"
            aria-label={`${product.title} image unavailable`}
            className="flex h-[144px] w-[144px] flex-col items-center justify-center gap-2 rounded-[8px] bg-[#f5f5f5] text-[#999999]"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="36"
              height="36"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
              <circle cx="9" cy="9" r="2" />
              <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
            </svg>
            <span className="font-sans text-[11px] font-medium">No Image</span>
          </div>
        )}
      </Link>

      {/* Content block pinned cleanly below image */}
      <div className="mt-auto flex flex-col px-[4px]">
        {/* Product title */}
        <Link
          href={product.href}
          className="block truncate text-[17.5px] font-bold leading-[1.25] tracking-[-0.01em] text-black transition-colors hover:text-[#d20808]"
        >
          {product.title}
        </Link>

        {/* Product description */}
        <p className="m-0 mt-[3px] truncate text-[13.5px] font-normal leading-[1.3] tracking-[0em] text-[#666666]">
          {product.description}
        </p>

        {/* Rating row */}
        <div
          aria-label={`${product.rating} out of 5 stars, ${product.reviewCount} reviews`}
          className="mt-[14px] flex items-center gap-[8px]"
        >
          <div className="flex items-center gap-[5px]">
            {Array.from({ length: 5 }).map((_, starIndex) => (
              <Image
                key={starIndex}
                src="/figma/duniya-vector-20.svg"
                alt=""
                width={22}
                height={22}
                unoptimized
                aria-hidden="true"
                className="h-[22px] w-[22px] shrink-0"
              />
            ))}
          </div>
          <div className="flex items-baseline gap-[4px] tabular-nums">
            <span className="text-[15.5px] font-semibold leading-none tracking-[0em] text-black">
              {product.rating}
            </span>
            <span className="text-[13.5px] font-medium leading-none tracking-[0em] text-[#666666]">
              ({product.reviewCount})
            </span>
          </div>
        </div>

        {/* Price row */}
        <div className="mt-[14px] flex items-center justify-between gap-[8px]">
          <div className="inline-flex min-w-0 items-center">
            <div className="pointer-events-none h-[32px] w-[26px] shrink-0">
              <PriceTakaIcon />
            </div>
            <span className="-ml-[1px] whitespace-nowrap text-[18px] font-bold leading-none tracking-[0em] text-[#d20808] tabular-nums">
              {product.price}
            </span>
          </div>

          {product.originalPrice ? (
            <div
              aria-label={`Original price ${product.originalPrice}`}
              className="pointer-events-none inline-flex shrink-0 items-center"
            >
              <div className="relative inline-flex items-center">
                <MutedTakaIcon />
                <span className="-ml-[1px] whitespace-nowrap text-[14.5px] font-medium leading-none tracking-[0em] text-[#bebebe] tabular-nums">
                  {product.originalPrice}
                </span>
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-[#bebebe]"
                />
              </div>
            </div>
          ) : null}
        </div>

        {/* Add to Cart button (symmetrically inset inside card) */}
        <div className="relative mt-[16px] w-full">
          <AddToCartAnimation triggerKey={animKey} scale={0.95} />
          <button
            type="button"
            onClick={handleAddToCart}
            className="box-border flex h-[36px] w-full cursor-pointer items-center justify-center gap-[10px] rounded-[10px] bg-[#d20808] px-[12px] text-[15.5px] font-medium leading-none tracking-[0em] text-white transition-opacity hover:opacity-95"
          >
            <Image
              src="/figma/duniya-vector-13.svg"
              alt=""
              width={20}
              height={19}
              unoptimized
              aria-hidden="true"
              className="h-[19px] w-[20px] shrink-0"
            />
            <span>{isAdded ? "Added" : "Add to Cart"}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
