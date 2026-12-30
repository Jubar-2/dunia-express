import type { Metadata } from "next";
import { AccountDashboard } from "../_components";

export const metadata: Metadata = {
  title: "My Account | Dunia Express",
  description:
    "View your Dunia Express customer profile, order summary, and recent orders.",
};

export default function AccountPage() {
  return (
    <main className="w-full bg-[#fafafa] py-8 sm:py-10">
      <div className="mx-auto w-full max-w-7xl px-5">
        <AccountDashboard />
      </div>
    </main>
  );
}
