import * as React from "react";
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
import { Info, X } from "lucide-react";
import { ApiError } from "@/lib/api-client";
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

  const matchingTags = tagOptions.filter((option) =>
    option.value.toLocaleLowerCase().includes(tagInput.trim().toLocaleLowerCase()) &&
    !tags.some((selected) => selected.trim().toLocaleLowerCase() === option.value.trim().toLocaleLowerCase())
  );

  function addSelectedTag(value: string) {
    const trimmed = value.trim();
    if (!trimmed || tags.some((selected) => selected.trim().toLocaleLowerCase() === trimmed.toLocaleLowerCase())) return;
    onAddTag?.(trimmed);
    setTagInput("");
  }

  async function confirmTag() {
    const value = tagInput.trim();
    if (!value || isCreatingTag) return;
    const existing = tagOptions.find((option) => option.value.trim().toLocaleLowerCase() === value.toLocaleLowerCase());
    if (existing) {
      addSelectedTag(existing.value);
      return;
    }
    if (!onCreateTag) return;
    setIsCreatingTag(true);
    setTagError("");
    try {
      const created = await onCreateTag(value);
      setTagOptions((current) => current.some((option) => option.value.toLocaleLowerCase() === created.value.toLocaleLowerCase()) ? current : [...current, created]);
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
      headerAction={<Info className="h-3.5 w-3.5 text-neutral-400" />}
    >
      <div className="flex flex-col gap-3.5">
        <FormField label="Category" helpText="Determines tax rates and adds metafields.">
          <Select value={category} onValueChange={(val) => onCategoryChange(val || "")}>
            <SelectTrigger className="border-neutral-300">
              <SelectValue placeholder={categories.length > 0 ? "Choose a category" : "No categories available"} />
            </SelectTrigger>
            <SelectContent>
              {categories.length === 0 ? (
                <SelectItem value="" disabled>
                  No categories found
                </SelectItem>
              ) : (
                categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.title || cat.label || cat.name || cat.color || cat.slug || cat.id}
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
        </FormField>

        <FormField label="Product type">
          <Select value={productType} onValueChange={(val) => onProductTypeChange(val || "")}>
            <SelectTrigger className="border-neutral-300">
              <SelectValue placeholder="Select or enter type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Face Wash">Face Wash</SelectItem>
              <SelectItem value="Skin Care">Skin Care</SelectItem>
              <SelectItem value="Beauty Care">Beauty Care</SelectItem>
            </SelectContent>
          </Select>
        </FormField>

        <FormField label="Brand / Vendor">
          <Select value={vendor} onValueChange={(val) => onVendorChange(val || "")}>
            <SelectTrigger className="border-neutral-300">
              <SelectValue placeholder={brands.length > 0 ? "Select a brand" : "No brands available"} />
            </SelectTrigger>
            <SelectContent>
              {brands.length === 0 ? (
                <SelectItem value="" disabled>
                  No brands found
                </SelectItem>
              ) : (
                brands.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.name}
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
        </FormField>

        <FormField label="Collections">
          {collections.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
              {collections.map((colId) => {
                const matched = availableCollections.find((c) => c.id === colId);
                const label = matched?.title || matched?.name || colId;
                return (
                  <span
                    key={colId}
                    className="inline-flex items-center gap-1 rounded bg-neutral-100 px-2 py-0.5 text-xs text-neutral-700"
                  >
                    {label}
                    {onRemoveCollection && (
                      <button
                        type="button"
                        onClick={() => onRemoveCollection(colId)}
                        className="hover:text-rose-600"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </span>
                );
              })}
            </div>
          )}
          <Select
            value=""
            onValueChange={(val) => {
              if (val && !collections.includes(val)) {
                onAddCollection?.(val);
              }
            }}
          >
            <SelectTrigger className="border-neutral-300">
              <SelectValue
                placeholder={
                  availableCollections.length > 0
                    ? "Add to collection"
                    : "No collections available"
                }
              />
            </SelectTrigger>
            <SelectContent>
              {availableCollections.length === 0 ? (
                <SelectItem value="" disabled>
                  No collections found
                </SelectItem>
              ) : (
                availableCollections.map((col) => (
                  <SelectItem key={col.id} value={col.id}>
                    {col.title || col.name || col.slug || col.id}
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
        </FormField>

        <FormField label="Tags">
          {tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 mb-2">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-0.5 text-xs text-neutral-700"
                >
                  {tag}
                  {onRemoveTag && (
                    <button
                      type="button"
                      aria-label={`Remove ${tag}`}
                      onClick={() => onRemoveTag(tag)}
                      className="hover:text-rose-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </span>
              ))}
            </div>
          )}
          <div className="relative">
            <Input
              value={tagInput}
              onFocus={() => { setTagMenuOpen(true); void loadTags(); }}
              onChange={(e) => { setTagInput(e.target.value); setTagMenuOpen(true); }}
              onKeyDown={(e) => {
                if (e.key === "Enter") { e.preventDefault(); void confirmTag(); }
                if (e.key === "Backspace" && !tagInput && tags.length) onRemoveTag?.(tags[tags.length - 1]);
                if (e.key === "Escape") setTagMenuOpen(false);
              }}
              onBlur={() => window.setTimeout(() => setTagMenuOpen(false), 120)}
              placeholder="Search or add a tag"
              className="border-neutral-300 text-xs"
              aria-expanded={tagMenuOpen}
              aria-autocomplete="list"
            />
            {tagMenuOpen && (
              <div className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-md border border-neutral-200 bg-white py-1 shadow-lg">
                {isLoadingTags ? <p className="px-3 py-2 text-xs text-neutral-500">Loading tags…</p> : null}
                {!isLoadingTags && matchingTags.map((option) => (
                  <button key={option.id} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => addSelectedTag(option.value)} className="block w-full px-3 py-2 text-left text-xs hover:bg-neutral-100">
                    {option.value}
                  </button>
                ))}
                {!isLoadingTags && tagInput.trim() && !tags.some((selected) => selected.toLowerCase() === tagInput.trim().toLowerCase()) && !tagOptions.some((option) => option.value.toLowerCase() === tagInput.trim().toLowerCase()) && (
                  <button type="button" disabled={isCreatingTag} onMouseDown={(e) => e.preventDefault()} onClick={() => void confirmTag()} className="block w-full px-3 py-2 text-left text-xs text-blue-700 hover:bg-neutral-100">
                    {isCreatingTag ? "Creating tag…" : `Create “${tagInput.trim()}”`}
                  </button>
                )}
                {!isLoadingTags && !tagInput.trim() && matchingTags.length === 0 && <p className="px-3 py-2 text-xs text-neutral-500">No more tags available.</p>}
              </div>
            )}
          </div>
          {tagError && <p role="alert" className="mt-1 text-xs text-rose-600">{tagError}</p>}
        </FormField>
      </div>
    </AdminCard>
  );
}
