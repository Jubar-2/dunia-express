import Image from "next/image";
import Link from "next/link";
import { TrustBadgesStrip } from "./ShopPaginationAndBadges";

function TakaIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="20"
      viewBox="0 0 28 35"
      fill="none"
      aria-hidden="true"
      className="h-[18px] w-[14px] shrink-0"
    >
      <path
        d="M15.6042 22.6042C15.6042 22.991 15.7578 23.3619 16.0313 23.6354C16.3048 23.9089 16.6757 24.0625 17.0625 24.0625C17.4493 24.0625 17.8202 23.9089 18.0937 23.6354C18.3672 23.3619 18.5208 22.991 18.5208 22.6042C18.5208 22.2174 18.3672 21.8465 18.0937 21.573C17.8202 21.2995 17.4493 21.1459 17.0625 21.1459C16.6757 21.1459 16.3048 21.2995 16.0313 21.573C15.7578 21.8465 15.6042 22.2174 15.6042 22.6042Z"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
        stroke="#D20808"
      />
      <path
        d="M3.20833 10.2084C3.20833 9.43487 3.51562 8.693 4.0626 8.14602C4.60958 7.59904 5.35145 7.29175 6.125 7.29175C6.89855 7.29175 7.64041 7.59904 8.18739 8.14602C8.73437 8.693 9.04167 9.43487 9.04167 10.2084V23.3334C9.04167 24.4937 9.5026 25.6065 10.3231 26.427C11.1435 27.2475 12.2563 27.7084 13.4167 27.7084C14.577 27.7084 15.6898 27.2475 16.5103 26.427C17.3307 25.6065 17.7917 24.4937 17.7917 23.3334V22.6042M4.66667 16.0417H13.4167"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
        stroke="#D20808"
      />
    </svg>
  );
}

function ScallopedSuccessBadge() {
  return (
    <div className="relative mx-auto flex h-[156px] w-[300px] items-center justify-center">
      {/* Lightweight celebratory confetti burst */}
      <svg
        viewBox="0 0 300 156"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <path d="M58 26l6-3 2 7-6 2z" fill="#f59e0b" />
        <path d="M84 44l4-7 4 3-4 6z" fill="#ef4444" />
        <path d="M98 18l7 2-1 5-7-2z" fill="#10b981" />
        <path d="M72 78l7 4-3 5-7-4z" fill="#eab308" />
        <path d="M86 108l6-4 3 5-6 4z" fill="#ec4899" />
        <path d="M68 128l5 2-2 6-5-2z" fill="#6366f1" />
        <path d="M116 140l6-3 2 5-6 3z" fill="#ef4444" />
        <path d="M210 20l6 4-3 5-6-4z" fill="#ef4444" />
        <path d="M236 38l4-6 5 3-4 6z" fill="#f59e0b" />
        <path d="M222 68l7-2 2 5-7 2z" fill="#10b981" />
        <path d="M242 94l6 3-3 6-6-3z" fill="#ec4899" />
        <path d="M214 116l7-3 2 5-7 3z" fill="#6366f1" />
        <path d="M196 138l5 3-3 5-5-3z" fill="#f59e0b" />
        <circle cx="94" cy="64" r="2.5" fill="#3b82f6" />
        <circle cx="76" cy="96" r="2" fill="#f43f5e" />
        <circle cx="104" cy="122" r="2.5" fill="#f59e0b" />
        <circle cx="112" cy="34" r="2" fill="#a855f7" />
        <circle cx="192" cy="24" r="2.5" fill="#f59e0b" />
        <circle cx="206" cy="52" r="2" fill="#ef4444" />
        <circle cx="232" cy="80" r="2.5" fill="#3b82f6" />
        <circle cx="204" cy="98" r="2" fill="#10b981" />
        <circle cx="228" cy="128" r="2" fill="#eab308" />
        <circle cx="180" cy="144" r="2" fill="#ec4899" />
        <path d="M88 30c4 5 0 9-4 13" stroke="#f59e0b" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M218 46c-4 5 0 9 4 13" stroke="#ef4444" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M92 92c3-5 8-3 11 0" stroke="#10b981" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M204 82c3-4 8-2 10 2" stroke="#f59e0b" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M126 14c2 4 0 7-3 10" stroke="#ec4899" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M174 16c-3 4-1 7 2 10" stroke="#3b82f6" strokeWidth="1.6" strokeLinecap="round" />
      </svg>

      {/* Symmetric 10-lobe scalloped green seal */}
      <div className="relative z-10 flex h-[112px] w-[112px] items-center justify-center">
        <svg
          viewBox="0 0 120 120"
          fill="none"
          aria-hidden="true"
          className="h-full w-full drop-shadow-[0_4px_12px_rgba(15,177,32,0.22)]"
        >
          <path
            d="M60 8C67.5 8 72.1 13.7 78.6 15.8C85.1 17.9 91.6 15.1 97.6 19.5C103.6 23.9 102.9 31.1 106.9 36.6C110.9 42.1 116 45.7 116 53C116 60.3 110.9 63.9 106.9 69.4C102.9 74.9 103.6 82.1 97.6 86.5C91.6 90.9 85.1 88.1 78.6 90.2C72.1 92.3 67.5 98 60 98C52.5 98 47.9 92.3 41.4 90.2C34.9 88.1 28.4 90.9 22.4 86.5C16.4 82.1 17.1 74.9 13.1 69.4C9.1 63.9 4 60.3 4 53C4 45.7 9.1 42.1 13.1 36.6C17.1 31.1 16.4 23.9 22.4 19.5C28.4 15.1 34.9 17.9 41.4 15.8C47.9 13.7 52.5 8 60 8Z"
            fill="#0FB120"
            transform="translate(0 7)"
          />
        </svg>
        <Image
          src="/figma/Vector (4).svg"
          alt=""
          width={40}
          height={34}
          unoptimized
          aria-hidden="true"
          className="absolute h-[32px] w-[38px]"
        />
      </div>
    </div>
  );
}

