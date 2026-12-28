import * as React from "react";
import { Archive, Eye, FileEdit, Star } from "lucide-react";
import { AdminCard } from "@/components/common/admin-card";
import { FormField } from "@/components/common/form-field";
import { StatusBadge } from "@/components/common/status-badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type ProductStatusValue = "active" | "draft" | "archived";

export interface ProductStatusCardProps {
  status: ProductStatusValue;
  featured?: boolean;
  onStatusChange: (status: ProductStatusValue) => void;
  onFeaturedChange?: (featured: boolean) => void;
}

const STATUS_OPTIONS: Array<{
  value: ProductStatusValue;
  label: string;
  description: string;
  helper: string;
  dotClass: string;
  ringClass: string;
  iconBgClass: string;
  iconClass: string;
  Icon: React.ElementType;
}> = [
  {
    value: "active",
    label: "Active",
    description: "Visible and available for sale",
    helper: "Customers can discover and purchase this product.",
    dotClass: "bg-emerald-500",
    ringClass: "ring-emerald-500/20",
    iconBgClass: "bg-emerald-50 border-emerald-100",
    iconClass: "text-emerald-600",
    Icon: Eye,
  },
  {
    value: "draft",
    label: "Draft",
    description: "Hidden from your online store",
    helper: "Only visible to admins while you finish editing.",
    dotClass: "bg-amber-500",
    ringClass: "ring-amber-500/20",
    iconBgClass: "bg-amber-50 border-amber-100",
    iconClass: "text-amber-600",
    Icon: FileEdit,
  },
  {
    value: "archived",
    label: "Archived",
    description: "No longer listed or sold",
    helper: "Stored safely in admin without appearing in the store.",
    dotClass: "bg-neutral-400",
    ringClass: "ring-neutral-400/25",
    iconBgClass: "bg-neutral-100 border-neutral-200/80",
    iconClass: "text-neutral-500",
    Icon: Archive,
  },
];

export function ProductStatusCard({
  status,
  featured = false,
  onStatusChange,
  onFeaturedChange,
}: ProductStatusCardProps) {
  const current =
    STATUS_OPTIONS.find((option) => option.value === status) ??
    STATUS_OPTIONS[0];
  const CurrentIcon = current.Icon;

  return (
    <AdminCard
      title="Status"
      headerAction={
        <StatusBadge variant={current.value} size="sm">
          {current.label}
        </StatusBadge>
      }
    >
      <FormField>
        <Select
          value={status}
          onValueChange={(val) => {
            if (val === "active" || val === "draft" || val === "archived") {
              onStatusChange(val);
            }
          }}
        >
          <SelectTrigger
            aria-label="Product status"
            className="w-full cursor-pointer rounded-lg border-neutral-200 bg-white px-3 text-neutral-900 shadow-xs transition-all hover:border-neutral-300 hover:bg-neutral-50/60 focus-visible:border-neutral-400 focus-visible:ring-2 focus-visible:ring-neutral-900/10 data-[size=default]:h-10 [&_svg]:size-4 [&_svg]:text-neutral-500"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span
                aria-hidden="true"
                className={`h-2 w-2 shrink-0 rounded-full ring-4 ${current.dotClass} ${current.ringClass}`}
              />
              <SelectValue className="truncate text-[13.5px] font-medium text-neutral-900">
                {current.label}
              </SelectValue>
            </span>
          </SelectTrigger>

          <SelectContent
            align="start"
            alignItemWithTrigger={false}
            sideOffset={6}
            className="w-(--anchor-width) min-w-56 rounded-xl border border-neutral-200/90 bg-white p-1.5 shadow-lg ring-1 ring-black/5"
          >
            {STATUS_OPTIONS.map((option) => {
              const OptionIcon = option.Icon;
              const isSelected = option.value === status;
              return (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  className={`cursor-pointer rounded-lg py-2.5 pl-2.5 pr-9 transition-colors focus:bg-neutral-100/90 focus:text-neutral-900 ${
                    isSelected ? "bg-neutral-50" : ""
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border ${option.iconBgClass}`}
                    >
                      <OptionIcon
                        className={`h-3.5 w-3.5 ${option.iconClass}`}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="flex min-w-0 flex-col">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[13px] font-medium leading-tight text-neutral-900">
                          {option.label}
                        </span>
                        <span
                          aria-hidden="true"
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${option.dotClass}`}
                        />
                      </div>
                      <span className="mt-0.5 text-[11.5px] leading-tight text-neutral-500 whitespace-normal">
                        {option.description}
                      </span>
                    </div>
                  </div>
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      </FormField>

      <div
        className={`mt-3 flex items-start gap-2 rounded-lg border px-2.5 py-2 text-[11.5px] leading-snug text-neutral-600 ${current.iconBgClass}`}
      >
        <CurrentIcon
          className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${current.iconClass}`}
          aria-hidden="true"
        />
        <span>{current.helper}</span>
      </div>

      {onFeaturedChange && (
        <div className="mt-3.5 border-t border-neutral-100 pt-3.5">
          <label
            className={`flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2.5 transition-colors ${
              featured
                ? "border-amber-200 bg-amber-50/70"
                : "border-neutral-200/80 bg-white hover:bg-neutral-50/70"
            }`}
          >
            <Checkbox
              checked={featured}
              onCheckedChange={(checked) => onFeaturedChange(Boolean(checked))}
              className="mt-0.5"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <Star
                  className={`h-3.5 w-3.5 shrink-0 ${
                    featured
                      ? "fill-amber-400 text-amber-500"
                      : "text-neutral-400"
                  }`}
                  aria-hidden="true"
                />
                <span className="text-[13px] font-medium leading-tight text-neutral-900">
                  Featured product
                </span>
              </div>
              <p className="mt-0.5 text-[11.5px] leading-snug text-neutral-500">
                Highlight this product in featured storefront sections.
              </p>
            </div>
          </label>
        </div>
      )}
    </AdminCard>
  );
}
