import Image from "next/image";

export function AddressBookBanner() {
  return (
    <section
      aria-labelledby="address-book-banner-heading"
      className="relative aspect-[1045/200] w-full overflow-hidden rounded-[12px] bg-[#7A0000]"
    >
      <h1 id="address-book-banner-heading" className="sr-only">
        Address Book
      </h1>
      <Image
        src="/figma/address-book-banner.png"
        alt="Address Book — Manage your saved addresses for a smoother shopping experience."
        fill
        priority
        sizes="(max-width: 1024px) 100vw, 924px"
        unoptimized
        className="object-cover object-center"
      />
    </section>
  );
}

