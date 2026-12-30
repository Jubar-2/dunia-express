import Link from "next/link";
import { ArrowRight, PackageOpen } from "lucide-react";

export function AccountRecentOrders() {
  return (
    <section
      aria-labelledby="account-recent-orders-heading"
      className="flex flex-col rounded-[14px] border border-[#e0e0e0] bg-white p-6 shadow-[0_1px_3px_rgba(0,0,0,0.03)]"
    >
      <div className="border-b border-[#ececec] pb-4">
        <h2
          id="account-recent-orders-heading"
          className="font-sans text-[19px] font-bold leading-[1.25] text-[#111111]"
        >
          Recent Orders
        </h2>
        <p className="mt-1 font-sans text-[13px] text-[#7a7a7a]">
          Your latest purchases and delivery updates.
        </p>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center rounded-[12px] border border-dashed border-[#e0e0e0] bg-[#fafafa] px-6 py-12 text-center mt-5">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#ffd9d9] text-[#d20808]">
          <PackageOpen className="h-7 w-7" strokeWidth={1.7} aria-hidden="true" />
        </div>

        <p className="mt-4 font-sans text-[16px] font-bold text-[#111111]">
          No order history available yet
        </p>
        <p className="mt-1.5 max-w-md font-sans text-[13.5px] leading-[1.5] text-[#666666]">
          Customer order records are not connected to an orders API yet. Once
          available, your recent orders and statuses will appear here
          automatically.
        </p>

        <Link
          href="/products"
          className="mt-6 inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#d20808] px-5 font-sans text-[13.5px] font-semibold text-white transition-colors hover:bg-[#b50707]"
        >
          Browse Products
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
