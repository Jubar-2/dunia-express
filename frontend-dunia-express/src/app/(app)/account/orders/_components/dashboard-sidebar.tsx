"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, MessageCircleQuestion, Pencil } from "lucide-react";
import { DASHBOARD_NAV_ITEMS, DASHBOARD_USER } from "../_data";
import type { DashboardNavKey } from "../_types";
import { Suspense } from "react";

export type DashboardPromoVariant = "tall" | "compact" | "delivery" | "gift";

export interface DashboardSidebarProps {
  activeKey?: DashboardNavKey;
  defaultActiveKey?: DashboardNavKey;
  promoVariant?: DashboardPromoVariant;
  onSelect?: (key: DashboardNavKey) => void;
}

function getActiveKeyFromPathname(pathname: string): DashboardNavKey | null {
  if (pathname === "/account" || pathname === "/account/dashboard") {
    return "dashboard";
  }
  if (
    pathname === "/account/orders" ||
    pathname.startsWith("/account/orders/")
  ) {
    return "orders";
  }
  if (
    pathname === "/account/address-book" ||
    pathname.startsWith("/account/address-book/")
  ) {
    return "address-book";
  }
  if (
    pathname === "/account/payment-methods" ||
    pathname.startsWith("/account/payment-methods/")
  ) {
    return "payment-methods";
  }
  if (
    pathname === "/account/profile-settings" ||
    pathname.startsWith("/account/profile-settings/")
  ) {
    return "profile-settings";
  }
  if (
    pathname === "/account/help-support" ||
    pathname.startsWith("/account/help-support/")
  ) {
    return "help-support";
  }
  return null;
}

function getPromoVariantFromPathname(pathname: string): DashboardPromoVariant {
  if (pathname.startsWith("/account/orders/")) {
    return "tall";
  }
  if (pathname === "/account" || pathname === "/account/orders") {
    return "compact";
  }
  if (
    pathname === "/account/address-book" ||
    pathname.startsWith("/account/address-book/")
  ) {
    return "delivery";
  }
  return "gift";
}

