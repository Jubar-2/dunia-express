"use client";

import EmblaCarousel, { type EmblaCarouselType } from "embla-carousel";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ProductCard, type StorefrontProduct } from "./ProductCard";

const FEATURED_PRODUCTS: StorefrontProduct[] = [
  {
    id: "airpods-2-pro-1",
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
    id: "airpods-2-pro-2",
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
    id: "airpods-2-pro-3",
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
    id: "airpods-2-pro-4",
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
    id: "airpods-2-pro-5",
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
    id: "airpods-2-pro-6",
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

export function FeaturedProducts() {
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
    <section
      aria-label="Featured Products"
      className="box-border w-full overflow-x-clip bg-white pb-[32px] pt-[20px] antialiased"
      style={{ transform: "translateZ(0)" }}
    >
      {/* Heading row aligned to shared 20px page gutter */}
      <div className="mb-[24px] flex items-center justify-between px-[20px]">
        <div>
          <h2 className="font-sans text-[28px] font-bold leading-[1.15] tracking-[-0.01em] text-black">
            Featured Products
          </h2>
          <div
            aria-hidden="true"
            className="mt-[10px] h-[3px] w-[140px] rounded-full bg-[#fc0e0e]"
          />
        </div>

        {/* Top-right carousel controls */}
        <div
          role="group"
          aria-label="Featured products navigation"
          className="inline-flex h-[28px] items-center rounded-full border border-[#e0e0e0] bg-white px-[4px]"
        >
          <button
            type="button"
            disabled={!canPrev}
            onClick={() => emblaRef.current?.scrollPrev()}
            aria-label="Previous featured products"
            className="inline-flex h-[24px] w-[23px] cursor-pointer items-center justify-center rounded-full disabled:cursor-default"
          >
            <Image
              src={canPrev ? "/figma/duniya-vector-19.svg" : "/figma/duniya-vector-15.svg"}
              alt=""
              width={27}
              height={27}
              unoptimized
              aria-hidden="true"
              className="h-[24px] w-[24px] max-w-none shrink-0 rotate-180"
            />
          </button>
          <button
            type="button"
            disabled={!canNext}
            onClick={() => emblaRef.current?.scrollNext()}
            aria-label="Next featured products"
            className="inline-flex h-[24px] w-[23px] cursor-pointer items-center justify-center rounded-full disabled:cursor-default"
          >
            <Image
              src={canNext ? "/figma/duniya-vector-19.svg" : "/figma/duniya-vector-15.svg"}
              alt=""
              width={27}
              height={27}
              unoptimized
              aria-hidden="true"
              className="h-[24px] w-[24px] max-w-none shrink-0"
            />
          </button>
        </div>
      </div>

      {/* Product cards Embla carousel aligned to 20px left gutter */}
      <div
        ref={viewportRef}
        className="w-full overflow-hidden pb-[12px] pt-[2px]"
      >
        <div className="flex touch-pan-y pl-[20px]">
          {FEATURED_PRODUCTS.map((product) => (
            <ProductCard key={product.id} product={product} className="mr-[16px] last:mr-[20px]" />
          ))}
        </div>
      </div>
    </section>
  );
}
