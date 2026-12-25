"use client";

import Image from "next/image";
import { useState } from "react";

const TOTAL_PAGES = 4;
const PAGES = [1, 2, 3, 4] as const;

const TRUST_BADGES = [
  {
    id: "original",
    title: "100% Original",
    subtitle: "Product",
    iconSrc: "/figma/icon-park-outline_protect.svg",
    iconWidth: 42,
    iconHeight: 49,
    iconClassName: "h-[46px] w-[40px] shrink-0 object-contain",
  },
  {
    id: "secure-payment",
    title: "Secure Payment",
    subtitle: "100% Safe",
    iconSrc: "/figma/arcticons_eset-payment-protection.svg",
    iconWidth: 49,
    iconHeight: 49,
    iconClassName: "h-[49px] w-[49px] shrink-0 object-contain",
  },
  {
    id: "delivery",
    title: "Fast & Reliable Delivery",
    subtitle: "Across Bangladesh",
    iconSrc: "/figma/Vector.svg",
    iconWidth: 55,
    iconHeight: 40,
    iconClassName: "h-[40px] w-[55px] shrink-0 object-contain",
  },
  {
    id: "support",
    title: "24/7 Customer Support",
    subtitle: "We’re here to help",
    iconSrc: "/figma/boxicons_headphone-mic.svg",
    iconWidth: 47,
    iconHeight: 47,
    iconClassName: "h-[47px] w-[47px] shrink-0 object-contain",
  },
] as const;

function PrevArrowIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="29"
      height="21"
      viewBox="0 0 29 21"
      fill="none"
      aria-hidden="true"
      className="h-[16px] w-[22px]"
    >
      <path
        d="M26.5 10.5H2.5M2.5 10.5L11 2M2.5 10.5L11 19"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function NextArrowIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="29"
      height="21"
      viewBox="0 0 29 21"
      fill="none"
      aria-hidden="true"
      className="h-[16px] w-[22px]"
    >
      <path
        d="M2.5 10.5H26.5M26.5 10.5L18 2M26.5 10.5L18 19"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TrustBadgesStrip({
  className = "mt-[52px]",
}: {
  className?: string;
}) {
  return (
    <div
      className={`box-border grid w-full grid-cols-1 rounded-[18px] bg-[#ffefef] sm:max-xl:grid-cols-2 xl:grid-cols-4 ${className}`}
    >
      {TRUST_BADGES.map((badge, index) => (
        <div
          key={badge.id}
          className="relative flex min-h-[104px] min-w-0 items-center justify-start gap-[14px] px-[24px] py-[20px] xl:justify-center xl:px-[24px]"
        >
          {index > 0 && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-0 hidden h-full w-px xl:block"
              style={{
                background:
                  "linear-gradient(180deg, rgba(255, 0, 0, 0) 12%, rgba(255, 0, 0, 0.7) 50%, rgba(255, 0, 0, 0) 88%)",
              }}
            />
          )}

          <Image
            src={badge.iconSrc}
            alt=""
            width={badge.iconWidth}
            height={badge.iconHeight}
            unoptimized
            aria-hidden="true"
            className={badge.iconClassName}
          />

          <div className="flex min-w-0 flex-col gap-[5px]">
            <span className="font-sans text-[15px] font-semibold leading-[1.3] tracking-[-0.01em] text-black">
              {badge.title}
            </span>
            <span className="font-sans text-[13.5px] font-normal leading-[1.3] tracking-[0em] text-[#666666]">
              {badge.subtitle}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ShopPaginationAndBadges() {
  const [currentPage, setCurrentPage] = useState<number>(1);

  return (
    <section
      aria-label="Pagination and service guarantees"
      className="box-border w-full bg-white px-[20px] pb-[56px] pt-[4px] antialiased"
    >
      {/* Pagination controls */}
      <nav
        aria-label="Product pagination"
        className="flex flex-wrap items-center justify-center gap-[12px]"
      >
        <button
          type="button"
          onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
          disabled={currentPage === 1}
          aria-label="Previous page"
          className="box-border inline-flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-[8px] border border-[#dedede] bg-white text-[#555555] transition-colors hover:border-[#d20808] hover:text-[#d20808] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-[#dedede] disabled:hover:text-[#555555]"
        >
          <PrevArrowIcon />
        </button>

        {PAGES.map((page) => {
          const isActive = currentPage === page;
          return (
            <button
              key={page}
              type="button"
              onClick={() => setCurrentPage(page)}
              aria-label={`Page ${page}`}
              aria-current={isActive ? "page" : undefined}
              className={`box-border inline-flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-[8px] border font-sans text-[18px] font-medium leading-none transition-colors tabular-nums ${
                isActive
                  ? "border-[#d20808] bg-[#d20808] text-white"
                  : "border-[#dedede] bg-white text-black hover:border-[#d20808] hover:text-[#d20808]"
              }`}
            >
              {page}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setCurrentPage((page) => Math.min(TOTAL_PAGES, page + 1))}
          disabled={currentPage === TOTAL_PAGES}
          aria-label="Next page"
          className="box-border inline-flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-[8px] border border-[#dedede] bg-white text-[#555555] transition-colors hover:border-[#d20808] hover:text-[#d20808] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-[#dedede] disabled:hover:text-[#555555]"
        >
          <NextArrowIcon />
        </button>
      </nav>

      {/* Trust Badges Strip */}
      <TrustBadgesStrip />
    </section>
  );
}
