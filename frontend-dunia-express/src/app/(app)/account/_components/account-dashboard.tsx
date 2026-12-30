"use client";

import type { CustomerProfile } from "../_types";
import { AccountOrderSummary } from "./account-order-summary";
import { AccountProfileCard } from "./account-profile-card";
import { AccountRecentOrders } from "./account-recent-orders";
import { AccountWelcomeHeader } from "./account-welcome-header";

const UI_PREVIEW_CUSTOMER: CustomerProfile = {
  id: "",
  orderAddressId: null,
  fullName: "Customer",
  email: "",
  phoneNumber: null,
  avatar: null,
  createdAt: "",
  updatedAt: "",
};

export function AccountDashboard() {
  return (
    <div className="flex flex-col gap-5">
      <AccountWelcomeHeader
        customer={UI_PREVIEW_CUSTOMER}
        isSigningOut={false}
        onSignOut={() => {}}
      />

      <AccountOrderSummary />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)]">
        <AccountProfileCard customer={UI_PREVIEW_CUSTOMER} />
        <AccountRecentOrders />
      </div>
    </div>
  );
}
