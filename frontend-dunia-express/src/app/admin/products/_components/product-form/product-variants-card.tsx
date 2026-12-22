import * as React from "react";
import { AdminCard } from "@/components/common/admin-card";
import { Plus, Trash2, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { resolveMediaUrl } from "@/lib/api-client";
import type { ProductVariantInput } from "../../_types/product-form.types";

export interface VariantOptionItem {
  id: string;
  name: string;
  values: string[];
}

export interface ProductVariantsCardProps {
  defaultPrice?: string;
  variants?: ProductVariantInput[];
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

export function ProductVariantsCard({
  defaultPrice = "0.00",
  variants = [],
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

  return (
    <AdminCard title="Variants">
      {!hasVariants ? (
        <button
          type="button"
          onClick={() => {
            setHasVariants(true);
            syncVariantsFromOptions(options);
          }}
          className="flex items-center gap-1.5 text-sm font-medium text-neutral-700 hover:text-neutral-900 transition-colors"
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
            <div className="overflow-hidden rounded-lg border border-neutral-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-neutral-50 text-neutral-500 border-b border-neutral-200">
                  <tr>
                    <th className="px-3 py-2 font-medium">Variant</th>
                    <th className="px-3 py-2 font-medium">SKU</th>
                    <th className="px-3 py-2 font-medium">Price</th>
                    <th className="px-3 py-2 font-medium">Quantity</th>
                    <th className="px-3 py-2 font-medium">Variant image</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 bg-white">
                  {variants.map((variant, idx) => (
                    <tr key={variant.label || idx}>
                      <td className="px-3 py-2 font-medium text-neutral-800">
                        {variant.label || `Variant ${idx + 1}`}
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          value={variant.sku}
                          onChange={(e) => {
                            const next = variants.map((v, i) =>
                              i === idx ? { ...v, sku: e.target.value } : v
                            );
                            onVariantsChange?.(next);
                          }}
                          className="h-7 text-xs border-neutral-300"
                          aria-invalid={Boolean(fieldErrors[`variants.${idx}.sku`])}
                        />
                        {fieldErrors[`variants.${idx}.sku`] && <span className="mt-1 block text-[10px] text-rose-600">{fieldErrors[`variants.${idx}.sku`]}</span>}
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          value={variant.price}
                          onChange={(e) => {
                            const next = variants.map((v, i) =>
                              i === idx ? { ...v, price: e.target.value } : v
                            );
                            onVariantsChange?.(next);
                          }}
                          className="h-7 w-24 text-xs border-neutral-300"
                          aria-invalid={Boolean(fieldErrors[`variants.${idx}.price`])}
                        />
                        {fieldErrors[`variants.${idx}.price`] && <span className="mt-1 block text-[10px] text-rose-600">{fieldErrors[`variants.${idx}.price`]}</span>}
                      </td>
                      <td className="px-3 py-2">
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
                          className="h-7 w-20 text-xs border-neutral-300"
                          aria-invalid={Boolean(fieldErrors[`variants.${idx}.quantity`])}
                        />
                        {fieldErrors[`variants.${idx}.quantity`] && <span className="mt-1 block text-[10px] text-rose-600">{fieldErrors[`variants.${idx}.quantity`]}</span>}
                      </td>
                      <td className="px-3 py-2">
                        {variant.image && !variant.imageFile && (
                          <div className="mb-1 flex items-center gap-1">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={resolveMediaUrl(variant.image)}
                              alt={variant.label || "Variant"}
                              className="h-8 w-8 rounded border border-neutral-200 object-cover"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                onVariantsChange?.(
                                  variants.map((item, i) =>
                                    i === idx ? { ...item, image: null } : item,
                                  ),
                                )
                              }
                              aria-label={`Remove image from ${variant.label || `variant ${idx + 1}`}`}
                              className="text-neutral-400 hover:text-rose-600"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                        <Input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                          aria-label={`Variant image for ${variant.label || `variant ${idx + 1}`}`}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            onVariantsChange?.(variants.map((v, i) =>
                              i === idx ? { ...v, imageFile: file } : v
                            ));
                          }}
                          className="h-8 w-40 text-[10px] border-neutral-300"
                        />
                        {variant.imageFile && (
                          <span className="mt-1 block max-w-40 truncate text-[10px] text-neutral-500">
                            {variant.imageFile.name}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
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
    </AdminCard>
  );
}
