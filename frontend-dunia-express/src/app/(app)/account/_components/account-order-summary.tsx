import { Clock3, ShoppingBag, Wallet } from "lucide-react";
import type { CustomerOrderSummaryMetric } from "../_types";

const ORDER_SUMMARY_METRICS: CustomerOrderSummaryMetric[] = [
  {
    id: "total-orders",
    label: "Total Orders",
    value: "—",
    helperText: "Order history API not connected yet",
    iconBgClass: "bg-[#ffd9d9]",
    iconColorClass: "text-[#d20808]",
    icon: "orders",
  },
  {
    id: "active-orders",
    label: "Active Orders",
    value: "—",
    helperText: "Live order tracking not available yet",
    iconBgClass: "bg-[#fff0b3]",
    iconColorClass: "text-[#d97706]",
    icon: "active",
  },
  {
    id: "total-spent",
    label: "Total Spent",
    value: "—",
    helperText: "Spending totals will appear once available",
    iconBgClass: "bg-[#ffd9d9]",
    iconColorClass: "text-[#d20808]",
    icon: "spent",
  },
];

function SummaryIcon({
  type,
  className,
}: {
  type: CustomerOrderSummaryMetric["icon"];
  className: string;
}) {
  if (type === "orders") {
    return <ShoppingBag className={className} strokeWidth={1.9} aria-hidden="true" />;
  }
  if (type === "active") {
    return <Clock3 className={className} strokeWidth={1.9} aria-hidden="true" />;
  }
  return <Wallet className={className} strokeWidth={1.9} aria-hidden="true" />;
}

export function AccountOrderSummary() {
  return (
    <section aria-label="Order summary" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {ORDER_SUMMARY_METRICS.map((metric) => (
        <div
          key={metric.id}
          className="flex items-center gap-4 rounded-[14px] border border-[#e0e0e0] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]"
        >
          <div
            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full ${metric.iconBgClass}`}
          >
            <SummaryIcon
              type={metric.icon}
              className={`h-6 w-6 ${metric.iconColorClass}`}
            />
          </div>

          <div className="min-w-0 flex-1">
            <p className="font-sans text-[13.5px] font-medium text-[#555555]">
              {metric.label}
            </p>
            <p className="mt-1 font-sans text-[24px] font-bold leading-none text-[#111111]">
              {metric.value}
            </p>
            <p className="mt-1.5 font-sans text-[11.5px] leading-[1.35] text-[#7a7a7a]">
              {metric.helperText}
            </p>
          </div>
        </div>
      ))}
    </section>
  );
}
