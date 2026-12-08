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
import type {
  ApiBrand,
  ApiCategory,
  ApiCollection,
} from "../../_api/products.api";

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
  onRemoveTag,
}: ProductOrganizationCardProps) {
  const [tagInput, setTagInput] = React.useState("");

  function handleAddTagKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && tagInput.trim()) {
      e.preventDefault();
      onAddTag?.(tagInput.trim());
      setTagInput("");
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
                    {cat.name || cat.title || cat.slug || cat.id}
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
          <Input
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={handleAddTagKeyDown}
            placeholder="Vintage, cotton, summer"
            className="border-neutral-300 text-xs"
          />
        </FormField>
      </div>
    </AdminCard>
  );
}
