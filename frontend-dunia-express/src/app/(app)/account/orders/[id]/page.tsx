import type { Metadata } from "next";
import {
  DashboardStats,
  OrderTrackingCard,
  RecentOrdersCard,
} from "../_components";
import { RECENT_ORDERS, TRACKED_ORDER } from "../_data";
import type { TrackedOrder } from "../_types";

export interface OrderDetailPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: OrderDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const cleanId = decodeURIComponent(id).replace(/^#/, "");
  return {
    title: `Order #${cleanId} | Dunia Express`,
    description: `Track delivery status and view details for order #${cleanId} on Dunia Express.`,
  };
}

export default async function OrderDetailPage({
  params,
}: OrderDetailPageProps) {
  const { id } = await params;
  const cleanId = decodeURIComponent(id).replace(/^#/, "");
  const formattedOrderId = `#${cleanId}`;
  const matchedOrder = RECENT_ORDERS.find(
    (order) => order.orderId.replace(/^#/, "") === cleanId,
  );

  const trackedOrder: TrackedOrder = matchedOrder
    ? {
        ...TRACKED_ORDER,
        orderId: matchedOrder.orderId,
        productName: matchedOrder.productName,
        productImage: matchedOrder.productImage,
        status: matchedOrder.status,
      }
    : {
        ...TRACKED_ORDER,
        orderId: formattedOrderId,
      };

  return (
    <div className="flex min-w-0 flex-col gap-4.5">
      <DashboardStats />
      <OrderTrackingCard order={trackedOrder} />
      <RecentOrdersCard />
    </div>
  );
}