export function DashboardSidebar({
  activeKey: controlledActiveKey,
  defaultActiveKey = "dashboard",
  promoVariant,
  onSelect,
}: DashboardSidebarProps) {
  const pathname = usePathname() ?? "";
  const activeKey =
    controlledActiveKey ??
    getActiveKeyFromPathname(pathname) ??
    defaultActiveKey;
  const resolvedPromoVariant =
    promoVariant ?? getPromoVariantFromPathname(pathname);

  const isCompactPromo = resolvedPromoVariant === "compact";
  const isDeliveryPromo = resolvedPromoVariant === "delivery";
  const isGiftPromo = resolvedPromoVariant === "gift";

  const promoImageSrc = isGiftPromo
    ? "/figma/919fc767553d394d57ca59f9e582111dde80801b.jpg"
    : isDeliveryPromo
      ? "/figma/d7c82b68cb3e48b5e9d402cea9b61da82cc88785.png"
      : isCompactPromo
        ? "/figma/Special Offer_ Gaming Headset Spotlight 1.png"
        : "/figma/Special Offer_ Gaming Headset Spotlight 1 (1).png";

  const promoImageAlt = isDeliveryPromo
    ? "Fast & Reliable Delivery on Gaming Accessories"
    : "Special Offer: Up to 50% Off on Gaming Accessories";

  return (
    <aside
      aria-label="Account navigation"
      className={`flex h-full w-full flex-col ${
        isGiftPromo ? "gap-[20px]" : "gap-[18px]"
      }`}
    >
      {/* Profile & Navigation Card */}
      <div className="rounded-[14px] border border-[#D9D9D9] bg-white px-[16px] pb-[32px] pt-[24px] shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
        {/* Profile Header */}
        <div className="flex items-start gap-[12px]">
          <div className="mt-[2px] h-[72px] w-[62px] shrink-0 overflow-hidden">
            <Image
              src={DASHBOARD_USER.avatarSrc}
              alt={DASHBOARD_USER.name}
              width={62}
              height={72}
              unoptimized
              className="h-full w-full object-contain"
            />
          </div>

          <div className="min-w-0 flex-1 pt-[14px]">
            <h2 className="truncate font-sans text-[16px] font-bold leading-[1.25] text-[#111111]">
              {DASHBOARD_USER.name}
            </h2>
            <p className="mt-[3px] truncate font-sans text-[12.5px] leading-[1.3] text-[#7A7A7A]">
              {DASHBOARD_USER.email}
            </p>

            {/* Verified pill + Edit pencil */}
            <div className="mt-[18px] flex items-center justify-between gap-2">
              {DASHBOARD_USER.isVerified ? (
                <span className="inline-flex items-center gap-[5px] whitespace-nowrap rounded-full bg-[#D7FAE3] px-[9px] py-[4px] font-sans text-[11px] font-medium leading-none text-[#15803D]">
                  <span className="inline-flex h-[13.5px] w-[13.5px] shrink-0 items-center justify-center rounded-full bg-[#16A34A] text-white">
                    <Check className="h-[9px] w-[9px]" strokeWidth={3.3} />
                  </span>
                  Verified Account
                </span>
              ) : (
                <span />
              )}

              <Link
                href="/account/profile-settings"
                aria-label="Edit profile"
                title="Edit profile"
                onClick={() => onSelect?.("profile-settings")}
                className="inline-flex h-[26px] w-[26px] shrink-0 cursor-pointer items-center justify-center rounded-md text-[#444444] transition-colors hover:bg-[#F4F4F4] hover:text-[#111111]"
              >
                <Pencil className="h-[16px] w-[16px]" strokeWidth={1.7} />
              </Link>
            </div>
          </div>
        </div>

        <hr className="my-[24px] border-[#EAEAEA]" />

        {/* Navigation Links */}
        <nav
          aria-label="Dashboard sections"
          className="flex flex-col gap-[10px]"
        >
          {DASHBOARD_NAV_ITEMS.map((item) => {
            const isActive = item.key === activeKey;
            const itemClassName = `flex h-[44px] w-full cursor-pointer items-center gap-[14px] rounded-[7px] px-[12px] text-left font-sans text-[15px] transition-colors ${
              isActive
                ? "bg-[#D20808] font-semibold text-white"
                : "font-semibold text-[#111111] hover:bg-[#F5F5F5]"
            }`;
            const content = (
              <>
                {item.useLucideHelp ? (
                  <MessageCircleQuestion
                    className={`h-[21px] w-[21px] shrink-0 ${
                      isActive ? "text-white" : "text-[#111111]"
                    }`}
                    strokeWidth={1.9}
                    aria-hidden="true"
                  />
                ) : (
                  <Image
                    src={item.iconSrc}
                    alt=""
                    width={item.iconWidth}
                    height={item.iconHeight}
                    unoptimized
                    aria-hidden="true"
                    className={`h-[21px] w-[21px] shrink-0 object-contain ${
                      isActive ? "brightness-0 invert" : "brightness-0"
                    }`}
                  />
                )}
                <span>{item.label}</span>
              </>
            );

            if (item.href) {
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  onClick={() => onSelect?.(item.key)}
                  aria-current={isActive ? "page" : undefined}
                  className={itemClassName}
                >
                  {content}
                </Link>
              );
            }

            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelect?.(item.key)}
                aria-current={isActive ? "page" : undefined}
                className={itemClassName}
              >
                {content}
              </button>
            );
          })}
        </nav>

        <hr className="my-[22px] border-[#EAEAEA]" />

        {/* Log Out */}
        <button
          type="button"
          className="flex h-[40px] w-full cursor-pointer items-center gap-[14px] rounded-[7px] px-[12px] font-sans text-[15px] font-semibold text-[#D20808] transition-colors hover:bg-[#FFF2F2]"
        >
          <Image
            src="/figma/Vector (7).svg"
            alt=""
            width={20}
            height={20}
            unoptimized
            aria-hidden="true"
            className="h-[20px] w-[20px] shrink-0 object-contain"
          />
          <span>Log Out</span>
        </button>
      </div>

      {/* Promo Banner */}
      <div
        className={`relative w-full overflow-hidden rounded-[14px] ${
          isGiftPromo
            ? "aspect-[297/188] bg-[#6B0000] lg:aspect-auto lg:min-h-[188px] lg:flex-1"
            : isDeliveryPromo
              ? "aspect-[4/3] bg-[#6B0000]"
              : isCompactPromo
                ? "aspect-[335/386] bg-[#0B0404] lg:aspect-auto lg:min-h-[300px] lg:flex-1"
                : "aspect-[335/677] bg-[#0B0404] lg:aspect-auto lg:min-h-[460px] lg:flex-1"
        }`}
      >
        <Suspense>
          <Image
            src={promoImageSrc}
            alt={promoImageAlt}
            fill
            sizes="(max-width: 1024px) 100vw, 298px"
            unoptimized
            className={
              isGiftPromo
                ? "scale-[1.08] object-cover object-center"
                : isDeliveryPromo || isCompactPromo
                  ? "object-cover object-center"
                  : "object-cover object-bottom"
            }
          />
        </Suspense>
      </div>
    </aside>
  );
}
