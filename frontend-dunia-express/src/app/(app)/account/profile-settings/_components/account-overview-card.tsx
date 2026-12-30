import Image from "next/image";
import { Check } from "lucide-react";
import type { AccountOverviewData } from "../_types";

export interface AccountOverviewCardProps {
  overview: AccountOverviewData;
}

export function AccountOverviewCard({ overview }: AccountOverviewCardProps) {
  return (
    <section
      aria-labelledby="account-overview-heading"
      className="flex flex-col rounded-[12px] border border-[#E0E0E0] bg-white px-[16px] pb-[18px] pt-[16px] shadow-[0_1px_3px_rgba(0,0,0,0.03)]"
    >
      {/* Header */}
      <div className="flex items-center gap-[10px] pb-[18px]">
        <div
          aria-hidden="true"
          className="inline-flex h-[28px] shrink-0 items-end gap-[3.5px]"
        >
          <Image
            src="/figma/Rectangle 202.svg"
            alt=""
            width={6}
            height={19}
            unoptimized
            className="h-[19px] w-[5.5px] object-fill"
          />
          <Image
            src="/figma/Rectangle 203.svg"
            alt=""
            width={6}
            height={27}
            unoptimized
            className="h-[27px] w-[5.5px] object-fill"
          />
          <Image
            src="/figma/Rectangle 204.svg"
            alt=""
            width={6}
            height={21}
            unoptimized
            className="h-[21px] w-[5.5px] object-fill"
          />
        </div>
        <h2
          id="account-overview-heading"
          className="font-sans text-[19px] font-bold leading-[1.2] text-[#000000]"
        >
          Account Overview
        </h2>
      </div>

      {/* Stat Rows */}
      <div className="flex flex-1 flex-col divide-y divide-[#EAEAEA]">
        {/* Account Status */}
        <div className="flex flex-1 items-center justify-between gap-3 py-[18px]">
          <div className="flex min-w-0 items-center gap-[14px]">
            <Image
              src="/figma/fluent_status-16-filled.svg"
              alt=""
              width={28}
              height={28}
              unoptimized
              aria-hidden="true"
              className="h-[27px] w-[27px] shrink-0 object-contain"
            />
            <span className="truncate font-sans text-[15px] font-medium text-[#111111]">
              Account Status
            </span>
          </div>

          <span className="inline-flex h-[24px] shrink-0 items-center gap-[4px] whitespace-nowrap rounded-full bg-[#C8FFE0] px-[9px] font-sans text-[11.5px] font-medium leading-none text-[#118C43]">
            <span className="inline-flex h-[13.5px] w-[13.5px] shrink-0 items-center justify-center rounded-full bg-[#16A34A] text-white">
              <Check className="h-[9px] w-[9px]" strokeWidth={3.3} />
            </span>
            {overview.status}
          </span>
        </div>

        {/* Member Since */}
        <div className="flex flex-1 items-center justify-between gap-3 py-[18px]">
          <div className="flex min-w-0 items-center gap-[14px]">
            <Image
              src="/figma/andrsrxn_calendar-days.svg"
              alt=""
              width={28}
              height={28}
              unoptimized
              aria-hidden="true"
              className="h-[27px] w-[27px] shrink-0 object-contain"
            />
            <span className="truncate font-sans text-[15px] font-medium text-[#111111]">
              Member Since
            </span>
          </div>

          <span className="whitespace-nowrap font-sans text-[12px] font-medium text-[#222222] tabular-nums">
            {overview.memberSince}
          </span>
        </div>

        {/* Total Orders */}
        <div className="flex flex-1 items-center justify-between gap-3 pt-[18px]">
          <div className="flex min-w-0 items-center gap-[14px]">
            <Image
              src="/figma/reicon_cart-shop-filled.svg"
              alt=""
              width={28}
              height={28}
              unoptimized
              aria-hidden="true"
              className="h-[27px] w-[27px] shrink-0 object-contain"
            />
            <span className="truncate font-sans text-[15px] font-medium text-[#111111]">
              Total Orders
            </span>
          </div>

          <span className="font-sans text-[15px] font-bold text-[#000000] tabular-nums">
            {overview.totalOrders}
          </span>
        </div>
      </div>
    </section>
  );
}
