import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProductCard, type StorefrontProduct } from "./ProductCard";

const COLLECTION_IMAGE_WRAPPER =
  "mx-auto mt-[4px] flex h-[126px] w-full shrink-0 items-center justify-center overflow-hidden pt-[10px] sm:h-[154px] lg:h-[124px] xl:h-[146px] min-[1400px]:h-[164px]";

const COLLECTION_CARD_CLASS = [
  "mr-0! h-full! w-full! min-w-0! max-w-none! shrink! p-[8px]! sm:p-[10px]! min-[1400px]:p-[12px]!",
  // Discount badge
  "[&>div:first-child]:right-[6px] [&>div:first-child]:top-[6px] [&>div:first-child]:h-[20px] [&>div:first-child]:min-w-[34px] [&>div:first-child]:px-[5px] min-[1400px]:[&>div:first-child]:right-[8px] min-[1400px]:[&>div:first-child]:top-[8px] min-[1400px]:[&>div:first-child]:h-[22px] min-[1400px]:[&>div:first-child]:min-w-[40px]",
  "[&>div:first-child>span]:text-[11px] min-[1400px]:[&>div:first-child>span]:text-[12.5px]",
  // Content wrapper
  "[&>div:last-child]:px-[2px] [&>div:last-child]:pt-[8px] min-[1400px]:[&>div:last-child]:px-[4px] min-[1400px]:[&>div:last-child]:pt-[10px]",
  // Title & description
  "[&>div:last-child>a]:text-[13.5px] sm:[&>div:last-child>a]:text-[15.5px] lg:[&>div:last-child>a]:text-[13px] xl:[&>div:last-child>a]:text-[14.5px] min-[1400px]:[&>div:last-child>a]:text-[16px]",
  "[&>div:last-child>p]:mt-[2px] [&>div:last-child>p]:text-[11.5px] sm:[&>div:last-child>p]:text-[12.5px] lg:[&>div:last-child>p]:text-[11px] xl:[&>div:last-child>p]:text-[12px] min-[1400px]:[&>div:last-child>p]:text-[13px]",
  // Rating row
  "[&>div:last-child>div:nth-child(3)]:mt-[8px] [&>div:last-child>div:nth-child(3)]:gap-[4px] min-[1400px]:[&>div:last-child>div:nth-child(3)]:mt-[12px] min-[1400px]:[&>div:last-child>div:nth-child(3)]:gap-[6px]",
  "[&>div:last-child>div:nth-child(3)>div:first-child]:gap-[2px] min-[1400px]:[&>div:last-child>div:nth-child(3)>div:first-child]:gap-[3px]",
  "[&>div:last-child>div:nth-child(3)>div:first-child>img]:h-[13px] [&>div:last-child>div:nth-child(3)>div:first-child>img]:w-[13px] sm:[&>div:last-child>div:nth-child(3)>div:first-child>img]:h-[16px] sm:[&>div:last-child>div:nth-child(3)>div:first-child>img]:w-[16px] lg:[&>div:last-child>div:nth-child(3)>div:first-child>img]:h-[12px] lg:[&>div:last-child>div:nth-child(3)>div:first-child>img]:w-[12px] xl:[&>div:last-child>div:nth-child(3)>div:first-child>img]:h-[15px] xl:[&>div:last-child>div:nth-child(3)>div:first-child>img]:w-[15px] min-[1400px]:[&>div:last-child>div:nth-child(3)>div:first-child>img]:h-[17px] min-[1400px]:[&>div:last-child>div:nth-child(3)>div:first-child>img]:w-[17px]",
  "[&>div:last-child>div:nth-child(3)>div:last-child]:gap-[2px] min-[1400px]:[&>div:last-child>div:nth-child(3)>div:last-child]:gap-[3px]",
  "[&>div:last-child>div:nth-child(3)>div:last-child>span:first-child]:text-[11px] sm:[&>div:last-child>div:nth-child(3)>div:last-child>span:first-child]:text-[13px] lg:[&>div:last-child>div:nth-child(3)>div:last-child>span:first-child]:text-[10.5px] xl:[&>div:last-child>div:nth-child(3)>div:last-child>span:first-child]:text-[12.5px] min-[1400px]:[&>div:last-child>div:nth-child(3)>div:last-child>span:first-child]:text-[13.5px]",
  "[&>div:last-child>div:nth-child(3)>div:last-child>span:last-child]:text-[10px] sm:[&>div:last-child>div:nth-child(3)>div:last-child>span:last-child]:text-[11.5px] lg:[&>div:last-child>div:nth-child(3)>div:last-child>span:last-child]:text-[9.5px] xl:[&>div:last-child>div:nth-child(3)>div:last-child>span:last-child]:text-[11px] min-[1400px]:[&>div:last-child>div:nth-child(3)>div:last-child>span:last-child]:text-[12px]",
  // Price row
  "[&>div:last-child>div:nth-child(4)]:mt-[8px] [&>div:last-child>div:nth-child(4)]:gap-[4px] min-[1400px]:[&>div:last-child>div:nth-child(4)]:mt-[12px] min-[1400px]:[&>div:last-child>div:nth-child(4)]:gap-[6px]",
  "[&>div:last-child>div:nth-child(4)>div:first-child>div]:h-[20px] [&>div:last-child>div:nth-child(4)>div:first-child>div]:w-[16px] sm:[&>div:last-child>div:nth-child(4)>div:first-child>div]:h-[24px] sm:[&>div:last-child>div:nth-child(4)>div:first-child>div]:w-[19px] lg:[&>div:last-child>div:nth-child(4)>div:first-child>div]:h-[19px] lg:[&>div:last-child>div:nth-child(4)>div:first-child>div]:w-[15px] xl:[&>div:last-child>div:nth-child(4)>div:first-child>div]:h-[23px] xl:[&>div:last-child>div:nth-child(4)>div:first-child>div]:w-[18px] min-[1400px]:[&>div:last-child>div:nth-child(4)>div:first-child>div]:h-[26px] min-[1400px]:[&>div:last-child>div:nth-child(4)>div:first-child>div]:w-[21px]",
  "[&>div:last-child>div:nth-child(4)>div:first-child>span]:text-[12.5px] sm:[&>div:last-child>div:nth-child(4)>div:first-child>span]:text-[15px] lg:[&>div:last-child>div:nth-child(4)>div:first-child>span]:text-[11.5px] xl:[&>div:last-child>div:nth-child(4)>div:first-child>span]:text-[14px] min-[1400px]:[&>div:last-child>div:nth-child(4)>div:first-child>span]:text-[16px]",
  "[&>div:last-child>div:nth-child(4)>div:last-child_svg]:h-[14px] [&>div:last-child>div:nth-child(4)>div:last-child_svg]:w-[11px] sm:[&>div:last-child>div:nth-child(4)>div:last-child_svg]:h-[17px] sm:[&>div:last-child>div:nth-child(4)>div:last-child_svg]:w-[14px] lg:[&>div:last-child>div:nth-child(4)>div:last-child_svg]:h-[13px] lg:[&>div:last-child>div:nth-child(4)>div:last-child_svg]:w-[11px] xl:[&>div:last-child>div:nth-child(4)>div:last-child_svg]:h-[16px] xl:[&>div:last-child>div:nth-child(4)>div:last-child_svg]:w-[13px] min-[1400px]:[&>div:last-child>div:nth-child(4)>div:last-child_svg]:h-[18px] min-[1400px]:[&>div:last-child>div:nth-child(4)>div:last-child_svg]:w-[14px]",
  "[&>div:last-child>div:nth-child(4)>div:last-child>div>span:first-of-type]:text-[10.5px] sm:[&>div:last-child>div:nth-child(4)>div:last-child>div>span:first-of-type]:text-[12.5px] lg:[&>div:last-child>div:nth-child(4)>div:last-child>div>span:first-of-type]:text-[10px] xl:[&>div:last-child>div:nth-child(4)>div:last-child>div>span:first-of-type]:text-[11.5px] min-[1400px]:[&>div:last-child>div:nth-child(4)>div:last-child>div>span:first-of-type]:text-[13px]",
  // Add to Cart button
  "[&>div:last-child>button]:mt-[10px] [&>div:last-child>button]:h-[32px] [&>div:last-child>button]:gap-[6px] [&>div:last-child>button]:rounded-[8px] [&>div:last-child>button]:px-[6px] [&>div:last-child>button]:text-[12px] sm:[&>div:last-child>button]:h-[34px] sm:[&>div:last-child>button]:text-[13.5px] lg:[&>div:last-child>button]:h-[30px] lg:[&>div:last-child>button]:gap-[5px] lg:[&>div:last-child>button]:px-[4px] lg:[&>div:last-child>button]:text-[11.5px] xl:[&>div:last-child>button]:h-[33px] xl:[&>div:last-child>button]:gap-[7px] xl:[&>div:last-child>button]:text-[13px] min-[1400px]:[&>div:last-child>button]:mt-[14px] min-[1400px]:[&>div:last-child>button]:h-[36px] min-[1400px]:[&>div:last-child>button]:gap-[8px] min-[1400px]:[&>div:last-child>button]:rounded-[10px] min-[1400px]:[&>div:last-child>button]:text-[14.5px]",
  "[&>div:last-child>button>img]:h-[14px] [&>div:last-child>button>img]:w-[15px] sm:[&>div:last-child>button>img]:h-[16px] sm:[&>div:last-child>button>img]:w-[17px] lg:[&>div:last-child>button>img]:h-[13px] lg:[&>div:last-child>button>img]:w-[14px] xl:[&>div:last-child>button>img]:h-[15px] xl:[&>div:last-child>button>img]:w-[16px] min-[1400px]:[&>div:last-child>button>img]:h-[17px] min-[1400px]:[&>div:last-child>button>img]:w-[18px]",
].join(" ");

