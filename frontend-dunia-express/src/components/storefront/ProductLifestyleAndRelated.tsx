"use client";

import EmblaCarousel, { type EmblaCarouselType } from "embla-carousel";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ProductCard, type StorefrontProduct } from "./ProductCard";

const RELATED_PRODUCTS: StorefrontProduct[] = [
  {
    id: "related-mini-handheld-fan",
    title: "Mini Handheld Fan",
    description: "Fresh Air",
    rating: "4.9",
    reviewCount: 229,
    price: "990.00",
    originalPrice: "1200.00",
    discount: "20%",
    imageSrc: "/figma/645a924c13784fd5ba9f6d37e62c6e7b35489448.png",
    imageAlt: "Mini Handheld Fan",
    href: "/products/mini-handheld-fan",
    imageWrapperClassName:
      "mx-auto mt-[-4px] flex h-[170px] w-[170px] shrink-0 items-center justify-center overflow-hidden",
    imageClassName: "h-[170px] w-[170px] scale-[1.06] select-none object-contain",
  },
  {
    id: "related-anti-gravity-water-drop",
    title: "Anti-gravity Water Drop",
    description: "LED Digital Clock Display",
    rating: "4.9",
    reviewCount: 229,
    price: "1200.00",
    originalPrice: "1500.00",
    discount: "20%",
    imageSrc: "/figma/08a0eeabbab0c6b3e98c29f6f057ce949b8ae6d3.png",
    imageAlt: "Anti-gravity Water Drop",
    href: "/products/anti-gravity-water-drop",
    imageWrapperClassName:
      "mx-auto mt-[-4px] flex h-[172px] w-[190px] shrink-0 items-center justify-center overflow-hidden",
    imageClassName: "h-[172px] w-[190px] scale-[1.18] select-none object-contain",
  },
  {
    id: "related-jisulife-neck-fan",
    title: "JISULIFE Neck Fan",
    description: "Hands-free Bladeless Neck Fan",
    rating: "4.9",
    reviewCount: 229,
    price: "1400.00",
    originalPrice: "1900.00",
    discount: "20%",
    imageSrc: "/figma/bb70831be9dd488a1ab9b422f7a82bf9d774d9c4.png",
    imageAlt: "JISULIFE Neck Fan",
    href: "/products/jisulife-neck-fan",
    imageWrapperClassName:
      "mx-auto mt-[-4px] flex h-[172px] w-[206px] shrink-0 items-center justify-center overflow-hidden",
    imageClassName: "h-[172px] w-[206px] scale-[1.04] select-none object-contain",
  },
  {
    id: "related-premium-t-shirt",
    title: "Premium T-Shirt",
    description: "Pure Cotton",
    rating: "4.9",
    reviewCount: 229,
    price: "1200.00",
    originalPrice: "1500.00",
    discount: "20%",
    imageSrc: "/figma/ee29801a43441ac2462df6b53b0379518da2439c.png",
    imageAlt: "Premium T-Shirt",
    href: "/products/premium-t-shirt",
    imageWrapperClassName:
      "mx-auto mt-[-4px] flex h-[172px] w-[190px] shrink-0 items-center justify-center overflow-hidden",
    imageClassName: "h-[172px] w-[190px] scale-[1.2] select-none object-contain",
  },
  {
    id: "related-airpods-1",
    title: "Air Pods 2 pro (3rd gen)",
    description: "Active noise cancellation",
    rating: "4.9",
    reviewCount: 229,
    price: "1200.00",
    originalPrice: "1500.00",
    discount: "20%",
    imageSrc: "/figma/7a5700ad1fd0169f532c111cf5510cf41ef58b36.png",
    imageAlt: "Air Pods 2 pro (3rd gen)",
    href: "/products/airpods-2-pro-3rd-gen",
  },
  {
    id: "related-airpods-2",
    title: "Air Pods 2 pro (3rd gen)",
    description: "Active noise cancellation",
    rating: "4.9",
    reviewCount: 229,
    price: "1200.00",
    originalPrice: "1500.00",
    discount: "20%",
    imageSrc: "/figma/7a5700ad1fd0169f532c111cf5510cf41ef58b36.png",
    imageAlt: "Air Pods 2 pro (3rd gen)",
    href: "/products/airpods-2-pro-3rd-gen",
  },
];

