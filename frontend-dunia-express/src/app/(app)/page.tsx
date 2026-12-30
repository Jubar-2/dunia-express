import { Suspense } from "react";
import { BrandLogos } from "@/components/storefront/BrandLogos";
import { CategoriesSection } from "@/components/storefront/CategoriesSection";
import { DualPromoBanners } from "@/components/storefront/DualPromoBanners";
import { FeaturedProductsSection } from "@/components/storefront/FeaturedProductsSection";
import { FeaturedProductsSkeleton } from "@/components/storefront/FeaturedProductsSkeleton";
import { HeroCarousel } from "@/components/storefront/HeroCarousel";
import { OurProducts } from "@/components/storefront/OurProducts";
import { PromoBanner } from "@/components/storefront/PromoBanner";
import { ServiceCards } from "@/components/storefront/ServiceCards";

export default function Home() {
  return (
    <main className="w-full" style={{ paddingTop: "16px" }}>
      <HeroCarousel />
      <ServiceCards />
      <CategoriesSection />
      <Suspense fallback={<FeaturedProductsSkeleton />}>
        <FeaturedProductsSection />
      </Suspense>
      <PromoBanner />
      <OurProducts />
      <DualPromoBanners />
      <BrandLogos />
    </main>
  );
}