const COLLECTION_PRODUCTS: StorefrontProduct[] = [
  {
    id: "mini-handheld-fan",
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
    imageWrapperClassName: COLLECTION_IMAGE_WRAPPER,
    imageClassName: "h-full w-full scale-[0.98] select-none object-contain",
  },
  {
    id: "anti-gravity-water-drop",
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
    imageWrapperClassName: COLLECTION_IMAGE_WRAPPER,
    imageClassName: "h-full w-full scale-[1.06] select-none object-contain",
  },
  {
    id: "jisulife-neck-fan",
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
    imageWrapperClassName: COLLECTION_IMAGE_WRAPPER,
    imageClassName: "h-full w-full scale-[0.90] select-none object-contain",
  },
  {
    id: "premium-t-shirt",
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
    imageWrapperClassName: COLLECTION_IMAGE_WRAPPER,
    imageClassName: "h-full w-full scale-[1.06] select-none object-contain",
  },
  {
    id: "airpods-2-pro-col-1",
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
    imageWrapperClassName: COLLECTION_IMAGE_WRAPPER,
    imageClassName: "h-full w-full select-none object-contain",
  },
  {
    id: "airpods-2-pro-col-2",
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
    imageWrapperClassName: COLLECTION_IMAGE_WRAPPER,
    imageClassName: "h-full w-full select-none object-contain",
  },
];

