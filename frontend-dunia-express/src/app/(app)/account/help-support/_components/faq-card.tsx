"use client";

import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { FAQ_ITEMS } from "../_data";
import type { FaqIconKey } from "../_types";

const FAQ_ICON_SRC: Record<FaqIconKey, string> = {
  cart: "/figma/Vector (12).svg",
  return: "/figma/typcn_arrow-back.svg",
  payment: "/figma/bi_credit-card-2-front-fill.svg",
  truck: "/figma/boxicons_truck-filled.svg",
  profile: "/figma/iconamoon_profile-fill.svg",
  gift: "/figma/ant-design_gift-filled.svg",
};

export function FaqCard() {
  const [openId, setOpenId] = useState<string | null>(null);

  const toggleItem = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <section
      aria-labelledby="faq-heading"
      className="rounded-[12px] border border-[#E0E0E0] bg-white px-[18px] pb-[20px] pt-[16px] shadow-[0_1px_3px_rgba(0,0,0,0.03)]"
    >
      {/* Header */}
      <div className="flex items-start gap-[12px]">
        <div
          aria-hidden="true"
          className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-[#D20808] font-sans text-[28px] font-bold leading-none text-white"
        >
          ?
        </div>
        <div>
          <h2
            id="faq-heading"
            className="font-sans text-[19px] font-bold leading-[1.2] text-[#000000]"
          >
            Frequently Asked Questions
          </h2>
          <p className="mt-[3px] font-sans text-[12px] leading-[1.35] text-[#7A7A7A]">
            Find answers to the most common questions.
          </p>
        </div>
      </div>

      {/* FAQ Items Grid */}
      <div className="mt-[18px] grid grid-cols-1 gap-x-[26px] gap-y-[12px] md:grid-cols-2">
        {FAQ_ITEMS.map((item) => {
          const isOpen = openId === item.id;
          return (
            <div
              key={item.id}
              className={`rounded-[8px] border bg-white transition-colors ${
                isOpen ? "border-[#D20808]/40" : "border-[#E4E4E4] hover:border-[#CCCCCC]"
              }`}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggleItem(item.id)}
                className="flex min-h-[42px] w-full cursor-pointer items-center justify-between gap-3 px-[14px] py-[8px] text-left"
              >
                <span className="flex min-w-0 items-center gap-[12px]">
                  <Image
                    src={FAQ_ICON_SRC[item.icon]}
                    alt=""
                    width={22}
                    height={22}
                    unoptimized
                    aria-hidden="true"
                    className="h-[22px] w-[22px] shrink-0 object-contain"
                  />
                  <span className="text-left font-sans text-[13.5px] font-semibold leading-[1.3] text-[#111111]">
                    {item.question}
                  </span>
                </span>

                <ArrowRight
                  aria-hidden="true"
                  className={`h-[18px] w-[18px] shrink-0 text-[#111111] transition-transform ${
                    isOpen ? "rotate-90 text-[#D20808]" : ""
                  }`}
                  strokeWidth={2}
                />
              </button>

              {isOpen && (
                <p className="border-t border-[#F0F0F0] px-[14px] py-[10px] font-sans text-[12px] leading-[1.45] text-[#555555]">
                  {item.answer}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
