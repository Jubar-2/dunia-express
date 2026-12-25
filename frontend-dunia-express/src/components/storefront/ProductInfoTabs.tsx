"use client";

import Image from "next/image";
import { useState } from "react";

type TabId = "description" | "specifications" | "reviews";

const KEY_FEATURES = [
  "Elegant Minimalist Design: A clean white finish with a premium, modern appearance.",
  "Comfortable In-Ear Fit: Soft silicone ear tips designed for a secure and comfortable listening experience.",
  "Wireless Convenience: Enjoy a cable-free experience for music, videos, and everyday activities.",
  "Portable Charging Case: Keep your earbuds protected and conveniently stored when not in use.",
  "Easy Everyday Use: A practical design suitable for commuting, studying, working, and relaxing.",
  "Compact and Lightweight: Easy to carry in your pocket or bag wherever you go.",
  "Modern Charging Interface: A compact charging case designed for convenient everyday charging.",
];

const SPECIFICATIONS = [
  { label: "Connectivity", value: "Wireless Bluetooth" },
  { label: "Design", value: "Compact in-ear with soft silicone ear tips" },
  { label: "Noise Feature", value: "Active noise cancellation" },
  { label: "Charging Case", value: "Portable everyday charging case" },
  { label: "Colors Available", value: "White, Black" },
  { label: "Availability", value: "In Stock" },
];

const SAMPLE_REVIEWS = [
  {
    id: "rev-1",
    author: "Tanvir Ahmed",
    date: "Verified Purchase",
    rating: 5,
    comment:
      "Clean finish and comfortable fit for long listening sessions. Charging case feels solid and fits easily in a pocket.",
  },
  {
    id: "rev-2",
    author: "Nusrat Jahan",
    date: "Verified Purchase",
    rating: 5,
    comment:
      "Great sound clarity for music and daily online meetings. Pairing with my phone took only a few seconds.",
  },
  {
    id: "rev-3",
    author: "Rakib Hasan",
    date: "Verified Purchase",
    rating: 5,
    comment:
      "Delivered quickly in Dhaka and nicely packaged. Really good value at the discounted price.",
  },
];

