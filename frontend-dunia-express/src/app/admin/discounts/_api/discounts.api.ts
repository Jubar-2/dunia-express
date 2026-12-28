import { apiRequest } from "@/lib/api-client";

export type ApiDiscountMethod =
  | "PRODUCT"
  | "ORDER"
  | "BUY_X_GET_Y"
  | "FREE_SHIPPING";
export type ApiDiscountType = "CODE" | "AUTOMATIC";
export type ApiDiscountStatus =
  | "ACTIVE"
  | "SCHEDULED"
  | "EXPIRED"
  | "DISABLED";
export type ApiDiscountTargetGroup = "PRODUCT" | "VARIANT" | "COLLECTION";
export type ApiDiscountValueType = "PERCENTAGE" | "AMOUNT_OFF";
export type ApiDiscountTargetMode = "ALL_PRODUCTS" | "SPECIFIC_TARGETS";
export type ApiDiscountRequirementType =
  | "MINIMUM_AMOUNT"
  | "MINIMUM_QUANTITY";
export type ApiDiscountBuyRequirement = "QUANTITY" | "AMOUNT";
export type ApiDiscountRewardType = "PERCENTAGE" | "AMOUNT_OFF" | "FREE";
export type ApiDiscountEligibilityType =
  | "EVERYONE"
  | "CUSTOMERS"
  | "SEGMENTS";

export interface ApiDiscountTarget {
  id?: number;
  targetGroup: ApiDiscountTargetGroup;
  productId?: number | null;
  variantId?: number | null;
  collectionId?: string | null;
}

export interface ApiDiscountDetail {
  id: string;
  title: string;
  method: ApiDiscountMethod;
  type: ApiDiscountType;
  status: ApiDiscountStatus;
  usageLimitTotal: number | null;
  oncePerCustomer: boolean;
  startsAt: string | null;
  endsAt: string | null;
  createdAt: string;
  updatedAt: string;
  codes: Array<{ id: string; discountId: string; code: string; createdAt: string }>;
  targets: ApiDiscountTarget[];
  productRule: {
    id: number;
    valueType: ApiDiscountValueType;
    value: string;
    targetMode: ApiDiscountTargetMode;
  } | null;
  orderRule: {
    id: number;
    valueType: ApiDiscountValueType;
    value: string;
    requirementType: ApiDiscountRequirementType;
    minimumAmount: string | null;
    minimumQuantity: number | null;
  } | null;
  buyXGetYRule: {
    id: number;
    buyRequirement: ApiDiscountBuyRequirement;
    buyQuantity: number | null;
    buyAmount: string | null;
    buyTargetMode: ApiDiscountTargetMode;
    getQuantity: number;
    getTargetMode: ApiDiscountTargetMode;
    rewardType: ApiDiscountRewardType;
    rewardValue: string;
    maxUsesPerOrder: number | null;
  } | null;
  freeShippingRule: {
    id: number;
    maximumShippingAmount: string | null;
  } | null;
  eligibility: {
    id: number;
    eligibilityType: ApiDiscountEligibilityType;
    customerIds: string[];
    segmentIds: string[];
  } | null;
  usedCount: number;
}

export interface PaginatedDiscountsResponse {
  items: ApiDiscountDetail[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface UpsertDiscountPayload {
  title: string;
  method: ApiDiscountMethod;
  type: ApiDiscountType;
  status?: ApiDiscountStatus;
  usageLimitTotal?: number | null;
  oncePerCustomer?: boolean;
  startsAt?: string | null;
  endsAt?: string | null;
  codes?: string[];
  targets?: ApiDiscountTarget[];
  productRule?: {
    valueType: ApiDiscountValueType;
    value: number;
    targetMode: ApiDiscountTargetMode;
  } | null;
  orderRule?: {
    valueType: ApiDiscountValueType;
    value: number;
    requirementType: ApiDiscountRequirementType;
    minimumAmount?: number | null;
    minimumQuantity?: number | null;
  } | null;
  buyXGetYRule?: {
    buyRequirement: ApiDiscountBuyRequirement;
    buyQuantity?: number | null;
    buyAmount?: number | null;
    buyTargetMode: ApiDiscountTargetMode;
    getQuantity: number;
    getTargetMode: ApiDiscountTargetMode;
    rewardType: ApiDiscountRewardType;
    rewardValue: number;
    maxUsesPerOrder?: number | null;
  } | null;
  freeShippingRule?: {
    maximumShippingAmount?: number | null;
  } | null;
  eligibility?: {
    eligibilityType: ApiDiscountEligibilityType;
    customerIds?: string[];
    segmentIds?: string[];
  } | null;
}

export async function fetchDiscountsPaginated(params: {
  page: number;
  limit: number;
  search?: string;
  status?: ApiDiscountStatus;
  type?: ApiDiscountType;
  method?: ApiDiscountMethod;
  signal?: AbortSignal;
}): Promise<PaginatedDiscountsResponse> {
  const query = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  });
  if (params.search?.trim()) query.set("search", params.search.trim());
  if (params.status) query.set("status", params.status);
  if (params.type) query.set("type", params.type);
  if (params.method) query.set("method", params.method);

