import { CartPageContent } from "@/components/storefront/CartPageContent";
import { Footer } from "@/components/storefront/Footer";
import { Header } from "@/components/storefront/Header";

export default function CartPage() {
  return (
    <div className="min-h-screen w-full bg-white">
      <Header />
      <main className="w-full" style={{ paddingTop: "16px" }}>
        <CartPageContent />
      </main>
      <Footer />
    </div>
  );
}
