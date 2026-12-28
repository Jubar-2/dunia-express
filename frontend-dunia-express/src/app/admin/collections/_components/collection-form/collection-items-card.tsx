import { useEffect, useMemo, useRef, useState } from "react";
import {
  LayoutGrid,
  List,
  Columns3,
  SlidersHorizontal,
  X,
  Plus,
  Search as SearchIcon,
  Loader2,
  Image as ImageIcon,
  RefreshCw,
} from "lucide-react";
import { resolveMediaUrl } from "@/lib/api-client";
import type {
  CollectionDisplayItem,
  CollectionItemsCardProps,
} from "../../_types";
import type { ApiProductDetail } from "../../../products/_api/products.api";
import { motion } from "motion/react";

const formatSellingPrice = (product: ApiProductDetail): string => {
  const rawPrice =
    product.variants.find(
      (variant) =>
        variant.price !== null &&
        variant.price !== undefined &&
        variant.price.trim() !== "",
    )?.price ?? product.regularPrice;

  if (rawPrice === null || rawPrice === undefined || rawPrice.trim() === "") {
    return "Price unavailable";
  }

  const numericPrice = Number(rawPrice);
  if (!Number.isFinite(numericPrice)) {
    return "Price unavailable";
  }

  const formatted = numericPrice.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `৳ ${formatted}`;
};

const imageOf = (product: ApiProductDetail) => {
  const thumbnailImage =
    product.images.find((image) => image.isThumbnail) ?? product.images[0];
  const rawUrl =
    thumbnailImage?.url ??
    product.variants.find((variant) => Boolean(variant.image))?.image ??
    "";
  return resolveMediaUrl(rawUrl);
};

