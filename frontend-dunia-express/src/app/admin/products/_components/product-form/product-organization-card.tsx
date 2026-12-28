import * as React from "react";
import { Popover } from "@base-ui/react/popover";
import {
  Award,
  Check,
  ChevronDown,
  FolderTree,
  Info,
  Layers,
  LayoutGrid,
  Plus,
  Tag,
  X,
} from "lucide-react";
import { AdminCard } from "@/components/common/admin-card";
import { FormField } from "@/components/common/form-field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { ApiError, resolveMediaUrl } from "@/lib/api-client";
import type {
  ApiBrand,
  ApiCategory,
  ApiCollection,
  ApiTag,
} from "../../_api/products.api";
import { fetchTags } from "../../_api/products.api";

export interface ProductOrganizationCardProps {
  category: string;
  productType: string;
  vendor: string;
  collections: string[];
  tags: string[];
  categories?: ApiCategory[];
  brands?: ApiBrand[];
  availableCollections?: ApiCollection[];
  onCategoryChange: (cat: string) => void;
  onProductTypeChange: (type: string) => void;
  onVendorChange: (vendor: string) => void;
  onAddCollection?: (collection: string) => void;
  onRemoveCollection?: (collection: string) => void;
  onAddTag?: (tag: string) => void;
  onCreateTag?: (tag: string) => Promise<ApiTag>;
  onRemoveTag?: (tag: string) => void;
}

const PRODUCT_TYPES = ["Beauty Care", "Face Wash", "Skin Care"] as const;

function SearchPlusIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="10.5" cy="11.5" r="6.5" />
      <path d="m15.5 16.5 4 4" />
      <path d="M18.5 3.5v4" />
      <path d="M16.5 5.5h4" />
    </svg>
  );
}

const SELECT_TRIGGER_CLASS =
  "w-full cursor-pointer rounded-lg border-neutral-200 bg-white px-3 text-[13px] text-neutral-900 shadow-xs transition-all hover:border-neutral-300 hover:bg-neutral-50/60 focus-visible:border-neutral-400 focus-visible:ring-2 focus-visible:ring-neutral-900/10 data-[size=default]:h-10 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-neutral-500";

const SELECT_CONTENT_CLASS =
  "w-(--anchor-width) min-w-52 rounded-xl border border-neutral-200/90 bg-white p-1.5 shadow-lg ring-1 ring-black/5";

const SELECT_ITEM_CLASS =
  "cursor-pointer rounded-lg py-2 pl-2.5 pr-8 text-[13px] text-neutral-800 transition-colors focus:bg-neutral-100/90 focus:text-neutral-900";

function getCategoryLabel(cat: ApiCategory): string {
  return cat.title || cat.label || cat.name || cat.slug || "Untitled category";
}

function getCollectionLabel(col: ApiCollection): string {
  return col.title || col.name || col.slug || "Untitled collection";
}

function getCollectionImageUrl(col: ApiCollection): string | null {
  const raw = col.thumbnail || col.Thumbnail || col.image || "";
  if (!raw.trim()) return null;
  return resolveMediaUrl(raw);
}

function CollectionThumbnail({
  src,
  alt,
  size = "md",
}: {
  src: string | null;
  alt: string;
  size?: "sm" | "md";
}) {
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null);
  const validSrc = src && failedSrc !== src ? src : null;

  if (size === "sm") {
    if (validSrc) {
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={validSrc}
          alt={alt}
          onError={() => setFailedSrc(src)}
          className="h-4.5 w-4.5 shrink-0 rounded-full border border-neutral-200 object-cover"
        />
      );
    }
    return (
      <span
        aria-hidden="true"
        className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-neutral-200/70 text-neutral-500"
      >
        <LayoutGrid className="h-2.5 w-2.5" />
      </span>
    );
  }

  if (validSrc) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={validSrc}
        alt={alt}
        onError={() => setFailedSrc(src)}
        className="h-7 w-7 shrink-0 rounded-md border border-neutral-200/80 bg-neutral-50 object-cover"
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-neutral-200/80 bg-neutral-100 text-neutral-400"
    >
      <LayoutGrid className="h-3.5 w-3.5" />
    </span>
  );
}

