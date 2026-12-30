"use client";

import EmblaCarousel, { type EmblaCarouselType } from "embla-carousel";
import { RefreshCw } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { ProductCard, type StorefrontProduct } from "./ProductCard";

export interface FeaturedProductsProps {
  products: StorefrontProduct[];
  errorMessage?: string | null;
}

export function FeaturedProducts({
  products,
  errorMessage = null,
}: FeaturedProductsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const viewportRef = useRef<HTMLDivElement>(null);
  const emblaRef = useRef<EmblaCarouselType | null>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(products.length > 1);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || products.length === 0) return;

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

    onSelect();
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
  }, [products]);

  const handleRetry = () => {
    startTransition(() => {
      router.refresh();
    });
  };

  const showControls = !errorMessage && products.length > 0;

  return (
    <section
      aria-label="Featured Products"
      className="box-border w-full overflow-x-clip bg-white pb-[32px] pt-[20px] antialiased"
      style={{ transform: "translateZ(0)" }}
    >
      {/* Heading row aligned to shared 20px page gutter */}
      <div className="mb-[24px] flex items-center justify-between gap-3 px-[20px]">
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
        {showControls && (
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
                src={
                  canPrev
                    ? "/figma/duniya-vector-19.svg"
                    : "/figma/duniya-vector-15.svg"
                }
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
                src={
                  canNext
                    ? "/figma/duniya-vector-19.svg"
                    : "/figma/duniya-vector-15.svg"
                }
                alt=""
                width={27}
                height={27}
                unoptimized
                aria-hidden="true"
                className="h-[24px] w-[24px] max-w-none shrink-0"
              />
            </button>
          </div>
        )}
      </div>

      {errorMessage ? (
        <div className="px-[20px]">
          <div
            role="alert"
            className="rounded-[10px] border border-[#ededed] bg-[#fff9f9] px-6 py-10 text-center"
          >
            <p className="font-sans text-[16px] font-semibold text-[#b00909]">
              Unable to load featured products
            </p>
            <p className="mt-1.5 font-sans text-[14px] text-[#555555]">
              {errorMessage}
            </p>
            <button
              type="button"
              onClick={handleRetry}
              disabled={isPending}
              className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#fc0e0e] px-5 py-2 font-sans text-[13px] font-semibold text-white transition-colors hover:bg-[#d90c0c] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isPending ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              Retry
            </button>
          </div>
        </div>
      ) : products.length === 0 ? (
        <div className="px-[20px]">
          <div
            role="status"
            className="rounded-[10px] border border-[#ededed] bg-white px-6 py-10 text-center"
          >
            <p className="font-sans text-[16px] font-semibold text-[#222222]">
              No featured products yet
            </p>
            <p className="mt-1.5 font-sans text-[14px] text-[#666666]">
              Check back soon for highlighted picks.
            </p>
          </div>
        </div>
      ) : (
        <div
          ref={viewportRef}
          className="w-full overflow-hidden pb-[12px] pt-[2px]"
        >
          <div className="flex touch-pan-y pl-[20px]">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                className="mr-[16px] last:mr-[20px]"
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
