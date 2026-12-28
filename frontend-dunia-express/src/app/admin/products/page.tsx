"use client";

import * as React from "react";
import { INITIAL_PRODUCTS } from "./_data/mock-products";
import { useProductColumns, useProductSelection } from "./_hooks";
import {
  ProductHeader,
  ProductStatsCards,
  ProductTable,
} from "./_components";
import type { Product } from "./_types";
import { resolveMediaUrl } from "@/lib/api-client";
import { fetchProducts, type ApiProductDetail } from "./_api/products.api";

function mapApiProductToRow(item: ApiProductDetail): Product {
  const totalQty =
    item.variants?.reduce((sum, v) => sum + (Number(v.quantity) || 0), 0) ?? 0;
  const variantCount = item.variants?.length ?? 0;
  const inventoryText =
    variantCount > 0
      ? `${totalQty} in stock for ${variantCount} variant${variantCount > 1 ? "s" : ""}`
      : "No variants";

  const mainImage =
    item.images?.find((img) => img.isThumbnail) ?? item.images?.[0] ?? null;

  return {
    id: String(item.id),
    title: item.title,
    status: item.status === "ACTIVE" ? "Active" : "Draft",
    inventory: inventoryText,
    category: item.category?.name || item.category?.title || "Uncategorized",
    channels: 2,
    productType: item.productType,
    vendor: item.brand?.name || "—",
    swatch: "bg-neutral-100",
    image: mainImage?.url ? resolveMediaUrl(mainImage.url) : null,
    imageAlt: mainImage?.altText || item.title,
  };
}

export default function ProductsPage() {
  const [searchValue, setSearchValue] = React.useState("");
  const [products, setProducts] = React.useState<Product[]>(INITIAL_PRODUCTS);
  const columnControls = useProductColumns();

  React.useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const res = await fetchProducts({
          page: 1,
          limit: 50,
          search: searchValue.trim() || undefined,
        });
        if (!mounted) return;
        setProducts(res.items.map(mapApiProductToRow));
      } catch {
        // Keep fallback mock products only if backend is unreachable on initial load
      }
    }
    void load();
    return () => {
      mounted = false;
    };
  }, [searchValue]);

  const {
    checked,
    allChecked,
    someChecked,
    toggleAll,
    toggleOne,
  } = useProductSelection(products.length);

  return (
    <div className="w-full px-8 py-6">
      {/* Page Header */}
      <ProductHeader isDataAvailable={products.length > 0} />

      {/* 30-Day Metrics Summary Cards (only if data available) */}
      {products.length > 0 && <ProductStatsCards />}

      {/* Data Table with Filter Toolbar & Column Popover */}
      <ProductTable
        products={products}
        checked={checked}
        allChecked={allChecked}
        someChecked={someChecked}
        onToggleAll={toggleAll}
        onToggleOne={toggleOne}
        columnControls={columnControls}
        searchValue={searchValue}
        onSearchChange={setSearchValue}
      />
    </div>
  );
}
