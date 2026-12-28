import { Footer } from "@/components/storefront/Footer";
import { Header } from "@/components/storefront/Header";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen w-full bg-white">
      <Header />
      {children}
      <Footer />
    </div>
  );
}
