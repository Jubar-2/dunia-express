import { connection } from "next/server";
import {
  fetchFeaturedProducts,
  mapFeaturedProductToStorefrontProduct,
} from "@/lib/products.api";
import { FeaturedProducts } from "./FeaturedProducts";

const FEATURED_LIMIT = 12;

export async function FeaturedProductsSection() {
  // Force dynamic SSR per request so Cache Components never caches this response
  await connection();

  const result = await fetchFeaturedProducts({
    page: 1,
    limit: FEATURED_LIMIT,
  });

  if (!result.ok) {
    return <FeaturedProducts products={[]} errorMessage={result.error} />;
  }

  const mappedProducts = result.data.items.map(
    mapFeaturedProductToStorefrontProduct,
  );

  return <FeaturedProducts products={mappedProducts} />;
}
