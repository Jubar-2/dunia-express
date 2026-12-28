"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";

const SHOP_ITEMS = [
  { label: "All Products", href: "/products" },
  { label: "Electronics", href: "/shop?category=electronics" },
  { label: "Accessories", href: "/shop?category=accessories" },
];

const SERVICE_ITEMS = [
  { label: "Mobile Recharge", href: "/services/mobile-recharge" },
  { label: "Express Delivery", href: "/services/delivery" },
  { label: "Customer Support", href: "/services/support" },
];

const ACCOUNT_ITEMS = [
  { label: "Sign In", href: "/login" },
  { label: "Admin Dashboard", href: "/admin" },
];

const HEADER_SELECT_TRIGGER_CLASS =
  "relative inline-flex cursor-pointer items-center justify-start gap-0 rounded-none border-0 bg-transparent p-0 font-sans text-[16px] font-medium leading-none tracking-[0em] text-black shadow-none transition-colors hover:text-[#fc0e0e] focus-visible:border-0 focus-visible:ring-0 data-placeholder:text-black data-[size=default]:h-auto [&_svg]:hidden";

const HEADER_SELECT_CONTENT_CLASS =
  "min-w-[168px] rounded-md border border-[#e5e5e5] bg-white py-1.5 text-black shadow-lg ring-0";

const HEADER_SELECT_ITEM_CLASS =
  "cursor-pointer rounded-none px-4 py-2 pr-8 text-[13px] font-normal text-black focus:bg-neutral-50 focus:text-[#fc0e0e]";

