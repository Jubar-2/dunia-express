export type OrderStatus =
  | "Delivered"
  | "Shipped"
  | "Processing"
  | "Cancelled";

export type DashboardNavKey =
  | "dashboard"
  | "orders"
  | "address-book"
  | "payment-methods"
  | "profile-settings"
  | "help-support";

export interface DashboardUser {
  name: string;
  email: string;
  avatarSrc: string;
  isVerified: boolean;
}

export interface DashboardNavItem {
  key: DashboardNavKey;
  label: string;
  href?: string;
  iconSrc: string;
  iconWidth: number;
  iconHeight: number;
  useLucideHelp?: boolean;
}

export interface DashboardStatItem {
  id: string;
  label: string;
  value: string;
  iconSrc: string;
  iconAlt: string;
  iconBgClass: string;
  iconWidth: number;
  iconHeight: number;
  href: string;
  iconVariant?: "bag";
}

export interface RecentOrderItem {
  id: string;
  productName: string;
  productImage: string;
  orderId: string;
  date: string;
  status: OrderStatus;
  total: string;
}

export interface ActivityPoint {
  label: string;
  value: number;
  x?: number;
}

export interface TrackingStep {
  id: string;
  label: string;
  date: string;
  completed: boolean;
  isCurrent?: boolean;
}

export interface TrackedOrder {
  orderId: string;
  placedOn: string;
  productName: string;
  variant: string;
  productImage: string;
  status: OrderStatus;
  steps: TrackingStep[];
}
