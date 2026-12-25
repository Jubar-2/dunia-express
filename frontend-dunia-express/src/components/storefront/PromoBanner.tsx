import Image from "next/image";
import Link from "next/link";

export function PromoBanner() {
  return (
    <section
      aria-label="Limited Time Offer — Flat 40% Discount"
      className="w-full overflow-hidden bg-black"
    >
      <Link href="/shop?offer=flat-40" className="block w-full">
        <Image
          src="/figma/9df89a17a4b47f5da084dd9ee8acdf6c464127e8.png"
          alt="Your Trusted Digital Store — Limited Time Offer: Flat 40% Discount on Digital Products, Gadgets & Services"
          width={1440}
          height={300}
          unoptimized
          className="block h-auto w-full select-none object-cover"
        />
      </Link>
    </section>
  );
}
