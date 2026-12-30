"use client";

import Image from "next/image";
import Link from "next/link";
import { Check, ChevronsRight } from "lucide-react";
import { ORDER_STATUS_STYLES, TRACKED_ORDER } from "../_data";
import type { TrackedOrder } from "../_types";

export interface OrderTrackingCardProps {
  order?: TrackedOrder;
}

export function OrderTrackingCard({
  order = TRACKED_ORDER,
}: OrderTrackingCardProps) {
  const { steps } = order;
  const cleanOrderId = order.orderId.replace(/^#/, "");
  const lastCompletedIndex = steps.reduce(
    (acc, step, index) => (step.completed ? index : acc),
    0,
  );
  const progressRatio =
    steps.length > 1 ? lastCompletedIndex / (steps.length - 1) : 1;

  return (
    <section
      id="order-tracking"
      aria-labelledby="order-tracking-heading"
      className="rounded-[14px] border border-[#E0E0E0] bg-white px-[22px] pb-[24px] pt-[18px] shadow-[0_1px_3px_rgba(0,0,0,0.03)]"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-[14px]">
          <Image
            src="/figma/carbon_flow-sequence.svg"
            alt=""
            width={46}
            height={46}
            unoptimized
            aria-hidden="true"
            className="h-[46px] w-[46px] shrink-0 object-contain"
          />
          <div>
            <h1
              id="order-tracking-heading"
              className="font-sans text-[26px] font-extrabold leading-[1.15] tracking-[-0.015em] text-[#000000]"
            >
              Order Tracking
            </h1>
            <p className="mt-[3px] font-sans text-[13px] leading-[1.4] text-[#7A7A7A]">
              Track your latest order and get real-time updates.
            </p>
          </div>
        </div>

        <Link
          href="/account/orders#recent-orders"
          className="mt-[4px] inline-flex items-center gap-[3px] whitespace-nowrap font-sans text-[12.5px] font-semibold text-[#C80A0A] transition-opacity hover:opacity-80"
        >
          <span>View All Orders</span>
          <ChevronsRight className="h-[15px] w-[15px]" strokeWidth={2.4} />
        </Link>
      </div>

      {/* Tracked Order Summary Box */}
      <div className="mt-[18px] flex flex-col gap-[16px] rounded-[12px] border border-[#E2E2E2] bg-white px-[20px] py-[16px] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-1 items-center gap-[20px]">
          {/* Product Thumbnail */}
          <div className="flex h-[96px] w-[96px] shrink-0 items-center justify-center rounded-[12px] border border-[#DFDFDF] bg-white p-[6px]">
            <Image
              src={order.productImage}
              alt={order.productName}
              width={82}
              height={82}
              unoptimized
              className="h-full w-full object-contain"
            />
          </div>

          {/* Order Meta */}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-[28px] gap-y-[6px]">
              <p className="font-sans text-[12.5px] leading-[1.3] text-[#333333]">
                <span className="font-medium">Order ID:</span>
                <span className="ml-[8px] font-bold text-[#000000] tabular-nums">
                  {order.orderId}
                </span>
              </p>

              <span
                className={`inline-flex h-[24px] min-w-[92px] items-center justify-center whitespace-nowrap rounded-full px-[14px] font-sans text-[11.5px] font-semibold leading-none ${ORDER_STATUS_STYLES[order.status]}`}
              >
                {order.status}
              </span>
            </div>

            <p className="mt-[5px] font-sans text-[12px] leading-[1.35] text-[#666666]">
              <span>Placed on:</span>
              <span className="ml-[8px] text-[#333333]">{order.placedOn}</span>
            </p>

            <p className="mt-[12px] truncate font-sans text-[13.5px] font-bold leading-[1.3] text-[#000000]">
              {order.productName}
            </p>
            <p className="mt-[2px] font-sans text-[12px] leading-[1.3] text-[#888888]">
              {order.variant}
            </p>
          </div>
        </div>

        {/* View Details Button */}
        <div className="shrink-0 sm:pr-[8px]">
          <Link
            href={`/account/orders/${encodeURIComponent(cleanOrderId)}`}
            className="inline-flex h-[40px] min-w-[126px] cursor-pointer items-center justify-center whitespace-nowrap rounded-[8px] border-[1.5px] border-[#D20808] bg-white px-[22px] font-sans text-[14px] font-semibold text-[#D20808] transition-colors hover:bg-[#D20808] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D20808]/40"
          >
            View Details
          </Link>
        </div>
      </div>

      {/* Order Progress Timeline */}
      <div className="mt-[26px] overflow-x-auto pb-[2px]">
        <div className="relative min-w-[560px] px-[8px]">
          {/* Base Track Line connecting center of step 1 to center of last step */}
          <div
            aria-hidden="true"
            className="absolute left-[calc(100%/12)] right-[calc(100%/12)] top-[22.5px] h-[3px] rounded-full bg-[#E5E5E5]"
          >
            <div
              className="h-full rounded-full bg-[#D20808] transition-all"
              style={{ width: `${progressRatio * 100}%` }}
            />
          </div>

          {/* Step Nodes */}
          <ol className="relative grid grid-cols-6">
            {steps.map((step) => {
              const isCurrent = Boolean(step.isCurrent);
              return (
                <li
                  key={step.id}
                  aria-current={isCurrent ? "step" : undefined}
                  className="flex flex-col items-center text-center"
                >
                  <div className="flex h-[48px] items-center justify-center">
                    {isCurrent ? (
                      <div className="flex h-[48px] w-[48px] items-center justify-center rounded-full bg-[#D20808] shadow-[0_2px_6px_rgba(210,8,8,0.28)]">
                        <Image
                          src="/figma/hugeicons_package-delivered.svg"
                          alt=""
                          width={28}
                          height={28}
                          unoptimized
                          aria-hidden="true"
                          className="h-[28px] w-[28px] object-contain"
                        />
                      </div>
                    ) : (
                      <div
                        className={`flex h-[24px] w-[24px] items-center justify-center rounded-full ${
                          step.completed
                            ? "bg-[#D20808] text-white"
                            : "border-2 border-[#D4D4D4] bg-white text-transparent"
                        }`}
                      >
                        <Check className="h-[13px] w-[13px]" strokeWidth={3.2} />
                      </div>
                    )}
                  </div>

                  <span
                    className={`mt-[8px] font-sans text-[12.5px] leading-[1.3] ${
                      isCurrent
                        ? "font-semibold text-[#111111]"
                        : "font-medium text-[#333333]"
                    }`}
                  >
                    {step.label}
                  </span>
                  <span className="mt-[2px] whitespace-nowrap font-sans text-[11px] leading-[1.3] text-[#7A7A7A]">
                    {step.date}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

