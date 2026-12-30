"use client";

import Image from "next/image";
import Link from "next/link";
import { ORDER_STATUS_STYLES, RECENT_ORDERS } from "../_data";

const ORDERS_GRID_COLS =
  "grid-cols-[minmax(235px,2.4fr)_minmax(138px,1.3fr)_minmax(92px,0.88fr)_minmax(98px,1.02fr)_minmax(108px,1.15fr)_minmax(88px,0.92fr)]";

export function RecentOrdersCard() {
  return (
    <section
      id="recent-orders"
      aria-labelledby="recent-orders-heading"
      className="rounded-[14px] border border-[#D9D9D9] bg-white px-[18px] pb-[20px] pt-[18px] shadow-[0_1px_3px_rgba(0,0,0,0.03)]"
    >
      {/* Header */}
      <div className="flex items-start gap-[12px]">
        <Image
          src="/figma/fluent-mdl2_activate-orders.svg"
          alt=""
          width={48}
          height={48}
          unoptimized
          aria-hidden="true"
          className="mt-[1px] h-[48px] w-[48px] shrink-0 object-contain"
        />
        <div>
          <h1
            id="recent-orders-heading"
            className="font-sans text-[28px] font-extrabold leading-[1.15] tracking-[-0.015em] text-[#000000]"
          >
            Recent Orders
          </h1>
          <p className="mt-[4px] font-sans text-[13px] leading-[1.4] text-[#7A7A7A]">
            Here are your latest orders. You can view details, track and reorder.
          </p>
        </div>
      </div>

      {/* Unified Table Container */}
      <div className="mt-[22px] overflow-x-auto">
        <div
          role="table"
          aria-label="Recent orders"
          className="min-w-[759px] overflow-hidden rounded-[12px] bg-[#EEEEEE]"
        >
          {/* Flush Top Header Bar */}
          <div role="rowgroup">
            <div
              role="row"
              className={`grid h-[48px] ${ORDERS_GRID_COLS} items-center bg-[#EEEEEE] px-[18px] font-sans text-[14.5px] font-bold text-[#000000]`}
            >
              <span role="columnheader" className="text-left">
                Product
              </span>
              <span role="columnheader" className="text-left">
                Order ID
              </span>
              <span role="columnheader" className="text-left">
                Date
              </span>
              <span role="columnheader" className="text-center">
                Status
              </span>
              <span role="columnheader" className="text-left">
                Total
              </span>
              <span role="columnheader" className="text-center">
                Action
              </span>
            </div>
          </div>

          {/* Inset White Order Rows */}
          <div role="rowgroup" className="flex flex-col gap-[5px] p-[4px] pt-0">
            {RECENT_ORDERS.map((order) => (
              <div
                key={order.id}
                role="row"
                className={`grid min-h-[86px] ${ORDERS_GRID_COLS} items-center rounded-[8px] border border-[#E9E9E9] bg-white px-[14px] py-[11px] shadow-[0_1px_2px_rgba(0,0,0,0.02)] transition-colors hover:border-[#D6D6D6] hover:bg-[#FFFCFC]`}
              >
                {/* Product */}
                <div
                  role="cell"
                  className="flex min-w-0 items-center gap-[14px] pr-3"
                >
                  <div className="flex h-[62px] w-[62px] shrink-0 items-center justify-center rounded-[10px] border border-[#D4D4D4] bg-white p-[4px]">
                    <Image
                      src={order.productImage}
                      alt={order.productName}
                      width={52}
                      height={52}
                      unoptimized
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <span className="truncate font-sans text-[13px] font-bold text-[#111111]">
                    {order.productName}
                  </span>
                </div>

                {/* Order ID */}
                <span
                  role="cell"
                  className="whitespace-nowrap text-left font-sans text-[13px] font-medium text-[#6E6E6E] tabular-nums"
                >
                  {order.orderId}
                </span>

                {/* Date */}
                <span
                  role="cell"
                  className="whitespace-nowrap text-left font-sans text-[12.5px] font-medium text-[#555555]"
                >
                  {order.date}
                </span>

                {/* Status Badge */}
                <div role="cell" className="flex justify-center">
                  <span
                    className={`inline-flex h-[24px] min-w-[78px] items-center justify-center whitespace-nowrap rounded-full px-[12px] font-sans text-[11.5px] font-semibold leading-none ${ORDER_STATUS_STYLES[order.status]}`}
                  >
                    {order.status}
                  </span>
                </div>

                {/* Total */}
                <span
                  role="cell"
                  className="whitespace-nowrap text-left font-sans text-[13px] font-bold text-[#000000] tabular-nums"
                >
                  {order.total}
                </span>

                {/* Action */}
                <div role="cell" className="flex justify-center">
                  <Link
                    href={`/account/orders/${encodeURIComponent(order.orderId.replace(/^#/, ""))}`}
                    className="inline-flex h-[26px] min-w-[72px] cursor-pointer items-center justify-center whitespace-nowrap rounded-full border-[1.5px] border-[#D20808] bg-white px-[18px] font-sans text-[12.5px] font-semibold text-[#D20808] transition-colors hover:bg-[#D20808] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D20808]/40"
                  >
                    View
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
