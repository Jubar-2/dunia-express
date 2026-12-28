import * as React from "react";
import { Image as ImageIcon, Plus, Trash2, X } from "lucide-react";
import { AdminCard } from "@/components/common/admin-card";
import type { MediaItem } from "@/components/common/media-upload";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { resolveMediaUrl } from "@/lib/api-client";
import type { ProductVariantInput } from "../../_types/product-form.types";
import {
  VariantImagePickerModal,
  type SelectedVariantImage,
} from "./variant-image-picker-modal";

export interface VariantOptionItem {
  id: string;
  name: string;
  values: string[];
}

export interface ProductVariantsCardProps {
  defaultPrice?: string;
  variants?: ProductVariantInput[];
  productMedia?: MediaItem[];
  initialOptions?: VariantOptionItem[];
  onOptionsChange?: (options: VariantOptionItem[]) => void;
  onVariantsChange?: (variants: ProductVariantInput[]) => void;
  fieldErrors?: Record<string, string>;
}

function buildCombinations(options: VariantOptionItem[]): string[] {
  const validOptions = options.filter((o) => o.values.length > 0);
  if (validOptions.length === 0) return [];
  return validOptions.reduce<string[]>(
    (acc, opt) =>
      acc.length === 0
        ? opt.values
        : acc.flatMap((prefix) => opt.values.map((val) => `${prefix} / ${val}`)),
    []
  );
}

