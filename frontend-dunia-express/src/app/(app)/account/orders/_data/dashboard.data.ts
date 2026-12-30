import type {
  ActivityPoint,
  DashboardNavItem,
  DashboardStatItem,
  DashboardUser,
  OrderStatus,
  RecentOrderItem,
  TrackedOrder,
} from "../_types";

export const DASHBOARD_USER: DashboardUser = {
  name: "MD. Yeasin Arafat",
  email: "yeasinarafat26@gmail.com",
  avatarSrc: "/figma/dashboard-avatar.png",
  isVerified: true,
};

export const DASHBOARD_NAV_ITEMS: DashboardNavItem[] = [
  {
    key: "dashboard",
    label: "Dashboard",
    href: "/account",
    iconSrc: "/figma/akar-icons_home-alt1.svg",
    iconWidth: 22,
    iconHeight: 22,
  },
  {
    key: "orders",
    label: "Orders",
    href: "/account/orders",
    iconSrc: "/figma/akar-icons_shipping-box-02.svg",
    iconWidth: 22,
    iconHeight: 22,
  },
  {
    key: "address-book",
    label: "Address Book",
    href: "/account/address-book",
    iconSrc: "/figma/boxicons_location-alt-2.svg",
    iconWidth: 22,
    iconHeight: 22,
  },
  {
    key: "payment-methods",
    label: "Payment Methods",
    iconSrc: "/figma/fluent_payment-16-regular.svg",
    iconWidth: 22,
    iconHeight: 22,
  },
  {
    key: "profile-settings",
    label: "Profile Settings",
    href: "/account/profile-settings",
    iconSrc: "/figma/gg_profile.svg",
    iconWidth: 22,
    iconHeight: 22,
  },
  {
    key: "help-support",
    label: "Help & Support",
    href: "/account/help-support",
    iconSrc: "",
    iconWidth: 22,
    iconHeight: 22,
    useLucideHelp: true,
  },
];

export const DASHBOARD_STATS: DashboardStatItem[] = [
  {
    id: "total-orders",
    label: "Total Orders",
    value: "12",
    iconSrc: "",
    iconAlt: "Total orders icon",
    iconBgClass: "bg-[#FFD8DA]",
    iconWidth: 32,
    iconHeight: 34,
    href: "#recent-orders",
    iconVariant: "bag",
  },
  {
    id: "loyalty-points",
    label: "Loyalty Points",
    value: "320",
    iconSrc: "/figma/Vector (1).svg",
    iconAlt: "Loyalty points icon",
    iconBgClass: "bg-[#FFF3BA]",
    iconWidth: 34,
    iconHeight: 34,
    href: "#your-activity",
  },
  {
    id: "total-spents",
    label: "Total Spents",
    value: "৳ 2490",
    iconSrc: "/figma/Vector (6).svg",
    iconAlt: "Total spents icon",
    iconBgClass: "bg-[#FFD8DA]",
    iconWidth: 34,
    iconHeight: 34,
    href: "#recent-orders",
  },
];

export const RECENT_ORDERS: RecentOrderItem[] = [
  {
    id: "ord-1",
    productName: "Air Pods 2 pro (3rd gen)",
    productImage: "/figma/airpods-angle-3.png",
    orderId: "#DE20261025001",
    date: "25 Oct 2026",
    status: "Delivered",
    total: "৳ 1200.00",
  },
  {
    id: "ord-2",
    productName: "Air Pods 2 pro (3rd gen)",
    productImage: "/figma/airpods-angle-3.png",
    orderId: "#DE20261025001",
    date: "25 Oct 2026",
    status: "Shipped",
    total: "৳ 1200.00",
  },
  {
    id: "ord-3",
    productName: "Air Pods 2 pro (3rd gen)",
    productImage: "/figma/airpods-angle-3.png",
    orderId: "#DE20261025001",
    date: "25 Oct 2026",
    status: "Processing",
    total: "৳ 1200.00",
  },
  {
    id: "ord-4",
    productName: "Air Pods 2 pro (3rd gen)",
    productImage: "/figma/airpods-angle-3.png",
    orderId: "#DE20261025001",
    date: "25 Oct 2026",
    status: "Cancelled",
    total: "৳ 1200.00",
  },
  {
    id: "ord-5",
    productName: "Air Pods 2 pro (3rd gen)",
    productImage: "/figma/airpods-angle-3.png",
    orderId: "#DE20261025001",
    date: "25 Oct 2026",
    status: "Delivered",
    total: "৳ 1200.00",
  },
];

export const ORDER_STATUS_STYLES: Record<OrderStatus, string> = {
  Delivered: "bg-[#D3FDE4] text-[#158F44]",
  Shipped: "bg-[#DAF2FE] text-[#0C7FC4]",
  Processing: "bg-[#FFF5CC] text-[#C89600]",
  Cancelled: "bg-[#FFD7D7] text-[#D92626]",
};

export const ACTIVITY_POINTS: ActivityPoint[] = [
  { label: "May", value: 8, x: 0 },
  { label: "Jun", value: 56, x: 16 },
  { label: "Jul", value: 25, x: 28 },
  { label: "Aug", value: 68, x: 48 },
  { label: "Sep", value: 40, x: 58 },
  { label: "Oct", value: 94, x: 80 },
  { label: "Nov", value: 71, x: 98 },
];

export const TRACKED_ORDER: TrackedOrder = {
  orderId: "#DE20261025001",
  placedOn: "25 Oct 2026,  2:35 PM",
  productName: "Air Pods 2 pro (3rd gen)",
  variant: "White - 1 Unit",
  productImage: "/figma/airpods-angle-3.png",
  status: "Delivered",
  steps: [
    { id: "pending", label: "Pending", date: "25 Oct 2026", completed: true },
    {
      id: "confirmed",
      label: "Confirmed",
      date: "25 Oct 2026",
      completed: true,
    },
    {
      id: "processing",
      label: "Processing",
      date: "25 Oct 2026",
      completed: true,
    },
    { id: "shipped", label: "Shipped", date: "26 Oct 2026", completed: true },
    {
      id: "out-of-delivery",
      label: "Out of Delivery",
      date: "26 Oct 2026",
      completed: true,
    },
    {
      id: "delivered",
      label: "Delivered",
      date: "27 Oct 2026",
      completed: true,
      isCurrent: true,
    },
  ],
};
