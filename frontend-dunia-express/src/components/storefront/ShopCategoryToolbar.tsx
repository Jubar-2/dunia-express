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
      className="box-border flex w-full flex-col gap-4 bg-white px-5 pb-5 pt-1.5 antialiased lg:flex-row lg:items-center lg:justify-between"
      style={{ transform: "translateZ(0)" }}
    >
      {/* Left: Category heading & subtitle */}
      <div className="min-w-0">
        <h1 className="font-sans text-[30px] font-bold leading-[1.15] tracking-[-0.015em] text-black sm:text-[36px]">
          {title}
        </h1>
        <p className="mt-2 font-sans text-[15px] font-normal leading-[1.4] tracking-normal text-[#666666] sm:text-[17px]">
          {subtitle}
        </p>
      </div>

      {/* Right: Count pill + Custom Select sort dropdown */}
      <div className="flex max-w-full min-w-0 flex-wrap items-center gap-3.5">
        <div className="box-border flex h-13.5 min-w-42 flex-1 flex-col items-center justify-center rounded-[10px] border border-[#e3e3e3] bg-white px-4 text-center font-sans text-[14.5px] font-medium leading-[1.25] text-[#363636] sm:h-14.5 sm:w-49 sm:flex-none sm:text-[15px]">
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
            className="box-border flex h-13.5 max-w-full min-w-42 flex-1 cursor-pointer items-center justify-between gap-2 overflow-hidden rounded-[10px] border border-[#e3e3e3] bg-white px-4 font-sans text-[15px] font-medium leading-none text-black shadow-none hover:border-[#cfcfcf] focus-visible:border-[#cfcfcf] focus-visible:ring-0 data-[size=default]:h-13.5 sm:h-14.5 sm:w-fit sm:min-w-52 sm:flex-none sm:data-[size=default]:h-14.5 [&_svg]:size-4.5 [&_svg]:shrink-0 [&_svg]:text-black"
          >
            <span className="flex min-w-0 items-center gap-1.5">
              <span className="shrink-0 whitespace-nowrap text-[14.5px] font-normal text-[#555555] sm:text-[15px]">
                Sort by:
              </span>
              <SelectValue className="min-w-0 truncate text-[15px] font-medium text-black sm:text-[15.5px]">
                {selectedLabel}
              </SelectValue>
            </span>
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
