import {
  HydrationBoundary,
  QueryClient,
  dehydrate,
} from "@tanstack/react-query";
import { fetchCategories } from "@/lib/categories.api";
import {
  ShopCatalogSection,
  type ShopCatalogSectionProps,
} from "./ShopCatalogSection";

export async function ShopCatalogSectionWrapper(
  props: ShopCatalogSectionProps,
) {
  const queryClient = new QueryClient();

  await queryClient.prefetchQuery({
    queryKey: ["shop-categories"],
    queryFn: fetchCategories,
    staleTime: 5 * 60 * 1000,
  });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ShopCatalogSection {...props} />
    </HydrationBoundary>
  );
}
