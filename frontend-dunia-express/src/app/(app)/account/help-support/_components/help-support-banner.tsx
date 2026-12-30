import Image from "next/image";

export function HelpSupportBanner() {
  return (
    <section
      aria-labelledby="help-support-banner-heading"
      className="relative aspect-[1027/194] w-full overflow-hidden rounded-[10px] bg-[#7A0000]"
    >
      <h1 id="help-support-banner-heading" className="sr-only">
        Help &amp; Support
      </h1>
      <Image
        src="/figma/d39e9795debdb29675ec225897873b5372516c4e.png"
        alt="Help & Support — We're here to help! Find answers, get support, and solve your queries."
        fill
        priority
        sizes="(max-width: 1024px) 100vw, 924px"
        unoptimized
        className="object-cover object-center"
      />
    </section>
  );
}
