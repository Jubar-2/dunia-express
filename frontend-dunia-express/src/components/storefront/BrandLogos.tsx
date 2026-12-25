"use client";

import EmblaCarousel from "embla-carousel";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";

interface BrandLogo {
  id: string;
  name: string;
  src: string;
  width: number;
  height: number;
  href: string;
}

const BRAND_LOGOS: BrandLogo[] = [
  {
    id: "samsung",
    name: "Samsung",
    src: "/figma/2736a16c9963ab325008e19d1bfc059c7702a592.png",
    width: 242,
    height: 253,
    href: "/shop?brand=samsung",
  },
  {
    id: "apple",
    name: "Apple",
    src: "/figma/2637f8ffcf80a86571c692eacda91a92aba44264.png",
    width: 242,
    height: 253,
    href: "/shop?brand=apple",
  },
  {
    id: "dell",
    name: "Dell",
    src: "/figma/c2b48b639621ae714767de3120386f2a9bc12c0d.png",
    width: 242,
    height: 253,
    href: "/shop?brand=dell",
  },
  {
    id: "nikon",
    name: "Nikon",
    src: "/figma/a0d1f52c6b4807bdce4997feed85cabcacd04e0c.png",
    width: 242,
    height: 253,
    href: "/shop?brand=nikon",
  },
  {
    id: "lg",
    name: "LG",
    src: "/figma/514afa155abb65ba01c8b81016b171234181e527.png",
    width: 242,
    height: 242,
    href: "/shop?brand=lg",
  },
  {
    id: "gopro",
    name: "GoPro",
    src: "/figma/d0ae53b753c630bf3001eed8ef2701dea3437dd7.png",
    width: 242,
    height: 236,
    href: "/shop?brand=gopro",
  },
  {
    id: "canon",
    name: "Canon",
    src: "/figma/89e275496529c6240e702322cb972ae0b7934f33.png",
    width: 242,
    height: 237,
    href: "/shop?brand=canon",
  },
];

export function BrandLogos() {
  const viewportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const embla = EmblaCarousel(viewport, {
      align: "start",
      dragFree: true,
      containScroll: "trimSnaps",
    });

    return () => {
      embla.destroy();
    };
  }, []);

  return (
    <section
      aria-label="Popular Brands"
      className="box-border w-full overflow-x-clip bg-white py-[16px]"
    >
      <div ref={viewportRef} className="w-full overflow-hidden">
        <div className="flex touch-pan-y items-center pl-[20px]">
          {BRAND_LOGOS.map((brand) => (
            <Link
              key={brand.id}
              href={brand.href}
              aria-label={brand.name}
              className="mr-[32px] flex h-[156px] w-[176px] shrink-0 items-center justify-center transition-opacity hover:opacity-80 last:mr-[20px]"
            >
              <Image
                src={brand.src}
                alt={brand.name}
                width={brand.width}
                height={brand.height}
                draggable={false}
                className="h-auto max-h-[140px] w-[176px] select-none object-contain"
              />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
