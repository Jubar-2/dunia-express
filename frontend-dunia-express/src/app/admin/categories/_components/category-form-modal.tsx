"use client";

import * as React from "react";
import { X, Upload, Loader2, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { resolveMediaUrl } from "@/lib/api-client";
import { uploadProductImages } from "../../products/_api/products.api";
import type { Category, CategoryFormData } from "../_types/category.types";

export interface CategoryFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: CategoryFormData, editingId?: string) => Promise<void>;
  editingCategory?: Category | null;
  existingCategories: Category[];
  saving?: boolean;
}

const COLOR_PRESETS = [
  "#3B82F6",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#8B5CF6",
  "#EC4899",
  "#06B6D4",
  "#171717",
];

const HEX_COLOR_REGEX = /^#[0-9a-f]{6}$/i;

function getExcludedIds(
  categories: Category[],
  editingId?: string,
): Set<string> {
  const excluded = new Set<string>();
  if (!editingId) return excluded;

  const childrenMap = new Map<string, string[]>();
  for (const cat of categories) {
    if (!cat.parentId) continue;
    const list = childrenMap.get(cat.parentId) ?? [];
    list.push(cat.id);
    childrenMap.set(cat.parentId, list);
  }

  const stack = [editingId];
  while (stack.length > 0) {
    const current = stack.pop()!;
    if (excluded.has(current)) continue;
    excluded.add(current);
    const children = childrenMap.get(current) ?? [];
    for (const childId of children) stack.push(childId);
  }

  return excluded;
}

function buildHierarchicalOptions(
  categories: Category[],
  excludedIds: Set<string>,
): Array<{ category: Category; depth: number; displayLabel: string }> {
  const available = categories.filter((c) => !excludedIds.has(c.id));
  const availableIds = new Set(available.map((c) => c.id));
  const childrenMap = new Map<string | null, Category[]>();

  for (const cat of available) {
    const parentKey =
      cat.parentId && availableIds.has(cat.parentId) ? cat.parentId : null;
    const list = childrenMap.get(parentKey) ?? [];
    list.push(cat);
    childrenMap.set(parentKey, list);
  }

  for (const list of childrenMap.values()) {
    list.sort((a, b) => a.label.localeCompare(b.label));
  }

  const result: Array<{
    category: Category;
    depth: number;
    displayLabel: string;
  }> = [];
  const visited = new Set<string>();

  const walk = (parentKey: string | null, depth: number) => {
    const nodes = childrenMap.get(parentKey) ?? [];
    for (const node of nodes) {
      if (visited.has(node.id)) continue;
      visited.add(node.id);
      const prefix = depth > 0 ? `${"— ".repeat(depth)}` : "";
      result.push({
        category: node,
        depth,
        displayLabel: `${prefix}${node.label}`,
      });
      walk(node.id, depth + 1);
    }
  };

  walk(null, 0);
  return result;
}

export function CategoryFormModal({
  isOpen,
  onClose,
  onSave,
  editingCategory,
  existingCategories,
  saving = false,
}: CategoryFormModalProps) {
  if (!isOpen) return null;

  return (
    <CategoryFormModalContent
      key={editingCategory?.id ?? "new"}
      onClose={onClose}
      onSave={onSave}
      editingCategory={editingCategory}
      existingCategories={existingCategories}
      saving={saving}
    />
  );
}

