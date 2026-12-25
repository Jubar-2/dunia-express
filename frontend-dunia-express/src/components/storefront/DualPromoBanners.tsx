import Image from "next/image";
import Link from "next/link";

export function DualPromoBanners() {
  return (
    <section
      aria-label="Mobile Recharge and Diamond Top Up"
      className="box-border w-full bg-white px-[20px] py-[28px] antialiased"
      style={{ transform: "translateZ(0)" }}
    >
      <div className="grid grid-cols-1 gap-[20px] md:grid-cols-2">
        {/* Left Banner: Mobile Recharge */}
        <Link
          href="/services/mobile-recharge"
          className="group relative block aspect-[1647/955] w-full overflow-hidden bg-[#160002]"
        >
          <Image
            src="/figma/8c4c461bba20c2669a5040fac3983821f7a780b3.png"
            alt="Bangladesh All Operator Mobile Recharge — Quick, Secure, Instant"
            width={1647}
            height={955}
            unoptimized
            className="block h-full w-full select-none object-cover object-center"
          />

          {/* Recharge Now pill CTA */}
          <span
            className="absolute bottom-[14.8%] right-[5%] inline-flex h-[14.5%] w-[36.8%] items-center justify-center gap-[5%] rounded-full font-sans font-semibold leading-none tracking-[0em] text-white transition-transform group-hover:scale-[1.02]"
            style={{
              background:
                "linear-gradient(195deg, #8b0000 0%, #bf0a0a 52%, #eb2320 100%)",
              fontSize: "clamp(11px, 1.6vw, 23px)",
            }}
          >
            <span className="whitespace-nowrap">Recharge Now</span>
            <svg
              width="28"
              height="20"
              viewBox="0 0 28 20"
              fill="none"
              aria-hidden="true"
              className="h-[0.72em] w-[1em] shrink-0"
            >
              <path
                d="M2 10H25M25 10L16.5 2M25 10L16.5 18"
                stroke="#FFFFFF"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </Link>

        {/* Right Banner: Diamond Top Up */}
        <Link
          href="/services/diamond-top-up"
          className="group relative block aspect-[1647/955] w-full overflow-hidden bg-[#02081a]"
        >
          <Image
            src="/figma/banner-diamond-topup.png"
            alt="All Games Diamond Top Up — Fast, Safe, Affordable"
            width={620}
            height={359}
            unoptimized
            className="block h-full w-full select-none object-cover object-center transition-transform duration-300 group-hover:scale-[1.01]"
          />
        </Link>
      </div>
    </section>
  );
}
