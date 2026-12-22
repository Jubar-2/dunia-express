"use client";

import * as React from "react";
import { Image as ImageIcon } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { resolveMediaUrl } from "@/lib/api-client";
import { CategoryRowActions } from "./category-row-actions";
import type { CategoryTableRowProps } from "../../_types/category.types";

const isValidCssColor = (val: string | null): boolean => {
  if (!val) return false;
  const trimmed = val.trim();
  return (
    /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(trimmed) ||
    /^(rgb|hsl)a?\(/i.test(trimmed)
  );
};

export function CategoryTableRow({
  category,
  index,
  isChecked,
  onToggle,
  showColumn = () => true,
  onEdit,
  onDelete,
}: CategoryTableRowProps) {
  const [imageFailed, setImageFailed] = React.useState(false);
  const imageUrl = category.image ? resolveMediaUrl(category.image) : "";
  const showImage = Boolean(imageUrl) && !imageFailed;
  const swatchColor = isValidCssColor(category.color)
    ? category.color!.trim()
    : undefined;

  return (
    <tr className="border-b border-neutral-100 last:border-0 hover:bg-neutral-50/70 transition-colors text-[12px]">
      <td className="w-10 py-2.5 pl-4 pr-2 align-middle">
        <Checkbox
          checked={isChecked}
          onCheckedChange={() => onToggle(index)}
        />
      </td>

      {showColumn("title") && (
        <td className="py-2.5 px-3 align-middle text-[12px]">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-md border border-neutral-200 bg-neutral-100"
              style={
                !showImage && swatchColor
                  ? { backgroundColor: swatchColor }
                  : undefined
              }
            >
              {showImage ? (
                <img
                  src={imageUrl}
                  alt={category.label}
                  onError={() => setImageFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : !swatchColor ? (
                <ImageIcon
                  className="h-3.5 w-3.5 text-neutral-400"
                  aria-hidden="true"
                />
              ) : null}
            </div>
            <div className="min-w-0">
              <button
                type="button"
                onClick={() => onEdit(category)}
                className="font-medium text-[12px] text-neutral-900 hover:underline cursor-pointer block truncate text-left"
              >
                {category.label}
              </button>
              <span className="text-[11px] font-mono text-neutral-400 block truncate">
                {category.id}
              </span>
            </div>
          </div>
        </td>
      )}

      {showColumn("color") && (
        <td className="py-2.5 px-3 align-middle text-[12px]">
          {category.color ? (
            <div className="inline-flex items-center gap-1.5">
              {swatchColor && (
                <span
                  className="h-3.5 w-3.5 rounded-sm border border-neutral-200 shrink-0"
                  style={{ backgroundColor: swatchColor }}
                />
              )}
              <span className="font-mono text-[11px] text-neutral-700">
                {category.color}
              </span>
            </div>
          ) : (
            <span className="text-neutral-400">—</span>
          )}
        </td>
      )}

      {showColumn("parent") && (
        <td className="py-2.5 px-3 text-[12px] text-neutral-600 align-middle">
          {category.parentId ? (
            <span className="inline-flex items-center gap-1 rounded bg-neutral-100 px-2 py-0.5 text-[11px] font-medium text-neutral-700">
              {category.parentLabel || category.parentId}
            </span>
          ) : (
            <span className="text-neutral-400 italic text-[12px]">
              — (Root)
            </span>
          )}
        </td>
      )}

      {showColumn("layer") && (
        <td className="py-2.5 px-3 text-center font-mono text-[12px] text-neutral-700 align-middle">
          {category.layer}
        </td>
      )}

      {showColumn("products") && (
        <td className="py-2.5 px-3 text-right text-[12px] font-mono font-medium text-neutral-800 align-middle">
          {category.productsCount}
        </td>
      )}

      {showColumn("seo") && (
        <td className="py-2.5 px-3 text-[12px] text-neutral-600 align-middle hidden lg:table-cell max-w-[200px]">
          <span className="block truncate">
            {category.metaTitle || (
              <span className="text-neutral-400">—</span>
            )}
          </span>
        </td>
      )}

      {showColumn("actions") && (
        <td className="w-12 py-2.5 pr-4 pl-2 text-right align-middle">
          <CategoryRowActions
            category={category}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        </td>
      )}
    </tr>
  );
}