function CategoryFormModalContent({
  onClose,
  onSave,
  editingCategory,
  existingCategories,
  saving = false,
}: Omit<CategoryFormModalProps, "isOpen">) {
  const [title, setTitle] = React.useState(editingCategory?.title ?? "");
  const [color, setColor] = React.useState(
    editingCategory ? (editingCategory.color ?? "") : "#3B82F6",
  );
  const [image, setImage] = React.useState(editingCategory?.image ?? "");
  const [parentId, setParentId] = React.useState(
    editingCategory?.parentId ?? "",
  );
  const [metaTitle, setMetaTitle] = React.useState(
    editingCategory?.metaTitle ?? "",
  );
  const [metaDescription, setMetaDescription] = React.useState(
    editingCategory?.metaDescription ?? "",
  );
  const [metaKeywords, setMetaKeywords] = React.useState(
    editingCategory?.metaKeywords ?? "",
  );
  const [uploading, setUploading] = React.useState(false);
  const [formError, setFormError] = React.useState("");
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const excludedIds = React.useMemo(
    () => getExcludedIds(existingCategories, editingCategory?.id),
    [existingCategories, editingCategory?.id],
  );

  const hierarchicalParents = React.useMemo(
    () => buildHierarchicalOptions(existingCategories, excludedIds),
    [existingCategories, excludedIds],
  );

  const computedLayer = React.useMemo(() => {
    if (!parentId) return 0;
    const parent = existingCategories.find((c) => c.id === parentId);
    return parent ? (parent.layer ?? 0) + 1 : 0;
  }, [parentId, existingCategories]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setFormError("");
    try {
      const uploaded = await uploadProductImages([file]);
      if (uploaded[0]?.url) {
        setImage(uploaded[0].url);
      }
    } catch (err) {
      setFormError(
        err instanceof Error && err.message.trim()
          ? err.message
          : "Image upload failed. Please try again.",
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || uploading) return;
    setFormError("");

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFormError("Category title is required.");
      return;
    }

    if (editingCategory && excludedIds.has(parentId)) {
      setFormError("Cannot assign a category or its descendant as parent.");
      return;
    }

    try {
      await onSave(
        {
          title: trimmedTitle,
          color: color.trim(),
          image: image.trim(),
          parentId,
          metaTitle: metaTitle.trim(),
          metaDescription: metaDescription.trim(),
          metaKeywords: metaKeywords.trim(),
        },
        editingCategory?.id,
      );
      onClose();
    } catch (err) {
      setFormError(
        err instanceof Error && err.message.trim()
          ? err.message
          : "Could not save category. Please try again.",
      );
    }
  };

  const previewUrl = image ? resolveMediaUrl(image) : "";
  const pickerColorValue = HEX_COLOR_REGEX.test(color.trim())
    ? color.trim()
    : "#3B82F6";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-neutral-900/40 backdrop-blur-xs transition-opacity"
        onClick={() => {
          if (!saving) onClose();
        }}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-modal-title"
        className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-neutral-200 bg-white p-6 shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-neutral-100 pb-3.5">
          <div>
            <h2
              id="category-modal-title"
              className="text-base font-semibold text-neutral-900"
            >
              {editingCategory ? "Edit category" : "Add category"}
            </h2>
            <p className="mt-0.5 text-xs text-neutral-500">
              {editingCategory
                ? "Update category title, hierarchy, media, and SEO metadata"
                : "Create a new category or nested sub-category"}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close"
            disabled={saving}
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-md text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4 text-xs">
          {formError && (
            <div
              role="alert"
              className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
            >
              {formError}
            </div>
          )}

          {/* Title */}
          <div>
            <label
              htmlFor="category-title-input"
              className="mb-1 block text-xs font-semibold text-neutral-800"
            >
              Title <span className="text-rose-500">*</span>
            </label>
            <Input
              id="category-title-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Electronics"
              required
              maxLength={255}
              className="h-9 text-xs"
            />
          </div>

          {/* Parent Category & Auto Layer */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_110px]">
            <div>
              <label
                htmlFor="category-parent-select"
                className="mb-1 block text-xs font-semibold text-neutral-800"
              >
                Parent Category
              </label>
              <select
                id="category-parent-select"
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="h-9 w-full rounded-md border border-neutral-300 bg-white px-2.5 text-xs text-neutral-800 outline-none focus:border-neutral-900"
              >
                <option value="">None (Root category)</option>
                {hierarchicalParents.map(({ category, displayLabel }) => (
                  <option key={category.id} value={category.id}>
                    {displayLabel} (L{category.layer})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="category-layer-input"
                className="mb-1 block text-xs font-semibold text-neutral-800"
              >
                Layer
              </label>
              <Input
                id="category-layer-input"
                value={computedLayer}
                readOnly
                disabled
                className="h-9 bg-neutral-100 text-center font-mono text-xs text-neutral-600"
              />
            </div>
          </div>

          {/* Color Picker */}
          <div>
            <label
              htmlFor="category-color-input"
              className="mb-1 block text-xs font-semibold text-neutral-800"
            >
              Color
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                aria-label="Pick category color"
                value={pickerColorValue}
                onChange={(e) => setColor(e.target.value.toUpperCase())}
                className="h-9 w-11 shrink-0 cursor-pointer rounded-md border border-neutral-300 bg-white p-0.5"
              />
              <Input
                id="category-color-input"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="#3B82F6"
                className="h-9 flex-1 font-mono text-xs"
              />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {COLOR_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  title={`Use ${preset}`}
                  onClick={() => setColor(preset)}
                  style={{ backgroundColor: preset }}
                  className={`h-6 w-6 rounded-md border transition-transform hover:scale-105 ${
                    color.trim().toLowerCase() === preset.toLowerCase()
                      ? "scale-105 border-white ring-2 ring-neutral-900 ring-offset-1"
                      : "border-neutral-200"
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Image Upload */}
          <div>
            <label
              htmlFor="category-image-input"
              className="mb-1 block text-xs font-semibold text-neutral-800"
            >
              Category Image
            </label>
            <div className="flex items-center gap-2">
              <Input
                id="category-image-input"
                value={image}
                onChange={(e) => setImage(e.target.value)}
                placeholder="https://example.com/category.png or /uploads/..."
                className="h-9 flex-1 text-xs"
              />
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploading || saving}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-neutral-300 bg-white px-3 text-xs font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
              >
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                Upload
              </button>
            </div>
            {previewUrl && (
              <div className="mt-2 flex items-center gap-3 rounded-lg border border-neutral-200 bg-neutral-50 p-2">
                <img
                  src={previewUrl}
                  alt="Category preview"
                  className="h-12 w-12 rounded-md border border-neutral-200 object-cover"
                />
                <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-neutral-600">
                  {image}
                </span>
                <button
                  type="button"
                  aria-label="Remove image"
                  onClick={() => setImage("")}
                  className="rounded p-1 text-neutral-400 hover:bg-neutral-200/70 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* SEO Fields */}
          <div className="border-t border-neutral-100 pt-3">
            <h3 className="mb-3 text-xs font-semibold text-neutral-800">
              SEO Metadata
            </h3>
            <div className="flex flex-col gap-3">
              <div>
                <label
                  htmlFor="category-meta-title-input"
                  className="mb-1 block text-xs font-medium text-neutral-700"
                >
                  Meta Title
                </label>
                <Input
                  id="category-meta-title-input"
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                  placeholder="SEO title for search engines"
                  maxLength={255}
                  className="h-9 text-xs"
                />
              </div>

              <div>
                <label
                  htmlFor="category-meta-description-input"
                  className="mb-1 block text-xs font-medium text-neutral-700"
                >
                  Meta Description
                </label>
                <Textarea
                  id="category-meta-description-input"
                  value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  placeholder="Short SEO description for search results"
                  rows={2}
                  className="resize-none text-xs"
                />
              </div>

              <div>
                <label
                  htmlFor="category-meta-keywords-input"
                  className="mb-1 block text-xs font-medium text-neutral-700"
                >
                  Meta Keywords
                </label>
                <Textarea
                  id="category-meta-keywords-input"
                  value={metaKeywords}
                  onChange={(e) => setMetaKeywords(e.target.value)}
                  placeholder="electronics, gadgets, tech"
                  rows={2}
                  className="resize-none text-xs"
                />
              </div>
            </div>
          </div>

          <div className="mt-2 flex items-center justify-end gap-2 border-t border-neutral-100 pt-3">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="rounded-md border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="inline-flex items-center gap-1.5 rounded-md bg-neutral-900 px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {editingCategory ? "Save changes" : "Create category"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
