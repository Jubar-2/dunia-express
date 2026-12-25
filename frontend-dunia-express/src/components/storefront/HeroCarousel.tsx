"use client";

import EmblaCarousel, { type EmblaCarouselType } from "embla-carousel";
import { useEffect, useRef, useState } from "react";

interface HeroSlide {
  id: string;
  src: string;
  alt: string;
  className: string;
  containerClassName?: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: "mobile-recharge",
    src: "/figma/8c4c461bba20c2669a5040fac3983821f7a780b3.png",
    alt: "Bangladesh all operator mobile recharge — quick, secure, instant",
    className: "block h-full w-full select-none object-cover object-center",
  },
  {
    id: "gadgets",
    src: "/figma/f99d082fa03de10ee6d00a653904f724f060019e.png",
    alt: "Latest gadgets, smarter living — your favorite gadgets all in one place",
    className:
      "pointer-events-none block h-full w-full max-w-none select-none object-cover object-top min-[1280px]:max-[1296px]:ml-[-38px] min-[1280px]:max-[1296px]:mt-0 min-[1280px]:max-[1296px]:h-[667px] min-[1280px]:max-[1296px]:w-[1384px] min-[1280px]:max-[1296px]:object-top-left",
  },
  {
    id: "digital-products",
    src: "/figma/f4317de95e9f85dd7c85a1f1fbc15d375e84a7fc.png",
    alt: "Digital products — instant download templates, software, courses, and more",
    className: "block h-full w-full select-none object-contain object-center py-8",
    containerClassName:
      "bg-[radial-gradient(circle_at_50%_45%,#3c0a12_0%,#120205_55%,#050102_100%)]",
  },
];

export function HeroCarousel() {
  const viewportRef = useRef<HTMLDivElement>(null);
  const emblaRef = useRef<EmblaCarouselType | null>(null);
  const [activeIndex, setActiveIndex] = useState(1);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const embla = EmblaCarousel(viewport, {
      loop: true,
      startIndex: 1,
      align: "start",
    });
    emblaRef.current = embla;

    const onSelect = () => {
      setActiveIndex(embla.selectedScrollSnap());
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
      aria-label="Featured Banners"
      aria-roledescription="carousel"
      className="relative w-full overflow-hidden bg-[#180003]"
    >
      <div className="relative mx-auto aspect-[1440/630] w-full overflow-hidden sm:aspect-auto sm:h-[400px] lg:h-[520px] xl:h-[630px] min-[1280px]:max-[1296px]:w-[1292px]">
        {/* Embla viewport */}
        <div ref={viewportRef} className="h-full w-full overflow-hidden">
          <div className="flex h-full touch-pan-y">
            {HERO_SLIDES.map((slide) => (
              <div
                key={slide.id}
                className={`relative h-full min-w-0 shrink-0 basis-full overflow-hidden ${slide.containerClassName ?? ""}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={slide.src}
                  alt={slide.alt}
                  draggable={false}
                  className={slide.className}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Bottom dark scrim matching reference gradient (y=568..630) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[62px]"
          style={{
            background:
              "linear-gradient(to bottom, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.75) 50%, rgba(0, 0, 0, 0.75) 100%)",
          }}
        />

        {/* Carousel pagination indicators */}
        <div
          role="tablist"
          aria-label="Hero banner slides"
          className="absolute bottom-[7px] left-1/2 z-10 flex -translate-x-1/2 items-center gap-[16px] min-[1280px]:max-[1296px]:ml-[0.5px]"
        >
          {HERO_SLIDES.map((slide, index) => {
            const isActive = index === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Show slide ${index + 1}: ${slide.id.replace("-", " ")}`}
                onClick={() => emblaRef.current?.scrollTo(index)}
                className={
                  isActive
                    ? "relative h-[8px] w-[33px] cursor-pointer rounded-full bg-white/70 transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    : "h-[8px] w-[8px] cursor-pointer rounded-full bg-white transition-all hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                }
              >
                {isActive && (
                  <>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-0 top-0 h-[8px] w-[8px] rounded-full bg-white"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute right-0 top-0 h-[8px] w-[8px] rounded-full bg-white"
                    />
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
