import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Footer } from "@/components/storefront/Footer";
import { Header } from "@/components/storefront/Header";
import {
  ProductDetailsView,
  type ProductDetailsData,
} from "@/components/storefront/ProductDetailsView";

const PRODUCTS: Record<string, ProductDetailsData> = {
  "airpods-2-pro-3rd-gen": {
    slug: "airpods-2-pro-3rd-gen",
    categoryLabel: "Gadgets",
    categoryHref: "/shop/gadgets",
    title: "Air Pods 2 pro (3rd gen)",
    subtitle: "Active noise cancellation",
    rating: "4.9",
    reviewsLabel: "320+ Reviews",
    price: 1200,
    originalPrice: 1500,
    discountBadge: "-20%",
    discountPill: "20% OFF",
    inStock: true,
    images: [
      {
        src: "/figma/7a5700ad1fd0169f532c111cf5510cf41ef58b36.png",
        alt: "Air Pods 2 pro (3rd gen) open charging case",
      },
      {
        src: "/figma/airpods-angle-2.png",
        alt: "Air Pods 2 pro (3rd gen) closed charging case front view",
      },
      {
        src: "/figma/airpods-angle-3.png",
        alt: "Air Pods 2 pro (3rd gen) angled open view",
      },
      {
        src: "/figma/airpods-angle-4.png",
        alt: "Air Pods 2 pro (3rd gen) left and right earbuds",
      },
      {
        src: "/figma/airpods-angle-5.png",
        alt: "Air Pods 2 pro (3rd gen) bottom charging port view",
      },
    ],
    colors: [
      {
        id: "white",
        label: "White",
        imageSrc: "/figma/7a5700ad1fd0169f532c111cf5510cf41ef58b36.png",
      },
      {
        id: "black",
        label: "Black",
        imageSrc: "/figma/airpods-black.png",
      },
    ],
  },
  "mini-handheld-fan": {
    slug: "mini-handheld-fan",
    categoryLabel: "Gadgets",
    categoryHref: "/shop/gadgets",
    title: "Mini Handheld Fan",
    subtitle: "Fresh Air",
    rating: "4.9",
    reviewsLabel: "229+ Reviews",
    price: 990,
    originalPrice: 1200,
    discountBadge: "-20%",
    discountPill: "20% OFF",
    inStock: true,
    images: [
      {
        src: "/figma/645a924c13784fd5ba9f6d37e62c6e7b35489448.png",
        alt: "Mini Handheld Fan",
      },
    ],
    colors: [
      {
        id: "pink",
        label: "Pink",
        imageSrc: "/figma/645a924c13784fd5ba9f6d37e62c6e7b35489448.png",
      },
    ],
  },
  "anti-gravity-water-drop": {
    slug: "anti-gravity-water-drop",
    categoryLabel: "Gadgets",
    categoryHref: "/shop/gadgets",
    title: "Anti-gravity Water Drop",
    subtitle: "LED Digital Clock Display",
    rating: "4.9",
    reviewsLabel: "229+ Reviews",
    price: 1200,
    originalPrice: 1500,
    discountBadge: "-20%",
    discountPill: "20% OFF",
    inStock: true,
    images: [
      {
        src: "/figma/08a0eeabbab0c6b3e98c29f6f057ce949b8ae6d3.png",
        alt: "Anti-gravity Water Drop",
      },
    ],
    colors: [
      {
        id: "white",
        label: "White",
        imageSrc: "/figma/08a0eeabbab0c6b3e98c29f6f057ce949b8ae6d3.png",
      },
    ],
  },
  "jisulife-neck-fan": {
    slug: "jisulife-neck-fan",
    categoryLabel: "Gadgets",
    categoryHref: "/shop/gadgets",
    title: "JISULIFE Neck Fan",
    subtitle: "Hands-free Bladeless Neck Fan",
    rating: "4.9",
    reviewsLabel: "229+ Reviews",
    price: 1400,
    originalPrice: 1900,
    discountBadge: "-20%",
    discountPill: "20% OFF",
    inStock: true,
    images: [
      {
        src: "/figma/bb70831be9dd488a1ab9b422f7a782bf9d774d9c4.png",
        alt: "JISULIFE Neck Fan",
      },
    ],
    colors: [
      {
        id: "dark-green",
        label: "Dark Green",
        imageSrc: "/figma/bb70831be9dd488a1ab9b422f7a782bf9d774d9c4.png",
      },
    ],
  },
  "premium-t-shirt": {
    slug: "premium-t-shirt",
    categoryLabel: "Fashion",
    categoryHref: "/shop?category=fashion",
    title: "Premium T-Shirt",
    subtitle: "Pure Cotton",
    rating: "4.9",
    reviewsLabel: "229+ Reviews",
    price: 1200,
    originalPrice: 1500,
    discountBadge: "-20%",
    discountPill: "20% OFF",
    inStock: true,
    images: [
      {
        src: "/figma/ee29801a43441ac2462df6b53b0379518da2439c.png",
        alt: "Premium T-Shirt",
      },
    ],
    colors: [
      {
        id: "sage",
        label: "Sage",
        imageSrc: "/figma/ee29801a43441ac2462df6b53b0379518da2439c.png",
      },
    ],
  },
};

export function generateStaticParams() {
  return Object.keys(PRODUCTS).map((slug) => ({ slug }));
}

async function ProductContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = PRODUCTS[slug];

  if (!product) {
    notFound();
  }

  return <ProductDetailsView product={product} />;
}

export default function ProductDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="min-h-screen w-full bg-white">
      <Suspense
        fallback={
          <div className="h-[75px] w-full bg-white shadow-[0px_4px_13px_0px_rgba(0,0,0,0.24)]" />
        }
      >
        <Header />
      </Suspense>
      <main className="w-full" style={{ paddingTop: "16px" }}>
        <Suspense fallback={<div className="min-h-[680px] w-full bg-white" />}>
          <ProductContent params={params} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
