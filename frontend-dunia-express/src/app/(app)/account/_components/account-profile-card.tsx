import {
  CalendarDays,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  UserRound,
} from "lucide-react";
import type { CustomerProfile } from "../_types";

export interface AccountProfileCardProps {
  customer: CustomerProfile;
}

function formatDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return "Unavailable";
  return parsed.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function AccountProfileCard({ customer }: AccountProfileCardProps) {
  const fields = [
    {
      id: "full-name",
      label: "Full Name",
      value: customer.fullName || "Not provided",
      icon: UserRound,
    },
    {
      id: "email",
      label: "Email Address",
      value: customer.email || "Not provided",
      icon: Mail,
    },
    {
      id: "phone",
      label: "Phone Number",
      value: customer.phoneNumber?.trim() || "Not provided",
      icon: Phone,
    },
    {
      id: "address",
      label: "Default Shipping Address",
      value:
        customer.orderAddressId !== null
          ? `Saved address #${customer.orderAddressId}`
          : "No default address set",
      icon: MapPin,
    },
    {
      id: "created-at",
      label: "Member Since",
      value: formatDate(customer.createdAt),
      icon: CalendarDays,
    },
    {
      id: "updated-at",
      label: "Last Updated",
      value: formatDate(customer.updatedAt),
      icon: RefreshCw,
    },
  ];

  return (
    <section
      aria-labelledby="account-profile-heading"
      className="rounded-[14px] border border-[#e0e0e0] bg-white p-6 shadow-[0_1px_3px_rgba(0,0,0,0.03)]"
    >
      <div className="border-b border-[#ececec] pb-4">
        <h2
          id="account-profile-heading"
          className="font-sans text-[19px] font-bold leading-[1.25] text-[#111111]"
        >
          Profile Information
        </h2>
        <p className="mt-1 font-sans text-[13px] text-[#7a7a7a]">
          Your registered Dunia Express customer account details.
        </p>
      </div>

      <dl className="mt-5 flex flex-col gap-4">
        {fields.map((field) => {
          const Icon = field.icon;
          return (
            <div key={field.id} className="flex items-start gap-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#f5f5f5] text-[#555555]">
                <Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <dt className="font-sans text-[12px] font-medium text-[#7a7a7a]">
                  {field.label}
                </dt>
                <dd className="mt-0.5 break-words font-sans text-[14px] font-semibold text-[#111111]">
                  {field.value}
                </dd>
              </div>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
