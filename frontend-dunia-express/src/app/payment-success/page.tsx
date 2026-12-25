import { Footer } from "@/components/storefront/Footer";
import { Header } from "@/components/storefront/Header";
import { PaymentSuccessView } from "@/components/storefront/PaymentSuccessView";

export default function PaymentSuccessPage() {
  return (
    <div className="min-h-screen w-full bg-white">
      <Header />
      <main className="w-full" style={{ paddingTop: "16px" }}>
        <PaymentSuccessView />
      </main>
      <Footer />
    </div>
  );
}
