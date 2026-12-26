import { Suspense } from "react";
import { Footer } from "@/components/storefront/Footer";
import { Header } from "@/components/storefront/Header";
import { ShopCategoryToolbar } from "@/components/storefront/ShopCategoryToolbar";
import { ShopGadgetsHero } from "@/components/storefront/ShopGadgetsHero";
import { ShopProductsContainer } from "@/components/storefront/ShopProductsContainer";
import {
  DEFAULT_PRODUCTS_LIMIT,
  INITIAL_SHOP_PAGE,
  createEmptyMeta,
  fetchProducts,
} from "@/lib/products.api";

type SearchParamValue = string | string[] | undefined;

interface ShopPageProps {
  searchParams: Promise<Record<string, SearchParamValue>>;
}

function parsePositiveInt(
  value: SearchParamValue,
  fallback: number,
  max?: number
): number {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isInteger(parsed) || parsed < 1) return fallback;
  return max ? Math.min(max, parsed) : parsed;
}

async function ShopProductsServerSection({
  searchParams,
}: {
  searchParams: Promise<Record<string, SearchParamValue>>;
}) {
  const resolvedParams = await searchParams;
  const page = parsePositiveInt(resolvedParams.page, INITIAL_SHOP_PAGE);
  const limit = parsePositiveInt(
    resolvedParams.limit,
    DEFAULT_PRODUCTS_LIMIT,
    100
  );

  const result = await fetchProducts({ page, limit });

  const initialProducts = result.ok ? result.data.items : [];
  const initialMeta = result.ok
    ? result.data.meta
    : createEmptyMeta(page, limit);
  const initialError = result.ok ? null : result.error;

  return (
    <ShopProductsContainer
      key={`${page}-${limit}`}
      initialProducts={initialProducts}
      initialMeta={initialMeta}
      initialError={initialError}
      limit={limit}
    />
  );
}

export default function ShopPage({ searchParams }: ShopPageProps) {
  return (
    <div className="min-h-screen w-full bg-white">
      <Header />
      <main className="w-full" style={{ paddingTop: "16px" }}>
        <ShopGadgetsHero currentCategory="Gadgets" />
        <ShopCategoryToolbar />
        <Suspense fallback={<div className="min-h-[600px] w-full bg-white" />}>
          <ShopProductsServerSection searchParams={searchParams} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
