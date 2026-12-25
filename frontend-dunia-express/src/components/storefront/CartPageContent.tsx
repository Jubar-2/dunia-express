"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { TrustBadgesStrip } from "./ShopPaginationAndBadges";

interface CartItem {
  id: string;
  title: string;
  variant: string;
  unitLabel: string;
  price: number;
  originalPrice: number;
  discountLabel: string;
  quantity: number;
  selected: boolean;
  imageSrc: string;
  imageAlt: string;
  href: string;
}

const INITIAL_CART_ITEMS: CartItem[] = [
  {
    id: "airpods-2-pro-cart-1",
    title: "Air Pods 2 pro (3rd gen)",
    variant: "White",
    unitLabel: "1 Unit",
    price: 1200,
    originalPrice: 1500,
    discountLabel: "-20% Off",
    quantity: 1,
    selected: true,
    imageSrc: "/figma/7a5700ad1fd0169f532c111cf5510cf41ef58b36.png",
    imageAlt: "Air Pods 2 pro (3rd gen)",
    href: "/products/airpods-2-pro-3rd-gen",
  },
  {
    id: "airpods-2-pro-cart-2",
    title: "Air Pods 2 pro (3rd gen)",
    variant: "White",
    unitLabel: "1 Unit",
    price: 1200,
    originalPrice: 1500,
    discountLabel: "-20% Off",
    quantity: 1,
    selected: false,
    imageSrc: "/figma/7a5700ad1fd0169f532c111cf5510cf41ef58b36.png",
    imageAlt: "Air Pods 2 pro (3rd gen)",
    href: "/products/airpods-2-pro-3rd-gen",
  },
];

const DELIVERY_CHARGE = 120;

function TakaIcon({
  stroke = "#D20808",
  className = "h-[20px] w-[16px] shrink-0",
}: {
  stroke?: string;
  className?: string;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="28"
      height="35"
      viewBox="0 0 28 35"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M15.6042 22.6042C15.6042 22.991 15.7578 23.3619 16.0313 23.6354C16.3048 23.9089 16.6757 24.0625 17.0625 24.0625C17.4493 24.0625 17.8202 23.9089 18.0937 23.6354C18.3672 23.3619 18.5208 22.991 18.5208 22.6042C18.5208 22.2174 18.3672 21.8465 18.0937 21.573C17.8202 21.2995 17.4493 21.1459 17.0625 21.1459C16.6757 21.1459 16.3048 21.2995 16.0313 21.573C15.7578 21.8465 15.6042 22.2174 15.6042 22.6042Z"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        stroke={stroke}
      />
      <path
        d="M3.20833 10.2084C3.20833 9.43487 3.51562 8.693 4.0626 8.14602C4.60958 7.59904 5.35145 7.29175 6.125 7.29175C6.89855 7.29175 7.64041 7.59904 8.18739 8.14602C8.73437 8.693 9.04167 9.43487 9.04167 10.2084V23.3334C9.04167 24.4937 9.5026 25.6065 10.3231 26.427C11.1435 27.2475 12.2563 27.7084 13.4167 27.7084C14.577 27.7084 15.6898 27.2475 16.5103 26.427C17.3307 25.6065 17.7917 24.4937 17.7917 23.3334V22.6042M4.66667 16.0417H13.4167"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        stroke={stroke}
      />
    </svg>
  );
}