function VariantImageCell({
  variant,
  label,
  onOpenPicker,
  onRemove,
}: {
  variant: ProductVariantInput;
  label: string;
  onOpenPicker: () => void;
  onRemove: () => void;
}) {
  const filePreviewUrl = React.useMemo(
    () => (variant.imageFile ? URL.createObjectURL(variant.imageFile) : null),
    [variant.imageFile],
  );

  React.useEffect(() => {
    if (!filePreviewUrl) return;
    return () => {
      URL.revokeObjectURL(filePreviewUrl);
    };
  }, [filePreviewUrl]);

  const previewUrl =
    filePreviewUrl ?? (variant.image ? resolveMediaUrl(variant.image) : null);

  if (previewUrl) {
    return (
      <div className="group relative h-10 w-10">
        <button
          type="button"
          onClick={onOpenPicker}
          aria-label={`Change image for ${label}`}
          title={`Change image for ${label}`}
          className="h-10 w-10 cursor-pointer overflow-hidden rounded-lg border border-neutral-200 bg-neutral-50 transition-all hover:border-neutral-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt={label}
            className="h-full w-full object-cover"
          />
        </button>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove image from ${label}`}
          title="Remove image"
          className="absolute -right-1.5 -top-1.5 flex h-4.5 w-4.5 cursor-pointer items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-500 opacity-0 shadow-xs transition-all hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 focus-visible:opacity-100 group-hover:opacity-100"
        >
          <X className="h-2.5 w-2.5" />
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onOpenPicker}
      aria-label={`Select image for ${label}`}
      title={`Select image for ${label}`}
      className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-dashed border-neutral-300 bg-white text-neutral-500 transition-colors hover:border-neutral-400 hover:bg-neutral-50 hover:text-neutral-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400"
    >
      <ImageIcon className="h-4.5 w-4.5" strokeWidth={1.75} />
    </button>
  );
}

export function ProductVariantsCard({
  defaultPrice = "0.00",
  variants = [],
  productMedia = [],
  initialOptions,
  onOptionsChange,
  onVariantsChange,
  fieldErrors = {},
}: ProductVariantsCardProps) {
  const [hasVariants, setHasVariants] = React.useState(Boolean(initialOptions?.length));
  const [options, setOptions] = React.useState<VariantOptionItem[]>(
    initialOptions ?? [{ id: "1", name: "Size", values: ["Small", "Medium", "Large"] }]
  );
  const [newValueByOption, setNewValueByOption] = React.useState<
    Record<string, string>
  >({});
  const [pickerVariantIdx, setPickerVariantIdx] = React.useState<number | null>(
    null,
  );

  const syncVariantsFromOptions = React.useCallback(
    (nextOptions: VariantOptionItem[]) => {
      if (!onVariantsChange) return;
      const combos = buildCombinations(nextOptions);
      const nextVariants: ProductVariantInput[] = combos.map((label) => {
        const existing = variants.find((v) => v.label === label);
        return (
          existing ?? {
            label,
            sku: "",
            barcode: "",
            price: defaultPrice || "0.00",
            quantity: "0",
          }
        );
      });
      onVariantsChange(nextVariants);
    },
    [defaultPrice, onVariantsChange, variants]
  );

  function addOption() {
    const next = [
      ...options,
      { id: Date.now().toString(), name: "Color", values: [] },
    ];
    setOptions(next);
    onOptionsChange?.(next);
  }

  function removeOption(id: string) {
    const next = options.filter((o) => o.id !== id);
    setOptions(next);
    onOptionsChange?.(next);
    syncVariantsFromOptions(next);
  }

  function addOptionValue(optionId: string) {
    const raw = (newValueByOption[optionId] || "").trim();
    if (!raw) return;
    const next = options.map((o) =>
      o.id === optionId && !o.values.includes(raw)
        ? { ...o, values: [...o.values, raw] }
        : o
    );
    setOptions(next);
    onOptionsChange?.(next);
    setNewValueByOption((prev) => ({ ...prev, [optionId]: "" }));
    syncVariantsFromOptions(next);
  }

  function removeOptionValue(optionId: string, val: string) {
    const next = options.map((o) =>
      o.id === optionId
        ? { ...o, values: o.values.filter((v) => v !== val) }
        : o
    );
    setOptions(next);
    onOptionsChange?.(next);
    syncVariantsFromOptions(next);
  }

  function handleSelectVariantImage(selected: SelectedVariantImage) {
    if (pickerVariantIdx === null) return;
    onVariantsChange?.(
      variants.map((variant, idx) => {
        if (idx !== pickerVariantIdx) return variant;
        if (selected.file) {
          return {
            ...variant,
            imageFile: selected.file,
            image: null,
          };
        }
        return {
          ...variant,
          image: selected.url,
          imageFile: undefined,
        };
      }),
    );
  }

  const activePickerVariant =
    pickerVariantIdx !== null ? variants[pickerVariantIdx] ?? null : null;

  return (
    <AdminCard title="Variants">
      {!hasVariants ? (
        <button
          type="button"
          onClick={() => {
            setHasVariants(true);
            syncVariantsFromOptions(options);
          }}
          className="flex items-center gap-1.5 text-[13px] font-medium text-neutral-700 hover:text-neutral-900 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add options like size or color
        </button>
      ) : (
        <div className="space-y-4">
          {options.map((opt) => (
            <div
              key={opt.id}
              className="rounded-lg border border-neutral-200 p-3 bg-neutral-50/50 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <Input
                  value={opt.name}
                  onChange={(e) => {
                    const val = e.target.value;
                    const next = options.map((o) =>
                      o.id === opt.id ? { ...o, name: val } : o
                    );
                    setOptions(next);
                    onOptionsChange?.(next);
                  }}
                  className="h-8 max-w-[200px] bg-white border-neutral-300 font-medium"
                />
                <button
                  type="button"
                  onClick={() => removeOption(opt.id)}
                  className="text-neutral-400 hover:text-rose-600 transition-colors p-1"
                  aria-label="Remove option"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {opt.values.map((v, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700"
                  >
                    {v}
                    <button
                      type="button"
                      onClick={() => removeOptionValue(opt.id, v)}
                      className="text-neutral-400 hover:text-rose-600"
                      aria-label={`Remove ${v}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                <div className="flex items-center gap-1.5">
                  <Input
                    placeholder="Add value"
                    value={newValueByOption[opt.id] || ""}
                    onChange={(e) =>
                      setNewValueByOption((prev) => ({
                        ...prev,
                        [opt.id]: e.target.value,
                      }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addOptionValue(opt.id);
                      }
                    }}
                    className="h-7 w-28 text-xs bg-white border-neutral-300"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => addOptionValue(opt.id)}
                    className="h-7 text-xs border-neutral-300"
                  >
                    Add
                  </Button>
                </div>
              </div>
            </div>
          ))}

          {variants.length > 0 && (
            <div className="overflow-x-auto rounded-lg border border-neutral-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-neutral-50 text-neutral-500 border-b border-neutral-200">
                  <tr>
                    <th className="px-3 py-2 font-medium">Variant</th>
                    <th className="px-3 py-2 font-medium">SKU</th>
                    <th className="px-3 py-2 font-medium">Barcode</th>
                    <th className="px-3 py-2 font-medium">Price</th>
                    <th className="px-3 py-2 font-medium">Quantity</th>
                    <th className="px-3 py-2 font-medium text-center">Variant image</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 bg-white">
                  {variants.map((variant, idx) => {
                    const variantLabel = variant.label || `Variant ${idx + 1}`;
                    return (
                      <tr key={variant.label || idx}>
                        <td className="px-3 py-2.5 font-medium text-neutral-800">
                          {variantLabel}
                        </td>
                        <td className="px-3 py-2.5">
                          <Input
                            value={variant.sku}
                            onChange={(e) => {
                              const next = variants.map((v, i) =>
                                i === idx ? { ...v, sku: e.target.value } : v
                              );
                              onVariantsChange?.(next);
                            }}
                            className="h-8 text-xs border-neutral-300"
                            aria-invalid={Boolean(fieldErrors[`variants.${idx}.sku`])}
                          />
                          {fieldErrors[`variants.${idx}.sku`] && (
                            <span className="mt-1 block text-[11px] font-medium text-rose-600">
                              {fieldErrors[`variants.${idx}.sku`]}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2.5">
                          <Input
                            value={variant.barcode ?? ""}
                            onChange={(e) => {
                              const next = variants.map((v, i) =>
                                i === idx ? { ...v, barcode: e.target.value } : v
                              );
                              onVariantsChange?.(next);
                            }}
                            placeholder="Barcode"
                            aria-label={`Barcode for ${variantLabel}`}
                            className="h-8 min-w-28 text-xs border-neutral-300 tabular-nums"
                            aria-invalid={Boolean(fieldErrors[`variants.${idx}.barcode`])}
                          />
                          {fieldErrors[`variants.${idx}.barcode`] && (
                            <span className="mt-1 block text-[11px] font-medium text-rose-600">
                              {fieldErrors[`variants.${idx}.barcode`]}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2.5">
                          <Input
                            value={variant.price}
                            onChange={(e) => {
                              const next = variants.map((v, i) =>
                                i === idx ? { ...v, price: e.target.value } : v
                              );
                              onVariantsChange?.(next);
                            }}
                            className="h-8 w-24 text-xs border-neutral-300 tabular-nums"
                            aria-invalid={Boolean(fieldErrors[`variants.${idx}.price`])}
                          />
                          {fieldErrors[`variants.${idx}.price`] && (
                            <span className="mt-1 block text-[11px] font-medium text-rose-600">
                              {fieldErrors[`variants.${idx}.price`]}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2.5">
                          <Input
                            type="number"
                            min={0}
                            value={variant.quantity}
                            onChange={(e) => {
                              const next = variants.map((v, i) =>
                                i === idx ? { ...v, quantity: e.target.value } : v
                              );
                              onVariantsChange?.(next);
                            }}
                            className="h-8 w-20 text-xs border-neutral-300 tabular-nums"
                            aria-invalid={Boolean(fieldErrors[`variants.${idx}.quantity`])}
                          />
                          {fieldErrors[`variants.${idx}.quantity`] && (
                            <span className="mt-1 block text-[11px] font-medium text-rose-600">
                              {fieldErrors[`variants.${idx}.quantity`]}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex items-center justify-center">
                            <VariantImageCell
                              variant={variant}
                              label={variantLabel}
                              onOpenPicker={() => setPickerVariantIdx(idx)}
                              onRemove={() =>
                                onVariantsChange?.(
                                  variants.map((item, i) =>
                                    i === idx
                                      ? { ...item, image: null, imageFile: undefined }
                                      : item,
                                  ),
                                )
                              }
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={addOption}
              className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
            >
              <Plus className="h-3.5 w-3.5" />
              Add another option
            </button>
            <button
              type="button"
              onClick={() => {
                setHasVariants(false);
                onVariantsChange?.([]);
              }}
              className="text-xs text-neutral-500 hover:text-neutral-800"
            >
              Cancel variants
            </button>
          </div>
        </div>
      )}

      {pickerVariantIdx !== null && (
        <VariantImagePickerModal
          key={pickerVariantIdx}
          isOpen
          onClose={() => setPickerVariantIdx(null)}
          onSelect={handleSelectVariantImage}
          initialUrl={activePickerVariant?.image}
          productMedia={productMedia}
          variantLabel={
            activePickerVariant
              ? activePickerVariant.label || `Variant ${pickerVariantIdx + 1}`
              : undefined
          }
        />
      )}
    </AdminCard>
  );
}