export function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState("");

  const isHomeActive = pathname === "/";
  const isShopActive = pathname === "/shop" || pathname.startsWith("/shop/");
  const isServicesActive =
    pathname === "/services" || pathname.startsWith("/services/");
  const isAboutActive = pathname === "/about";
  const isContactActive = pathname === "/contact";

  function handleNavigate(value: unknown) {
    if (typeof value === "string" && value.length > 0) {
      router.push(value);
    }
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    router.push(`/shop?q=${encodeURIComponent(trimmed)}`);
  }

  return (
    <header
      className="relative z-20 box-border flex h-[75px] w-full items-center justify-between gap-2.5 bg-white px-[20px] text-black antialiased sm:gap-4 lg:gap-4 xl:gap-[32px]"
      style={{
        boxShadow: "0px 4px 13px 0px rgba(0, 0, 0, 0.24)",
        transform: "translateZ(0)",
      }}
    >
      {/* Logo */}
      <Link
        href="/"
        aria-label="DuniaExpress Home"
        className="inline-flex shrink-0 items-center"
      >
        <Image
          src="/figma/f4ced16cd6e70326e845976426c51fb6c8f5d6e1.png"
          alt="DuniaExpress"
          width={239}
          height={47}
          priority
          unoptimized
          className="h-auto w-[124px] object-contain sm:w-[172px] lg:w-[176px] xl:h-11.75 xl:w-59.75"
        />
      </Link>

      {/* Primary Navigation */}
      <nav
        aria-label="Primary"
        className="hidden shrink-0 items-center lg:flex lg:gap-4 xl:gap-10"
      >
        {/* Home */}
        <Link
          href="/"
          className={`relative inline-flex shrink-0 items-center font-sans text-[16px] font-medium leading-none tracking-[0em] transition-colors hover:text-[#fc0e0e] ${isHomeActive ? "text-[#fc0e0e]" : "text-black"}`}
        >
          <span>Home</span>
          {isHomeActive && (
            <span
              aria-hidden="true"
              className="absolute left-0 top-5.5 h-px w-full bg-[#fc0e0e]"
              style={{
                boxShadow:
                  "0 -0.5px 0 0 rgba(252,14,14,0.45), 0 0.5px 0 0 rgba(252,14,14,0.25)",
              }}
            />
          )}
        </Link>

        {/* Shop dropdown */}
        <div className="relative flex shrink-0 items-center">
          <Select value={null} onValueChange={handleNavigate}>
            <SelectTrigger
              aria-label="Shop menu"
              className={`${HEADER_SELECT_TRIGGER_CLASS} ${isShopActive ? "text-[#fc0e0e] data-placeholder:text-[#fc0e0e]" : ""}`}
            >
              <span className="leading-none">Shop</span>
              <Image
                src="/figma/duniya-vector-11.svg"
                alt=""
                width={17}
                height={15}
                unoptimized
                aria-hidden="true"
                className="pointer-events-none ml-px h-3.75 w-4.25 shrink-0 translate-y-[1.5px]"
                style={
                  isShopActive
                    ? {
                        filter:
                          "invert(17%) sepia(98%) saturate(5850%) hue-rotate(355deg) brightness(99%) contrast(104%)",
                      }
                    : undefined
                }
              />
            </SelectTrigger>
            <SelectContent
              align="start"
              alignItemWithTrigger={false}
              sideOffset={12}
              className={HEADER_SELECT_CONTENT_CLASS}
            >
              {SHOP_ITEMS.map((item) => (
                <SelectItem
                  key={item.href}
                  value={item.href}
                  className={HEADER_SELECT_ITEM_CLASS}
                >
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {isShopActive && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-[22px] h-[1px] w-full bg-[#fc0e0e]"
              style={{
                boxShadow:
                  "0 -0.5px 0 0 rgba(252,14,14,0.45), 0 0.5px 0 0 rgba(252,14,14,0.25)",
              }}
            />
          )}
        </div>

        {/* Services dropdown */}
        <div className="relative flex shrink-0 items-center">
          <Select value={null} onValueChange={handleNavigate}>
            <SelectTrigger
              aria-label="Services menu"
              className={`${HEADER_SELECT_TRIGGER_CLASS} ${isServicesActive ? "text-[#fc0e0e] data-placeholder:text-[#fc0e0e]" : ""}`}
            >
              <span className="leading-none">Services</span>
              <Image
                src="/figma/duniya-vector-11.svg"
                alt=""
                width={17}
                height={15}
                unoptimized
                aria-hidden="true"
                className="pointer-events-none ml-px h-3.75 w-4.25 shrink-0 translate-y-[1.5px]"
                style={
                  isServicesActive
                    ? {
                        filter:
                          "invert(17%) sepia(98%) saturate(5850%) hue-rotate(355deg) brightness(99%) contrast(104%)",
                      }
                    : undefined
                }
              />
            </SelectTrigger>
            <SelectContent
              align="start"
              alignItemWithTrigger={false}
              sideOffset={12}
              className="min-w-45 rounded-md border border-[#e5e5e5] bg-white py-1.5 text-black shadow-lg ring-0"
            >
              {SERVICE_ITEMS.map((item) => (
                <SelectItem
                  key={item.href}
                  value={item.href}
                  className={HEADER_SELECT_ITEM_CLASS}
                >
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {isServicesActive && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-5.5 h-px w-full bg-[#fc0e0e]"
              style={{
                boxShadow:
                  "0 -0.5px 0 0 rgba(252,14,14,0.45), 0 0.5px 0 0 rgba(252,14,14,0.25)",
              }}
            />
          )}
        </div>

        {/* About */}
        <Link
          href="/about"
          className={`relative shrink-0 font-sans text-[16px] font-medium leading-none tracking-normal hover:text-[#fc0e0e] ${isAboutActive ? "text-[#fc0e0e]" : "text-black"}`}
        >
          About
          {isAboutActive && (
            <span
              aria-hidden="true"
              className="absolute left-0 top-[22px] h-[1px] w-full bg-[#fc0e0e]"
              style={{
                boxShadow:
                  "0 -0.5px 0 0 rgba(252,14,14,0.45), 0 0.5px 0 0 rgba(252,14,14,0.25)",
              }}
            />
          )}
        </Link>

        {/* Contact */}
        <Link
          href="/contact"
          className={`relative shrink-0 font-sans text-[16px] font-medium leading-none tracking-normal hover:text-[#fc0e0e] ${isContactActive ? "text-[#fc0e0e]" : "text-black"}`}
        >
          Contact
          {isContactActive && (
            <span
              aria-hidden="true"
              className="absolute left-0 top-[22px] h-[1px] w-full bg-[#fc0e0e]"
              style={{
                boxShadow:
                  "0 -0.5px 0 0 rgba(252,14,14,0.45), 0 0.5px 0 0 rgba(252,14,14,0.25)",
              }}
            />
          )}
        </Link>
      </nav>

      {/* Responsive Search Bar */}
      <form
        role="search"
        onSubmit={handleSearch}
        className="relative box-border flex h-10 w-full max-w-87.5 min-w-0 flex-1 items-center overflow-hidden rounded-full bg-white"
        style={{
          boxShadow: "0px 0px 6px 0px rgba(0, 0, 0, 0.14)",
        }}
      >
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search Product..."
          aria-label="Search Product"
          className="h-full min-w-0 flex-1 rounded-l-full border border-r-0 border-[#cecece] bg-white pl-3 pr-2 text-[13.5px] font-normal leading-none text-black placeholder:text-[#707070] focus:outline-none sm:pl-[18px] [&::-webkit-search-cancel-button]:hidden"
        />
        <button
          type="submit"
          aria-label="Search"
          className="flex h-full w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-r-full bg-[#fc0e0e] pb-[1.5px] pr-[2px] transition-opacity hover:opacity-95"
        >
          <Image
            src="/figma/duniya-vector-05.svg"
            alt=""
            width={18}
            height={18}
            unoptimized
            aria-hidden="true"
            className="h-[15.5px] w-[15.5px] sm:h-[17.5px] sm:w-[17.5px]"
          />
        </button>
      </form>

      {/* Right Actions: Cart, Notifications, Account */}
      <div className="flex shrink-0 items-center gap-3.5 sm:gap-5 xl:gap-[32px]">
        {/* Cart */}
        <Link
          href="/cart"
          aria-label="Shopping cart, 12 items"
          className="relative inline-flex h-[24px] w-[24px] shrink-0 items-center justify-center"
        >
          <Image
            src="/figma/duniya-vector-16.svg"
            alt=""
            width={24}
            height={24}
            unoptimized
            aria-hidden="true"
            className="h-[24px] w-[24px]"
          />
          <span className="absolute -right-[8px] -top-[6px] flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-[#b00909] px-[3px] text-[9.5px] font-semibold leading-none tracking-[-0.02em] text-white tabular-nums">
            12
          </span>
        </Link>

        {/* Notifications */}
        <button
          type="button"
          aria-label="Notifications, 12 unread"
          className="relative inline-flex h-[24px] w-[22px] shrink-0 cursor-pointer items-center justify-center"
        >
          <Image
            src="/figma/duniya-vector-02.svg"
            alt=""
            width={22}
            height={24}
            unoptimized
            aria-hidden="true"
            className="h-[24px] w-[22px]"
          />
          <span className="absolute -right-[7px] -top-[5px] flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-[#b00909] px-[3px] text-[9.5px] font-semibold leading-none tracking-[-0.02em] text-white tabular-nums">
            12
          </span>
        </button>

        {/* Account dropdown */}
        <div className="relative flex shrink-0 items-center">
          <Select value={null} onValueChange={handleNavigate}>
            <SelectTrigger
              aria-label="Account menu"
              className={HEADER_SELECT_TRIGGER_CLASS}
            >
              <Image
                src="/figma/duniya-vector-06.svg"
                alt=""
                width={24}
                height={24}
                unoptimized
                aria-hidden="true"
                className="h-[24px] w-[24px] shrink-0"
              />
              <span className="hidden font-sans text-[16px] font-medium leading-none tracking-[0em] sm:ml-[10px] sm:inline">
                Account
              </span>
              <Image
                src="/figma/duniya-vector-11.svg"
                alt=""
                width={17}
                height={15}
                unoptimized
                aria-hidden="true"
                className="hidden h-[15px] w-[17px] shrink-0 sm:ml-[4px] sm:block sm:translate-y-[1px]"
              />
            </SelectTrigger>
            <SelectContent
              align="end"
              alignItemWithTrigger={false}
              sideOffset={12}
              className={HEADER_SELECT_CONTENT_CLASS}
            >
              {ACCOUNT_ITEMS.map((item) => (
                <SelectItem
                  key={item.href}
                  value={item.href}
                  className={HEADER_SELECT_ITEM_CLASS}
                >
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </header>
  );
}
