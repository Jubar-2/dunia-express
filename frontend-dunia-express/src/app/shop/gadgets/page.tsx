import { Footer } from "@/components/storefront/Footer";
import { Header } from "@/components/storefront/Header";
import { ShopCatalogSection } from "@/components/storefront/ShopCatalogSection";
import { ShopCategoryToolbar } from "@/components/storefront/ShopCategoryToolbar";
import { ShopGadgetsHero } from "@/components/storefront/ShopGadgetsHero";
import { ShopPaginationAndBadges } from "@/components/storefront/ShopPaginationAndBadges";

export default function ShopGadgetsPage() {
  return (
    <div className="min-h-screen w-full bg-white">
      <Header />
      <main className="w-full" style={{ paddingTop: "16px" }}>
        <ShopGadgetsHero currentCategory="Gadgets" />
        <ShopCategoryToolbar />
        <ShopCatalogSection />
        <ShopPaginationAndBadges />
      </main>
      <Footer />
    </div>
  );
}
