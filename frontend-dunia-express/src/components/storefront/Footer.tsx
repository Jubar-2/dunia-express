import Image from "next/image";
import Link from "next/link";

const QUICK_LINKS = [
  { label: "Home", href: "/" },
  { label: "Shop", href: "/shop" },
  { label: "Services", href: "/services" },
  { label: "About Us", href: "/about" },
  { label: "Contact Us", href: "/contact" },
];

const INFO_LINKS = [
  { label: "Shipping & Returns", href: "/shipping-returns" },
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms & Conditions", href: "/terms" },
];

const SOCIAL_LINKS = [
  {
    name: "Facebook",
    href: "https://facebook.com",
    src: "/figma/footer-vector-02.svg",
    className: "h-[23px] w-[23px]",
  },
  {
    name: "LinkedIn",
    href: "https://linkedin.com",
    src: "/figma/footer-vector-03.svg",
    className: "h-[21px] w-[21px]",
  },
  {
    name: "WhatsApp",
    href: "https://whatsapp.com",
    src: "/figma/footer-vector-04.svg",
    className: "h-[22px] w-[22px]",
  },
  {
    name: "Instagram",
    href: "https://instagram.com",
    src: "/figma/footer-vector-07.svg",
    className: "h-[22px] w-[22px]",
  },
];

const PAYMENT_METHODS = [
  {
    name: "bKash",
    src: "/figma/c1cef3a2c55fa47bf27de6c1d6ef882f7b0ae412.png",
    className: "h-[26px] w-[44px] object-contain scale-[1.24]",
  },
  {
    name: "Nagad",
    src: "/figma/footer-vector-06.svg",
    className: "h-[18px] w-[41px] object-contain",
    unoptimized: true,
  },
  {
    name: "Rocket",
    src: "/figma/97a1c26c5301c99edeae65cf49cbcc2d2c311520.png",
    className: "h-[36px] w-[36px] object-contain scale-[1.12]",
  },
  {
    name: "Upay",
    src: "/figma/77f58468869f86399194c3c9fc99f87b5d5229f8.png",
    className: "h-[26px] w-[26px] object-contain",
  },
  {
    name: "Binance",
    src: "/figma/898cccd46ff7be505ab75ceba5c30d6f58b97212.png",
    className: "h-[24px] w-[46px] object-contain scale-[1.18]",
  },
  {
    name: "Visa",
    src: "/figma/f1367e5f4a49dd351e8445c9bb79fdaffecd45e9.png",
    className: "h-[36px] w-[36px] object-contain scale-[1.05]",
  },
  {
    name: "Mastercard",
    src: "/figma/e4e6610f1cbfc7a9c27aa54e398b76f5cd6880f4.png",
    className: "h-[25px] w-[39px] object-contain scale-[1.36]",
  },
  {
    name: "Cash on Delivery",
    src: "/figma/27c3177bbbc7fb06d6efe0570ec10b4cb8a45306.png",
    className: "h-[23px] w-[28px] object-contain",
  },
];

