import type { Metadata } from "next";
import {
  ActivityCard,
  DashboardStats,
  RecentOrdersCard,
} from "./_components";

export const metadata: Metadata = {
  title: "Orders | Dunia Express",
  description:
    "View your latest Dunia Express orders, account summary, and recent activity.",
};

export default function OrdersPage() {
  return (
    <div className="flex min-w-0 flex-col gap-4.5">
      <DashboardStats />
      <RecentOrdersCard />
      <ActivityCard />
    </div>
  );
}