  return apiRequest<PaginatedDiscountsResponse>(
    `/api/discounts?${query.toString()}`,
    { method: "GET", signal: params.signal },
  );
}

export async function fetchDiscountById(
  id: string,
  signal?: AbortSignal,
): Promise<ApiDiscountDetail> {
  return apiRequest<ApiDiscountDetail>(
    `/api/discounts/${encodeURIComponent(id)}`,
    { method: "GET", signal },
  );
}

export async function createDiscount(
  payload: UpsertDiscountPayload,
): Promise<ApiDiscountDetail> {
  return apiRequest<ApiDiscountDetail>("/api/discounts", {
    method: "POST",
    body: payload,
  });
}

export async function updateDiscount(
  id: string,
  payload: Partial<UpsertDiscountPayload>,
): Promise<ApiDiscountDetail> {
  return apiRequest<ApiDiscountDetail>(
    `/api/discounts/${encodeURIComponent(id)}`,
    { method: "PATCH", body: payload },
  );
}

export async function deleteDiscount(id: string): Promise<{
  id: string;
  message: string;
}> {
  return apiRequest<{ id: string; message: string }>(
    `/api/discounts/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );
}

export function formatDiscountSummary(discount: ApiDiscountDetail): string {
  if (discount.method === "PRODUCT" && discount.productRule) {
    const val =
      discount.productRule.valueType === "PERCENTAGE"
        ? `${Number(discount.productRule.value)}% off`
        : `৳${Number(discount.productRule.value).toFixed(2)} off`;
    const scope =
      discount.productRule.targetMode === "ALL_PRODUCTS"
        ? "all products"
        : `${discount.targets.length} target(s)`;
    return `${val} ${scope}`;
  }
  if (discount.method === "ORDER" && discount.orderRule) {
    const val =
      discount.orderRule.valueType === "PERCENTAGE"
        ? `${Number(discount.orderRule.value)}% off order`
        : `৳${Number(discount.orderRule.value).toFixed(2)} off order`;
    const req =
      discount.orderRule.requirementType === "MINIMUM_AMOUNT"
        ? `min ৳${Number(discount.orderRule.minimumAmount ?? 0).toFixed(2)}`
        : `min ${discount.orderRule.minimumQuantity ?? 0} qty`;
    return `${val} (${req})`;
  }
  if (discount.method === "BUY_X_GET_Y" && discount.buyXGetYRule) {
    const buy =
      discount.buyXGetYRule.buyRequirement === "QUANTITY"
        ? `Buy ${discount.buyXGetYRule.buyQuantity ?? 0}`
        : `Spend ৳${Number(discount.buyXGetYRule.buyAmount ?? 0).toFixed(2)}`;
    const reward =
      discount.buyXGetYRule.rewardType === "FREE"
        ? "free"
        : discount.buyXGetYRule.rewardType === "PERCENTAGE"
          ? `${Number(discount.buyXGetYRule.rewardValue)}% off`
          : `৳${Number(discount.buyXGetYRule.rewardValue).toFixed(2)} off`;
    return `${buy}, get ${discount.buyXGetYRule.getQuantity} ${reward}`;
  }
  if (discount.method === "FREE_SHIPPING") {
    return discount.freeShippingRule?.maximumShippingAmount != null
      ? `Free shipping up to ৳${Number(discount.freeShippingRule.maximumShippingAmount).toFixed(2)}`
      : "Free shipping";
  }
  return "—";
}
