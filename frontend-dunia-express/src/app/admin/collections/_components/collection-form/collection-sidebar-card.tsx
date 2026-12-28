import * as React from "react";
import { useDebouncedCallback } from "use-debounce";
import {
  Check,
  ChevronDown,
  ChevronUp,
  CircleMinus,
  Plus,
  Search as SearchIcon,
  SquarePen,
  Tag,
  Tags,
  X,
} from "lucide-react";
import { CollectionAttributePopover } from "../collection-modals/collection-attribute-popover";
import type {
  ApiConditionAttribute,
  CollectionRuleCondition,
  CollectionRuleGroup,
  CollectionSidebarCardProps,
  SelectedCollectionVariant,
} from "../../_types";
import type { ApiProductDetail } from "../../../products/_api/products.api";

interface ConditionEditorProps {
  conditions: CollectionRuleCondition[];
  attributes: ApiConditionAttribute[];
  onUpdate: (conditionId: string, patch: Partial<CollectionRuleCondition>) => void;
  onRemove: (conditionId: string) => void;
}

function formatAttributeLabel(label: string): string {
  const formatted = label.replaceAll("_", " ").toLowerCase();
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

function ConditionRow({
  condition,
  attributes,
  onUpdate,
  onRemove,
}: {
  condition: CollectionRuleCondition;
  attributes: ApiConditionAttribute[];
  onUpdate: (conditionId: string, patch: Partial<CollectionRuleCondition>) => void;
  onRemove: (conditionId: string) => void;
}) {
  const [openMenu, setOpenMenu] = React.useState<"attribute" | "operator" | "value" | null>(null);
  const [isEditingValue, setIsEditingValue] = React.useState(false);
  const [inputValue, setInputValue] = React.useState(condition.value);
  const rowRef = React.useRef<HTMLDivElement>(null);

  const debouncedValueUpdate = useDebouncedCallback((nextValue: string) => {
    onUpdate(condition.id, { value: nextValue });
  }, 300);

  React.useEffect(() => {
    return () => {
      debouncedValueUpdate.cancel();
    };
  }, [debouncedValueUpdate]);

  React.useEffect(() => {
    if (!openMenu) return;
    const handleOutside = (event: MouseEvent) => {
      if (!rowRef.current?.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [openMenu]);

  const attribute = attributes.find((item) => item.id === condition.attributeId);
  const allowedOperators = attribute?.operators ?? [];
  const selectedOperator = allowedOperators.find((item) => item.id === condition.operatorId);
  const valueIsNotRequired = ["IS_SET", "IS_NOT_SET"].includes(
    selectedOperator?.operator.toUpperCase() ?? "",
  );
  const attributeLabel = attribute ? formatAttributeLabel(attribute.label) : "Attribute";
  const operatorLabel = selectedOperator?.title ?? "Operator";
  const addValueLabel = `Add ${attribute?.attributeName?.replace(/([A-Z])/g, " $1").trim().toLowerCase() || "value"}`;
  const isSelectValue = attribute?.value?.type === "SELECT";
  const selectOptions = attribute?.value?.options ?? [];
  const selectedOption = selectOptions.find((opt) => opt.value === condition.value);

  return (
    <div
      ref={rowRef}
      className="group flex flex-wrap items-center gap-1.5 rounded-md border border-neutral-200/90 bg-white p-1.5 transition-colors hover:border-neutral-300"
    >
      {/* Attribute pill + custom popover */}
      <div className="relative inline-flex max-w-full items-center">
        <button
          type="button"
          aria-label="Condition attribute"
          aria-haspopup="menu"
          aria-expanded={openMenu === "attribute"}
          onClick={() => setOpenMenu((m) => (m === "attribute" ? null : "attribute"))}
          className="inline-flex h-7 max-w-full items-center gap-1 rounded bg-neutral-100 px-2 text-xs font-medium text-neutral-800 transition-colors hover:bg-neutral-200/80 focus:outline-none focus:ring-2 focus:ring-neutral-300"
        >
          <span className="truncate">{attributeLabel}</span>
          <span className="flex shrink-0 flex-col text-neutral-500">
            <ChevronUp className="-mb-1 h-2.5 w-2.5" />
            <ChevronDown className="h-2.5 w-2.5" />
          </span>
        </button>

        {openMenu === "attribute" && (
          <div
            role="menu"
            aria-label="Condition attribute"
            className="absolute left-0 top-8 z-30 max-h-60 w-52 max-w-[calc(100vw-3rem)] overflow-y-auto rounded-lg border border-neutral-200 bg-white p-1 shadow-md"
          >
            {attributes.map((item) => {
              const isSelected = item.id === condition.attributeId;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isSelected}
                  onClick={() => {
                    debouncedValueUpdate.cancel();
                    setInputValue("");
                    onUpdate(condition.id, {
                      attributeId: item.id,
                      operatorId: item.operators[0]?.id ?? "",
                      value: "",
                    });
                    setIsEditingValue(false);
                    setOpenMenu(null);
                  }}
                  className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-neutral-800 transition-colors hover:bg-neutral-100 ${
                    isSelected ? "bg-neutral-100 font-medium" : ""
                  }`}
                >
                  {isSelected ? (
                    <Check className="h-3.5 w-3.5 shrink-0 text-neutral-800" strokeWidth={2} />
                  ) : (
                    <span className="w-3.5 shrink-0" />
                  )}
                  <span className="truncate">{formatAttributeLabel(item.label)}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Operator pill + custom popover */}
      <div className="relative inline-flex max-w-full items-center">
        <button
          type="button"
          aria-label={`Operator for ${attribute?.label ?? "condition"}`}
          aria-haspopup="menu"
          aria-expanded={openMenu === "operator"}
          onClick={() => setOpenMenu((m) => (m === "operator" ? null : "operator"))}
          className="inline-flex h-7 max-w-full items-center gap-1 rounded bg-neutral-100 px-2 text-xs font-medium text-neutral-800 transition-colors hover:bg-neutral-200/80 focus:outline-none focus:ring-2 focus:ring-neutral-300"
        >
          <span className="truncate">{operatorLabel}</span>
          <span className="flex shrink-0 flex-col text-neutral-500">
            <ChevronUp className="-mb-1 h-2.5 w-2.5" />
            <ChevronDown className="h-2.5 w-2.5" />
          </span>
        </button>

        {openMenu === "operator" && (
          <div
            role="menu"
            aria-label={`Operator for ${attribute?.label ?? "condition"}`}
            className="absolute left-0 top-8 z-30 max-h-60 w-52 max-w-[calc(100vw-3rem)] overflow-y-auto rounded-lg border border-neutral-200 bg-white p-1 shadow-md"
          >
            {allowedOperators.map((operator) => {
              const isSelected = operator.id === condition.operatorId;
              return (
                <button
                  key={operator.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isSelected}
                  onClick={() => {
                    onUpdate(condition.id, { operatorId: operator.id });
                    setOpenMenu(null);
                  }}
                  className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-neutral-800 transition-colors hover:bg-neutral-100 ${
                    isSelected ? "bg-neutral-100 font-medium" : ""
                  }`}
                >
                  {isSelected ? (
                    <Check className="h-3.5 w-3.5 shrink-0 text-neutral-800" strokeWidth={2} />
                  ) : (
                    <span className="w-3.5 shrink-0" />
                  )}
                  <span className="truncate">{operator.title}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Value selector / input */}
      {!valueIsNotRequired && (
        <div className="relative min-w-0 flex-1">
          {isSelectValue ? (
            <>
              {condition.value ? (
                <div className="inline-flex h-7 max-w-full items-center gap-1 rounded border border-neutral-200 bg-neutral-50 px-2 text-xs font-medium text-neutral-800">
                  <button
                    type="button"
                    onClick={() => setOpenMenu((m) => (m === "value" ? null : "value"))}
                    className="inline-flex min-w-0 items-center gap-1"
                  >
                    <span className="truncate">{selectedOption?.label ?? condition.value}</span>
                    <span className="flex shrink-0 flex-col text-neutral-500">
                      <ChevronUp className="-mb-1 h-2.5 w-2.5" />
                      <ChevronDown className="h-2.5 w-2.5" />
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label="Clear value"
                    onClick={() => {
                      onUpdate(condition.id, { value: "" });
                      setOpenMenu(null);
                    }}
                    className="rounded text-neutral-400 hover:text-neutral-700"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setOpenMenu((m) => (m === "value" ? null : "value"))}
                  className="inline-flex h-7 max-w-full items-center gap-1 rounded border border-dashed border-neutral-300 px-2 text-xs font-normal text-neutral-600 transition-colors hover:border-neutral-400 hover:bg-neutral-50 hover:text-neutral-900"
                >
                  <Plus className="h-3 w-3 shrink-0 text-neutral-500" />
                  <span className="truncate">{addValueLabel}</span>
                </button>
              )}

              {openMenu === "value" && (
                <div
                  role="menu"
                  aria-label={`Select ${attributeLabel}`}
                  className="absolute left-0 top-8 z-30 max-h-60 w-52 max-w-[calc(100vw-3rem)] overflow-y-auto rounded-lg border border-neutral-200 bg-white p-1 shadow-md"
                >
                  {selectOptions.length === 0 ? (
                    <p className="px-2 py-1.5 text-xs text-neutral-500">No options available</p>
                  ) : (
                    selectOptions.map((opt) => {
                      const isSelected = opt.value === condition.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="menuitemradio"
                          aria-checked={isSelected}
                          onClick={() => {
                            onUpdate(condition.id, { value: opt.value });
                            setOpenMenu(null);
                          }}
                          className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-neutral-800 transition-colors hover:bg-neutral-100 ${
                            isSelected ? "bg-neutral-100 font-medium" : ""
                          }`}
                        >
                          {isSelected ? (
                            <Check className="h-3.5 w-3.5 shrink-0 text-neutral-800" strokeWidth={2} />
                          ) : (
                            <span className="w-3.5 shrink-0" />
                          )}
                          <span className="truncate">{opt.label}</span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </>
          ) : isEditingValue || inputValue ? (
            <div className="flex h-7 min-w-[96px] max-w-full items-center gap-1 rounded border border-neutral-300 bg-white px-2 focus-within:border-neutral-400 focus-within:ring-2 focus-within:ring-neutral-200">
              <input
                autoFocus={isEditingValue}
                aria-label={`Value for ${attribute?.label ?? "condition"}`}
                type={attribute?.dataType === "NUM" ? "number" : "text"}
                value={inputValue}
                onChange={(event) => {
                  const nextValue = event.target.value;
                  setInputValue(nextValue);
                  debouncedValueUpdate(nextValue);
                }}
                onBlur={() => {
                  debouncedValueUpdate.flush();
                  setIsEditingValue(false);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    debouncedValueUpdate.flush();
                    setIsEditingValue(false);
                  } else if (event.key === "Escape") {
                    setIsEditingValue(false);
                  }
                }}
                placeholder={attributeLabel}
                className="min-w-0 flex-1 bg-transparent text-xs text-neutral-900 outline-none placeholder:text-neutral-400"
              />
              {inputValue && (
                <button
                  type="button"
                  aria-label="Clear value"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    debouncedValueUpdate.cancel();
                    setInputValue("");
                    onUpdate(condition.id, { value: "" });
                    setIsEditingValue(false);
                  }}
                  className="shrink-0 rounded text-neutral-400 hover:text-neutral-700"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsEditingValue(true)}
              className="inline-flex h-7 max-w-full items-center gap-1 rounded border border-dashed border-neutral-300 px-2 text-xs font-normal text-neutral-600 transition-colors hover:border-neutral-400 hover:bg-neutral-50 hover:text-neutral-900"
            >
              <Plus className="h-3 w-3 shrink-0 text-neutral-500" />
              <span className="truncate">{addValueLabel}</span>
            </button>
          )}
        </div>
      )}

      <button
        type="button"
        aria-label="Remove condition"
        onMouseDown={(event) => {
          event.preventDefault();
          debouncedValueUpdate.cancel();
        }}
        onClick={() => {
          debouncedValueUpdate.cancel();
          onRemove(condition.id);
        }}
        className="ml-auto shrink-0 rounded p-1 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-700 focus:outline-none focus:ring-2 focus:ring-neutral-300"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function ConditionEditor({
  conditions,
  attributes,
  onUpdate,
  onRemove,
}: ConditionEditorProps) {
  if (conditions.length === 0) return null;

  return (
    <div className="mt-2 flex flex-col gap-2">
      {conditions.map((condition) => (
        <ConditionRow
          key={condition.id}
          condition={condition}
          attributes={attributes}
          onUpdate={onUpdate}
          onRemove={onRemove}
        />
      ))}
    </div>
  );
}

interface ConditionControlsProps extends ConditionEditorProps {
  isOpen: boolean;
  onToggle: () => void;
  onSelectAttribute: (attribute: ApiConditionAttribute) => void;
}

function ConditionControls({
  conditions,
  attributes,
  onUpdate,
  onRemove,
  isOpen,
  onToggle,
  onSelectAttribute,
}: ConditionControlsProps) {
  const [searchQuery, setSearchQuery] = React.useState("");
  const filteredAttributes = attributes.filter((attribute) =>
    `${attribute.label} ${attribute.attributeName}`
      .toLowerCase()
      .includes(searchQuery.toLowerCase()),
  );

  return (
    <div className="relative">
      <button
        type="button"
        onClick={onToggle}
        className="flex h-7 w-full items-center gap-1.5 rounded-md border border-neutral-300 px-2.5 text-left text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-50"
      >
        <Plus className="h-3.5 w-3.5 text-neutral-500" />
        Add condition
      </button>
      {isOpen && (
        <CollectionAttributePopover
          attributes={filteredAttributes}
          searchQuery={searchQuery}
          onSearchChange={(event) => setSearchQuery(event.target.value)}
          onSelectAttribute={(attribute) => {
            onSelectAttribute(attribute);
            setSearchQuery("");
            onToggle();
          }}
        />
      )}
      <ConditionEditor
        conditions={conditions}
        attributes={attributes}
        onUpdate={onUpdate}
        onRemove={onRemove}
      />
    </div>
  );
}

interface ExcludeGroupSectionProps {
  group: CollectionSidebarCardProps["excludeGroups"][number];
  attributes: ApiConditionAttribute[];
  isCollectionTarget?: boolean;
  isConditionOpen: boolean;
  onToggleCondition: () => void;
  onAddCondition: (attribute: ApiConditionAttribute) => void;
  onUpdateCondition: (conditionId: string, patch: Partial<CollectionRuleCondition>) => void;
  onRemoveCondition: (conditionId: string) => void;
  onAddProducts: () => void;
  onOpenCollectionPicker?: () => void;
  onRemoveCollection?: (collectionId: string) => void;
  onRemoveGroup: () => void;
  onRemoveProduct: (productId: string) => void;
  onToggleExpanded: () => void;
}

function CompactTagCountBadge({
  count,
  label,
}: {
  count: number;
  label: string;
}) {
  return (
    <span
      aria-label={label}
      title={label}
      className="inline-flex h-6 shrink-0 items-center gap-1 rounded-full bg-neutral-200/70 px-2 text-xs font-medium text-neutral-800"
    >
      <span className="relative inline-flex h-3.5 w-3.5 items-center justify-center">
        <Tag className="h-3.5 w-3.5 text-neutral-600" strokeWidth={1.75} />
        <Plus
          className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-neutral-100 text-neutral-700"
          strokeWidth={3}
        />
      </span>
      <span className="tabular-nums">{count}</span>
    </span>
  );
}

function ExcludeGroupSection({
  group,
  attributes,
  isCollectionTarget = false,
  isConditionOpen,
  onToggleCondition,
  onAddCondition,
  onUpdateCondition,
  onRemoveCondition,
  onAddProducts,
  onOpenCollectionPicker,
  onRemoveCollection,
  onRemoveGroup,
  onRemoveProduct,
  onToggleExpanded,
}: ExcludeGroupSectionProps) {
  const sectionLabel = isCollectionTarget ? "Exclude Collection" : "Exclude";
  const excludedItemCount = isCollectionTarget
    ? new Set((group.collections ?? []).map((collection) => collection.id)).size
    : new Set(group.products.map((product) => product.id)).size;
  const excludedItemLabel = isCollectionTarget
    ? `${excludedItemCount} excluded ${excludedItemCount === 1 ? "collection" : "collections"}`
    : `${excludedItemCount} excluded ${excludedItemCount === 1 ? "product" : "products"}`;
  const handleAddExcludeConditionRow = () => {
    if (attributes.length === 0) {
      onToggleCondition();
      return;
    }
    const usedIds = new Set(group.conditions.map((c) => c.attributeId));
    const nextAttr =
      attributes.find((attr) => !usedIds.has(attr.id)) ?? attributes[0];
    onAddCondition(nextAttr);
  };

  return (
    <section className="mt-3 rounded-lg border border-neutral-200 bg-neutral-50/70 p-2.5">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          aria-label={group.expanded ? `Collapse ${sectionLabel}` : `Expand ${sectionLabel}`}
          aria-expanded={group.expanded}
          onClick={onToggleExpanded}
          className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
        >
          <CircleMinus className="h-3.5 w-3.5 shrink-0 text-neutral-700" strokeWidth={1.8} />
          <span className="text-xs font-medium text-neutral-800">{sectionLabel}</span>
          {excludedItemCount > 0 && (
            <CompactTagCountBadge count={excludedItemCount} label={excludedItemLabel} />
          )}
        </button>
        <button
          type="button"
          aria-label={group.expanded ? `Collapse ${sectionLabel} section` : `Expand ${sectionLabel} section`}
          aria-expanded={group.expanded}
          onClick={onToggleExpanded}
          className="rounded p-1 text-neutral-500 transition-colors hover:bg-neutral-200/60"
        >
          {group.expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
        <button
          type="button"
          aria-label={`Remove ${sectionLabel} group`}
          onClick={onRemoveGroup}
          className="rounded p-1 text-neutral-400 transition-colors hover:bg-neutral-200/60 hover:text-neutral-700"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${group.expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
        <div className={group.expanded ? "overflow-visible" : "overflow-hidden"}>
          {isCollectionTarget ? (
            <div className="mt-2 flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-1.5 rounded-full border border-neutral-200 bg-white p-1">
                <button
                  type="button"
                  onClick={onOpenCollectionPicker}
                  className="inline-flex h-7 items-center gap-1.5 rounded-full border border-dashed border-neutral-300 px-3 text-xs font-normal text-neutral-600 transition-colors hover:border-neutral-400 hover:bg-neutral-50 hover:text-neutral-900"
                >
                  <Tags className="h-3.5 w-3.5 text-neutral-500" />
                  Add collection
                </button>
              </div>
              {group.collections && group.collections.length > 0 && (
                <div className="flex flex-col gap-1">
                  {group.collections.map((collection) => (
                    <div
                      key={collection.id}
                      className="flex items-center justify-between gap-2 rounded-md border border-neutral-200 bg-white px-2.5 py-1"
                    >
                      <span className="truncate text-xs text-neutral-800">{collection.title}</span>
                      {onRemoveCollection && (
                        <button
                          type="button"
                          aria-label={`Remove ${collection.title} from Exclude Collection`}
                          onClick={() => onRemoveCollection(collection.id)}
                          className="shrink-0 rounded p-0.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="mt-2 flex flex-col gap-1.5">
            {group.conditions.length > 0 && (
              <div className="flex flex-col gap-1.5">
                {group.conditions.map((condition) => (
                  <ConditionRow
                    key={condition.id}
                    condition={condition}
                    attributes={attributes}
                    onUpdate={onUpdateCondition}
                    onRemove={onRemoveCondition}
                  />
                ))}
              </div>
            )}

            <div className="relative flex flex-wrap items-center gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={handleAddExcludeConditionRow}
                className="inline-flex h-7 items-center gap-1 rounded-md border border-neutral-300 bg-white px-2.5 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-300"
              >
                <Plus className="h-3.5 w-3.5 text-neutral-500" />
                Exclude
              </button>
              <button
                type="button"
                onClick={onAddProducts}
                className="inline-flex h-7 flex-1 items-center justify-center gap-1 rounded-md border border-neutral-200 bg-white px-2.5 text-xs font-medium text-neutral-600 transition-colors hover:border-neutral-300 hover:bg-neutral-100 hover:text-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-300"
              >
                <SearchIcon className="h-3.5 w-3.5 text-neutral-500" />
                Add products
              </button>
              {isConditionOpen && attributes.length === 0 && (
                <p className="w-full text-[11px] text-neutral-500">Loading attributes…</p>
              )}
            </div>

            {group.products.length > 0 && (
              <div className="flex flex-col gap-1 pt-1">
                {group.products.map((product: ApiProductDetail) => (
                  <div key={product.id} className="flex items-center justify-between gap-2 rounded-md border border-neutral-200 bg-white px-2.5 py-1">
                    <span className="truncate text-xs text-neutral-800">{product.title}</span>
                    <button
                      type="button"
                      aria-label={`Remove ${product.title} from Exclude`}
                      onClick={() => onRemoveProduct(String(product.id))}
                      className="shrink-0 rounded p-0.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

interface ProductsRuleCardProps {
  attributes: ApiConditionAttribute[];
  conditions: CollectionRuleCondition[];
  isConditionOpen: boolean;
  conditionRef?: React.RefObject<HTMLDivElement | null>;
  onToggleCondition: () => void;
  onAddCondition: (attribute: ApiConditionAttribute) => void;
  onUpdateCondition: (conditionId: string, patch: Partial<CollectionRuleCondition>) => void;
  onRemoveCondition: (conditionId: string) => void;
  onAddProducts?: () => void;
  onAddVariants?: () => void;
  products?: ApiProductDetail[];
  variants?: SelectedCollectionVariant[];
  onRemoveProduct?: (productId: string) => void;
  onRemoveVariant?: (variantId: string) => void;
  excludeGroups: CollectionSidebarCardProps["excludeGroups"];
  openExcludeConditionId: string | null;
  onToggleExcludeCondition: (groupId: string) => void;
  onAddExcludeGroup: () => void;
  onRemoveExcludeGroup: (groupId: string) => void;
  onAddExcludeProducts: (groupId: string) => void;
  onRemoveExcludeProduct: (groupId: string, productId: string) => void;
  onAddExcludeCondition: (groupId: string, condition: CollectionRuleCondition) => void;
  onUpdateExcludeCondition: (groupId: string, conditionId: string, patch: Partial<CollectionRuleCondition>) => void;
  onRemoveExcludeCondition: (groupId: string, conditionId: string) => void;
  onToggleExcludeGroup: (groupId: string) => void;
  onRemoveCard?: () => void;
  source?: "Products" | "Variants" | "Collection";
  onSourceChange?: (source: "Products" | "Variants" | "Collection") => void;
  collectionGroup?: CollectionRuleGroup;
  manualProductCount?: number;
  onOpenCollectionPicker?: (groupId?: string) => void;
  onRemoveCollection?: (collectionId: string, groupId?: string) => void;
}

function ProductsRuleCard({
  attributes,
  conditions,
  isConditionOpen,
  conditionRef,
  onToggleCondition,
  onAddCondition,
  onUpdateCondition,
  onRemoveCondition,
  onAddProducts,
  onAddVariants,
  products = [],
  variants = [],
  onRemoveProduct,
  onRemoveVariant,
  excludeGroups,
  openExcludeConditionId,
  onToggleExcludeCondition,
  onAddExcludeGroup,
  onRemoveExcludeGroup,
  onAddExcludeProducts,
  onRemoveExcludeProduct,
  onAddExcludeCondition,
  onUpdateExcludeCondition,
  onRemoveExcludeCondition,
  onToggleExcludeGroup,
  onRemoveCard,
  source,
  onSourceChange,
  collectionGroup,
  manualProductCount = 0,
  onOpenCollectionPicker,
  onRemoveCollection,
}: ProductsRuleCardProps) {
  const [localSource, setLocalSource] = React.useState<"Products" | "Variants" | "Collection">("Products");
  const activeSource = source ?? localSource;
  const [sourceMenuOpen, setSourceMenuOpen] = React.useState(false);
  const sourceMenuRef = React.useRef<HTMLDivElement>(null);
  const sources: Array<{ label: "Products" | "Variants" | "Collection"; icon: typeof Tag }> = [
    { label: "Products", icon: Tag },
    { label: "Variants", icon: SquarePen },
    { label: "Collection", icon: Tags },
  ];

  React.useEffect(() => {
    if (!sourceMenuOpen) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!sourceMenuRef.current?.contains(event.target as Node)) setSourceMenuOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSourceMenuOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [sourceMenuOpen]);

  const ActiveSourceIcon =
    sources.find((s) => s.label === activeSource)?.icon ?? Tag;
  const canExclude = activeSource !== "Variants";

  const excludeControls = canExclude ? (
    <>
      {excludeGroups.map((group) => (
        <ExcludeGroupSection
          key={group.id}
          group={group}
          attributes={attributes}
          isCollectionTarget={activeSource === "Collection"}
          isConditionOpen={openExcludeConditionId === group.id}
          onToggleCondition={() => onToggleExcludeCondition(group.id)}
          onAddCondition={(attribute) => onAddExcludeCondition(group.id, {
            id: crypto.randomUUID(),
            attributeId: attribute.id,
            operatorId: attribute.operators[0]?.id ?? "",
            value: "",
          })}
          onUpdateCondition={(conditionId, patch) => onUpdateExcludeCondition(group.id, conditionId, patch)}
          onRemoveCondition={(conditionId) => onRemoveExcludeCondition(group.id, conditionId)}
          onAddProducts={() => onAddExcludeProducts(group.id)}
          onOpenCollectionPicker={() => onOpenCollectionPicker?.(group.id)}
          onRemoveCollection={(collectionId) => onRemoveCollection?.(collectionId, group.id)}
          onRemoveGroup={() => onRemoveExcludeGroup(group.id)}
          onRemoveProduct={(productId) => onRemoveExcludeProduct(group.id, productId)}
          onToggleExpanded={() => onToggleExcludeGroup(group.id)}
        />
      ))}

      {excludeGroups.length === 0 && (
        <button
          type="button"
          onClick={onAddExcludeGroup}
          className="mt-3 inline-flex h-7 items-center gap-1.5 rounded-md px-1 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
        >
          <Plus className="h-3.5 w-3.5 text-neutral-500" />
          Exclude
        </button>
      )}
    </>
  ) : null;

  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-3.5 shadow-sm">
      <div className="relative z-20 mb-3 flex items-center justify-between gap-2" ref={sourceMenuRef}>
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={sourceMenuOpen}
          onClick={() => setSourceMenuOpen((open) => !open)}
          className="inline-flex h-7 items-center gap-1.5 rounded-full bg-neutral-100 px-2.5 text-xs font-medium text-neutral-900 hover:bg-neutral-200"
        >
          <ActiveSourceIcon className="h-3.5 w-3.5 text-neutral-500" />
          {activeSource}
          <span className="ml-0.5 flex flex-col text-neutral-500">
            <ChevronUp className="-mb-1 h-2.5 w-2.5" />
            <ChevronDown className="h-2.5 w-2.5" />
          </span>
        </button>

        <div className="flex items-center gap-1.5">
          {manualProductCount > 0 && (
            <CompactTagCountBadge
              count={manualProductCount}
              label={`${manualProductCount} manually added ${manualProductCount === 1 ? "product" : "products"}`}
            />
          )}

          {onRemoveCard && (
            <button
              type="button"
              onClick={onRemoveCard}
              aria-label={activeSource === "Collection" ? "Remove Collection card" : "Remove Products card"}
              className="rounded p-1 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {sourceMenuOpen && (
          <div role="menu" aria-label="Collection item type" className="absolute left-[-8px] top-[32px] w-[242px] rounded-xl border border-neutral-200 bg-white p-1 shadow-[0_4px_12px_rgba(0,0,0,0.14)]">
            {sources.map(({ label, icon: Icon }) => {
              const isActive = activeSource === label;
              return (
                <button key={label} type="button" role="menuitemradio" aria-checked={isActive} onClick={() => { setLocalSource(label); onSourceChange?.(label); setSourceMenuOpen(false); }} className={`flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-xs text-neutral-900 hover:bg-neutral-100 ${isActive ? "bg-neutral-100 font-medium" : ""}`}>
                  {isActive ? <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2} /> : <Icon className="h-3.5 w-3.5 shrink-0 text-neutral-500" />}
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {activeSource === "Collection" ? (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-1.5 rounded-full border border-neutral-200 bg-white p-1">
            <button
              type="button"
              onClick={() => onOpenCollectionPicker?.()}
              className="inline-flex h-7 items-center gap-1.5 rounded-full border border-dashed border-neutral-300 px-3 text-xs font-normal text-neutral-600 transition-colors hover:border-neutral-400 hover:bg-neutral-50 hover:text-neutral-900"
            >
              <Tags className="h-3.5 w-3.5 text-neutral-500" />
              Add collection
            </button>
          </div>
          {collectionGroup && collectionGroup.collections.length > 0 && (
            <div className="flex flex-col gap-1">
              {collectionGroup.collections.map((collection) => (
                <div
                  key={collection.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-neutral-200 bg-neutral-50 px-2.5 py-1"
                >
                  <span className="truncate text-xs text-neutral-800">{collection.title}</span>
                  {onRemoveCollection && (
                    <button
                      type="button"
                      aria-label={`Remove ${collection.title}`}
                      onClick={() => onRemoveCollection(collection.id)}
                      className="shrink-0 rounded p-0.5 text-neutral-400 hover:bg-neutral-200/70 hover:text-neutral-700"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
          {excludeControls}
        </div>
      ) : (
        <>
          <div className="relative flex flex-col gap-2" ref={conditionRef}>
            <ConditionControls
              conditions={conditions}
              attributes={attributes}
              isOpen={isConditionOpen}
              onToggle={onToggleCondition}
              onSelectAttribute={onAddCondition}
              onUpdate={onUpdateCondition}
              onRemove={onRemoveCondition}
            />
            <button
              type="button"
              onClick={activeSource === "Variants" ? (onAddVariants ?? onAddProducts) : onAddProducts}
              className="flex h-7 w-full items-center gap-1.5 rounded-md border border-neutral-300 px-2.5 text-left text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-50"
            >
              <SearchIcon className="h-3.5 w-3.5 text-neutral-500" />
              {activeSource === "Variants" ? "Add variants" : "Add products"}
            </button>

            {activeSource === "Variants" ? (
              variants.length > 0 && (
                <div className="flex flex-col gap-1 pt-0.5">
                  {variants.map((variant) => (
                    <div key={variant.id} className="flex items-center justify-between gap-2 rounded-md border border-neutral-200 bg-neutral-50 px-2.5 py-1">
                      <span className="truncate text-xs text-neutral-800">
                        {variant.title}
                        {variant.productTitle && variant.productTitle !== variant.title ? (
                          <span className="ml-1 text-neutral-400">({variant.productTitle})</span>
                        ) : null}
                      </span>
                      {onRemoveVariant && (
                        <button
                          type="button"
                          aria-label={`Remove ${variant.title}`}
                          onClick={() => onRemoveVariant(variant.id)}
                          className="shrink-0 rounded p-0.5 text-neutral-400 hover:bg-neutral-200/70 hover:text-neutral-700"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )
            ) : (
              products.length > 0 && (
                <div className="flex flex-col gap-1 pt-0.5">
                  {products.map((product) => (
                    <div key={product.id} className="flex items-center justify-between gap-2 rounded-md border border-neutral-200 bg-neutral-50 px-2.5 py-1">
                      <span className="truncate text-xs text-neutral-800">{product.title}</span>
                      {onRemoveProduct && (
                        <button
                          type="button"
                          aria-label={`Remove ${product.title}`}
                          onClick={() => onRemoveProduct(String(product.id))}
                          className="shrink-0 rounded p-0.5 text-neutral-400 hover:bg-neutral-200/70 hover:text-neutral-700"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )
            )}
          </div>

          {excludeControls}
        </>
      )}
    </div>
  );
}

export function CollectionSidebarCard({
  attributes,
  isConditionOpen,
  conditionRef,
  onToggleCondition,
  onAddProducts,
  onAddVariants,
  selectedVariants = [],
  onRemoveVariant,
  excludeGroups,
  onAddExcludeGroup,
  onRemoveExcludeGroup,
  onAddExcludeProducts,
  onRemoveExcludeProduct,
  includeConditions,
  onAddIncludeCondition,
  onUpdateIncludeCondition,
  onRemoveIncludeCondition,
  onAddExcludeCondition,
  onUpdateExcludeCondition,
  onRemoveExcludeCondition,
  onToggleExcludeGroup,
  additionalProductGroups,
  onAddProductGroup,
  onRemoveProductGroup,
  onAddProductGroupProducts,
  onAddProductGroupVariants,
  onRemoveProductGroupProduct,
  onRemoveProductGroupVariant,
  onAddProductGroupCondition,
  onUpdateProductGroupCondition,
  onRemoveProductGroupCondition,
  onAddProductGroupExclude,
  onRemoveProductGroupExclude,
  onAddProductGroupExcludeProducts,
  onRemoveProductGroupExcludeProduct,
  onAddProductGroupExcludeCondition,
  onUpdateProductGroupExcludeCondition,
  onRemoveProductGroupExcludeCondition,
  onToggleProductGroupExclude,
  primarySource,
  primaryCollectionGroup,
  manualProductCount = 0,
  onPrimarySourceChange,
  onProductGroupSourceChange,
  onOpenCollectionPicker,
  onRemoveCollectionFromGroup,
}: CollectionSidebarCardProps) {
  const [openExtraConditionCardId, setOpenExtraConditionCardId] = React.useState<string | null>(null);
  const [openExcludeConditionId, setOpenExcludeConditionId] = React.useState<string | null>(null);

  return (
    <div className="flex flex-col gap-3">
      <ProductsRuleCard
        attributes={attributes}
        conditions={includeConditions}
        isConditionOpen={isConditionOpen}
        conditionRef={conditionRef}
        onToggleCondition={onToggleCondition}
        onAddCondition={(attribute) => onAddIncludeCondition({
          id: crypto.randomUUID(),
          attributeId: attribute.id,
          operatorId: attribute.operators[0]?.id ?? "",
          value: "",
        })}
        onUpdateCondition={onUpdateIncludeCondition}
        onRemoveCondition={onRemoveIncludeCondition}
        onAddProducts={onAddProducts}
        onAddVariants={onAddVariants}
        variants={selectedVariants}
        onRemoveVariant={onRemoveVariant}
        excludeGroups={excludeGroups}
        openExcludeConditionId={openExcludeConditionId}
        onToggleExcludeCondition={(groupId) =>
          setOpenExcludeConditionId((current) => (current === groupId ? null : groupId))
        }
        onAddExcludeGroup={onAddExcludeGroup}
        onRemoveExcludeGroup={onRemoveExcludeGroup}
        onAddExcludeProducts={onAddExcludeProducts}
        onRemoveExcludeProduct={onRemoveExcludeProduct}
        onAddExcludeCondition={onAddExcludeCondition}
        onUpdateExcludeCondition={onUpdateExcludeCondition}
        onRemoveExcludeCondition={onRemoveExcludeCondition}
        onToggleExcludeGroup={onToggleExcludeGroup}
        source={primarySource}
        onSourceChange={onPrimarySourceChange}
        collectionGroup={primaryCollectionGroup}
        manualProductCount={manualProductCount}
        onOpenCollectionPicker={(targetGroupId) =>
          onOpenCollectionPicker(targetGroupId ?? primaryCollectionGroup.id)
        }
        onRemoveCollection={(colId, targetGroupId) =>
          onRemoveCollectionFromGroup(targetGroupId ?? primaryCollectionGroup.id, colId)
        }
      />

      {additionalProductGroups.map((group) => (
        <ProductsRuleCard
          key={group.id}
          attributes={attributes}
          conditions={group.conditions}
          isConditionOpen={openExtraConditionCardId === group.id}
          onToggleCondition={() =>
            setOpenExtraConditionCardId((current) => (current === group.id ? null : group.id))
          }
          onAddCondition={(attribute) => onAddProductGroupCondition(group.id, {
            id: crypto.randomUUID(),
            attributeId: attribute.id,
            operatorId: attribute.operators[0]?.id ?? "",
            value: "",
          })}
          onUpdateCondition={(conditionId, patch) =>
            onUpdateProductGroupCondition(group.id, conditionId, patch)
          }
          onRemoveCondition={(conditionId) =>
            onRemoveProductGroupCondition(group.id, conditionId)
          }
          onAddProducts={() => onAddProductGroupProducts(group.id)}
          onAddVariants={() => onAddProductGroupVariants?.(group.id)}
          products={group.products}
          variants={group.variants ?? []}
          onRemoveProduct={(productId) =>
            onRemoveProductGroupProduct(group.id, productId)
          }
          onRemoveVariant={(variantId) =>
            onRemoveProductGroupVariant?.(group.id, variantId)
          }
          excludeGroups={group.excludeGroups}
          openExcludeConditionId={openExcludeConditionId}
          onToggleExcludeCondition={(excludeGroupId) =>
            setOpenExcludeConditionId((current) =>
              current === excludeGroupId ? null : excludeGroupId,
            )
          }
          onAddExcludeGroup={() => onAddProductGroupExclude(group.id)}
          onRemoveExcludeGroup={(excludeGroupId) =>
            onRemoveProductGroupExclude(group.id, excludeGroupId)
          }
          onAddExcludeProducts={(excludeGroupId) =>
            onAddProductGroupExcludeProducts(group.id, excludeGroupId)
          }
          onRemoveExcludeProduct={(excludeGroupId, productId) =>
            onRemoveProductGroupExcludeProduct(group.id, excludeGroupId, productId)
          }
          onAddExcludeCondition={(excludeGroupId, condition) =>
            onAddProductGroupExcludeCondition(group.id, excludeGroupId, condition)
          }
          onUpdateExcludeCondition={(excludeGroupId, conditionId, patch) =>
            onUpdateProductGroupExcludeCondition(group.id, excludeGroupId, conditionId, patch)
          }
          onRemoveExcludeCondition={(excludeGroupId, conditionId) =>
            onRemoveProductGroupExcludeCondition(group.id, excludeGroupId, conditionId)
          }
          onToggleExcludeGroup={(excludeGroupId) =>
            onToggleProductGroupExclude(group.id, excludeGroupId)
          }
          onRemoveCard={() => onRemoveProductGroup(group.id)}
          source={group.targetType}
          onSourceChange={(source) => onProductGroupSourceChange(group.id, source)}
          collectionGroup={group.collectionGroup}
          onOpenCollectionPicker={(targetGroupId) =>
            onOpenCollectionPicker(targetGroupId ?? group.collectionGroup.id)
          }
          onRemoveCollection={(colId, targetGroupId) =>
            onRemoveCollectionFromGroup(targetGroupId ?? group.collectionGroup.id, colId)
          }
        />
      ))}

      <button
        type="button"
        onClick={onAddProductGroup}
        aria-label="Add Products card"
        className="flex items-center justify-center rounded-xl border border-neutral-200 bg-white py-2 text-neutral-400 shadow-sm transition-colors hover:bg-neutral-50 hover:text-neutral-700"
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}