export function ProductInfoTabs({
  productTitle,
  subtitle,
  rating,
  reviewsCount = 320,
}: {
  productTitle: string;
  subtitle: string;
  rating: string;
  reviewsCount?: number;
}) {
  const [activeTab, setActiveTab] = useState<TabId>("description");

  const tabs: { id: TabId; label: string }[] = [
    { id: "description", label: "Description" },
    { id: "specifications", label: "Specifications" },
    { id: "reviews", label: `Reviews (${reviewsCount})` },
  ];

  const isAirPods = productTitle.toLowerCase().includes("air pods");

  return (
    <section
      aria-label="Product details"
      className="box-border w-full bg-white px-[20px] pb-[56px] pt-[8px] antialiased"
    >
      {/* Tab Navigation Bar */}
      <div
        role="tablist"
        aria-label="Product information tabs"
        className="flex flex-wrap items-center gap-x-[36px] gap-y-2 border-b border-[#dedede] sm:gap-x-[68px]"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={isActive}
              aria-controls={`panel-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`relative -mb-px cursor-pointer whitespace-nowrap pb-[10px] pt-[6px] font-sans text-[16px] font-semibold leading-none tracking-[-0.01em] transition-colors sm:text-[18px] ${
                isActive
                  ? "border-b-2 border-[#e01313] text-[#e01313]"
                  : "border-b-2 border-transparent text-black hover:text-[#d20808]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      <div className="pt-[36px]">
        {activeTab === "description" && (
          <div
            role="tabpanel"
            id="panel-description"
            aria-labelledby="tab-description"
            className="max-w-[1360px] text-[#222222]"
          >
            <h2 className="font-sans text-[22px] font-bold leading-[1.2] tracking-[-0.015em] text-black sm:text-[26px]">
              About This Product
            </h2>

            {isAirPods ? (
              <>
                <h3 className="mt-[28px] font-sans text-[16px] font-bold leading-[1.3] text-black sm:text-[17px]">
                  The Air Pods 2 Pro (3rd gen)
                </h3>
                <p className="mt-[12px] font-sans text-[15px] font-normal leading-[1.6] text-[#222222] sm:text-[16px]">
                  Experience a new level of everyday listening with these stylish
                  Wireless Bluetooth Earbuds. Featuring a sleek, minimalist
                  design, a comfortable in-ear fit, and a compact charging case,
                  these earbuds are designed to complement your lifestyle.
                  Whether you&apos;re enjoying your favorite music, taking calls,
                  watching videos, or relaxing on the go, enjoy wireless
                  convenience in a modern and elegant package.
                </p>

                <h3 className="mt-[26px] font-sans text-[16px] font-bold leading-[1.3] text-black sm:text-[17px]">
                  Key Features
                </h3>
                <ul className="mt-[14px] list-disc space-y-[4px] pl-[24px] font-sans text-[15px] font-normal leading-[1.55] text-[#222222] sm:text-[16px]">
                  {KEY_FEATURES.map((feature) => (
                    <li key={feature}>{feature}</li>
                  ))}
                </ul>

                <h3 className="mt-[28px] font-sans text-[16px] font-bold leading-[1.3] text-black sm:text-[17px]">
                  Perfect for Every Moment
                </h3>
                <p className="mt-[14px] font-sans text-[15px] font-normal leading-[1.6] text-[#222222] sm:text-[16px]">
                  From your morning playlist to online meetings and evening
                  entertainment, these wireless earbuds offer a convenient audio
                  companion for your daily routine. Combining modern aesthetics
                  with practical functionality, they are a great choice for
                  anyone who values simplicity, portability, and style.
                </p>

                <p className="mt-[18px] font-sans text-[15px] font-normal leading-[1.6] text-[#222222] sm:text-[16px]">
                  Enjoy wireless freedom. Experience everyday comfort. Stay
                  connected in style.
                </p>
              </>
            ) : (
              <>
                <h3 className="mt-[28px] font-sans text-[16px] font-bold leading-[1.3] text-black sm:text-[17px]">
                  {productTitle}
                </h3>
                <p className="mt-[12px] font-sans text-[15px] font-normal leading-[1.6] text-[#222222] sm:text-[16px]">
                  {subtitle}. Designed for dependable everyday use with a clean,
                  practical build and modern finish.
                </p>
              </>
            )}
          </div>
        )}

        {activeTab === "specifications" && (
          <div
            role="tabpanel"
            id="panel-specifications"
            aria-labelledby="tab-specifications"
            className="max-w-[820px]"
          >
            <h2 className="font-sans text-[22px] font-bold leading-[1.2] tracking-[-0.015em] text-black sm:text-[26px]">
              Specifications
            </h2>
            <dl className="mt-[20px] overflow-hidden rounded-[10px] border border-[#e5e5e5]">
              {SPECIFICATIONS.map((spec, idx) => (
                <div
                  key={spec.label}
                  className={`grid grid-cols-1 gap-1 px-[18px] py-[14px] sm:grid-cols-[220px_minmax(0,1fr)] sm:gap-4 ${
                    idx > 0 ? "border-t border-[#ececec]" : ""
                  }`}
                >
                  <dt className="font-sans text-[14.5px] font-semibold text-[#333333]">
                    {spec.label}
                  </dt>
                  <dd className="font-sans text-[14.5px] font-normal text-[#555555]">
                    {spec.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {activeTab === "reviews" && (
          <div
            role="tabpanel"
            id="panel-reviews"
            aria-labelledby="tab-reviews"
            className="max-w-[960px]"
          >
            <div className="flex flex-wrap items-center gap-4">
              <h2 className="font-sans text-[22px] font-bold leading-[1.2] tracking-[-0.015em] text-black sm:text-[26px]">
                Customer Reviews
              </h2>
              <div className="flex items-center gap-[8px]">
                <div className="flex items-center gap-[3px]">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <Image
                      key={idx}
                      src="/figma/duniya-vector-20.svg"
                      alt=""
                      width={18}
                      height={18}
                      unoptimized
                      aria-hidden="true"
                      className="h-[18px] w-[18px]"
                    />
                  ))}
                </div>
                <span className="font-sans text-[15px] font-semibold text-black tabular-nums">
                  {rating} / 5 ({reviewsCount})
                </span>
              </div>
            </div>

            <ul className="mt-[22px] m-0 list-none space-y-[14px] p-0">
              {SAMPLE_REVIEWS.map((review) => (
                <li
                  key={review.id}
                  className="rounded-[10px] border border-[#e5e5e5] bg-white px-[18px] py-[16px]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-[10px]">
                      <span className="font-sans text-[15px] font-semibold text-black">
                        {review.author}
                      </span>
                      <span className="font-sans text-[12.5px] font-medium text-[#4ecb71]">
                        {review.date}
                      </span>
                    </div>
                    <div className="flex items-center gap-[3px]">
                      {Array.from({ length: review.rating }).map((_, idx) => (
                        <Image
                          key={idx}
                          src="/figma/duniya-vector-20.svg"
                          alt=""
                          width={15}
                          height={15}
                          unoptimized
                          aria-hidden="true"
                          className="h-[15px] w-[15px]"
                        />
                      ))}
                    </div>
                  </div>
                  <p className="mt-[8px] font-sans text-[14.5px] leading-[1.55] text-[#444444]">
                    {review.comment}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
