"use client";

import EmblaCarousel, { type EmblaCarouselType } from "embla-carousel";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

interface CategoryCardItem {
  id: string;
  title: string;
  subtitleLines: string[];
  href: string;
  gradient: string;
  imageSrc: string;
  imageAlt: string;
  imageClassName: string;
  imageStyle?: React.CSSProperties;
  titleClassName?: string;
}

const CATEGORY_PAGES: CategoryCardItem[][] = [
  [
    {
      id: "gadgets",
      title: "Gadgets",
      subtitleLines: ["Laptops, Phones,", "Accessories", "and more"],
      href: "/shop?category=gadgets",
      gradient:
        "linear-gradient(239.7deg, rgba(255, 0, 0, 0.29) -28.84%, rgba(245, 113, 113, 0.03) 79.53%)",
      imageSrc: "/figma/cat-gadgets.png",
      imageAlt: "Laptops, smartphones, earbuds, smartwatch, and headphones",
      imageClassName:
        "pointer-events-none absolute right-[6px] bottom-[8px] h-auto max-h-[168px] w-[52%] select-none object-contain object-bottom min-[1440px]:bottom-[8px] min-[1440px]:right-[6px] min-[1440px]:h-[178px] min-[1440px]:max-h-none min-[1440px]:w-[188px]",
      imageStyle: {
        boxShadow: "0px 4px 7.6px 0px #00000000",
      },
    },
    {
      id: "fashion",
      title: "Fashion",
      subtitleLines: ["Men, Women, Kids", "and more"],
      href: "/shop?category=fashion",
      gradient:
        "linear-gradient(239.7deg, rgba(30, 213, 236, 0.29) -28.84%, rgba(113, 229, 245, 0.03) 79.53%)",
      imageSrc: "/figma/cat-fashion.png",
      imageAlt: "Hoodies, folded apparel, sneakers, and backpack",
      imageClassName:
        "pointer-events-none absolute right-[4px] bottom-[10px] h-auto max-h-[158px] w-[52%] select-none object-contain object-bottom min-[1440px]:bottom-auto min-[1440px]:top-[12px] min-[1440px]:h-[170px] min-[1440px]:max-h-none min-[1440px]:w-[180px]",
    },
    {
      id: "digital-products",
      title: "Digital Products",
      subtitleLines: ["Software, Courses,", "Subscriptions and", "more"],
      href: "/shop?category=digital-products",
      gradient:
        "linear-gradient(239.7deg, rgba(241, 143, 44, 0.29) -28.84%, rgba(245, 185, 113, 0.03) 79.53%)",
      imageSrc: "/figma/f4317de95e9f85dd7c85a1f1fbc15d375e84a7fc.png",
      imageAlt: "Digital templates, software, courses, and downloads",
      imageClassName:
        "pointer-events-none absolute bottom-[6px] right-[2px] h-auto max-h-[122px] w-[56%] select-none object-contain object-bottom min-[1440px]:h-[138px] min-[1440px]:max-h-none min-[1440px]:w-[206px]",
      titleClassName: "whitespace-nowrap text-[24px] min-[1400px]:text-[32px]",
    },
    {
      id: "top-up",
      title: "Top Up",
      subtitleLines: ["Games, Apps and", "more"],
      href: "/shop?category=top-up",
      gradient:
        "linear-gradient(239.7deg, rgba(63, 241, 49, 0.29) -28.84%, rgba(130, 245, 113, 0.03) 79.53%)",
      imageSrc: "/figma/cat-topup.png",
      imageAlt: "PUBG Mobile, Free Fire, Mobile Legends, and diamond top ups",
      imageClassName:
        "pointer-events-none absolute right-[4px] bottom-[8px] h-auto max-h-[158px] w-[52%] select-none object-contain object-bottom min-[1440px]:bottom-auto min-[1440px]:top-[12px] min-[1440px]:h-[178px] min-[1440px]:max-h-none min-[1440px]:w-[184px]",
    },
  ],
  [
    {
      id: "mobile-recharge",
      title: "Recharge",
      subtitleLines: ["Grameenphone,", "Robi, Banglalink", "and more"],
      href: "/services/mobile-recharge",
      gradient:
        "linear-gradient(239.7deg, rgba(255, 0, 0, 0.29) -28.84%, rgba(245, 113, 113, 0.03) 79.53%)",
      imageSrc: "/figma/cat-recharge.png",
      imageAlt: "Mobile recharge for Bangladesh operators",
      imageClassName:
        "pointer-events-none absolute bottom-[8px] right-[8px] h-[156px] w-[184px] select-none object-contain object-bottom",
    },
    {
      id: "gaming",
      title: "Gaming",
      subtitleLines: ["Consoles, Steam,", "Controllers and", "more"],
      href: "/shop?category=gaming",
      gradient:
        "linear-gradient(239.7deg, rgba(30, 213, 236, 0.29) -28.84%, rgba(113, 229, 245, 0.03) 79.53%)",
      imageSrc: "/figma/cat-gaming.png",
      imageAlt: "Gaming consoles, controllers, and gift cards",
      imageClassName:
        "pointer-events-none absolute bottom-[8px] right-[6px] h-[168px] w-[184px] select-none object-contain object-bottom",
    },
    {
      id: "accessories",
      title: "Accessories",
      subtitleLines: ["Keyboards, Mice,", "Chargers and", "more"],
      href: "/shop?category=accessories",
      gradient:
        "linear-gradient(239.7deg, rgba(241, 143, 44, 0.29) -28.84%, rgba(245, 185, 113, 0.03) 79.53%)",
      imageSrc: "/figma/cat-accessories.png",
      imageAlt: "Keyboards, mice, chargers, cables, and phone stands",
      imageClassName:
        "pointer-events-none absolute bottom-[8px] right-[6px] h-[164px] w-[182px] select-none object-contain object-bottom",
    },
    {
      id: "gift-cards",
      title: "Gift Cards",
      subtitleLines: ["Google Play,", "Apple, Steam,", "Roblox"],
      href: "/shop?category=gift-cards",
      gradient:
        "linear-gradient(239.7deg, rgba(63, 241, 49, 0.29) -28.84%, rgba(130, 245, 113, 0.03) 79.53%)",
      imageSrc: "/figma/cat-giftcards.png",
      imageAlt: "Google Play, Apple, PlayStation, Steam, and Roblox gift cards",
      imageClassName:
        "pointer-events-none absolute bottom-[8px] right-[8px] h-[160px] w-[182px] select-none object-contain object-bottom",
    },
  ],
];

