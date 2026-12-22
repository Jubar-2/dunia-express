"use client";

import * as React from "react";
import { ExternalLink, Image as ImageIcon, Star } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { StatusBadge } from "@/components/common/status-badge";
import { resolveMediaUrl } from "@/lib/api-client";
import { BrandRowActions } from "./BrandRowActions";
import type { Brand } from "../_types/brand.types";

export interface BrandTableProps {
  brands: Brand[];
  checked: boolean[];
  allChecked: boolean;
  someChecked: boolean;
  onToggleAll: () => void;
  onToggleOne: (index: number) => void;
  showColumn?: (key: string) => boolean;
  onEdit: (brand: Brand) => void;
  onDelete: (brand: Brand) => void;
}

function cleanWebsiteDisplay(url: string | null): string {
  if (!url) return "";
  return url.replace(/^https?:\/\//i, "").replace(/\/$/, "");
}

function formatBrandDate(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

export function BrandTable({
  brands,
  checked,
  allChecked,
  someChecked,
  onToggleAll,
  onToggleOne,
  showColumn = () => true,
  onEdit,
  onDelete,
}: BrandTableProps) {
  const [failedLogos, setFailedLogos] = React.useState<Set<string>>(
    () => new Set(),
  );

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full border-collapse text-left text-[12px]">
        <thead>
          <tr className="border-b border-neutral-200 bg-neutral-50/70 text-[12px] font-medium text-neutral-500">
            <th className="w-10 py-2.5 pl-4 pr-2 text-left align-middle">
              <Checkbox
                checked={allChecked}
                onCheckedChange={onToggleAll}
                className={someChecked && !allChecked ? "opacity-70" : undefined}
                aria-label="Select all brands"
              />
            </th>

            {showColumn("brand") && (
              <th className="py-2.5 px-3 text-left font-medium text-[12px]">
                Brand
              </th>
            )}

            {showColumn("website") && (
              <th className="py-2.5 px-3 text-left font-medium text-[12px]">
                Website
              </th>
            )}

            {showColumn("products") && (
              <th className="py-2.5 px-3 text-right font-medium text-[12px]">
                Products
              </th>
            )}

            {showColumn("featured") && (
              <th className="py-2.5 px-3 text-left font-medium text-[12px]">
                Featured
              </th>
            )}

            {showColumn("status") && (
              <th className="py-2.5 px-3 text-left font-medium text-[12px]">
                Status
              </th>
            )}

            {showColumn("createdAt") && (
              <th className="hidden py-2.5 px-3 text-left font-medium text-[12px] md:table-cell">
                Created At
              </th>
            )}

            {showColumn("updatedAt") && (
              <th className="hidden py-2.5 px-3 text-left font-medium text-[12px] lg:table-cell">
                Updated At
              </th>
            )}

            {showColumn("actions") && (
              <th className="w-12 py-2.5 pr-4 pl-2 text-right font-medium text-[12px]">
                <span className="sr-only">Actions</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-100">
          {brands.map((brand, idx) => {
            const logoUrl = brand.logo ? resolveMediaUrl(brand.logo) : "";
            const showLogo = Boolean(logoUrl) && !failedLogos.has(brand.id);

            return (
              <tr
                key={brand.id}
                className="border-b border-neutral-100 text-[12px] transition-colors last:border-0 hover:bg-neutral-50/70"
              >
                <td className="w-10 py-2.5 pl-4 pr-2 align-middle">
                  <Checkbox
                    checked={!!checked[idx]}
                    onCheckedChange={() => onToggleOne(idx)}
                    aria-label={`Select ${brand.name}`}
                  />
                </td>

                {showColumn("brand") && (
                  <td className="py-2.5 px-3 align-middle">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-md border border-neutral-200 bg-neutral-100">
                        {showLogo ? (
                          <img
                            src={logoUrl}
                            alt={brand.name}
                            onError={() =>
                              setFailedLogos((prev) => {
                                const next = new Set(prev);
                                next.add(brand.id);
                                return next;
                              })
                            }
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <ImageIcon
                            className="h-3.5 w-3.5 text-neutral-400"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onEdit(brand)}
                        className="truncate text-left font-medium text-neutral-900 hover:underline"
                      >
                        {brand.name}
                      </button>
                    </div>
                  </td>
                )}

                {showColumn("website") && (
                  <td className="py-2.5 px-3 align-middle">
                    {brand.siteUrl ? (
                      <a
                        href={brand.siteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-neutral-700 hover:text-neutral-900 hover:underline"
                      >
                        <span className="max-w-[180px] truncate">
                          {cleanWebsiteDisplay(brand.siteUrl)}
                        </span>
                        <ExternalLink className="h-3 w-3 shrink-0 text-neutral-400" />
                      </a>
                    ) : (
                      <span className="text-neutral-400">—</span>
                    )}
                  </td>
                )}

                {showColumn("products") && (
                  <td className="py-2.5 px-3 text-right align-middle font-mono font-medium text-neutral-800">
                    {brand.productsCount}
                  </td>
                )}

                {showColumn("featured") && (
                  <td className="py-2.5 px-3 align-middle">
                    {brand.featured === "featured" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-inset ring-amber-200">
                        <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                        Featured
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-neutral-100 px-2 py-0.5 text-[11px] font-medium text-neutral-600">
                        Standard
                      </span>
                    )}
                  </td>
                )}

                {showColumn("status") && (
                  <td className="py-2.5 px-3 align-middle">
                    <StatusBadge
                      variant={brand.status === "active" ? "active" : "archived"}
                      status={brand.status === "active" ? "Active" : "Inactive"}
                      size="sm"
                      className="text-[11px]"
                    />
                  </td>
                )}

                {showColumn("createdAt") && (
                  <td className="hidden py-2.5 px-3 align-middle text-neutral-500 md:table-cell">
                    {formatBrandDate(brand.createdAt)}
                  </td>
                )}

                {showColumn("updatedAt") && (
                  <td className="hidden py-2.5 px-3 align-middle text-neutral-500 lg:table-cell">
                    {formatBrandDate(brand.updatedAt)}
                  </td>
                )}

                {showColumn("actions") && (
                  <td className="w-12 py-2.5 pr-4 pl-2 text-right align-middle">
                    <BrandRowActions
                      brand={brand}
                      onEdit={onEdit}
                      onDelete={onDelete}
                    />
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