export function ProductOrganizationCard({
  category,
  productType,
  vendor,
  collections = [],
  tags = [],
  categories = [],
  brands = [],
  availableCollections = [],
  onCategoryChange,
  onProductTypeChange,
  onVendorChange,
  onAddCollection,
  onRemoveCollection,
  onAddTag,
  onCreateTag,
  onRemoveTag,
}: ProductOrganizationCardProps) {
  const [tagInput, setTagInput] = React.useState("");
  const [tagOptions, setTagOptions] = React.useState<ApiTag[]>([]);
  const [tagsLoaded, setTagsLoaded] = React.useState(false);
  const [isLoadingTags, setIsLoadingTags] = React.useState(false);
  const [isCreatingTag, setIsCreatingTag] = React.useState(false);
  const [tagError, setTagError] = React.useState("");
  const [tagMenuOpen, setTagMenuOpen] = React.useState(false);

  const [typeOpen, setTypeOpen] = React.useState(false);
  const [typeQuery, setTypeQuery] = React.useState("");
  const [customTypes, setCustomTypes] = React.useState<string[]>([]);

  const [collectionsOpen, setCollectionsOpen] = React.useState(false);
  const [collectionQuery, setCollectionQuery] = React.useState("");

  const filteredCollections = React.useMemo(() => {
    const query = collectionQuery.trim().toLocaleLowerCase();
    if (!query) return availableCollections;
    return availableCollections.filter((col) =>
      getCollectionLabel(col).toLocaleLowerCase().includes(query),
    );
  }, [availableCollections, collectionQuery]);

  const allProductTypes = React.useMemo(() => {
    const unique = new Map<string, string>();
    for (const item of [
      ...PRODUCT_TYPES,
      ...customTypes,
      ...(productType.trim() ? [productType.trim()] : []),
    ]) {
      const key = item.toLocaleLowerCase();
      if (!unique.has(key)) unique.set(key, item);
    }
    return Array.from(unique.values());
  }, [customTypes, productType]);

  const trimmedTypeQuery = typeQuery.trim();
  const filteredProductTypes = allProductTypes.filter((type) =>
    type.toLocaleLowerCase().includes(trimmedTypeQuery.toLocaleLowerCase()),
  );
  const canAddCustomType =
    Boolean(trimmedTypeQuery) &&
    !allProductTypes.some(
      (type) => type.toLocaleLowerCase() === trimmedTypeQuery.toLocaleLowerCase(),
    );

  function handleSelectType(nextType: string) {
    if (productType.toLocaleLowerCase() === nextType.toLocaleLowerCase()) {
      onProductTypeChange("");
    } else {
      if (
        !PRODUCT_TYPES.some(
          (item) => item.toLocaleLowerCase() === nextType.toLocaleLowerCase(),
        )
      ) {
        setCustomTypes((prev) =>
          prev.some(
            (item) => item.toLocaleLowerCase() === nextType.toLocaleLowerCase(),
          )
            ? prev
            : [...prev, nextType],
        );
      }
      onProductTypeChange(nextType);
    }
    setTypeQuery("");
    setTypeOpen(false);
  }

  const selectedCategory = categories.find((cat) => cat.id === category);
  const selectedCategoryLabel = selectedCategory
    ? getCategoryLabel(selectedCategory)
    : null;

  const selectedBrand = brands.find((b) => b.id === vendor);
  const selectedBrandLabel = selectedBrand?.name || null;

  const selectableCollections = availableCollections.filter(
    (col) => !collections.includes(col.id),
  );

  async function loadTags() {
    if (tagsLoaded || isLoadingTags) return;
    setIsLoadingTags(true);
    setTagError("");
    try {
      const result = await fetchTags();
      const unique = new Map<string, ApiTag>();
      for (const item of result) {
        const key = item.value.trim().toLocaleLowerCase();
        if (key && !unique.has(key)) unique.set(key, item);
      }
      setTagOptions(Array.from(unique.values()));
      setTagsLoaded(true);
    } catch (error) {
      setTagError(error instanceof ApiError ? error.message : "Could not load tags.");
    } finally {
      setIsLoadingTags(false);
    }
  }

  const matchingTags = tagOptions.filter(
    (option) =>
      option.value.toLocaleLowerCase().includes(tagInput.trim().toLocaleLowerCase()) &&
      !tags.some(
        (selected) =>
          selected.trim().toLocaleLowerCase() === option.value.trim().toLocaleLowerCase(),
      ),
  );

  function addSelectedTag(value: string) {
    const trimmed = value.trim();
    if (
      !trimmed ||
      tags.some((selected) => selected.trim().toLocaleLowerCase() === trimmed.toLocaleLowerCase())
    ) {
      return;
    }
    onAddTag?.(trimmed);
    setTagInput("");
  }

  async function confirmTag() {
    const value = tagInput.trim();
    if (!value || isCreatingTag) return;
    const existing = tagOptions.find(
      (option) => option.value.trim().toLocaleLowerCase() === value.toLocaleLowerCase(),
    );
    if (existing) {
      addSelectedTag(existing.value);
      return;
    }
    if (!onCreateTag) return;
    setIsCreatingTag(true);
    setTagError("");
    try {
      const created = await onCreateTag(value);
      setTagOptions((current) =>
        current.some((option) => option.value.toLocaleLowerCase() === created.value.toLocaleLowerCase())
          ? current
          : [...current, created],
      );
      addSelectedTag(created.value);
    } catch (error) {
      setTagError(error instanceof ApiError ? error.message : "Could not create tag.");
    } finally {
      setIsCreatingTag(false);
    }
  }

  return (
    <AdminCard
      title="Product organization"
      headerAction={
        <span
          title="Categorize and group this product for storefront discovery"
          className="inline-flex h-6 w-6 items-center justify-center rounded-md text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-600"
        >
          <Info className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      }
    >
      <div className="flex flex-col gap-4">
        {/* Category */}
        <FormField
          label="Category"
          helpText="Determines tax rates and adds metafields."
          rightLabelAction={
            category ? (
              <button
                type="button"
                onClick={() => onCategoryChange("")}
                className="cursor-pointer text-[11.5px] font-medium text-neutral-400 transition-colors hover:text-neutral-700"
              >
                Clear
              </button>
            ) : undefined
          }
        >
          <Select value={category} onValueChange={(val) => onCategoryChange(val || "")}>
            <SelectTrigger aria-label="Category" className={SELECT_TRIGGER_CLASS}>
              <span className="flex min-w-0 items-center gap-2.5">
                <FolderTree className="h-4 w-4 shrink-0 text-neutral-400" aria-hidden="true" />
                <SelectValue
                  className={`truncate ${
                    selectedCategoryLabel
                      ? "font-medium text-neutral-900"
                      : "font-normal text-neutral-400"
                  }`}
                >
                  {selectedCategoryLabel
                    ? selectedCategoryLabel
                    : category
                      ? "Loading category..."
                      : categories.length > 0
                        ? "Choose a category"
                        : "No categories available"}
                </SelectValue>
              </span>
            </SelectTrigger>
            <SelectContent
              align="start"
              alignItemWithTrigger={false}
              sideOffset={6}
              className={SELECT_CONTENT_CLASS}
            >
              {categories.length === 0 ? (
                <p className="px-2.5 py-2.5 text-[12.5px] text-neutral-500">
                  No categories found
                </p>
              ) : (
                categories.map((cat) => {
                  const label = getCategoryLabel(cat);
                  return (
                    <SelectItem
                      key={cat.id}
                      value={cat.id}
                      className={`${SELECT_ITEM_CLASS} ${
                        category === cat.id ? "bg-neutral-50 font-medium text-neutral-900" : ""
                      }`}
                    >
                      <span className="truncate">{label}</span>
                    </SelectItem>
                  );
                })
              )}
            </SelectContent>
          </Select>
        </FormField>

        {/* Product type (optional, searchable & addable) */}
        <FormField
          label={
            <span>
              Product type{" "}
              <span className="font-normal text-neutral-400">(optional)</span>
            </span>
          }
          rightLabelAction={
            productType ? (
              <button
                type="button"
                onClick={() => onProductTypeChange("")}
                className="cursor-pointer text-[11.5px] font-medium text-neutral-400 transition-colors hover:text-neutral-700"
              >
                Clear
              </button>
            ) : undefined
          }
        >
          <Popover.Root
            open={typeOpen}
            onOpenChange={(open) => {
              setTypeOpen(open);
              if (!open) setTypeQuery("");
            }}
          >
            <Popover.Trigger
              type="button"
              aria-label="Product type"
              className="flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-white px-3 text-[13px] text-neutral-900 shadow-xs outline-none transition-all hover:border-neutral-300 hover:bg-neutral-50/60 focus-visible:border-neutral-400 focus-visible:ring-2 focus-visible:ring-neutral-900/10"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Layers
                  className="h-4 w-4 shrink-0 text-neutral-400"
                  aria-hidden="true"
                />
                <span
                  className={`truncate ${
                    productType
                      ? "font-medium text-neutral-900"
                      : "font-normal text-neutral-400"
                  }`}
                >
                  {productType || "Select or add product type"}
                </span>
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-neutral-500 transition-transform ${
                  typeOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </Popover.Trigger>

            <Popover.Portal>
              <Popover.Positioner
                side="bottom"
                align="start"
                sideOffset={6}
                className="z-50"
              >
                <Popover.Popup className="w-(--anchor-width) min-w-60 overflow-hidden rounded-xl border border-neutral-200/90 bg-white shadow-lg ring-1 ring-black/5 outline-none">
                  {/* Top search / add input matching design */}
                  <div className="flex items-center gap-2.5 border-b border-neutral-100 px-3.5 py-2.5">
                    <SearchPlusIcon className="h-4 w-4 shrink-0 text-neutral-500" />
                    <input
                      type="text"
                      autoFocus
                      value={typeQuery}
                      onChange={(e) => setTypeQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && trimmedTypeQuery) {
                          e.preventDefault();
                          handleSelectType(trimmedTypeQuery);
                        }
                        if (e.key === "Escape") {
                          setTypeOpen(false);
                        }
                      }}
                      placeholder="Search or add product type"
                      aria-label="Search or add product type"
                      className="w-full min-w-0 bg-transparent text-[13px] text-neutral-900 outline-none placeholder:text-neutral-400"
                    />
                  </div>

                  {/* Options list */}
                  <div className="max-h-56 overflow-y-auto p-1.5">
                    {canAddCustomType && (
                      <button
                        type="button"
                        onClick={() => handleSelectType(trimmedTypeQuery)}
                        className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium text-neutral-900 transition-colors hover:bg-neutral-100/90"
                      >
                        <Plus className="h-3.5 w-3.5 shrink-0 text-neutral-500" />
                        <span className="truncate">
                          Add &ldquo;{trimmedTypeQuery}&rdquo;
                        </span>
                      </button>
                    )}

                    {filteredProductTypes.map((type) => {
                      const isSelected =
                        productType.toLocaleLowerCase() ===
                        type.toLocaleLowerCase();
                      return (
                        <button
                          key={type}
                          type="button"
                          onClick={() => handleSelectType(type)}
                          className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-[13px] transition-colors hover:bg-neutral-100/90 ${
                            isSelected
                              ? "bg-neutral-50 font-medium text-neutral-900"
                              : "font-normal text-neutral-800"
                          }`}
                        >
                          <span className="truncate">{type}</span>
                          {isSelected && (
                            <Check
                              className="h-3.5 w-3.5 shrink-0 text-neutral-900"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}

                    {filteredProductTypes.length === 0 && !canAddCustomType && (
                      <p className="px-3 py-2.5 text-[12.5px] text-neutral-500">
                        No product types found.
                      </p>
                    )}
                  </div>
                </Popover.Popup>
              </Popover.Positioner>
            </Popover.Portal>
          </Popover.Root>
        </FormField>

        {/* Brand / Vendor */}
        <FormField
          label="Brand / Vendor"
          rightLabelAction={
            vendor ? (
              <button
                type="button"
                onClick={() => onVendorChange("")}
                className="cursor-pointer text-[11.5px] font-medium text-neutral-400 transition-colors hover:text-neutral-700"
              >
                Clear
              </button>
            ) : undefined
          }
        >
          <Select value={vendor} onValueChange={(val) => onVendorChange(val || "")}>
            <SelectTrigger aria-label="Brand or Vendor" className={SELECT_TRIGGER_CLASS}>
              <span className="flex min-w-0 items-center gap-2.5">
                <Award className="h-4 w-4 shrink-0 text-neutral-400" aria-hidden="true" />
                <SelectValue
                  className={`truncate ${
                    selectedBrandLabel
                      ? "font-medium text-neutral-900"
                      : "font-normal text-neutral-400"
                  }`}
                >
                  {selectedBrandLabel
                    ? selectedBrandLabel
                    : vendor
                      ? "Loading brand..."
                      : brands.length > 0
                        ? "Select a brand"
                        : "No brands available"}
                </SelectValue>
              </span>
            </SelectTrigger>
            <SelectContent
              align="start"
              alignItemWithTrigger={false}
              sideOffset={6}
              className={SELECT_CONTENT_CLASS}
            >
              {brands.length === 0 ? (
                <p className="px-2.5 py-2.5 text-[12.5px] text-neutral-500">
                  No brands found
                </p>
              ) : (
                brands.map((b) => (
                  <SelectItem
                    key={b.id}
                    value={b.id}
                    className={`${SELECT_ITEM_CLASS} ${
                      vendor === b.id ? "bg-neutral-50 font-medium text-neutral-900" : ""
                    }`}
                  >
                    <span className="truncate">{b.name}</span>
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
        </FormField>

        {/* Collections */}
        <FormField label="Collections">
          {collections.length > 0 && (
            <div className="mb-2 flex flex-wrap items-center gap-1.5">
              {collections.map((colId) => {
                const matched = availableCollections.find((c) => c.id === colId);
                const label = matched ? getCollectionLabel(matched) : "Loading...";
                const thumbUrl = matched ? getCollectionImageUrl(matched) : null;
                return (
                  <span
                    key={colId}
                    className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-50 py-0.5 pl-1 pr-2 text-[12px] font-medium text-neutral-700"
                  >
                    <CollectionThumbnail src={thumbUrl} alt={label} size="sm" />
                    <span className="max-w-40 truncate">{label}</span>
                    {onRemoveCollection && (
                      <button
                        type="button"
                        aria-label={`Remove ${label}`}
                        onClick={() => onRemoveCollection(colId)}
                        className="cursor-pointer rounded-full p-0.5 text-neutral-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </span>
                );
              })}
            </div>
          )}

          <Popover.Root
            open={collectionsOpen}
            onOpenChange={(open) => {
              setCollectionsOpen(open);
              if (!open) setCollectionQuery("");
            }}
          >
            <Popover.Trigger
              type="button"
              aria-label="Add to collection"
              className="flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-white px-3 text-[13px] text-neutral-900 shadow-xs outline-none transition-all hover:border-neutral-300 hover:bg-neutral-50/60 focus-visible:border-neutral-400 focus-visible:ring-2 focus-visible:ring-neutral-900/10"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <LayoutGrid
                  className="h-4 w-4 shrink-0 text-neutral-400"
                  aria-hidden="true"
                />
                <span
                  className={`truncate ${
                    availableCollections.length > 0
                      ? "font-normal text-neutral-500"
                      : "font-normal text-neutral-400"
                  }`}
                >
                  {availableCollections.length === 0
                    ? "No collections available"
                    : selectableCollections.length === 0
                      ? "All collections added"
                      : "Search or add to collection"}
                </span>
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-neutral-500 transition-transform ${
                  collectionsOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </Popover.Trigger>

            <Popover.Portal>
              <Popover.Positioner
                side="bottom"
                align="start"
                sideOffset={6}
                className="z-50"
              >
                <Popover.Popup className="w-(--anchor-width) min-w-60 overflow-hidden rounded-xl border border-neutral-200/90 bg-white shadow-lg ring-1 ring-black/5 outline-none">
                  {/* Top search input matching Product type dropdown */}
                  <div className="flex items-center gap-2.5 border-b border-neutral-100 px-3.5 py-2.5">
                    <SearchPlusIcon className="h-4 w-4 shrink-0 text-neutral-500" />
                    <input
                      type="text"
                      autoFocus
                      value={collectionQuery}
                      onChange={(e) => setCollectionQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          setCollectionsOpen(false);
                        }
                      }}
                      placeholder="Search collections"
                      aria-label="Search collections"
                      className="w-full min-w-0 bg-transparent text-[13px] text-neutral-900 outline-none placeholder:text-neutral-400"
                    />
                  </div>

                  {/* Collections list with thumbnail images */}
                  <div className="max-h-60 overflow-y-auto p-1.5">
                    {filteredCollections.length === 0 ? (
                      <p className="px-3 py-2.5 text-[12.5px] text-neutral-500">
                        {collectionQuery.trim()
                          ? `No collections match “${collectionQuery.trim()}”.`
                          : "No collections found."}
                      </p>
                    ) : (
                      filteredCollections.map((col) => {
                        const label = getCollectionLabel(col);
                        const thumbUrl = getCollectionImageUrl(col);
                        const isSelected = collections.includes(col.id);
                        return (
                          <button
                            key={col.id}
                            type="button"
                            onClick={() => {
                              if (isSelected) {
                                onRemoveCollection?.(col.id);
                              } else {
                                onAddCollection?.(col.id);
                              }
                            }}
                            className={`flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors hover:bg-neutral-100/90 ${
                              isSelected
                                ? "bg-neutral-50 font-medium text-neutral-900"
                                : "font-normal text-neutral-800"
                            }`}
                          >
                            <span className="flex min-w-0 items-center gap-2.5">
                              <CollectionThumbnail
                                src={thumbUrl}
                                alt={label}
                                size="md"
                              />
                              <span className="truncate">{label}</span>
                            </span>
                            {isSelected && (
                              <Check
                                className="h-3.5 w-3.5 shrink-0 text-neutral-900"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>
                </Popover.Popup>
              </Popover.Positioner>
            </Popover.Portal>
          </Popover.Root>
        </FormField>

        {/* Tags */}
        <FormField label="Tags">
          {tags.length > 0 && (
            <div className="mb-2 flex flex-wrap items-center gap-1.5">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-[12px] font-medium text-neutral-700"
                >
                  <span>{tag}</span>
                  {onRemoveTag && (
                    <button
                      type="button"
                      aria-label={`Remove ${tag}`}
                      onClick={() => onRemoveTag(tag)}
                      className="cursor-pointer rounded-full p-0.5 text-neutral-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </span>
              ))}
            </div>
          )}
          <div className="relative">
            <Tag
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
            />
            <Input
              value={tagInput}
              onFocus={() => {
                setTagMenuOpen(true);
                void loadTags();
              }}
              onChange={(e) => {
                setTagInput(e.target.value);
                setTagMenuOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void confirmTag();
                }
                if (e.key === "Backspace" && !tagInput && tags.length) {
                  onRemoveTag?.(tags[tags.length - 1]);
                }
                if (e.key === "Escape") setTagMenuOpen(false);
              }}
              onBlur={() => window.setTimeout(() => setTagMenuOpen(false), 120)}
              placeholder="Search or add a tag"
              className="h-10 rounded-lg border-neutral-200 bg-white pl-9.5 text-[13px] shadow-xs transition-all placeholder:text-neutral-400 hover:border-neutral-300 focus-visible:border-neutral-400 focus-visible:ring-2 focus-visible:ring-neutral-900/10"
              aria-expanded={tagMenuOpen}
              aria-autocomplete="list"
            />
            {tagMenuOpen && (
              <div className="absolute z-20 mt-1.5 max-h-52 w-full overflow-auto rounded-xl border border-neutral-200/90 bg-white p-1.5 shadow-lg ring-1 ring-black/5">
                {isLoadingTags ? (
                  <p className="px-2.5 py-2 text-[12.5px] text-neutral-500">
                    Loading tags…
                  </p>
                ) : null}
                {!isLoadingTags &&
                  matchingTags.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => addSelectedTag(option.value)}
                      className="block w-full cursor-pointer rounded-lg px-2.5 py-2 text-left text-[13px] text-neutral-800 transition-colors hover:bg-neutral-100/90 hover:text-neutral-900"
                    >
                      {option.value}
                    </button>
                  ))}
                {!isLoadingTags &&
                  tagInput.trim() &&
                  !tags.some(
                    (selected) => selected.toLowerCase() === tagInput.trim().toLowerCase(),
                  ) &&
                  !tagOptions.some(
                    (option) => option.value.toLowerCase() === tagInput.trim().toLowerCase(),
                  ) && (
                    <button
                      type="button"
                      disabled={isCreatingTag}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => void confirmTag()}
                      className="block w-full cursor-pointer rounded-lg px-2.5 py-2 text-left text-[13px] font-medium text-blue-700 transition-colors hover:bg-blue-50/70"
                    >
                      {isCreatingTag ? "Creating tag…" : `Create “${tagInput.trim()}”`}
                    </button>
                  )}
                {!isLoadingTags && !tagInput.trim() && matchingTags.length === 0 && (
                  <p className="px-2.5 py-2 text-[12.5px] text-neutral-500">
                    No more tags available.
                  </p>
                )}
              </div>
            )}
          </div>
          {tagError && (
            <p role="alert" className="mt-1.5 text-[12px] font-medium text-rose-600">
              {tagError}
            </p>
          )}
        </FormField>
      </div>
    </AdminCard>
  );
}
