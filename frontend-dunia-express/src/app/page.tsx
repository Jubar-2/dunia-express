import { BrandLogos } from "@/components/storefront/BrandLogos";
import { CategoriesSection } from "@/components/storefront/CategoriesSection";
import { DualPromoBanners } from "@/components/storefront/DualPromoBanners";
import { FeaturedProducts } from "@/components/storefront/FeaturedProducts";
import { Footer } from "@/components/storefront/Footer";
import { Header } from "@/components/storefront/Header";
import { HeroCarousel } from "@/components/storefront/HeroCarousel";
import { OurCollections } from "@/components/storefront/OurCollections";
import { PromoBanner } from "@/components/storefront/PromoBanner";
import { ServiceCards } from "@/components/storefront/ServiceCards";

export default function Home() {
  return (
    <div className="min-h-screen w-full bg-white">
      <Header />
      <main className="w-full" style={{ paddingTop: "16px" }}>
        <HeroCarousel />
        <ServiceCards />
        <CategoriesSection />
        <FeaturedProducts />
        <PromoBanner />
        <OurCollections />
        <DualPromoBanners />
        <BrandLogos />
      </main>
      <Footer />
    </div>
  );
}