export function CollectionItemsCard({
  itemCount,
  selectedProducts = [],
  displayItems,
  manualProducts,
  manualProductCount,
  includedCollectionCount = 0,
  primarySource = "Products",
  isLoading = false,
  hasActiveRules = false,
  previewError = "",
  statusLabel = "Status: Active, Draft, Unlisted, and Suspended",
  onRefreshPreview,
  onAddCondition,
  onAddProducts,
  onAddVariants,
  onRemoveProduct,
  onRemoveVariant,
  onClearAll,
  onRemoveStatusFilter,
}: CollectionItemsCardProps) {
  const [items, setItems] = useState([0, 1, 2, 3, 4, 5, 6, 7]);
  const [activeItem, setActiveItem] = useState<number | null>(null);
  const [floatingProductIds, setFloatingProductIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [failedImageUrls, setFailedImageUrls] = useState<Set<string>>(
    () => new Set(),
  );
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [gridColumns, setGridColumns] = useState<2 | 3 | 4>(4);
  const [sortOpen, setSortOpen] = useState(false);
  const [sortBy, setSortBy] = useState<
    "default" | "title-asc" | "title-desc" | "price-asc" | "price-desc"
  >("default");
  const [showStatusChip, setShowStatusChip] = useState(true);
  const sortMenuRef = useRef<HTMLDivElement>(null);
  const prevProductIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!sortOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (!sortMenuRef.current?.contains(event.target as Node)) {
        setSortOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSortOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [sortOpen]);

  const resolvedItems = useMemo<CollectionDisplayItem[]>(() => {
    const base = displayItems
      ? [...displayItems]
      : selectedProducts.map((product) => ({
          product,
          source: "MANUAL" as const,
          sources: ["MANUAL" as const],
          isManual: true,
        }));
    const numericPriceOf = (product: ApiProductDetail) => {
      const raw =
        product.variants.find(
          (variant) =>
            variant.price !== null &&
            variant.price !== undefined &&
            variant.price.trim() !== "",
        )?.price ?? product.regularPrice;
      const num = Number(raw);
      return Number.isFinite(num) ? num : Number.POSITIVE_INFINITY;
    };
    if (sortBy === "title-asc") {
      base.sort((a, b) => a.product.title.localeCompare(b.product.title));
    } else if (sortBy === "title-desc") {
      base.sort((a, b) => b.product.title.localeCompare(a.product.title));
    } else if (sortBy === "price-asc") {
      base.sort((a, b) => numericPriceOf(a.product) - numericPriceOf(b.product));
    } else if (sortBy === "price-desc") {
      base.sort((a, b) => numericPriceOf(b.product) - numericPriceOf(a.product));
    }
    return base;
  }, [displayItems, selectedProducts, sortBy]);

  const effectiveItemCount = itemCount ?? resolvedItems.length;
  const effectiveManualCount =
    manualProductCount ??
    manualProducts?.length ??
    resolvedItems.filter((item) => item.isManual).length;
  const hasAnySourceActivity = hasActiveRules || includedCollectionCount > 0;

  // Play the existing floating animation once when new products are added, then stop
  useEffect(() => {
    const prevIds = prevProductIdsRef.current;
    const currentKeys = resolvedItems.map(
      (item) => item.itemKey ?? String(item.product.id),
    );
    const addedIds = currentKeys.filter((id) => !prevIds.has(id));

    prevProductIdsRef.current = new Set(currentKeys);

    if (addedIds.length === 0) return;

    setFloatingProductIds(new Set(addedIds));
    const timer = setTimeout(() => {
      setFloatingProductIds(new Set());
    }, 1200);

    return () => clearTimeout(timer);
  }, [resolvedItems]);

  const isIdleSkeletonActive =
    !isLoading && !hasAnySourceActivity && resolvedItems.length === 0;

  // Skeleton idle animation only runs when idle with no active rules and no products
  useEffect(() => {
    if (!isIdleSkeletonActive) {
      return;
    }

    const interval = setInterval(() => {
      const idxA = Math.floor(Math.random() * 8);
      let idxB = Math.floor(Math.random() * 8);
      while (idxB === idxA) {
        idxB = Math.floor(Math.random() * 8);
      }

      setItems((prevItems) => {
        const newItems = [...prevItems];
        const temp = newItems[idxA];
        newItems[idxA] = newItems[idxB];
        newItems[idxB] = temp;

        setActiveItem(temp);
        return newItems;
      });

      setTimeout(() => {
        setActiveItem(null);
      }, 1200);
    }, 3200);

    return () => clearInterval(interval);
  }, [isIdleSkeletonActive]);

  return (
    <div className="rounded-xl border border-neutral-200 bg-white shadow-sm">
      <div className="flex items-center justify-between px-5 py-4">
        <div className="flex items-center gap-2">
          <h2 className="font-medium text-neutral-900">Collection items</h2>
          <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-neutral-600">
            {effectiveItemCount}
          </span>
        </div>
        <span className="text-sm text-neutral-400">
          {isLoading
            ? "Updating preview…"
            : "Add conditions or products to populate your collection"}
        </span>
      </div>

      <div className="flex items-center gap-2 border-t border-neutral-200 px-5 py-2.5">
        <div className="flex items-center rounded-md border border-neutral-200 p-0.5">
          <button
            type="button"
            aria-label="Grid view"
            aria-pressed={viewMode === "grid"}
            onClick={() => setViewMode("grid")}
            className={`rounded p-1 transition-colors hover:bg-neutral-100 ${
              viewMode === "grid" ? "bg-neutral-100 text-neutral-900" : "text-neutral-400"
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="List view"
            aria-pressed={viewMode === "list"}
            onClick={() => setViewMode("list")}
            className={`rounded p-1 transition-colors hover:bg-neutral-100 ${
              viewMode === "list" ? "bg-neutral-100 text-neutral-900" : "text-neutral-400"
            }`}
          >
            <List className="h-4 w-4" />
          </button>
        </div>
        <button
          type="button"
          aria-label={`Grid columns: ${gridColumns}`}
          onClick={() =>
            setGridColumns((current) => (current === 4 ? 2 : ((current + 1) as 2 | 3 | 4)))
          }
          className="flex items-center gap-1 rounded-md border border-neutral-200 px-2 py-1 text-xs text-neutral-600 hover:bg-neutral-50"
        >
          <Columns3 className="h-3.5 w-3.5" />
          {gridColumns}
        </button>
        <div className="flex-1" />
        {onRefreshPreview && (
          <button
            type="button"
            aria-label="Refresh preview"
            disabled={isLoading || !hasActiveRules}
            onClick={onRefreshPreview}
            className="rounded-md p-1.5 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
          </button>
        )}
        <div className="relative" ref={sortMenuRef}>
          <button
            type="button"
            aria-label="Sort and filter options"
            aria-haspopup="menu"
            aria-expanded={sortOpen}
            onClick={() => setSortOpen((open) => !open)}
            className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
          {sortOpen && (
            <div
              role="menu"
              aria-label="Sort products"
              className="absolute right-0 top-9 z-30 w-48 rounded-lg border border-neutral-200 bg-white p-1 shadow-md"
            >
              {[
                { key: "default", label: "Default order" },
                { key: "title-asc", label: "Title: A to Z" },
                { key: "title-desc", label: "Title: Z to A" },
                { key: "price-asc", label: "Price: Low to High" },
                { key: "price-desc", label: "Price: High to Low" },
              ].map((option) => (
                <button
                  key={option.key}
                  type="button"
                  role="menuitemradio"
                  aria-checked={sortBy === option.key}
                  onClick={() => {
                    setSortBy(option.key as typeof sortBy);
                    setSortOpen(false);
                  }}
                  className={`flex w-full items-center rounded-md px-2.5 py-1.5 text-left text-xs text-neutral-800 hover:bg-neutral-100 ${
                    sortBy === option.key ? "bg-neutral-100 font-medium" : ""
                  }`}
                >
                  {option.label}
                </button>
              ))}
              {!showStatusChip && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowStatusChip(true);
                    setSortOpen(false);
                  }}
                  className="mt-1 flex w-full items-center border-t border-neutral-100 px-2.5 py-1.5 text-left text-xs text-neutral-600 hover:bg-neutral-100"
                >
                  Show status label
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 px-5 pb-3 pt-1">
        {showStatusChip && (
          <span className="flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-xs text-neutral-700">
            {statusLabel}
            <button
              type="button"
              aria-label="Remove status filter"
              onClick={() => {
                setShowStatusChip(false);
                onRemoveStatusFilter?.();
              }}
              className="rounded-full text-neutral-400 hover:text-neutral-700"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        )}
        <button
          type="button"
          onClick={onClearAll}
          className="text-xs text-neutral-400 hover:text-neutral-600 hover:underline"
        >
          Clear all
        </button>
      </div>

      {/* Inline loading/error notices when some items are already visible */}
      {isLoading && resolvedItems.length > 0 && (
        <div
          role="status"
          aria-busy="true"
          className="mx-5 mb-3 flex items-center gap-2 rounded-md border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-xs text-neutral-600"
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin text-neutral-500" />
          Updating condition preview…
        </div>
      )}
      {previewError && resolvedItems.length > 0 && (
        <div role="alert" className="px-5 pb-3">
          <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            {previewError}
          </div>
        </div>
      )}

      {/* Product cards, loading, error, empty, or skeleton grid */}
      {isLoading && resolvedItems.length === 0 ? (
        <div
          role="status"
          aria-busy="true"
          className="flex flex-col items-center justify-center gap-2 px-5 py-12 text-center"
        >
          <Loader2 className="h-5 w-5 animate-spin text-neutral-500" />
          <p className="text-sm text-neutral-600">Loading collection preview…</p>
        </div>
      ) : previewError && resolvedItems.length === 0 ? (
        <div role="alert" className="px-5 pb-5">
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {previewError}
          </div>
        </div>
      ) : hasAnySourceActivity && resolvedItems.length === 0 ? (
        <div className="px-5 pb-5">
          <div className="rounded-lg border border-dashed border-neutral-200 bg-neutral-50 px-4 py-10 text-center text-sm text-neutral-500">
            No products match the current rules and conditions.
          </div>
        </div>
      ) : viewMode === "list" && resolvedItems.length > 0 ? (
        <div className="divide-y divide-neutral-200 border-t border-neutral-100 px-5 pb-4">
          {resolvedItems.map((item) => {
            const { product, isManual } = item;
            const itemKey = item.itemKey ?? product.id;
            const thumb = imageOf(product);
            const showImage = Boolean(thumb) && !failedImageUrls.has(thumb);
            return (
              <div key={itemKey} className="flex items-center gap-3 py-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-neutral-100">
                  {showImage ? (
                    <img
                      src={thumb}
                      alt={product.title}
                      onError={() => {
                        setFailedImageUrls((current) => {
                          if (current.has(thumb)) return current;
                          const next = new Set(current);
                          next.add(thumb);
                          return next;
                        });
                      }}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="h-4 w-4 text-neutral-400" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-neutral-900">
                    {product.title}
                  </p>
                </div>
                <p className="shrink-0 text-xs text-neutral-500">
                  {formatSellingPrice(product)}
                </p>
                {isManual && (
                  <button
                    type="button"
                    aria-label={`Remove ${product.title}`}
                    onClick={() =>
                      item.itemType === "VARIANT"
                        ? onRemoveVariant?.(String(product.id))
                        : onRemoveProduct?.(String(product.id))
                    }
                    className="shrink-0 rounded-full p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-900"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div
          className={`grid gap-4 px-5 pb-5 ${
            gridColumns === 2
              ? "grid-cols-2"
              : gridColumns === 3
                ? "grid-cols-2 sm:grid-cols-3"
                : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4"
          }`}
        >
          {resolvedItems.length > 0
            ? resolvedItems.map((item) => {
                const { product, isManual } = item;
                const itemKey = item.itemKey ?? String(product.id);
                const isFloating = floatingProductIds.has(itemKey);
                const thumb = imageOf(product);
                const showImage = Boolean(thumb) && !failedImageUrls.has(thumb);

                return (
                  <motion.div
                    key={itemKey}
                    layout
                    initial={{ scale: 1.03, zIndex: 20 }}
                    animate={{
                      scale: isFloating ? 1.03 : 1,
                      zIndex: isFloating ? 20 : 1,
                      boxShadow: isFloating
                        ? "0px 16px 24px -4px rgba(0, 0, 0, 0.1), 0px 6px 10px -4px rgba(0, 0, 0, 0.06)"
                        : "0px 0px 0px 0px rgba(0, 0, 0, 0)",
                    }}
                    transition={{
                      layout: {
                        duration: 0.7,
                        ease: [0.25, 1, 0.5, 1],
                      },
                      scale: { duration: 0.4, ease: "easeOut" },
                      boxShadow: { duration: 0.4, ease: "easeOut" },
                    }}
                    className="group relative flex flex-col gap-2 rounded-lg border border-neutral-200 bg-white p-2"
                  >
                    {isManual && (
                      <button
                        type="button"
                        aria-label={`Remove ${product.title}`}
                        onClick={() =>
                          item.itemType === "VARIANT"
                            ? onRemoveVariant?.(String(product.id))
                            : onRemoveProduct?.(String(product.id))
                        }
                        className="absolute right-3 top-3 z-10 rounded-full bg-white/90 p-1 text-neutral-500 shadow-sm hover:bg-neutral-100 hover:text-neutral-900"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <div className="flex aspect-square items-center justify-center overflow-hidden rounded-md bg-neutral-100">
                      {showImage ? (
                        <img
                          src={thumb}
                          alt={product.title}
                          onError={() => {
                            setFailedImageUrls((current) => {
                              if (current.has(thumb)) return current;
                              const next = new Set(current);
                              next.add(thumb);
                              return next;
                            });
                          }}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center gap-1 text-neutral-400">
                          <ImageIcon className="h-5 w-5" aria-hidden="true" />
                          <span className="text-[10px] font-medium">No image</span>
                        </div>
                      )}
                    </div>
                    <p className="truncate text-xs font-medium text-neutral-900">
                      {product.title}
                    </p>
                    <p className="truncate text-xs text-neutral-500">
                      {formatSellingPrice(product)}
                    </p>
                  </motion.div>
                );
              })
            : items.map((id) => {
                const isFloating = isIdleSkeletonActive && activeItem === id;

                return (
                  <motion.div
                    key={id}
                    layout
                    animate={{
                      scale: isFloating ? 1.03 : 1,
                      zIndex: isFloating ? 20 : 1,
                      boxShadow: isFloating
                        ? "0px 16px 24px -4px rgba(0, 0, 0, 0.1), 0px 6px 10px -4px rgba(0, 0, 0, 0.06)"
                        : "0px 0px 0px 0px rgba(0, 0, 0, 0)",
                    }}
                    transition={{
                      layout: {
                        duration: 0.7,
                        ease: [0.25, 1, 0.5, 1],
                      },
                      scale: { duration: 0.4, ease: "easeOut" },
                      boxShadow: { duration: 0.4, ease: "easeOut" },
                    }}
                    className="relative flex flex-col gap-2 rounded-lg border border-neutral-200 bg-white p-2"
                  >
                    <div className="aspect-square animate-pulse rounded-md bg-neutral-100" />
                    <div className="h-2.5 w-4/5 animate-pulse rounded bg-neutral-100" />
                    <div className="h-2.5 w-3/5 animate-pulse rounded bg-neutral-100" />
                  </motion.div>
                );
              })}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 px-5 py-3">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onAddCondition}
            className="flex items-center gap-1.5 rounded-md border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Add condition
          </button>
          <button
            type="button"
            onClick={primarySource === "Variants" ? (onAddVariants ?? onAddProducts) : onAddProducts}
            className="flex items-center gap-1.5 rounded-md border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
          >
            <SearchIcon className="h-3.5 w-3.5" />
            {primarySource === "Variants" ? "Add variants" : "Add products"}
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs text-neutral-600">
          <span>
            Manually added products:{" "}
            <strong className="font-semibold text-neutral-900">
              {effectiveManualCount}
            </strong>
          </span>
          <span>
            Included collections:{" "}
            <strong className="font-semibold text-neutral-900">
              {includedCollectionCount}
            </strong>
          </span>
        </div>
      </div>
    </div>
  );
}