export function CategoriesSection() {
  const viewportRef = useRef<HTMLDivElement>(null);
  const emblaRef = useRef<EmblaCarouselType | null>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(CATEGORY_PAGES.length > 1);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const embla = EmblaCarousel(viewport, {
      align: "start",
      containScroll: "trimSnaps",
    });
    emblaRef.current = embla;

    const onSelect = () => {
      setCanPrev(embla.canScrollPrev());
      setCanNext(embla.canScrollNext());
    };

    embla.on("select", onSelect);
    embla.on("reInit", onSelect);

    return () => {
      embla.off("select", onSelect);
      embla.off("reInit", onSelect);
      embla.destroy();
      emblaRef.current = null;
    };
  }, []);

  return (
    <section
      aria-label="Categories"
      className="box-border w-full bg-white pb-[24px] pt-[24px] antialiased"
      style={{ transform: "translateZ(0)" }}
    >
      {/* Heading row */}
      <div className="mb-[24px] flex items-center justify-between px-[20px]">
        <div>
          <h2 className="text-[28px] font-bold leading-[1.15] tracking-[-0.01em] text-black">
            Categories
          </h2>
          <div
            aria-hidden="true"
            className="mt-[10px] h-[3px] w-[76px] rounded-full bg-[#fc0e0e]"
          />
        </div>

        {/* Top-right category carousel controls */}
        <div
          role="group"
          aria-label="Category pages"
          className="inline-flex h-[26px] items-center gap-[2px] rounded-full border border-[#d9d9d9] bg-white px-[5px]"
        >
          <button
            type="button"
            disabled={!canPrev}
            onClick={() => emblaRef.current?.scrollPrev()}
            aria-label="Previous categories"
            className="inline-flex h-[20px] w-[20px] cursor-pointer items-center justify-center rounded-full disabled:cursor-default"
          >
            <Image
              src={canPrev ? "/figma/duniya-vector-19.svg" : "/figma/duniya-vector-15.svg"}
              alt=""
              width={20}
              height={20}
              unoptimized
              aria-hidden="true"
              className="h-[18px] w-[18px] rotate-180"
            />
          </button>
          <button
            type="button"
            disabled={!canNext}
            onClick={() => emblaRef.current?.scrollNext()}
            aria-label="Next categories"
            className="inline-flex h-[20px] w-[20px] cursor-pointer items-center justify-center rounded-full disabled:cursor-default"
          >
            <Image
              src={canNext ? "/figma/duniya-vector-19.svg" : "/figma/duniya-vector-15.svg"}
              alt=""
              width={20}
              height={20}
              unoptimized
              aria-hidden="true"
              className="h-[18px] w-[18px]"
            />
          </button>
        </div>
      </div>

      {/* Category cards Embla carousel: exact 335x195 at 1440px (4*335 + 3*20 + 2*20 = 1440) */}
      <div ref={viewportRef} className="w-full overflow-hidden">
        <div className="flex touch-pan-y">
          {CATEGORY_PAGES.map((page, pageIdx) => (
            <div
              key={pageIdx}
              className="box-border grid min-w-0 shrink-0 basis-full grid-cols-1 gap-[20px] px-[20px] pb-[6px] pt-[2px] sm:grid-cols-2 xl:grid-cols-4"
            >
              {page.map((card) => (
                <Link
                  key={card.id}
                  href={card.href}
                  className="group relative box-border block h-[195px] w-full overflow-hidden rounded-[2px] border border-[#77777714] transition-shadow hover:shadow-md"
                  style={{
                    background: card.gradient,
                    boxShadow: "0px 2px 4px 0px rgba(0, 0, 0, 0.05)",
                  }}
                >
                  {/* Title */}
                  <h3
                    className={`absolute left-[16px] top-[16px] z-10 font-bold leading-[1.1] tracking-[-0.01em] text-black ${card.titleClassName ?? "text-[26px] min-[1400px]:text-[32px]"}`}
                  >
                    {card.title}
                  </h3>

                  {/* Subtitle */}
                  <p className="absolute left-[16px] top-[62px] z-10 text-[13px] font-normal leading-[1.35] tracking-[0em] text-[#555555] min-[1400px]:text-[14px]">
                    {card.subtitleLines.map((line, index) => (
                      <span key={line} className="block">
                        {line}
                        {index < card.subtitleLines.length - 1 ? "" : ""}
                      </span>
                    ))}
                  </p>

                  {/* Category artwork */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={card.imageSrc}
                    alt={card.imageAlt}
                    draggable={false}
                    className={card.imageClassName}
                    style={card.imageStyle}
                  />

                  {/* Circular red arrow button (31x31 at left: 16, top: 139) */}
                  <span
                    aria-hidden="true"
                    className="absolute left-[16px] top-[139px] z-10 inline-flex h-[31px] w-[31px] items-center justify-center rounded-full border border-[#77777714] bg-[#ff0000] transition-transform group-hover:scale-105"
                  >
                    <Image
                      src="/figma/duniya-vector-09.svg"
                      alt=""
                      width={14}
                      height={14}
                      unoptimized
                      aria-hidden="true"
                      className="h-[14px] w-[14px]"
                    />
                  </span>
                </Link>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