export function CartPageContent() {
  const router = useRouter();
  const [items, setItems] = useState<CartItem[]>(INITIAL_CART_ITEMS);

  const productAmount = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
  const deliveryCharge = items.length > 0 ? DELIVERY_CHARGE : 0;
  const totalAmount = productAmount + deliveryCharge;

  function toggleItem(id: string) {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, selected: !item.selected } : item,
      ),
    );
  }

  function updateQuantity(id: string, delta: number) {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, quantity: Math.max(1, item.quantity + delta) }
          : item,
      ),
    );
  }

  function removeItem(id: string) {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }

  function clearCart() {
    setItems([]);
  }

  function handleCheckout() {
    if (items.length === 0) return;
    router.push("/payment-success");
  }

  return (
    <div className="w-full bg-white antialiased">
      {/* Top Hero Banner (exact 1440x200 asset) */}
      <section
        aria-label="Add to Cart"
        className="w-full overflow-hidden bg-[#8b0000]"
      >
        <Image
          src="/figma/Dunia Express Add to Cart Banner 1.png"
          alt="Add to Cart — Your selected products are here"
          width={1440}
          height={200}
          priority
          unoptimized
          className="block h-auto w-full select-none object-cover"
        />
      </section>

      {/* Main Cart & Order Summary Grid */}
      <section
        aria-label="Shopping cart"
        className="box-border w-full px-[20px] pb-[28px] pt-[20px]"
      >
        <div className="grid grid-cols-1 gap-[20px] lg:grid-cols-[minmax(0,927fr)_minmax(320px,453fr)]">
          {/* Left Column: Your Cart Card + Promo Banner */}
          <div className="flex min-w-0 flex-col gap-[16px]">
            {/* Your Cart Card */}
            <div className="box-border flex flex-1 flex-col overflow-hidden rounded-[10px] border border-[#e5e5e5] bg-white">
              {/* Pink Card Header */}
              <div className="flex min-h-[56px] flex-wrap items-center justify-between gap-3 bg-[#ffd9dd] px-[18px] py-[10px] sm:px-[22px]">
                <div className="flex items-center gap-[10px]">
                  <Image
                    src="/figma/at-icons_shopping-cart.svg"
                    alt=""
                    width={30}
                    height={30}
                    unoptimized
                    aria-hidden="true"
                    className="h-[28px] w-[28px] shrink-0"
                  />
                  <h1 className="font-sans text-[19px] font-bold leading-none tracking-[-0.01em] text-black sm:text-[21px]">
                    Your Cart{" "}
                    <span className="ml-[4px] font-sans text-[15px] font-normal text-[#c80808] sm:text-[16px]">
                      ({items.length} {items.length === 1 ? "item" : "items"})
                    </span>
                  </h1>
                </div>

                <button
                  type="button"
                  onClick={clearCart}
                  disabled={items.length === 0}
                  className="inline-flex h-[34px] cursor-pointer items-center justify-center gap-[7px] rounded-full px-[16px] font-sans text-[14px] font-medium leading-none text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                  style={{
                    background:
                      "linear-gradient(180deg, #ef0505 0%, #c80404 100%)",
                  }}
                >
                  <Image
                    src="/figma/Vector (1).svg"
                    alt=""
                    width={15}
                    height={16}
                    unoptimized
                    aria-hidden="true"
                    className="h-[15px] w-[14px] shrink-0"
                  />
                  <span>Clear Cart</span>
                </button>
              </div>

              {/* Cart Items List */}
              {items.length > 0 ? (
                <ul className="m-0 list-none divide-y divide-[#ececec] p-0">
                  {items.map((item) => {
                    const lineTotal = item.price * item.quantity;
                    return (
                      <li
                        key={item.id}
                        className="flex flex-col gap-[16px] px-[18px] py-[22px] sm:px-[22px] xl:flex-row xl:items-center xl:justify-between xl:gap-[20px] min-[1400px]:py-[26px]"
                      >
                        {/* Left group: checkbox + thumbnail + details */}
                        <div className="flex min-w-0 items-center gap-[14px] sm:gap-[18px]">
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={item.selected}
                            aria-label={`Select ${item.title}`}
                            onClick={() => toggleItem(item.id)}
                            className={`flex h-[18px] w-[18px] shrink-0 cursor-pointer items-center justify-center rounded-[3px] border transition-colors ${
                              item.selected
                                ? "border-[#f3b5b9] bg-[#f8d7da] text-black"
                                : "border-[#dcdcdc] bg-white"
                            }`}
                          >
                            {item.selected && (
                              <svg
                                width="11"
                                height="9"
                                viewBox="0 0 11 9"
                                fill="none"
                                aria-hidden="true"
                              >
                                <path
                                  d="M1.5 4.5L4.2 7.2L9.5 1.8"
                                  stroke="#111111"
                                  strokeWidth="1.8"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                            )}
                          </button>

                          <Link
                            href={item.href}
                            aria-label={item.title}
                            className="flex h-[88px] w-[88px] shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-[#ededed] bg-white p-[6px] sm:h-[96px] sm:w-[96px]"
                          >
                            <Image
                              src={item.imageSrc}
                              alt={item.imageAlt}
                              width={120}
                              height={120}
                              className="h-full w-full object-contain"
                            />
                          </Link>

                          <div className="min-w-0">
                            <Link
                              href={item.href}
                              className="block truncate font-sans text-[16px] font-bold leading-[1.3] tracking-[-0.01em] text-black transition-colors hover:text-[#d20808] sm:text-[17px]"
                            >
                              {item.title}
                            </Link>
                            <p className="mt-[4px] font-sans text-[13.5px] font-normal leading-[1.3] text-[#767676]">
                              <span>{item.variant}</span>
                              <span className="ml-[12px]">{item.unitLabel}</span>
                            </p>

                            <div className="mt-[10px] flex flex-wrap items-center gap-[10px]">
                              <span className="inline-flex items-center font-sans text-[15.5px] font-bold leading-none text-[#d20808] tabular-nums">
                                <TakaIcon
                                  stroke="#D20808"
                                  className="mr-[1px] h-[19px] w-[15px] shrink-0"
                                />
                                {item.price.toFixed(2)}
                              </span>

                              <span className="relative inline-flex items-center font-sans text-[13px] font-medium leading-none text-[#bebebe] tabular-nums">
                                <TakaIcon
                                  stroke="#BEBEBE"
                                  className="h-[15px] w-[12px] shrink-0"
                                />
                                <span>{item.originalPrice.toFixed(2)}</span>
                                <span
                                  aria-hidden="true"
                                  className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-[#bebebe]"
                                />
                              </span>

                              <span className="inline-flex items-center rounded-[3px] bg-[#be0404] px-[6px] py-[3px] font-sans text-[11px] font-semibold leading-none text-white">
                                {item.discountLabel}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Right group: quantity stepper + subtotal + remove */}
                        <div className="flex shrink-0 items-center justify-between gap-[16px] pl-[32px] sm:gap-[24px] sm:pl-[36px] xl:justify-end xl:gap-[20px] xl:pl-0 min-[1400px]:gap-[32px]">
                          {/* Quantity stepper (+ left, - right matching reference) */}
                          <div className="inline-flex h-[38px] items-center overflow-hidden rounded-[8px] border border-[#d6d6d6] bg-white">
                            <button
                              type="button"
                              aria-label={`Increase quantity for ${item.title}`}
                              onClick={() => updateQuantity(item.id, 1)}
                              className="inline-flex h-full w-[38px] cursor-pointer items-center justify-center text-[19px] font-medium leading-none text-black transition-colors hover:bg-neutral-50"
                            >
                              +
                            </button>
                            <span
                              aria-live="polite"
                              className="inline-flex h-full min-w-[44px] items-center justify-center border-x border-[#e5e5e5] px-2 font-sans text-[18px] font-medium leading-none text-black tabular-nums"
                            >
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label={`Decrease quantity for ${item.title}`}
                              onClick={() => updateQuantity(item.id, -1)}
                              disabled={item.quantity <= 1}
                              className="inline-flex h-full w-[38px] cursor-pointer items-center justify-center text-[19px] font-medium leading-none text-[#777777] transition-colors hover:bg-neutral-50 hover:text-black disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              −
                            </button>
                          </div>

                          <div className="flex items-center gap-[16px] sm:gap-[22px]">
                            <span className="inline-flex min-w-[104px] items-center justify-end font-sans text-[20px] font-bold leading-none text-[#d20808] tabular-nums sm:text-[21px]">
                              <TakaIcon
                                stroke="#D20808"
                                className="mr-[2px] h-[24px] w-[19px] shrink-0"
                              />
                              {lineTotal.toFixed(2)}
                            </span>

                            <button
                              type="button"
                              aria-label={`Remove ${item.title}`}
                              onClick={() => removeItem(item.id)}
                              className="inline-flex h-[32px] w-[32px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#f3f3f3] text-[#c21a1a] transition-colors hover:bg-[#ffe3e3]"
                            >
                              <svg
                                width="12"
                                height="12"
                                viewBox="0 0 12 12"
                                fill="none"
                                aria-hidden="true"
                              >
                                <path
                                  d="M2 2L10 10M10 2L2 10"
                                  stroke="currentColor"
                                  strokeWidth="1.9"
                                  strokeLinecap="round"
                                />
                              </svg>
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="flex min-h-[220px] flex-col items-center justify-center px-[24px] py-[40px] text-center">
                  <p className="font-sans text-[18px] font-semibold text-black">
                    Your cart is empty
                  </p>
                  <p className="mt-[6px] font-sans text-[14px] text-[#666666]">
                    Add products from the shop to see them here.
                  </p>
                </div>
              )}

              {/* Bottom Continue Shopping Action */}
              <div className="mt-auto px-[18px] pb-[24px] pt-[12px] sm:px-[22px]">
                <Link
                  href="/shop"
                  className="inline-flex h-[42px] items-center justify-center gap-[8px] rounded-full border border-[#c80808] bg-white px-[20px] font-sans text-[15.5px] font-medium leading-none text-[#c80808] transition-colors hover:bg-[#fff2f2]"
                >
                  <svg
                    width="18"
                    height="14"
                    viewBox="0 0 18 14"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M16.5 7H1.5M1.5 7L7 1.5M1.5 7L7 12.5"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span>Continue Shopping</span>
                </Link>
              </div>
            </div>

            {/* Bottom-left Promo Banner (exact 927x143 asset) */}
            <Link
              href="/shop"
              className="block w-full overflow-hidden rounded-[10px] bg-[#6f0000]"
            >
              <Image
                src="/figma/Gemini_Generated_Image_fwbxblfwbxblfwbx 1.png"
                alt="Shop Smarter. Live Better. Get the best deals on Duniya Express"
                width={927}
                height={143}
                unoptimized
                className="block h-auto w-full select-none object-cover"
              />
            </Link>
          </div>

          {/* Right Column: Order Summary Card */}
          <aside
            aria-label="Order Summary"
            className="box-border flex h-full min-w-0 flex-col overflow-hidden rounded-[10px] border border-[#e5e5e5] bg-white"
          >
            {/* Header */}
            <div className="flex min-h-[68px] items-center justify-center gap-[10px] border-b border-[#ececec] px-[20px] py-[16px]">
              <Image
                src="/figma/coolicons_clipboard-list.svg"
                alt=""
                width={34}
                height={34}
                unoptimized
                aria-hidden="true"
                className="h-[34px] w-[34px] shrink-0"
              />
              <h2 className="whitespace-nowrap font-sans text-[22px] font-bold leading-none tracking-[-0.01em] text-black xl:text-[23px]">
                Order Summary
              </h2>
            </div>

            {/* Summary Items */}
            {items.length > 0 ? (
              <ul className="m-0 list-none divide-y divide-[#ececec] p-0">
                {items.map((item) => (
                  <li
                    key={`summary-${item.id}`}
                    className="flex items-center gap-[16px] px-[20px] py-[22px]"
                  >
                    <div className="flex h-[74px] w-[74px] shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-[#ededed] bg-white p-[5px]">
                      <Image
                        src={item.imageSrc}
                        alt={item.imageAlt}
                        width={96}
                        height={96}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-sans text-[16px] font-bold leading-[1.3] tracking-[-0.01em] text-black">
                        {item.title}
                      </p>
                      <p className="mt-[4px] font-sans text-[13px] font-normal leading-[1.3] text-[#767676]">
                        <span>{item.variant}</span>
                        <span className="ml-[10px]">
                          {item.quantity} {item.quantity === 1 ? "Unit" : "Units"}
                        </span>
                      </p>
                      <p className="mt-[7px] inline-flex items-center font-sans text-[15px] font-bold leading-none text-[#d20808] tabular-nums">
                        <TakaIcon
                          stroke="#D20808"
                          className="mr-[1px] h-[18px] w-[14px] shrink-0"
                        />
                        {(item.price * item.quantity).toFixed(2)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-[20px] py-[32px] text-center font-sans text-[14px] text-[#666666]">
                No items selected.
              </p>
            )}

            {/* Totals Breakdown */}
            <div className="mt-auto pt-[28px]">
              <div className="flex items-center justify-between px-[20px] pb-[12px] font-sans text-[15px]">
                <span className="font-normal text-[#777777]">Product Amount</span>
                <span className="inline-flex items-center font-semibold text-black tabular-nums">
                  <TakaIcon
                    stroke="#000000"
                    className="mr-[1px] h-[17px] w-[14px] shrink-0"
                  />
                  {productAmount.toFixed(2)}
                </span>
              </div>

              <div className="flex items-center justify-between px-[20px] pb-[14px] font-sans text-[15px]">
                <span className="font-normal text-[#777777]">Delivery Charge</span>
                <span className="inline-flex items-center font-semibold text-black tabular-nums">
                  <TakaIcon
                    stroke="#000000"
                    className="mr-[1px] h-[17px] w-[14px] shrink-0"
                  />
                  {deliveryCharge.toFixed(2)}
                </span>
              </div>

              <div className="flex items-center justify-between bg-[#ffefef] px-[20px] py-[14px] font-sans text-[16px]">
                <span className="font-bold text-black">Total Amount</span>
                <span className="inline-flex items-center font-bold text-[#d20808] tabular-nums">
                  <TakaIcon
                    stroke="#D20808"
                    className="mr-[1px] h-[19px] w-[15px] shrink-0"
                  />
                  {totalAmount.toFixed(2)}
                </span>
              </div>

              {/* Proceed to Checkout Button */}
              <div className="flex flex-col items-center px-[20px] pb-[24px] pt-[30px]">
                <button
                  type="button"
                  onClick={handleCheckout}
                  disabled={items.length === 0}
                  className="inline-flex h-[44px] w-full max-w-[308px] cursor-pointer items-center justify-center gap-[10px] rounded-full px-[20px] font-sans text-[17.5px] font-semibold leading-none text-white transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
                  style={{
                    background:
                      "linear-gradient(90deg, #c60202 0%, #f00606 50%, #c60202 100%)",
                  }}
                >
                  <Image
                    src="/figma/at-icons_lock.svg"
                    alt=""
                    width={20}
                    height={20}
                    unoptimized
                    aria-hidden="true"
                    className="h-[19px] w-[19px] shrink-0"
                  />
                  <span>Proceed to Checkout</span>
                </button>
              </div>
            </div>
          </aside>
        </div>

        {/* Reusable Trust Badges Strip */}
        <TrustBadgesStrip className="mt-[20px]" />
      </section>
    </div>
  );
}
