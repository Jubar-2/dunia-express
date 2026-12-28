import * as React from "react";
import { Popover } from "@base-ui/react/popover";
import { AdminCard } from "@/components/common/admin-card";
import { FormField } from "@/components/common/form-field";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Check, ChevronDown } from "lucide-react";
import { PRODUCT_WEIGHT_UNITS } from "../../_types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface ProductPricingCardProps {
  price: string;
  compareAtPrice: string;
  costPerItem: string;
  unitPriceEnabled: boolean;
  unitPriceTotalAmount: string;
  unitPriceTotalUnit: string;
  unitPriceBaseMeasureAmount: string;
  unitPriceUnit: string;
  chargeTax: boolean;
  priceError?: string;
  costPerItemError?: string;
  compareAtPriceError?: string;
  unitPriceTotalAmountError?: string;
  unitPriceBaseMeasureAmountError?: string;
  onPriceChange: (price: string) => void;
  onCompareAtPriceChange: (val: string) => void;
  onCostPerItemChange: (val: string) => void;
  onUnitPriceEnabledChange: (enabled: boolean) => void;
  onUnitPriceTotalAmountChange: (val: string) => void;
  onUnitPriceTotalUnitChange: (val: string) => void;
  onUnitPriceBaseMeasureAmountChange: (val: string) => void;
  onUnitPriceUnitChange: (val: string) => void;
  onChargeTaxChange: (checked: boolean) => void;
}

