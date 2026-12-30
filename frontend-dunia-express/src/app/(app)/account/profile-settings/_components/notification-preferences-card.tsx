"use client";

import Image from "next/image";
import { NOTIFICATION_ITEMS } from "../_data";
import type {
  NotificationPreferenceKey,
  NotificationPreferences,
} from "../_types";

export interface NotificationPreferencesCardProps {
  preferences: NotificationPreferences;
  onToggle: (key: NotificationPreferenceKey) => void;
}

function NotificationRowIcon({
  itemKey,
}: {
  itemKey: NotificationPreferenceKey;
}) {
  if (itemKey === "orderUpdates") {
    return (
      <svg
        width="30"
        height="24"
        viewBox="0 0 28 22"
        fill="none"
        aria-hidden="true"
        className="h-[22px] w-[28px] shrink-0"
      >
        <path
          d="M2.8 0H25.2C26.74 0 28 1.2375 28 2.75V19.25C28 20.7625 26.74 22 25.2 22H2.8C1.26 22 0 20.7625 0 19.25V2.75C0 1.2375 1.26 0 2.8 0ZM14 12.65L25.2 5.775V3.025L14 9.9L2.8 3.025V5.775L14 12.65Z"
          fill="#000000"
        />
      </svg>
    );
  }

  if (itemKey === "offersAndDiscounts") {
    return (
      <svg
        width="26"
        height="26"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="h-[24px] w-[24px] shrink-0"
      >
        <path
          d="M21.41 11.58L12.41 2.58C12.05 2.22 11.55 2 11 2H4C2.9 2 2 2.9 2 4V11C2 11.55 2.22 12.05 2.59 12.42L11.59 21.42C11.95 21.78 12.45 22 13 22C13.55 22 14.05 21.78 14.41 21.41L21.41 14.41C21.78 14.05 22 13.55 22 13C22 12.45 21.77 11.94 21.41 11.58ZM5.5 7C4.67 7 4 6.33 4 5.5C4 4.67 4.67 4 5.5 4C6.33 4 7 4.67 7 5.5C7 6.33 6.33 7 5.5 7Z"
          fill="#000000"
        />
      </svg>
    );
  }

  return (
    <svg
      width="24"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="h-[24px] w-[24px] shrink-0"
    >
      <path
        d="M12 22C13.1 22 14 21.1 14 20H10C10 21.1 10.9 22 12 22ZM18 16V11C18 7.93 16.36 5.36 13.5 4.68V4C13.5 3.17 12.83 2.5 12 2.5C11.17 2.5 10.5 3.17 10.5 4V4.68C7.63 5.36 6 7.92 6 11V16L4 18V19H20V18L18 16Z"
        fill="#000000"
      />
    </svg>
  );
}

export function NotificationPreferencesCard({
  preferences,
  onToggle,
}: NotificationPreferencesCardProps) {
  return (
    <section
      aria-labelledby="notification-preferences-heading"
      className="flex flex-col rounded-[12px] border border-[#E0E0E0] bg-white px-[18px] pb-[18px] pt-[16px] shadow-[0_1px_3px_rgba(0,0,0,0.03)]"
    >
      {/* Header */}
      <div className="flex items-start gap-[12px] pb-[18px]">
        <Image
          src="/figma/clarity_notification-solid.svg"
          alt=""
          width={42}
          height={42}
          unoptimized
          aria-hidden="true"
          className="h-[42px] w-[42px] shrink-0 object-contain"
        />
        <div>
          <h2
            id="notification-preferences-heading"
            className="font-sans text-[19px] font-bold leading-[1.2] text-[#000000]"
          >
            Notification Preferences
          </h2>
          <p className="mt-[3px] font-sans text-[12px] leading-[1.35] text-[#7A7A7A]">
            Choose what notifications you want to receive.
          </p>
        </div>
      </div>

      {/* Toggle Rows */}
      <div className="flex flex-1 flex-col divide-y divide-[#EAEAEA] border-t border-[#EAEAEA]">
        {NOTIFICATION_ITEMS.map((item) => {
          const isEnabled = preferences[item.key];
          return (
            <div
              key={item.key}
              className="flex flex-1 items-center justify-between gap-4 py-[18px]"
            >
              <div className="flex min-w-0 items-center gap-[18px]">
                <span className="flex w-[28px] shrink-0 items-center justify-center">
                  <NotificationRowIcon itemKey={item.key} />
                </span>
                <span className="truncate font-sans text-[15px] font-semibold text-[#111111]">
                  {item.label}
                </span>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={isEnabled}
                aria-label={item.label}
                onClick={() => onToggle(item.key)}
                className={`relative inline-flex h-[24px] w-[48px] shrink-0 cursor-pointer items-center rounded-full p-[3px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D90406]/40 ${
                  isEnabled ? "bg-[#D90406]" : "bg-[#A3A3A3]"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-[18px] w-[18px] rounded-full bg-white shadow-sm transition-transform ${
                    isEnabled ? "translate-x-[24px]" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