const COLLECTION_GRID_PRODUCTS: StorefrontProduct[] = [
  ...COLLECTION_PRODUCTS,
  ...COLLECTION_PRODUCTS.map((product) => ({
    ...product,
    id: `${product.id}-row-2`,
  })),
];

export function OurProducts() {
  return (
    <section
      aria-label="Our Products"
      className="box-border w-full bg-white px-3 pb-8 pt-9 antialiased md:px-5"
    >
      {/* Centered heading + subtitle */}
      <div className="mb-7 text-center">
        <h2 className="font-sans text-[30px] font-bold leading-[1.15] tracking-[-0.015em] text-black sm:text-[36px]">
          Our Products
        </h2>
        <p className="mt-2.5 text-[15px] font-normal leading-[1.4] tracking-normal text-[#666666] sm:text-[16px]">
          Explore our diverse range of products, from electronics to fashion, all designed to enhance <br/> your lifestyle. Discover quality, innovation, and style in every item we offer.
        </p>
      </div>

      {/* Static responsive grid: 2 rows of 6 on desktop, 3 cols tablet, 2 cols mobile */}
      <div className="mx-auto grid w-full grid-cols-2 items-stretch gap-x-2.5 gap-y-3.5 sm:gap-x-3 sm:gap-y-[16px] md:grid-cols-3 lg:grid-cols-6 lg:gap-x-2.5 min-[1400px]:gap-x-3 min-[1400px]:gap-y-4.5">
        {COLLECTION_GRID_PRODUCTS.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            className={COLLECTION_CARD_CLASS}
          />
        ))}
      </div>

      {/* See all products button */}
      <div className="mt-8 flex justify-center">
        <Link
          href="/products"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-[10px] border border-[#d20808] bg-white px-7 font-sans text-[15px] font-semibold leading-none text-[#d20808] transition-colors hover:bg-[#d20808] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d20808]/40"
        >
          <span>See all products</span>
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