export function ProductPricingCard({
  price,
  compareAtPrice,
  costPerItem,
  unitPriceEnabled,
  unitPriceTotalAmount,
  unitPriceTotalUnit,
  unitPriceBaseMeasureAmount,
  unitPriceUnit,
  chargeTax,
  priceError,
  costPerItemError,
  compareAtPriceError,
  unitPriceTotalAmountError,
  unitPriceBaseMeasureAmountError,
  onPriceChange,
  onCompareAtPriceChange,
  onCostPerItemChange,
  onUnitPriceEnabledChange,
  onUnitPriceTotalAmountChange,
  onUnitPriceTotalUnitChange,
  onUnitPriceBaseMeasureAmountChange,
  onUnitPriceUnitChange,
  onChargeTaxChange,
}: ProductPricingCardProps) {
  const [unitPriceOpen, setUnitPriceOpen] = React.useState(false);
  const [draftTotalAmount, setDraftTotalAmount] = React.useState(unitPriceTotalAmount);
  const [draftTotalUnit, setDraftTotalUnit] = React.useState(unitPriceTotalUnit);
  const [draftBaseMeasureAmount, setDraftBaseMeasureAmount] = React.useState(unitPriceBaseMeasureAmount);
  const [draftBaseMeasureUnit, setDraftBaseMeasureUnit] = React.useState(unitPriceUnit);

  // Compute profit and margin
  const numPrice = parseFloat(price) || 0;
  const numCost = parseFloat(costPerItem) || 0;
  const profit = numPrice > 0 && numCost > 0 ? (numPrice - numCost).toFixed(2) : "--";
  const margin =
    numPrice > 0 && numCost > 0
      ? `${Math.round(((numPrice - numCost) / numPrice) * 100)}%`
      : "--";

  return (
    <AdminCard title="Pricing">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField label="Price" required error={priceError}>
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] font-medium text-neutral-500">
              ৳
            </span>
            <Input
              value={price}
              onChange={(e) => onPriceChange(e.target.value)}
              placeholder="0.00"
              className="border-neutral-300 pl-7 tabular-nums"
            />
          </div>
        </FormField>

        <FormField
          label="Compare-at price"
          helpText="To display a markdown, enter a value higher than your price."
          error={compareAtPriceError}
        >
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] font-medium text-neutral-500">
              ৳
            </span>
            <Input
              value={compareAtPrice}
              onChange={(e) => onCompareAtPriceChange(e.target.value)}
              placeholder="0.00"
              className="border-neutral-300 pl-7 tabular-nums"
            />
          </div>
        </FormField>
      </div>

      <div className="mt-4 border-t border-neutral-100 pt-3">
        <Popover.Root open={unitPriceOpen} onOpenChange={setUnitPriceOpen}>
          <div className="max-w-sm">
            <label className="mb-1.5 block text-[13px] font-medium leading-snug tracking-[-0.005em] text-neutral-700">Unit price</label>
            <Popover.Trigger
              type="button"
              className="flex h-9 w-full items-center justify-between rounded-lg border border-neutral-300 bg-white px-3 text-[13px] text-neutral-800 shadow-xs outline-none hover:border-neutral-400 focus-visible:ring-2 focus-visible:ring-neutral-300"
            >
              <span className={unitPriceEnabled ? "text-neutral-900" : "text-neutral-400"}>
                {unitPriceEnabled && unitPriceTotalAmount.trim()
                  ? `${unitPriceTotalAmount} ${unitPriceTotalUnit} / ${unitPriceBaseMeasureAmount} ${unitPriceUnit}`
                  : "Set unit price"}
              </span>
              <ChevronDown className="h-4 w-4 text-neutral-500" />
            </Popover.Trigger>
          </div>
          <Popover.Portal>
            <Popover.Positioner side="bottom" align="start" sideOffset={4} className="z-50">
              <Popover.Popup className="w-[min(19.25rem,calc(100vw-2rem))] rounded-xl border border-neutral-200 bg-white p-3 shadow-lg outline-none">
                <div className="space-y-3">
                  <FormField label="Total amount" required error={unitPriceTotalAmountError}>
                    <div className="flex">
                      <Input
                        type="number"
                        min="0.01"
                        step="0.01"
                        inputMode="decimal"
                        value={draftTotalAmount}
                        onChange={(event) => setDraftTotalAmount(event.target.value)}
                        placeholder="25"
                        aria-label="Total amount"
                        aria-invalid={Boolean(unitPriceTotalAmountError)}
                        className="h-9 rounded-r-none border-neutral-300"
                      />
                      <Select value={draftTotalUnit} onValueChange={(value) => value && setDraftTotalUnit(value)}>
                        <SelectTrigger aria-label="Total amount unit" className="h-9 w-14 rounded-l-none border-l-0 border-neutral-300 bg-white px-2">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {PRODUCT_WEIGHT_UNITS.map((unit) => <SelectItem key={unit.value} value={unit.value}>{unit.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </FormField>

                  <FormField label="Base measure" required error={unitPriceBaseMeasureAmountError}>
                    <div className="flex">
                      <Input
                        type="number"
                        min="0.00001"
                        step="any"
                        inputMode="decimal"
                        value={draftBaseMeasureAmount}
                        onChange={(event) => setDraftBaseMeasureAmount(event.target.value)}
                        placeholder="1"
                        aria-label="Base measure amount"
                        aria-invalid={Boolean(unitPriceBaseMeasureAmountError)}
                        className="h-9 rounded-r-none border-neutral-300"
                      />
                      <Select value={draftBaseMeasureUnit} onValueChange={(value) => value && setDraftBaseMeasureUnit(value)}>
                        <SelectTrigger aria-label="Base measure unit" className="h-9 w-14 rounded-l-none border-l-0 border-neutral-300 bg-white px-2">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {PRODUCT_WEIGHT_UNITS.map((unit) => <SelectItem key={unit.value} value={unit.value}>{unit.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </FormField>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-neutral-100 pt-3">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="px-2 text-red-700 hover:bg-red-50 hover:text-red-800"
                    onClick={() => {
                      setDraftTotalAmount("");
                      setDraftTotalUnit("g");
                      setDraftBaseMeasureAmount("1");
                      setDraftBaseMeasureUnit("kg");
                      onUnitPriceTotalAmountChange("");
                      onUnitPriceTotalUnitChange("g");
                      onUnitPriceBaseMeasureAmountChange("1");
                      onUnitPriceUnitChange("kg");
                      onUnitPriceEnabledChange(false);
                      setUnitPriceOpen(false);
                    }}
                  >
                    Clear
                  </Button>
                  <div className="flex items-center gap-2">
                    <Button type="button" variant="secondary" size="sm" onClick={() => {
                      setDraftTotalAmount(unitPriceTotalAmount);
                      setDraftTotalUnit(unitPriceTotalUnit);
                      setDraftBaseMeasureAmount(unitPriceBaseMeasureAmount);
                      setDraftBaseMeasureUnit(unitPriceUnit);
                      setUnitPriceOpen(false);
                    }}>Cancel</Button>
                    <Button type="button" size="sm" className="bg-neutral-900 text-white hover:bg-neutral-800" onClick={() => {
                      onUnitPriceTotalAmountChange(draftTotalAmount);
                      onUnitPriceTotalUnitChange(draftTotalUnit);
                      onUnitPriceBaseMeasureAmountChange(draftBaseMeasureAmount);
                      onUnitPriceUnitChange(draftBaseMeasureUnit);
                      onUnitPriceEnabledChange(true);
                      setUnitPriceOpen(false);
                    }}>
                      <Check className="h-3.5 w-3.5" /> Done
                    </Button>
                  </div>
                </div>
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      </div>

      <div className="mt-4 pt-3 border-t border-neutral-100 flex items-center justify-between">
        <label className="flex items-center gap-2 cursor-pointer text-[13px] text-neutral-700">
          <Checkbox
            checked={chargeTax}
            onCheckedChange={(checked) => onChargeTaxChange(Boolean(checked))}
          />
          <span>Charge tax on this product</span>
        </label>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-neutral-100">
        <FormField label="Cost per item" helpText="Customers won't see this" error={costPerItemError}>
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] font-medium text-neutral-500">
              ৳
            </span>
            <Input
              value={costPerItem}
              onChange={(e) => onCostPerItemChange(e.target.value)}
              placeholder="0.00"
              className="border-neutral-300 pl-7 tabular-nums"
            />
          </div>
        </FormField>

        <div className="flex flex-col justify-center">
          <span className="text-[12px] font-medium text-neutral-500">Profit</span>
          <span className="mt-1 text-[15px] font-semibold tracking-[-0.01em] text-neutral-900 tabular-nums">
            {profit !== "--" ? `৳${profit}` : "--"}
          </span>
        </div>

        <div className="flex flex-col justify-center">
          <span className="text-[12px] font-medium text-neutral-500">Margin</span>
          <span className="mt-1 text-[15px] font-semibold tracking-[-0.01em] text-neutral-900 tabular-nums">
            {margin}
          </span>
        </div>
      </div>
    </AdminCard>
  );
}
