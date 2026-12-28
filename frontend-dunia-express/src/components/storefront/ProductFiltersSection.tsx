import {
  HydrationBoundary,
  QueryClient,
  dehydrate,
} from "@tanstack/react-query";
import { fetchBrands } from "@/lib/brands.api";
import { fetchCategories } from "@/lib/categories.api";
import { ProductFiltersSidebar } from "./ProductFiltersSidebar";

export async function ProductFiltersSection() {
  const queryClient = new QueryClient();

  await Promise.all([
    queryClient.prefetchQuery({
      queryKey: ["shop-categories"],
      queryFn: fetchCategories,
      staleTime: 5 * 60 * 1000,
    }),
    queryClient.prefetchQuery({
      queryKey: ["shop-brands"],
      queryFn: fetchBrands,
      staleTime: 5 * 60 * 1000,
    }),
  ]);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ProductFiltersSidebar />
    </HydrationBoundary>
  );
}
