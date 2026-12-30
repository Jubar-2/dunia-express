import {
  ShopCatalogSection,
  type ShopCatalogSectionProps,
} from "./ShopCatalogSection";

export async function ShopCatalogSectionWrapper(
  props: ShopCatalogSectionProps,
) {
  return <ShopCatalogSection {...props} />;
}