export function PaymentSuccessView() {
  return (
    <div className="w-full bg-white antialiased">
    <section
      aria-label="Payment Successful"
      className="relative w-full overflow-x-clip bg-white px-[20px] pb-[44px] pt-[28px] sm:pt-[40px]"
    >
      {/* Left Decorative Ellipses + Hand Holding Shopping Bags */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 hidden h-full w-[320px] lg:block"
      >
        <Image
          src="/figma/Ellipse 28.svg"
          alt=""
          width={155}
          height={158}
          unoptimized
          className="absolute left-[18px] top-[18px] h-[146px] w-[144px]"
        />
        <Image
          src="/figma/Ellipse 30.svg"
          alt=""
          width={115}
          height={117}
          unoptimized
          className="absolute left-[172px] top-[62px] h-[106px] w-[104px]"
        />
        <Image
          src="/figma/Ellipse 29.svg"
          alt=""
          width={155}
          height={158}
          unoptimized
          className="absolute left-[14px] top-[200px] h-[140px] w-[138px]"
        />
        <Image
          src="/figma/vecteezy_hand-holding-shopping-bags_702530 1.svg"
          alt=""
          width={356}
          height={369}
          unoptimized
          className="absolute left-0 top-[150px] h-auto w-[170px] xl:w-[225px] min-[1400px]:w-[255px]"
        />
      </div>

      {/* Right Decorative Ellipses + Gift Boxes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-0 hidden h-full w-[320px] lg:block"
      >
        <Image
          src="/figma/Ellipse 28 (1).svg"
          alt=""
          width={155}
          height={158}
          unoptimized
          className="absolute right-[136px] top-[34px] h-[138px] w-[136px]"
        />
        <Image
          src="/figma/Ellipse 29.svg"
          alt=""
          width={155}
          height={158}
          unoptimized
          className="absolute right-[10px] top-[68px] h-[148px] w-[146px]"
        />
        <Image
          src="/figma/Ellipse 30.svg"
          alt=""
          width={115}
          height={117}
          unoptimized
          className="absolute right-[162px] top-[200px] h-[106px] w-[104px]"
        />
        <Image
          src="/figma/payment-gifts.png"
          alt=""
          width={276}
          height={339}
          unoptimized
          className="absolute right-[10px] top-[136px] h-auto w-[180px] select-none object-contain xl:right-[20px] xl:w-[235px] min-[1400px]:right-[32px] min-[1400px]:w-[264px]"
        />
      </div>

      {/* Centered Confirmation Card */}
      <div
        className="relative z-10 mx-auto w-full max-w-[680px] rounded-[12px] border border-[#ededed] bg-white px-[20px] pb-[44px] pt-[24px] text-center sm:px-[32px] sm:pb-[52px] sm:pt-[32px] xl:max-w-[740px] min-[1400px]:max-w-[780px]"
        style={{ boxShadow: "0px 4px 20px rgba(0, 0, 0, 0.04)" }}
      >
        <ScallopedSuccessBadge />

        <h1 className="mt-[8px] font-sans text-[32px] font-bold leading-[1.15] tracking-[-0.02em] text-black sm:text-[42px]">
          Payment <span className="text-[#0FB120]">Successful !</span>
        </h1>

        <p className="mx-auto mt-[14px] max-w-[460px] font-sans text-[15px] font-normal leading-[1.55] text-[#222222] sm:text-[17.5px]">
          Your payment has been completed successfully.
          <br />
          Thank you for shopping with{" "}
          <span className="font-semibold text-[#e01313]">DuniaExpress!</span>
        </p>

        {/* Blush Summary Details Strip */}
        <div className="mt-[34px] grid grid-cols-1 gap-y-[18px] rounded-[8px] bg-[#ffe7e5] px-[10px] py-[22px] sm:grid-cols-4 sm:gap-y-0 sm:px-[8px]">
          {/* Order Number */}
          <div className="flex flex-col items-center justify-center px-[8px]">
            <Image
              src="/figma/heroicons_shopping-bag-solid.svg"
              alt=""
              width={30}
              height={30}
              unoptimized
              aria-hidden="true"
              className="h-[30px] w-[30px]"
            />
            <span className="mt-[10px] font-sans text-[12.5px] font-normal leading-none text-[#555555]">
              Order Number
            </span>
            <span className="mt-[7px] font-sans text-[14px] font-bold leading-none text-black tabular-nums">
              #DE20261025001
            </span>
          </div>

          {/* Payment Date */}
          <div className="flex flex-col items-center justify-center border-[#e63b3b]/60 px-[8px] sm:border-l">
            <Image
              src="/figma/bx_calendar.svg"
              alt=""
              width={30}
              height={30}
              unoptimized
              aria-hidden="true"
              className="h-[30px] w-[30px]"
            />
            <span className="mt-[10px] font-sans text-[12.5px] font-normal leading-none text-[#555555]">
              Payment Date
            </span>
            <span className="mt-[7px] font-sans text-[14px] font-bold leading-none text-black tabular-nums">
              29 Nov 2026
            </span>
          </div>

          {/* Paid Amount */}
          <div className="flex flex-col items-center justify-center border-[#e63b3b]/60 px-[8px] sm:border-l">
            <Image
              src="/figma/ci_credit-card-01.svg"
              alt=""
              width={30}
              height={30}
              unoptimized
              aria-hidden="true"
              className="h-[30px] w-[30px]"
            />
            <span className="mt-[10px] font-sans text-[12.5px] font-normal leading-none text-[#555555]">
              Paid Amount
            </span>
            <span className="mt-[7px] inline-flex items-center font-sans text-[14px] font-bold leading-none text-[#d20808] tabular-nums">
              <TakaIcon />
              2400.00
            </span>
          </div>

          {/* Payment Status */}
          <div className="flex flex-col items-center justify-center border-[#e63b3b]/60 px-[8px] sm:border-l">
            <span
              aria-hidden="true"
              className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-full bg-[#0FB120]"
            >
              <Image
                src="/figma/Vector (4).svg"
                alt=""
                width={15}
                height={13}
                unoptimized
                className="h-[13px] w-[15px]"
              />
            </span>
            <span className="mt-[10px] font-sans text-[12.5px] font-normal leading-none text-[#555555]">
              Payment Status
            </span>
            <span className="mt-[7px] font-sans text-[14px] font-bold leading-none text-[#0FB120]">
              Completed
            </span>
          </div>
        </div>

        {/* Action CTAs */}
        <div className="mt-[34px] flex flex-col items-center">
          <Link
            href="/"
            className="inline-flex h-[48px] min-w-[216px] items-center justify-center gap-[10px] rounded-[6px] bg-[#cf0908] px-[28px] font-sans text-[19px] font-bold leading-none text-white transition-opacity hover:opacity-95"
          >
            <Image
              src="/figma/ant-design_home-filled.svg"
              alt=""
              width={22}
              height={22}
              unoptimized
              aria-hidden="true"
              className="h-[22px] w-[22px] shrink-0"
            />
            <span>Go to Home</span>
          </Link>

          <p className="mt-[16px] font-sans text-[16.5px] font-normal leading-none text-black">
            or{" "}
            <Link
              href="/cart"
              className="inline-flex items-center gap-[4px] font-medium text-[#d20808] transition-opacity hover:opacity-80"
            >
              <span>Track Your Order</span>
              <svg
                width="8"
                height="13"
                viewBox="0 0 8 13"
                fill="none"
                aria-hidden="true"
                className="translate-y-[0.5px]"
              >
                <path
                  d="M1.5 1.5L6.5 6.5L1.5 11.5"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>
          </p>
        </div>
      </div>
    </section>

    {/* Full-width Promo Banner + Reusable Trust Badges Strip */}
    <section
      aria-label="Shop deals and service guarantees"
      className="box-border flex w-full flex-col gap-[20px] bg-white px-[20px] pb-[36px]"
    >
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

      <TrustBadgesStrip className="mt-0" />
    </section>
    </div>
  );
}