export function ProductLifestyleAndRelated() {
  const viewportRef = useRef<HTMLDivElement>(null);
  const emblaRef = useRef<EmblaCarouselType | null>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const embla = EmblaCarousel(viewport, {
      align: "start",
      dragFree: true,
      containScroll: "trimSnaps",
    });
    emblaRef.current = embla;

    const onSelect = () => {
      setCanPrev(embla.canScrollPrev());
      setCanNext(embla.canScrollNext());
    };

    embla.on("select", onSelect);
    embla.on("reInit", onSelect);
    embla.on("settle", onSelect);

    return () => {
      embla.off("select", onSelect);
      embla.off("reInit", onSelect);
      embla.off("settle", onSelect);
      embla.destroy();
      emblaRef.current = null;
    };
  }, []);

  return (
    <div className="w-full bg-white antialiased">
      {/* Full-width Lifestyle Banner (exact 1440x492 asset) */}
      <section aria-label="Lifestyle preview" className="w-full overflow-hidden bg-[#121212]">
        <Image
          src="/figma/96f30830-c806-4ddc-a7e0-8ed341e3f163 1.png"
          alt="Wireless earbuds designed for active everyday listening"
          width={1440}
          height={492}
          unoptimized
          className="block h-auto w-full select-none object-cover"
        />
      </section>

      {/* Related Products Carousel */}
      <section
        aria-label="Related Products"
        className="box-border w-full overflow-x-clip bg-white pb-[44px] pt-[36px]"
      >
        <div className="mb-[24px] flex items-center justify-between px-[20px]">
          <div>
            <h2 className="font-sans text-[28px] font-bold leading-[1.15] tracking-[-0.01em] text-black">
              Related Products
            </h2>
            <div
              aria-hidden="true"
              className="mt-[10px] h-[3px] w-[140px] rounded-full bg-[#fc0e0e]"
            />
          </div>

          <div
            role="group"
            aria-label="Related products navigation"
            className="inline-flex h-[28px] items-center rounded-full border border-[#e0e0e0] bg-white px-[4px]"
          >
            <button
              type="button"
              disabled={!canPrev}
              onClick={() => emblaRef.current?.scrollPrev()}
              aria-label="Previous related products"
              className="inline-flex h-[24px] w-[23px] cursor-pointer items-center justify-center rounded-full disabled:cursor-default"
            >
              <Image
                src={canPrev ? "/figma/duniya-vector-19.svg" : "/figma/duniya-vector-15.svg"}
                alt=""
                width={24}
                height={24}
                unoptimized
                aria-hidden="true"
                className="h-[24px] w-[24px] max-w-none shrink-0 rotate-180"
              />
            </button>
            <button
              type="button"
              disabled={!canNext}
              onClick={() => emblaRef.current?.scrollNext()}
              aria-label="Next related products"
              className="inline-flex h-[24px] w-[23px] cursor-pointer items-center justify-center rounded-full disabled:cursor-default"
            >
              <Image
                src={canNext ? "/figma/duniya-vector-19.svg" : "/figma/duniya-vector-15.svg"}
                alt=""
                width={24}
                height={24}
                unoptimized
                aria-hidden="true"
                className="h-[24px] w-[24px] max-w-none shrink-0"
              />
            </button>
          </div>
        </div>

        <div ref={viewportRef} className="w-full overflow-hidden pb-[12px] pt-[2px]">
          <div className="flex touch-pan-y pl-[20px]">
            {RELATED_PRODUCTS.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                className="mr-[16px] last:mr-[20px]"
              />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
