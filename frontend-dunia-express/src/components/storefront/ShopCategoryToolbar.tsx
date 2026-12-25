"use client";

import { useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const SORT_OPTIONS = [
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "newest", label: "Newest" },
  { value: "rating", label: "Top Rated" },
] as const;

interface ShopCategoryToolbarProps {
  title?: string;
  subtitle?: string;
  rangeLabel?: string;
  totalLabel?: string;
}

export function ShopCategoryToolbar({
  title = "Gadgets",
  subtitle = "Explore the latest gadgets and electronics products at the best prices",
  rangeLabel = "Showing 1-12 of",
  totalLabel = "29 Products",
}: ShopCategoryToolbarProps) {
  const [sortBy, setSortBy] = useState<string>("featured");
  const selectedLabel =
    SORT_OPTIONS.find((option) => option.value === sortBy)?.label ?? "Featured";

  return (
    <section
      aria-label={`${title} catalog controls`}
      className="box-border flex w-full flex-col gap-4 bg-white px-5 pb-[20px] pt-[6px] antialiased lg:flex-row lg:items-center lg:justify-between"
      style={{ transform: "translateZ(0)" }}
    >
      {/* Left: Category heading & subtitle */}
      <div className="min-w-0">
        <h1 className="font-sans text-[30px] font-bold leading-[1.15] tracking-[-0.015em] text-black sm:text-[36px]">
          {title}
        </h1>
        <p className="mt-[8px] font-sans text-[15px] font-normal leading-[1.4] tracking-[0em] text-[#666666] sm:text-[17px]">
          {subtitle}
        </p>
      </div>

      {/* Right: Count pill + Custom Select sort dropdown */}
      <div className="flex shrink-0 flex-wrap items-center gap-[14px]">
        <div className="box-border flex h-[54px] min-w-[168px] flex-1 flex-col items-center justify-center rounded-[10px] border border-[#e3e3e3] bg-white px-[16px] text-center font-sans text-[14.5px] font-medium leading-[1.25] text-[#363636] sm:h-[58px] sm:w-[196px] sm:flex-none sm:text-[15px]">
          <span>{rangeLabel}</span>
          <span>{totalLabel}</span>
        </div>

        <Select
          value={sortBy}
          onValueChange={(value) => {
            if (typeof value === "string") setSortBy(value);
          }}
        >
          <SelectTrigger
            aria-label="Sort products"
            className="box-border flex h-13.5 min-w-42 flex-1 cursor-pointer items-center justify-center gap-[6px] rounded-[10px] border border-[#e3e3e3] bg-white px-[14px] font-sans text-[15px] font-medium leading-none text-black shadow-none hover:border-[#cfcfcf] focus-visible:border-[#cfcfcf] focus-visible:ring-0 data-[size=default]:h-[54px] sm:h-[58px] sm:w-[208px] sm:flex-none sm:data-[size=default]:h-[58px] [&_svg]:size-[18px] [&_svg]:text-black"
          >
            <span className="whitespace-nowrap text-[14.5px] font-normal text-[#555555] sm:text-[15px]">
              Sort by:
            </span>
            <SelectValue className="flex-none text-[15px] font-medium text-black sm:text-[15.5px]">
              {selectedLabel}
            </SelectValue>
          </SelectTrigger>
          <SelectContent
            align="end"
            alignItemWithTrigger={false}
            sideOffset={8}
            className="min-w-52 rounded-[10px] border border-[#e3e3e3] bg-white py-1.5 text-black shadow-lg ring-0"
          >
            {SORT_OPTIONS.map((option) => (
              <SelectItem
                key={option.value}
                value={option.value}
                className="cursor-pointer rounded-none px-4 py-2 pr-8 text-[14px] font-normal text-black focus:bg-neutral-50 focus:text-[#fc0e0e]"
              >
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </section>
  );
}
