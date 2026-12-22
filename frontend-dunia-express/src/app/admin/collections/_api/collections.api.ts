import { apiRequest } from "@/lib/api-client";
import type { ApiConditionAttribute, ApiConditionOperator } from "../_types";
import type { ApiProductImage } from "../../products/_api/products.api";

export interface CollectionRulePayload {
  targetType: "PRODUCT" | "VARIANT" | "COLLECTION";
  actionType: "INCLUDE" | "EXCLUDE";
  matchType: "ANY" | "ALL";
  priority?: number;
  conditions?: Array<{ attributeId: string; operatorId: string; value: string }>;
}

export interface CollectionPreviewVariant {
  id: string;
  productId: string;
  sku: string | null;
  price: string | null;
  compareAtPrice: string | null;
  image?: string | null;
  altText?: string | null;
}

export interface CollectionPreviewProduct {
  itemType?: "PRODUCT" | "VARIANT";
  id: string;
  variantId?: string;
  productId?: string;
  title: string;
  productTitle?: string;
  sku?: string | null;
  slug?: string;
  userId?: string;
  description?: string | null;
  status?: string;
  regularPrice?: string | null;
  price?: string | null;
  compareAtPrice?: string | null;
  image?: string | null;
  altText?: string | null;
  images?: ApiProductImage[];
  variants?: CollectionPreviewVariant[];
}

export interface ApiCollectionRule extends Omit<CollectionRulePayload, "conditions"> {
  id: string;
  conditions: Array<{
    id: string;
    attributeId: string;
    operatorId: string;
    value: string;
  }>;
  references?: Array<{
    id: string;
    ruleId: string;
    referencedCollectionId: string;
    referencedCollection?: { id: string; title: string; status: string } | null;
  }>;
}

export interface ApiCollectionVariantDetail {
  id: string;
  variantId: string;
  productId: string;
  title: string;
  productTitle: string;
  sku: string | null;
  price: string | null;
  compareAtPrice: string | null;
  image: string | null;
  altText: string | null;
  sourceType: "MANUAL" | "CONDITION" | "COLLECTION";
}

export interface ApiCollectionDetail extends ApiCollection {
  productIds: string[];
  products: Array<{
    id: string;
    productId: string;
    sources: Array<"MANUAL" | "CONDITION" | "COLLECTION">;
  }>;
  variantIds?: string[];
  variants?: ApiCollectionVariantDetail[];
  rules: ApiCollectionRule[];
}

export interface ApiCollection {
  id: string;
  title: string;
  description: string | null;
  thumbnail: string | null;
  status: string;
  totalProductNumber: number;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedCollectionsResponse {
  success: boolean;
  data: ApiCollection[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export async function createCollection(payload: {
  title: string;
  description?: string;
  thumbnail?: string;
  productIds: string[];
  variantIds?: string[];
  collectionIds?: string[];
  excludedCollectionIds?: string[];
  collectionRules?: CollectionRulePayload[];
}) {
  return apiRequest<ApiCollection>("/api/collections", { method: "POST", body: payload });
}

export interface ApiConditionAttributeOperatorResponse {
  id: string;
  attributeName: string;
  label: string;
  dataType?: "NUM" | "FK" | "VAR" | "BOOL" | null;
  value?: {
    type: "INPUT" | "SELECT";
    inputType: "TEXT" | "NUMBER" | "BOOLEAN" | "SELECT";
    options?: Array<{ label: string; value: string }>;
  };
  operators: Array<{
    id?: string;
    name: string;
    label: string;
  }>;
}

export async function fetchConditionsAttributesOperators(
  signal?: AbortSignal,
): Promise<ApiConditionAttribute[]> {
  const rows = await apiRequest<ApiConditionAttributeOperatorResponse[]>(
    "/api/conditions/attributes-operators",
    { method: "GET", signal },
  );

  return rows.map((attr) => ({
    id: attr.id,
    attributeName: attr.attributeName,
    label: attr.label,
    dataType: attr.dataType,
    value: attr.value,
    operators: (attr.operators ?? []).map((op) => ({
      id: op.id ?? op.name,
      operator: op.name,
      title: op.label,
      value: op.name,
    })),
  }));
}

export async function fetchCollectionConditionMetadata(signal?: AbortSignal) {
  return apiRequest<{
    attributes: ApiConditionAttribute[];
    operators: ApiConditionOperator[];
  }>("/api/collections/conditions/metadata", { method: "GET", signal });
}

export async function previewCollectionRules(collectionRules: CollectionRulePayload[], signal?: AbortSignal) {
  return apiRequest<CollectionPreviewProduct[]>("/api/collections/preview", {
    method: "POST",
    body: { collectionRules },
    signal,
  });
}

export async function fetchCollectionById(id: string, signal?: AbortSignal) {
  return apiRequest<ApiCollectionDetail>(`/api/collections/${id}`, {
    method: "GET",
    signal,
  });
}

export async function updateCollection(id: string, payload: {
  title?: string;
  description?: string;
  thumbnail?: string;
  productIds?: string[];
  variantIds?: string[];
  collectionIds?: string[];
  excludedCollectionIds?: string[];
  collectionRules?: CollectionRulePayload[];
}) {
  return apiRequest<ApiCollectionDetail>(`/api/collections/${id}`, {
    method: "PATCH",
    body: payload,
  });
}

export async function fetchCollections(params: {
  page: number;
  limit: number;
  search?: string;
  signal?: AbortSignal;
}): Promise<PaginatedCollectionsResponse> {
  const query = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  });
  if (params.search) query.set("search", params.search);

  return apiRequest<PaginatedCollectionsResponse>(`/api/collections?${query.toString()}`, {
    method: "GET",
    skipAuth: true,
    preserveEnvelope: true,
    signal: params.signal,
  });
}
