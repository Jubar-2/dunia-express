import { connection } from "next/server";
import { fetchBrands, type ApiBrandItem } from "@/lib/brands.api";
import { fetchCategories, type ApiCategoryItem } from "@/lib/categories.api";
import { ProductFiltersSidebar } from "./ProductFiltersSidebar";

export async function ProductFiltersSection() {
  // Force dynamic per-request SSR so backend Redis is the single caching layer
  await connection();

  const [categoriesResult, brandsResult] = await Promise.allSettled([
    fetchCategories(),
    fetchBrands(),
  ]);

  const categories: ApiCategoryItem[] =
    categoriesResult.status === "fulfilled" ? categoriesResult.value : [];
  const categoriesError =
    categoriesResult.status === "rejected"
      ? categoriesResult.reason instanceof Error
        ? categoriesResult.reason.message
        : "Failed to load categories."
      : null;

  const brands: ApiBrandItem[] =
    brandsResult.status === "fulfilled" ? brandsResult.value : [];
  const brandsError =
    brandsResult.status === "rejected"
      ? brandsResult.reason instanceof Error
        ? brandsResult.reason.message
        : "Failed to load brands."
      : null;

  return (
    <ProductFiltersSidebar
      categories={categories}
      categoriesError={categoriesError}
      brands={brands}
      brandsError={brandsError}
    />
  );
}
