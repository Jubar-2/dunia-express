import type * as React from "react";
import type { ApiProductDetail } from "../../products/_api/products.api";
import type { ApiCollection } from "../_api/collections.api";

export interface ExcludeRuleGroup {
  id: string;
  products: ApiProductDetail[];
  conditions: CollectionRuleCondition[];
  collections?: ApiCollection[];
  resolvedProductIds?: Record<string, string[]>;
  expanded: boolean;
  matchType: "ANY" | "ALL";
}

export interface SelectedCollectionVariant {
  id: string;
  productId: string;
  title: string;
  productTitle: string;
  sku: string | null;
  price: string;
  compareAtPrice: string | null;
  image: string | null;
  altText: string | null;
  status?: string;
}

export interface ProductRuleGroup {
  id: string;
  targetType: "Products" | "Variants" | "Collection";
  products: ApiProductDetail[];
  variants?: SelectedCollectionVariant[];
  conditions: CollectionRuleCondition[];
  excludeGroups: ExcludeRuleGroup[];
  collectionGroup: CollectionRuleGroup;
}

export interface CollectionRuleGroup {
  id: string;
  collections: ApiCollection[];
  resolvedProductIds: Record<string, string[]>;
}

export interface CollectionRuleCondition {
  id: string;
  attributeId: string;
  operatorId: string;
  value: string;
}

export interface ApiConditionAttributeValue {
  type: "INPUT" | "SELECT";
  inputType: "TEXT" | "NUMBER" | "BOOLEAN" | "SELECT";
  options?: Array<{ label: string; value: string }>;
}

export interface ApiConditionAttribute {
  id: string;
  attributeName: string;
  label: string;
  dataType?: "NUM" | "FK" | "VAR" | "BOOL" | null;
  value?: ApiConditionAttributeValue;
  operators: ApiConditionOperator[];
}

export interface ApiConditionOperator {
  id: string;
  operator: string;
  title: string;
  value: string;
}

export interface CollectionBreadcrumbProps {
  title?: string;
  parentLabel?: string;
  parentHref?: string;
}

export interface CollectionGeneralCardProps {
  title?: string;
  description?: string;
  thumbnail?: string | null;
  uploadingImage?: boolean;
  imageError?: string;
  onTitleChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onDescriptionChange?: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  onImageSelect?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveImage?: () => void;
  onChannelsClick?: () => void;
}

export type CollectionProductSourceType = "MANUAL" | "CONDITION" | "COLLECTION";

export interface CollectionDisplayItem {
  itemKey?: string;
  itemType?: "PRODUCT" | "VARIANT";
  product: ApiProductDetail;
  source: CollectionProductSourceType;
  sources: CollectionProductSourceType[];
  isManual: boolean;
}

export interface CollectionItemsCardProps {
  itemCount?: number;
  selectedProducts?: ApiProductDetail[];
  displayItems?: CollectionDisplayItem[];
  manualProducts?: ApiProductDetail[];
  manualProductCount?: number;
  includedCollectionCount?: number;
  primarySource?: "Products" | "Variants" | "Collection";
  isLoading?: boolean;
  hasActiveRules?: boolean;
  previewError?: string;
  statusLabel?: string;
  onRefreshPreview?: () => void;
  onAddCondition?: () => void;
  onAddProducts?: () => void;
  onAddVariants?: () => void;
  onRemoveProduct?: (productId: string) => void;
  onRemoveVariant?: (variantId: string) => void;
  onClearAll?: () => void;
  onRemoveStatusFilter?: () => void;
}

export interface CollectionTemplateCardProps {
  className?: string;
}

export interface CollectionAttributePopoverProps {
  attributes: ApiConditionAttribute[];
  searchQuery?: string;
  onSearchChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSelectAttribute?: (attr: ApiConditionAttribute) => void;
}

export interface CollectionSidebarCardProps {
  attributes: ApiConditionAttribute[];
  isConditionOpen: boolean;
  conditionRef: React.RefObject<HTMLDivElement | null>;
  onToggleCondition: () => void;
  onAddProducts?: () => void;
  onAddVariants?: () => void;
  selectedVariants?: SelectedCollectionVariant[];
  onRemoveVariant?: (variantId: string) => void;
  excludeGroups: ExcludeRuleGroup[];
  onAddExcludeGroup: () => void;
  onRemoveExcludeGroup: (groupId: string) => void;
  onAddExcludeProducts: (groupId: string) => void;
  onRemoveExcludeProduct: (groupId: string, productId: string) => void;
  includeConditions: CollectionRuleCondition[];
  onAddIncludeCondition: (condition: CollectionRuleCondition) => void;
  onUpdateIncludeCondition: (conditionId: string, patch: Partial<CollectionRuleCondition>) => void;
  onRemoveIncludeCondition: (conditionId: string) => void;
  onAddExcludeCondition: (groupId: string, condition: CollectionRuleCondition) => void;
  onUpdateExcludeCondition: (groupId: string, conditionId: string, patch: Partial<CollectionRuleCondition>) => void;
  onRemoveExcludeCondition: (groupId: string, conditionId: string) => void;
  onToggleExcludeGroup: (groupId: string) => void;
  additionalProductGroups: ProductRuleGroup[];
  onAddProductGroup: () => void;
  onRemoveProductGroup: (groupId: string) => void;
  onAddProductGroupProducts: (groupId: string) => void;
  onAddProductGroupVariants?: (groupId: string) => void;
  onRemoveProductGroupProduct: (groupId: string, productId: string) => void;
  onRemoveProductGroupVariant?: (groupId: string, variantId: string) => void;
  onAddProductGroupCondition: (groupId: string, condition: CollectionRuleCondition) => void;
  onUpdateProductGroupCondition: (groupId: string, conditionId: string, patch: Partial<CollectionRuleCondition>) => void;
  onRemoveProductGroupCondition: (groupId: string, conditionId: string) => void;
  onAddProductGroupExclude: (groupId: string) => void;
  onRemoveProductGroupExclude: (groupId: string, excludeGroupId: string) => void;
  onAddProductGroupExcludeProducts: (groupId: string, excludeGroupId: string) => void;
  onRemoveProductGroupExcludeProduct: (groupId: string, excludeGroupId: string, productId: string) => void;
  onAddProductGroupExcludeCondition: (groupId: string, excludeGroupId: string, condition: CollectionRuleCondition) => void;
  onUpdateProductGroupExcludeCondition: (groupId: string, excludeGroupId: string, conditionId: string, patch: Partial<CollectionRuleCondition>) => void;
  onRemoveProductGroupExcludeCondition: (groupId: string, excludeGroupId: string, conditionId: string) => void;
  onToggleProductGroupExclude: (groupId: string, excludeGroupId: string) => void;
  primarySource: "Products" | "Variants" | "Collection";
  primaryCollectionGroup: CollectionRuleGroup;
  manualProductCount?: number;
  onPrimarySourceChange: (source: "Products" | "Variants" | "Collection") => void;
  onProductGroupSourceChange: (groupId: string, source: "Products" | "Variants" | "Collection") => void;
  onOpenCollectionPicker: (groupId: string) => void;
  onRemoveCollectionFromGroup: (groupId: string, collectionId: string) => void;
}

export interface UseConditionDropdownReturn {
  conditionOpen: boolean;
  setConditionOpen: React.Dispatch<React.SetStateAction<boolean>>;
  toggleCondition: () => void;
  conditionRef: React.RefObject<HTMLDivElement | null>;
}