export function Footer() {
  return (
    <footer
      className="w-full bg-[#111826] text-white antialiased"
      style={{ transform: "translateZ(0)" }}
    >
      {/* Main footer band */}
      <div className="box-border grid w-full grid-cols-1 gap-x-[24px] gap-y-[32px] px-[20px] pb-[36px] pt-[40px] sm:max-lg:grid-cols-2 lg:flex lg:min-h-[320px] lg:flex-nowrap lg:items-start lg:justify-between lg:gap-x-[24px] lg:gap-y-0 lg:pb-[28px] lg:pl-[20px] lg:pr-[32px] min-[1400px]:pr-[68px]">
        {/* Column 1: Brand & Contact */}
        <div className="min-w-0 shrink-0 lg:max-w-[340px] min-[1400px]:max-w-none">
          <Link href="/" className="inline-block">
            <Image
              src="/figma/9604561c57ee18752b0da1abac58786330e92822.png"
              alt="DuniaExpress"
              width={391}
              height={79}
              unoptimized
              className="block h-auto w-[240px] max-w-full select-none object-contain sm:w-[270px] lg:w-[240px] min-[1200px]:w-[290px] min-[1400px]:w-[310px]"
            />
          </Link>

          <p className="mt-[28px] font-sans text-[21px] font-semibold leading-[1.2] tracking-[-0.01em] text-white">
            Always Here For You
          </p>

          <div className="mt-[18px] space-y-[8px] text-[14.5px] font-normal leading-[1.5] tracking-[0em] text-[#cacaca]">
            <p>Call Us: 16469 (8am–10pm, Everyday)</p>
            <p>
              Email Us:{" "}
              <a
                href="mailto:queries@acilogistics.net"
                className="transition-colors hover:text-white"
              >
                queries@acilogistics.net
              </a>
            </p>
            <p>ACI SHWAPNO E-COMMERCE LIMITED</p>
          </div>
        </div>

        {/* Column 2: Quick Links */}
        <div className="min-w-0 shrink-0">
          <h3 className="font-sans text-[18px] font-bold leading-[1.2] tracking-[0em] text-white">
            Quick Links
          </h3>
          <ul className="mt-[18px] list-none p-0">
            {QUICK_LINKS.map((item) => (
              <li key={item.label} className="mb-[12px] last:mb-0">
                <Link
                  href={item.href}
                  className="inline-block border-b border-[#a7a8ac]/80 pb-[4px] pr-[12px] text-[15.5px] font-normal leading-[1.25] text-[#f0f0f0] transition-colors hover:border-white hover:text-white"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Column 3: Information */}
        <div className="min-w-0 shrink-0">
          <h3 className="font-sans text-[18px] font-bold leading-[1.2] tracking-[0em] text-white">
            Information
          </h3>
          <ul className="mt-[18px] list-none p-0">
            {INFO_LINKS.map((item) => (
              <li key={item.label} className="mb-[12px] last:mb-0">
                <Link
                  href={item.href}
                  className="inline-block border-b border-[#a7a8ac]/80 pb-[4px] pr-[14px] text-[15.5px] font-normal leading-[1.25] text-[#f0f0f0] transition-colors hover:border-white hover:text-white"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Column 4: Pay With / Follow Us / Google Play */}
        <div className="min-w-0 shrink-0">
          <h3 className="font-sans text-[18px] font-bold leading-[1.2] tracking-[0em] text-white">
            Pay With
          </h3>

          <div className="mt-[14px] grid w-fit grid-cols-4 gap-x-[9px] gap-y-[10px]">
            {PAYMENT_METHODS.map((pm) => (
              <div
                key={pm.name}
                title={pm.name}
                className="flex h-[29px] w-[49px] items-center justify-center overflow-hidden rounded-[4px] bg-white"
              >
                <Image
                  src={pm.src}
                  alt={pm.name}
                  width={96}
                  height={64}
                  unoptimized={pm.unoptimized}
                  className={`select-none ${pm.className}`}
                />
              </div>
            ))}
          </div>

          <h3 className="mt-[22px] font-sans text-[18px] font-bold leading-[1.2] tracking-[0em] text-white">
            Follow Us
          </h3>

          <div className="mt-[14px] flex items-center gap-[16px]">
            {SOCIAL_LINKS.map((social) => (
              <a
                key={social.name}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={social.name}
                className="inline-flex items-center justify-center transition-opacity hover:opacity-80"
              >
                <Image
                  src={social.src}
                  alt=""
                  width={24}
                  height={24}
                  unoptimized
                  aria-hidden="true"
                  className={social.className}
                />
              </a>
            ))}
          </div>

          <a
            href="https://play.google.com/store"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Get it on Google Play"
            className="mt-[20px] inline-flex h-[68px] w-[220px] items-center gap-[10px] rounded-[11px] border border-[#b4b7be] bg-black px-[14px] transition-opacity hover:opacity-90"
          >
            <Image
              src="/figma/google-play-icon.png"
              alt=""
              width={44}
              height={46}
              unoptimized
              aria-hidden="true"
              className="h-[40px] w-[38px] shrink-0 object-contain"
            />
            <div className="flex min-w-0 flex-col leading-none text-white">
              <span className="whitespace-nowrap text-[12.5px] font-normal uppercase tracking-[0.05em]">
                GET IT ON
              </span>
              <span className="mt-[4px] whitespace-nowrap text-[23px] font-medium tracking-[-0.02em]">
                Google Play
              </span>
            </div>
          </a>
        </div>
      </div>

      {/* Bottom copyright bar */}
      <div className="flex min-h-[54px] w-full items-center justify-center border-t border-[#1b2436] bg-[#243047] px-[20px] py-[12px] text-center">
        <p className="inline-flex flex-wrap items-center justify-center gap-[6px] font-sans text-[14.5px] font-medium tracking-[0.03em] text-[#c4c4c4] sm:text-[15.5px]">
          <span>Copyright</span>
          <Image
            src="/figma/footer-vector-05.svg"
            alt="©"
            width={16}
            height={16}
            unoptimized
            className="h-[16px] w-[16px]"
          />
          <span>DuniaExpress 2026 | All Rights Reserved</span>
        </p>
      </div>
    </footer>
  );
}
