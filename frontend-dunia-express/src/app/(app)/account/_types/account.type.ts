export interface CustomerProfile {
  id: string;
  orderAddressId: number | null;
  fullName: string;
  email: string;
  phoneNumber: string | null;
  avatar: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerOrderSummaryMetric {
  id: string;
  label: string;
  value: string;
  helperText: string;
  iconBgClass: string;
  iconColorClass: string;
  icon: "orders" | "active" | "spent";
}
