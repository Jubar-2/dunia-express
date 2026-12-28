"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronUp, Image as ImageIcon, Loader2, Plus, Search, X } from "lucide-react";
import { resolveMediaUrl } from "@/lib/api-client";
import { useConditionDropdown } from "../_hooks";
import { CollectionBreadcrumb } from "../_components/collection-form/collection-breadcrumb";
import { CollectionGeneralCard } from "../_components/collection-form/collection-general-card";
import { CollectionItemsCard } from "../_components/collection-form/collection-items-card";
import { CollectionTemplateCard } from "../_components/collection-form/collection-template-card";
import { CollectionSidebarCard } from "../_components/collection-form/collection-sidebar-card";
import type {
  CollectionDisplayItem,
  CollectionProductSourceType,
  CollectionRuleGroup,
  ExcludeRuleGroup,
  ProductRuleGroup,
  SelectedCollectionVariant,
} from "../_types";
import {
  fetchProductByIdOrSlug,
  fetchProducts,
  uploadProductImages,
  type ApiProductDetail,
  type ApiProductStatus,
  type ApiProductVariant,
} from "../../products/_api/products.api";
import {
  createCollection,
  fetchCollectionById,
  fetchCollections,
  fetchConditionsAttributesOperators,
  previewCollectionRules,
  updateCollection,
  type ApiCollection,
  type CollectionPreviewProduct,
  type CollectionRulePayload,
} from "../_api/collections.api";
import type {
  ApiConditionAttribute,
  ApiConditionOperator,
  CollectionRuleCondition,
} from "../_types";

const priceOf = (product: ApiProductDetail) => product.variants[0]?.price ?? product.regularPrice ?? "0";
const skuOf = (product: ApiProductDetail) => product.variants.map((variant) => variant.sku).filter(Boolean).join(", ") || "—";
const imageOf = (product: ApiProductDetail) => product.images.find((image) => image.isThumbnail)?.url ?? product.images[0]?.url ?? product.variants[0]?.image ?? "";

const variantAvailableOf = (variant: ApiProductVariant): number => {
  if (Array.isArray(variant.inventory) && variant.inventory.length > 0) {
    return variant.inventory.reduce((sum, entry) => sum + (Number(entry.available) || 0), 0);
  }
  return Number(variant.quantity ?? 0) || 0;
};

const formatTakaPrice = (rawPrice?: string | null): string => {
  if (rawPrice === null || rawPrice === undefined || rawPrice.trim() === "") {
    return "—";
  }
  const num = Number(rawPrice);
  if (!Number.isFinite(num)) return "—";
  return `৳${num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const buildSelectedVariant = (
  product: ApiProductDetail,
  variant: ApiProductVariant,
): SelectedCollectionVariant => {
  const optionLabel = (variant.optionValues ?? [])
    .map((option) => option.value?.trim())
    .filter(Boolean)
    .join(" / ");
  const title = optionLabel || variant.sku?.trim() || product.title;
  const fallbackImage =
    product.images.find((img) => img.isThumbnail)?.url ??
    product.images[0]?.url ??
    null;

  return {
    id: String(variant.id),
    productId: String(product.id),
    title,
    productTitle: product.title,
    sku: variant.sku ?? null,
    price: variant.price ?? product.regularPrice ?? "",
    compareAtPrice: variant.compareAtPrice ?? null,
    image: variant.image ?? fallbackImage,
    altText: variant.altText ?? `${product.title} - ${title}`,
    status: product.status,
  };
};

const selectedVariantToDisplayProduct = (
  variant: SelectedCollectionVariant,
): ApiProductDetail =>
  ({
    id: Number(variant.id),
    userId: "",
    title: variant.title,
    slug: "",
    description: null,
    regularPrice: variant.price || undefined,
    status: (variant.status ?? "ACTIVE") as ApiProductDetail["status"],
    productType: "PHYSICAL",
    brandId: null,
    metaTitle: null,
    metaDescription: null,
    metaKeywords: null,
    canonicalUrl: null,
    ogTitle: null,
    ogDescription: null,
    ogImage: null,
    createdAt: "",
    updatedAt: "",
    variants: [
      {
        id: Number(variant.id),
        productId: Number(variant.productId),
        sku: variant.sku,
        price: variant.price,
        compareAtPrice: variant.compareAtPrice,
        image: variant.image,
        altText: variant.altText,
      },
    ],
    images: variant.image
      ? [
          {
            id: Number(variant.id),
            productId: Number(variant.productId),
            url: variant.image,
            altText: variant.altText ?? variant.title,
            isThumbnail: true,
            position: 0,
          },
        ]
      : [],
  }) as ApiProductDetail;

type PickerTarget =
  | { type: "INCLUDE" }
  | { type: "INCLUDE_VARIANTS" }
  | { type: "INCLUDE_GROUP"; groupId: string }
  | { type: "INCLUDE_GROUP_VARIANTS"; groupId: string }
  | { type: "EXCLUDE"; groupId: string }
  | { type: "EXCLUDE_GROUP"; productGroupId: string; excludeGroupId: string };

export function CollectionBuilder({ collectionId }: { collectionId?: string }) {
  const router = useRouter();
  const { conditionOpen, toggleCondition, conditionRef } = useConditionDropdown();
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [requestVersion, setRequestVersion] = useState(0);
  const [productResponse, setProductResponse] = useState<{
    key: string;
    items: ApiProductDetail[];
    totalPages: number;
    error: string;
  } | null>(null);
  const [selected, setSelected] = useState<ApiProductDetail[]>([]);
  const [selectedVariants, setSelectedVariants] = useState<SelectedCollectionVariant[]>([]);
  const [pendingVariants, setPendingVariants] = useState<SelectedCollectionVariant[]>([]);
  const [variantSearchBy, setVariantSearchBy] = useState<"ALL" | "TITLE" | "SKU">("ALL");
  const [variantStatusFilter, setVariantStatusFilter] = useState<"" | ApiProductStatus>("");
  const [variantFilterOpen, setVariantFilterOpen] = useState(false);
  const [excludeGroups, setExcludeGroups] = useState<ExcludeRuleGroup[]>([]);
  const [additionalProductGroups, setAdditionalProductGroups] = useState<ProductRuleGroup[]>([]);
  const [primarySource, setPrimarySource] = useState<"Products" | "Variants" | "Collection">("Products");
  const [primaryCollectionGroup, setPrimaryCollectionGroup] = useState<CollectionRuleGroup>({
    id: "primary-collection",
    collections: [],
    resolvedProductIds: {},
  });
  const [isCollectionPickerOpen, setIsCollectionPickerOpen] = useState(false);
  const [activeCollectionGroupId, setActiveCollectionGroupId] = useState<string | null>(null);
  const [collectionSearch, setCollectionSearch] = useState("");
  const [debouncedCollectionSearch, setDebouncedCollectionSearch] = useState("");
  const [collectionPage, setCollectionPage] = useState(1);
  const [collectionRequestVersion, setCollectionRequestVersion] = useState(0);
  const [collectionResponse, setCollectionResponse] = useState<{
    key: string;
    items: ApiCollection[];
    totalPages: number;
    error: string;
  } | null>(null);
  const [pendingCollections, setPendingCollections] = useState<ApiCollection[]>([]);
  const [includeConditions, setIncludeConditions] = useState<CollectionRuleCondition[]>([]);
  const [conditionAttributes, setConditionAttributes] = useState<ApiConditionAttribute[]>([]);
  const [conditionOperators, setConditionOperators] = useState<ApiConditionOperator[]>([]);
  const [conditionMetadataError, setConditionMetadataError] = useState("");
  const [previewResponse, setPreviewResponse] = useState<{
    id: number;
    key: string;
    products: CollectionPreviewProduct[];
    error: string;
  } | null>(null);
  const previewRequestIdRef = useRef(0);
  const [previewRefreshVersion, setPreviewRefreshVersion] = useState(0);
  const [resolvedCollectionProducts, setResolvedCollectionProducts] = useState<
    Record<string, ApiProductDetail>
  >({});
  const fetchedCollectionProductIdsRef = useRef<Set<string>>(new Set());
  const [pending, setPending] = useState<ApiProductDetail[]>([]);
  const [pickerTarget, setPickerTarget] = useState<PickerTarget>({ type: "INCLUDE" });
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [thumbnail, setThumbnail] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageError, setImageError] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [loadingCollection, setLoadingCollection] = useState(Boolean(collectionId));

  useEffect(() => {
    const controller = new AbortController();
    fetchConditionsAttributesOperators(controller.signal)
      .then((attributes) => {
        setConditionAttributes(attributes);
        setConditionOperators(
          attributes.flatMap((attribute) => attribute.operators),
        );
        setConditionMetadataError("");
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setConditionMetadataError("Condition options could not be loaded.");
        }
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!collectionId) return;
    const controller = new AbortController();
    fetchCollectionById(collectionId, controller.signal)
      .then(async (collection) => {
        const allProductIds = [...new Set(collection.productIds)];
        const productResults = await Promise.allSettled(
          allProductIds.map((id) => fetchProductByIdOrSlug(id)),
        );
        if (controller.signal.aborted) return;
        const productsById = new Map(
          productResults.flatMap((result) => result.status === "fulfilled"
            ? [[result.value.id, result.value] as const]
            : []),
        );
        setTitle(collection.title);
        setDescription(collection.description ?? "");
        setThumbnail(collection.thumbnail ?? null);
        const includedProductIds = [...new Set(collection.productIds)];
        setSelected(includedProductIds.flatMap((id) =>
          productsById.has(id) ? [productsById.get(id)!] : [],
        ));
        setIncludeConditions(collection.rules
          .filter((rule) => rule.actionType === "INCLUDE")
          .flatMap((rule) => rule.conditions.map((condition) => ({
            id: String(condition.id),
            attributeId: String(condition.attributeId),
            operatorId: String(condition.operatorId),
            value: condition.value,
          }))));
        setExcludeGroups(collection.rules
          .filter((rule) => rule.actionType === "EXCLUDE")
          .map((rule) => ({
            id: String(rule.id),
            products: [],
            conditions: rule.conditions.map((condition) => ({
              id: String(condition.id),
              attributeId: String(condition.attributeId),
              operatorId: String(condition.operatorId),
              value: condition.value,
            })),
            expanded: true,
            matchType: rule.matchType,
          })));
        setSelectedVariants(
          (collection.variants ?? [])
            .filter((variant) => variant.sourceType === "MANUAL")
            .map((variant) => ({
              id: String(variant.variantId),
              productId: String(variant.productId),
              title: variant.title,
              productTitle: variant.productTitle,
              sku: variant.sku,
              price: variant.price ?? "",
              compareAtPrice: variant.compareAtPrice,
              image: variant.image,
              altText: variant.altText,
            })),
        );
        setNotice("");
      })
      .catch(() => {
        if (!controller.signal.aborted) setNotice("Collection details could not be loaded.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingCollection(false);
      });
    return () => controller.abort();
  }, [collectionId]);

  const requestKey = isOpen
    ? JSON.stringify([requestVersion, page, debouncedSearch, variantStatusFilter])
    : "";
  const currentResponse = productResponse?.key === requestKey ? productResponse : null;
  const products = currentResponse?.items ?? [];
  const totalPages = currentResponse?.totalPages ?? 1;
  const error = currentResponse?.error ?? "";
  const loading = isOpen && currentResponse === null;

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (!isOpen) return;
    const controller = new AbortController();
    fetchProducts({
      page,
      limit: 10,
      search: debouncedSearch,
      status: variantStatusFilter || undefined,
      signal: controller.signal,
    })
      .then((result) => {
        if (controller.signal.aborted) return;
        setProductResponse({
          key: requestKey,
          items: result.items,
          totalPages: result.meta.totalPages,
          error: "",
        });
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setProductResponse({
            key: requestKey,
            items: [],
            totalPages: 1,
            error: "Products could not be loaded. Please try again.",
          });
        }
      });
    return () => controller.abort();
  }, [isOpen, page, debouncedSearch, variantStatusFilter, requestKey]);

  const collectionRequestKey = isCollectionPickerOpen
    ? JSON.stringify([collectionRequestVersion, collectionPage, debouncedCollectionSearch])
    : "";
  const currentCollectionResponse =
    collectionResponse?.key === collectionRequestKey ? collectionResponse : null;
  const availableCollections = (currentCollectionResponse?.items ?? []).filter(
    (col) => col.id !== collectionId,
  );
  const collectionTotalPages = currentCollectionResponse?.totalPages ?? 1;
  const collectionError = currentCollectionResponse?.error ?? "";
  const collectionLoading = isCollectionPickerOpen && currentCollectionResponse === null;

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedCollectionSearch(collectionSearch);
      setCollectionPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [collectionSearch]);

  useEffect(() => {
    if (!isCollectionPickerOpen) return;
    const controller = new AbortController();
    fetchCollections({
      page: collectionPage,
      limit: 10,
      search: debouncedCollectionSearch,
      signal: controller.signal,
    })
      .then((result) => {
        if (controller.signal.aborted) return;
        setCollectionResponse({
          key: collectionRequestKey,
          items: result.data,
          totalPages: result.meta.totalPages,
          error: "",
        });
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setCollectionResponse({
            key: collectionRequestKey,
            items: [],
            totalPages: 1,
            error: "Collections could not be loaded. Please try again.",
          });
        }
      });
    return () => controller.abort();
  }, [isCollectionPickerOpen, collectionPage, debouncedCollectionSearch, collectionRequestKey]);

  const openCollectionPicker = (groupId: string) => {
    setActiveCollectionGroupId(groupId);
    setPendingCollections([]);
    setCollectionRequestVersion((current) => current + 1);
    setIsCollectionPickerOpen(true);
  };

  const closeCollectionPicker = () => {
    setPendingCollections([]);
    setIsCollectionPickerOpen(false);
  };

  const openProductPicker = (target: PickerTarget) => {
    setPickerTarget(target);
    setPending([]);
    setPendingVariants([]);
    setRequestVersion((current) => current + 1);
    setIsOpen(true);
  };

  const closeProductPicker = () => {
    setPending([]);
    setPendingVariants([]);
    setVariantSearchBy("ALL");
    setVariantStatusFilter("");
    setVariantFilterOpen(false);
    setIsOpen(false);
  };

  const isVariantPicker =
    pickerTarget.type === "INCLUDE_VARIANTS" ||
    pickerTarget.type === "INCLUDE_GROUP_VARIANTS";

  const activeVariantSelection = useMemo<SelectedCollectionVariant[]>(() => {
    if (pickerTarget.type === "INCLUDE_VARIANTS") return selectedVariants;
    if (pickerTarget.type === "INCLUDE_GROUP_VARIANTS") {
      return additionalProductGroups.find((g) => g.id === pickerTarget.groupId)?.variants ?? [];
    }
    return [];
  }, [pickerTarget, selectedVariants, additionalProductGroups]);

  const activeSelection = useMemo(() => {
    if (pickerTarget.type === "INCLUDE") return selected;
    if (pickerTarget.type === "INCLUDE_GROUP") {
      return additionalProductGroups.find((g) => g.id === pickerTarget.groupId)?.products ?? [];
    }
    if (pickerTarget.type === "EXCLUDE_GROUP") {
      return (
        additionalProductGroups
          .find((g) => g.id === pickerTarget.productGroupId)
          ?.excludeGroups.find((eg) => eg.id === pickerTarget.excludeGroupId)?.products ?? []
      );
    }
    if (pickerTarget.type === "EXCLUDE") {
      return excludeGroups.find((g) => g.id === pickerTarget.groupId)?.products ?? [];
    }
    return [];
  }, [pickerTarget, selected, excludeGroups, additionalProductGroups]);

  const collectionRules = useMemo<CollectionRulePayload[]>(() => {
    const rules: CollectionRulePayload[] = [];
    const hasRequiredValue = (condition: CollectionRuleCondition) => {
      const operatorCode = conditionOperators
        .find((operator) => operator.id === condition.operatorId)
        ?.operator.toUpperCase();
      return ["IS_SET", "IS_NOT_SET"].includes(operatorCode ?? "") || Boolean(condition.value.trim());
    };
    const appendExcludeRules = (
      targetType: "PRODUCT" | "COLLECTION",
      cardExcludeGroups: ExcludeRuleGroup[],
    ) => {
      for (const group of cardExcludeGroups) {
        const groupConditions = group.conditions.filter(
          (condition) => condition.attributeId && condition.operatorId && hasRequiredValue(condition),
        );
        const mappedConditions = groupConditions.map(({ attributeId, operatorId, value }) => ({
          attributeId: Number(attributeId),
          operatorId: Number(operatorId),
          value: value.trim(),
        }));
        if (mappedConditions.length === 0) continue;

        rules.push({
          targetType,
          actionType: "EXCLUDE",
          matchType: group.matchType,
          conditions: mappedConditions,
        });
      }
    };

    const appendProductOrVariantCardRules = (
      sourceType: "Products" | "Variants",
      cardProducts: ApiProductDetail[],
      cardConditions: CollectionRuleCondition[],
      cardExcludeGroups: ExcludeRuleGroup[],
    ) => {
      const conditionTargetType: CollectionRulePayload["targetType"] =
        sourceType === "Variants" ? "VARIANT" : "PRODUCT";

      const completeConditions = cardConditions.filter(
        (condition) => condition.attributeId && condition.operatorId && hasRequiredValue(condition),
      );
      if (completeConditions.length > 0) {
        rules.push({
          targetType: conditionTargetType,
          actionType: "INCLUDE",
          matchType: "ALL",
          conditions: completeConditions.map(({ attributeId, operatorId, value }) => ({
            attributeId: Number(attributeId),
            operatorId: Number(operatorId),
            value: value.trim(),
          })),
        });
      }
      if (sourceType === "Products") {
        appendExcludeRules("PRODUCT", cardExcludeGroups);
      }
    };

    if (primarySource === "Collection") {
      // Collection include & exclude membership are resolved by the backend from collectionIds / excludedCollectionIds.
    } else {
      appendProductOrVariantCardRules(
        primarySource,
        selected,
        includeConditions,
        excludeGroups,
      );
    }

    for (const pg of additionalProductGroups) {
      if (pg.targetType === "Collection") {
        continue;
      }
      appendProductOrVariantCardRules(
        pg.targetType,
        pg.products,
        pg.conditions,
        pg.excludeGroups,
      );
    }
    const consolidated = new Map<string, CollectionRulePayload>();
    for (const rule of rules) {
      const key = `${rule.targetType}:${rule.actionType}:${rule.matchType}`;
      const current = consolidated.get(key);
      if (!current) {
        consolidated.set(key, { ...rule, conditions: [...(rule.conditions ?? [])] });
        continue;
      }
      current.conditions = [...(current.conditions ?? []), ...(rule.conditions ?? [])];
    }
    return [...consolidated.values()].map((rule, priority) => ({ ...rule, priority }));
  }, [
    primarySource,
    selected,
    includeConditions,
    excludeGroups,
    additionalProductGroups,
    conditionOperators,
  ]);

  const previewKey = useMemo(() => JSON.stringify(collectionRules), [collectionRules]);
  const stablePreviewRules = useMemo<CollectionRulePayload[]>(
    () => JSON.parse(previewKey) as CollectionRulePayload[],
    [previewKey],
  );
  const hasActiveRules = stablePreviewRules.length > 0;
  const hasMatchingPreview = previewResponse?.key === previewKey;
  const previewLoading = hasActiveRules && !hasMatchingPreview;
  const previewError = hasActiveRules && hasMatchingPreview ? previewResponse.error : "";

  const knownProductsById = useMemo(() => {
    return new Map(
      [
        ...selected,
        ...excludeGroups.flatMap((group) => group.products),
        ...additionalProductGroups.flatMap((group) => [
          ...group.products,
          ...group.excludeGroups.flatMap((eg) => eg.products),
        ]),
      ].map((product) => [product.id, product] as const),
    );
  }, [selected, excludeGroups, additionalProductGroups]);

  const previewItems = useMemo<
    Array<{ itemKey: string; itemType: "PRODUCT" | "VARIANT"; product: ApiProductDetail }>
  >(() => {
    if (!hasActiveRules || !hasMatchingPreview) return [];
    const seenKeys = new Set<string>();
    const items: Array<{
      itemKey: string;
      itemType: "PRODUCT" | "VARIANT";
      product: ApiProductDetail;
    }> = [];

    for (const product of previewResponse.products) {
      if (product.itemType === "VARIANT") {
        const variantId = product.variantId ?? product.id;
        const itemKey = `variant:${variantId}`;
        if (seenKeys.has(itemKey)) continue;
        seenKeys.add(itemKey);

        const parentProductId = product.productId ?? product.id;
        const knownParent = knownProductsById.get(parentProductId);
        const variantPrice = product.price ?? product.regularPrice ?? "";
        const resolvedVariantImage =
          product.image ??
          product.images?.[0]?.url ??
          knownParent?.images?.find((img) => img.isThumbnail)?.url ??
          knownParent?.images?.[0]?.url ??
          null;
        const resolvedVariantImages = resolvedVariantImage
          ? [
              {
                id: variantId,
                productId: parentProductId,
                url: resolvedVariantImage,
                altText: product.altText ?? product.title,
                isThumbnail: true,
                position: 0,
              },
            ]
          : [];

        items.push({
          itemKey,
          itemType: "VARIANT",
          product: {
            ...(knownParent ?? {}),
            id: variantId,
            title: product.title,
            slug: product.slug ?? knownParent?.slug ?? "",
            userId: product.userId ?? knownParent?.userId ?? "",
            description: product.description ?? knownParent?.description ?? null,
            regularPrice: variantPrice || undefined,
            status: (product.status ?? knownParent?.status ?? "DRAFT") as ApiProductDetail["status"],
            productType: knownParent?.productType ?? ("PHYSICAL" as ApiProductDetail["productType"]),
            brandId: knownParent?.brandId ?? null,
            metaTitle: knownParent?.metaTitle ?? null,
            metaDescription: knownParent?.metaDescription ?? null,
            metaKeywords: knownParent?.metaKeywords ?? null,
            canonicalUrl: knownParent?.canonicalUrl ?? null,
            ogTitle: knownParent?.ogTitle ?? null,
            ogDescription: knownParent?.ogDescription ?? null,
            ogImage: knownParent?.ogImage ?? null,
            createdAt: knownParent?.createdAt ?? "",
            updatedAt: knownParent?.updatedAt ?? "",
            variants: [
              {
                id: variantId,
                productId: parentProductId,
                sku: product.sku ?? null,
                price: variantPrice,
                compareAtPrice: product.compareAtPrice ?? null,
                image: resolvedVariantImage,
                altText: product.altText ?? product.title,
              },
            ],
            images: resolvedVariantImages,
          } as ApiProductDetail,
        });
        continue;
      }

      const itemKey = `product:${product.id}`;
      if (seenKeys.has(itemKey)) continue;
      seenKeys.add(itemKey);

      const known = knownProductsById.get(product.id);
      const mappedVariants =
        product.variants !== undefined
          ? product.variants.map((variant) => ({
              id: variant.id,
              productId: variant.productId,
              sku: variant.sku,
              price: variant.price ?? "",
              compareAtPrice: variant.compareAtPrice,
              image: variant.image ?? null,
              altText: variant.altText ?? null,
            }))
          : known?.variants ?? [];
      const fallbackVariantImages =
        product.variants
          ?.filter((variant) => Boolean(variant.image))
          .map((variant, index) => ({
            id: variant.id,
            productId: variant.productId,
            url: variant.image!,
            altText: variant.altText ?? null,
            isThumbnail: index === 0,
            position: index,
          })) ?? [];
      const resolvedImages =
        product.images && product.images.length > 0
          ? product.images
          : known?.images && known.images.length > 0
            ? known.images
            : fallbackVariantImages;

      items.push({
        itemKey,
        itemType: "PRODUCT",
        product: {
          ...(known ?? {}),
          id: product.id,
          title: product.title,
          slug: product.slug ?? known?.slug ?? "",
          userId: product.userId ?? known?.userId ?? "",
          description: product.description ?? known?.description ?? null,
          regularPrice: product.regularPrice ?? known?.regularPrice,
          status: (product.status ?? known?.status ?? "DRAFT") as ApiProductDetail["status"],
          productType: known?.productType ?? ("PHYSICAL" as ApiProductDetail["productType"]),
          brandId: known?.brandId ?? null,
          metaTitle: known?.metaTitle ?? null,
          metaDescription: known?.metaDescription ?? null,
          metaKeywords: known?.metaKeywords ?? null,
          canonicalUrl: known?.canonicalUrl ?? null,
          ogTitle: known?.ogTitle ?? null,
          ogDescription: known?.ogDescription ?? null,
          ogImage: known?.ogImage ?? null,
          createdAt: known?.createdAt ?? "",
          updatedAt: known?.updatedAt ?? "",
          variants: mappedVariants,
          images: resolvedImages,
        } as ApiProductDetail,
      });
    }

    return items;
  }, [hasActiveRules, hasMatchingPreview, previewResponse, knownProductsById]);

  useEffect(() => {
    const requestId = ++previewRequestIdRef.current;

    const clearTimer = setTimeout(() => {
      setPreviewResponse((current) =>
        current && current.id < requestId ? null : current,
      );
    }, 0);

    if (stablePreviewRules.length === 0) {
      return () => clearTimeout(clearTimer);
    }

    const controller = new AbortController();
    previewCollectionRules(stablePreviewRules, controller.signal)
      .then((result) => {
        if (controller.signal.aborted || previewRequestIdRef.current !== requestId) return;
        setPreviewResponse({ id: requestId, key: previewKey, products: result, error: "" });
      })
      .catch((err) => {
        if (controller.signal.aborted || previewRequestIdRef.current !== requestId) return;
        const message =
          err instanceof Error && err.message.trim()
            ? err.message
            : "Collection preview could not be loaded.";
        setPreviewResponse({
          id: requestId,
          key: previewKey,
          products: [],
          error: message,
        });
      });

    return () => {
      clearTimeout(clearTimer);
      controller.abort();
    };
  }, [previewKey, stablePreviewRules, previewRefreshVersion]);

  const manualProducts = useMemo<ApiProductDetail[]>(() => {
    const byId = new Map<string, ApiProductDetail>();
    if (primarySource === "Products") {
      for (const product of selected) byId.set(String(product.id), product);
    }
    for (const group of additionalProductGroups) {
      if (group.targetType === "Products") {
        for (const product of group.products) byId.set(String(product.id), product);
      }
    }
    return [...byId.values()];
  }, [primarySource, selected, additionalProductGroups]);

  const manualVariants = useMemo<SelectedCollectionVariant[]>(() => {
    const byId = new Map<string, SelectedCollectionVariant>();
    if (primarySource === "Variants") {
      for (const variant of selectedVariants) byId.set(variant.id, variant);
    }
    for (const group of additionalProductGroups) {
      if (group.targetType === "Variants") {
        for (const variant of group.variants ?? []) byId.set(variant.id, variant);
      }
    }
    return [...byId.values()];
  }, [primarySource, selectedVariants, additionalProductGroups]);

  const includedCollectionCount = useMemo(() => {
    const ids = new Set<string>();
    if (primarySource === "Collection") {
      for (const col of primaryCollectionGroup.collections) ids.add(col.id);
    }
    for (const group of additionalProductGroups) {
      if (group.targetType === "Collection") {
        for (const col of group.collectionGroup.collections) ids.add(col.id);
      }
    }
    return ids.size;
  }, [primarySource, primaryCollectionGroup, additionalProductGroups]);

  const includedCollectionProductIds = useMemo(() => {
    const ids = new Set<string>();
    if (primarySource === "Collection") {
      for (const list of Object.values(primaryCollectionGroup.resolvedProductIds)) {
        for (const id of list) ids.add(id);
      }
    }
    for (const group of additionalProductGroups) {
      if (group.targetType === "Collection") {
        for (const list of Object.values(group.collectionGroup.resolvedProductIds)) {
          for (const id of list) ids.add(id);
        }
      }
    }
    return [...ids];
  }, [primarySource, primaryCollectionGroup, additionalProductGroups]);

  const excludedCollectionProductIds = useMemo(() => {
    const ids = new Set<string>();
    if (primarySource === "Collection") {
      for (const eg of excludeGroups) {
        for (const list of Object.values(eg.resolvedProductIds ?? {})) {
          for (const id of list) ids.add(id);
        }
      }
    }
    for (const group of additionalProductGroups) {
      if (group.targetType === "Collection") {
        for (const eg of group.excludeGroups) {
          for (const list of Object.values(eg.resolvedProductIds ?? {})) {
            for (const id of list) ids.add(id);
          }
        }
      }
    }
    return ids;
  }, [primarySource, excludeGroups, additionalProductGroups]);

  useEffect(() => {
    const missingIds = includedCollectionProductIds.filter(
      (id) =>
        !knownProductsById.has(Number(id)) &&
        !resolvedCollectionProducts[id] &&
        !fetchedCollectionProductIdsRef.current.has(id),
    );
    if (missingIds.length === 0) return;

    for (const id of missingIds) fetchedCollectionProductIdsRef.current.add(id);
    const controller = new AbortController();

    Promise.allSettled(
      missingIds.map((id) => fetchProductByIdOrSlug(id)),
    ).then((results) => {
      if (controller.signal.aborted) {
        for (const id of missingIds) fetchedCollectionProductIdsRef.current.delete(id);
        return;
      }
      const nextEntries: Record<string, ApiProductDetail> = {};
      results.forEach((result, index) => {
        if (result.status === "fulfilled") {
          nextEntries[result.value.id] = result.value;
        } else {
          fetchedCollectionProductIdsRef.current.delete(missingIds[index]);
        }
      });
      if (Object.keys(nextEntries).length > 0) {
        setResolvedCollectionProducts((current) => ({ ...current, ...nextEntries }));
      }
    });

    return () => controller.abort();
  }, [includedCollectionProductIds, knownProductsById, resolvedCollectionProducts]);

  const collectionDisplayItems = useMemo<CollectionDisplayItem[]>(() => {
    const priority: Record<CollectionProductSourceType, number> = {
      MANUAL: 3,
      CONDITION: 2,
      COLLECTION: 1,
    };
    const entries = new Map<
      string,
      {
        itemKey: string;
        itemType: "PRODUCT" | "VARIANT";
        product: ApiProductDetail;
        sources: Set<CollectionProductSourceType>;
      }
    >();
    const addEntry = (
      itemKey: string,
      itemType: "PRODUCT" | "VARIANT",
      product: ApiProductDetail,
      source: CollectionProductSourceType,
    ) => {
      const existing = entries.get(itemKey);
      if (existing) {
        existing.sources.add(source);
        return;
      }
      entries.set(itemKey, {
        itemKey,
        itemType,
        product,
        sources: new Set([source]),
      });
    };

    for (const product of manualProducts) {
      addEntry(`product:${product.id}`, "PRODUCT", product, "MANUAL");
    }
    for (const variant of manualVariants) {
      addEntry(
        `variant:${variant.id}`,
        "VARIANT",
        selectedVariantToDisplayProduct(variant),
        "MANUAL",
      );
    }
    for (const item of previewItems) {
      addEntry(item.itemKey, item.itemType, item.product, "CONDITION");
    }
    for (const productId of includedCollectionProductIds) {
      const product =
        knownProductsById.get(Number(productId)) ?? resolvedCollectionProducts[productId];
      if (product) {
        addEntry(`product:${product.id}`, "PRODUCT", product, "COLLECTION");
      }
    }

    const result: CollectionDisplayItem[] = [];
    for (const entry of entries.values()) {
      const isManual = entry.sources.has("MANUAL");
      const parentProductId =
        entry.itemType === "VARIANT"
          ? (entry.product.variants[0]?.productId ?? entry.product.id)
          : entry.product.id;
      if (!isManual && excludedCollectionProductIds.has(String(parentProductId))) {
        continue;
      }
      const sortedSources = [...entry.sources].sort(
        (a, b) => priority[b] - priority[a],
      );
      result.push({
        itemKey: entry.itemKey,
        itemType: entry.itemType,
        product: entry.product,
        source: sortedSources[0],
        sources: sortedSources,
        isManual,
      });
    }
    return result;
  }, [
    manualProducts,
    manualVariants,
    previewItems,
    includedCollectionProductIds,
    excludedCollectionProductIds,
    knownProductsById,
    resolvedCollectionProducts,
  ]);

  const selectedIds = useMemo(() => new Set(activeSelection.map((product) => product.id)), [activeSelection]);
  const pendingIds = useMemo(() => new Set(pending.map((product) => product.id)), [pending]);
  const selectedVariantIds = useMemo(
    () => new Set(activeVariantSelection.map((variant) => variant.id)),
    [activeVariantSelection],
  );
  const pendingVariantIds = useMemo(
    () => new Set(pendingVariants.map((variant) => variant.id)),
    [pendingVariants],
  );

  const togglePendingVariant = (variant: SelectedCollectionVariant) => {
    if (selectedVariantIds.has(variant.id)) return;
    setPendingVariants((current) =>
      current.some((item) => item.id === variant.id)
        ? current.filter((item) => item.id !== variant.id)
        : [...current, variant],
    );
  };

  const toggleProductVariants = (product: ApiProductDetail) => {
    const selectable = product.variants
      .map((rawVariant) => buildSelectedVariant(product, rawVariant))
      .filter((variant) => !selectedVariantIds.has(variant.id));
    if (selectable.length === 0) return;

    const allChecked = selectable.every((variant) => pendingVariantIds.has(variant.id));
    if (allChecked) {
      const removeIds = new Set(selectable.map((variant) => variant.id));
      setPendingVariants((current) => current.filter((item) => !removeIds.has(item.id)));
      return;
    }

    setPendingVariants((current) => {
      const byId = new Map(current.map((item) => [item.id, item]));
      for (const variant of selectable) byId.set(variant.id, variant);
      return [...byId.values()];
    });
  };

  const togglePending = (product: ApiProductDetail) => {
    if (selectedIds.has(product.id)) return;
    setPending((current) => current.some((item) => item.id === product.id)
      ? current.filter((item) => item.id !== product.id)
      : [...current, product]);
  };

  const addPending = () => {
    if (isVariantPicker) {
      const mergeVariants = (current: SelectedCollectionVariant[]) => {
        const byId = new Map(current.map((variant) => [variant.id, variant]));
        for (const variant of pendingVariants) byId.set(variant.id, variant);
        return [...byId.values()];
      };
      if (pickerTarget.type === "INCLUDE_GROUP_VARIANTS") {
        setAdditionalProductGroups((current) =>
          current.map((group) =>
            group.id === pickerTarget.groupId
              ? { ...group, variants: mergeVariants(group.variants ?? []) }
              : group,
          ),
        );
      } else {
        setSelectedVariants(mergeVariants);
      }
      setPendingVariants([]);
      setIsOpen(false);
      return;
    }

    const mergeProducts = (current: ApiProductDetail[]) => {
      const byId = new Map(current.map((product) => [product.id, product]));
      for (const product of pending) byId.set(product.id, product);
      return [...byId.values()];
    };

    if (pickerTarget.type === "EXCLUDE") {
      setExcludeGroups((current) =>
        current.map((group) =>
          group.id === pickerTarget.groupId
            ? { ...group, products: mergeProducts(group.products) }
            : group,
        ),
      );
    } else if (pickerTarget.type === "INCLUDE_GROUP") {
      setAdditionalProductGroups((current) =>
        current.map((group) =>
          group.id === pickerTarget.groupId
            ? { ...group, products: mergeProducts(group.products) }
            : group,
        ),
      );
    } else if (pickerTarget.type === "EXCLUDE_GROUP") {
      setAdditionalProductGroups((current) =>
        current.map((group) =>
          group.id === pickerTarget.productGroupId
            ? {
                ...group,
                excludeGroups: group.excludeGroups.map((eg) =>
                  eg.id === pickerTarget.excludeGroupId
                    ? { ...eg, products: mergeProducts(eg.products) }
                    : eg,
                ),
              }
            : group,
        ),
      );
    } else {
      setSelected(mergeProducts);
    }
    setPending([]);
    setIsOpen(false);
  };

  const addExcludeGroup = () => {
    if (primarySource === "Collection") {
      setExcludeGroups((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          products: [],
          conditions: [],
          collections: [],
          resolvedProductIds: {},
          expanded: true,
          matchType: "ANY",
        },
      ]);
      return;
    }

    const defaultAttribute =
      conditionAttributes.find((attr) => attr.label.toUpperCase() === "CATEGORY") ??
      conditionAttributes[0];
    const initialConditions: CollectionRuleCondition[] = defaultAttribute
      ? [
          {
            id: crypto.randomUUID(),
            attributeId: defaultAttribute.id,
            operatorId: defaultAttribute.operators[0]?.id ?? "",
            value: "",
          },
        ]
      : [];

    setExcludeGroups((current) => [
      ...current,
      {
        id: crypto.randomUUID(),
        products: [],
        conditions: initialConditions,
        expanded: true,
        matchType: "ANY",
      },
    ]);
  };

  const toggleExcludeGroup = (groupId: string) => {
    setExcludeGroups((current) => current.map((group) =>
      group.id === groupId ? { ...group, expanded: !group.expanded } : group,
    ));
  };

  const addIncludeCondition = (condition: CollectionRuleCondition) => {
    setIncludeConditions((current) => [...current, condition]);
  };

  const updateIncludeCondition = (conditionId: string, patch: Partial<CollectionRuleCondition>) => {
    setIncludeConditions((current) => current.map((condition) =>
      condition.id === conditionId ? { ...condition, ...patch } : condition,
    ));
  };

  const removeIncludeCondition = (conditionId: string) => {
    setIncludeConditions((current) => current.filter((condition) => condition.id !== conditionId));
  };

  const addExcludeCondition = (groupId: string, condition: CollectionRuleCondition) => {
    setExcludeGroups((current) => current.map((group) =>
      group.id === groupId ? { ...group, conditions: [...group.conditions, condition] } : group,
    ));
  };

  const updateExcludeCondition = (groupId: string, conditionId: string, patch: Partial<CollectionRuleCondition>) => {
    setExcludeGroups((current) => current.map((group) =>
      group.id === groupId
        ? { ...group, conditions: group.conditions.map((condition) => condition.id === conditionId ? { ...condition, ...patch } : condition) }
        : group,
    ));
  };

  const removeExcludeCondition = (groupId: string, conditionId: string) => {
    setExcludeGroups((current) => current.map((group) =>
      group.id === groupId
        ? { ...group, conditions: group.conditions.filter((condition) => condition.id !== conditionId) }
        : group,
    ));
  };

  const removeExcludeGroup = (groupId: string) => {
    setExcludeGroups((current) => current.filter((group) => group.id !== groupId));
  };

  const removeExcludeProduct = (groupId: string, productId: string) => {
    setExcludeGroups((current) =>
      current.map((group) =>
        group.id === groupId
          ? { ...group, products: group.products.filter((p) => String(p.id) !== productId) }
          : group,
      ),
    );
  };

  const addProductGroup = () => {
    setAdditionalProductGroups((current) => [
      ...current,
      {
        id: crypto.randomUUID(),
        targetType: "Products",
        products: [],
        variants: [],
        conditions: [],
        excludeGroups: [],
        collectionGroup: { id: crypto.randomUUID(), collections: [], resolvedProductIds: {} },
      },
    ]);
  };

  const removeProductGroupVariant = (groupId: string, variantId: string) => {
    setAdditionalProductGroups((current) =>
      current.map((group) =>
        group.id === groupId
          ? {
              ...group,
              variants: (group.variants ?? []).filter((v) => v.id !== variantId),
            }
          : group,
      ),
    );
  };

  const handlePrimarySourceChange = (source: "Products" | "Variants" | "Collection") => {
    if (source !== primarySource) {
      setExcludeGroups([]);
    }
    setPrimarySource(source);
    if (source !== "Collection") {
      setPrimaryCollectionGroup((current) => ({
        ...current,
        collections: [],
        resolvedProductIds: {},
      }));
    }
  };

  const handleProductGroupSourceChange = (
    groupId: string,
    source: "Products" | "Variants" | "Collection",
  ) => {
    setAdditionalProductGroups((current) =>
      current.map((pg) =>
        pg.id === groupId
          ? {
              ...pg,
              targetType: source,
              excludeGroups: pg.targetType !== source ? [] : pg.excludeGroups,
              collectionGroup:
                source === "Collection"
                  ? pg.collectionGroup
                  : { ...pg.collectionGroup, collections: [], resolvedProductIds: {} },
            }
          : pg,
      ),
    );
  };

  const removeProductGroup = (groupId: string) => {
    setAdditionalProductGroups((current) => current.filter((group) => group.id !== groupId));
  };

  const removeProductGroupProduct = (groupId: string, productId: string) => {
    setAdditionalProductGroups((current) =>
      current.map((group) =>
        group.id === groupId
          ? { ...group, products: group.products.filter((p) => String(p.id) !== productId) }
          : group,
      ),
    );
  };

  const addProductGroupCondition = (groupId: string, condition: CollectionRuleCondition) => {
    setAdditionalProductGroups((current) =>
      current.map((group) =>
        group.id === groupId
          ? { ...group, conditions: [...group.conditions, condition] }
          : group,
      ),
    );
  };

  const updateProductGroupCondition = (
    groupId: string,
    conditionId: string,
    patch: Partial<CollectionRuleCondition>,
  ) => {
    setAdditionalProductGroups((current) =>
      current.map((group) =>
        group.id === groupId
          ? {
              ...group,
              conditions: group.conditions.map((c) =>
                c.id === conditionId ? { ...c, ...patch } : c,
              ),
            }
          : group,
      ),
    );
  };

  const removeProductGroupCondition = (groupId: string, conditionId: string) => {
    setAdditionalProductGroups((current) =>
      current.map((group) =>
        group.id === groupId
          ? { ...group, conditions: group.conditions.filter((c) => c.id !== conditionId) }
          : group,
      ),
    );
  };

  const addProductGroupExclude = (groupId: string) => {
    setAdditionalProductGroups((current) =>
      current.map((group) => {
        if (group.id !== groupId) return group;
        if (group.targetType === "Collection") {
          return {
            ...group,
            excludeGroups: [
              ...group.excludeGroups,
              {
                id: crypto.randomUUID(),
                products: [],
                conditions: [],
                collections: [],
                resolvedProductIds: {},
                expanded: true,
                matchType: "ANY",
              },
            ],
          };
        }
        const defaultAttribute =
          conditionAttributes.find((attr) => attr.label.toUpperCase() === "CATEGORY") ??
          conditionAttributes[0];
        const initialConditions: CollectionRuleCondition[] = defaultAttribute
          ? [
              {
                id: crypto.randomUUID(),
                attributeId: defaultAttribute.id,
                operatorId: defaultAttribute.operators[0]?.id ?? "",
                value: "",
              },
            ]
          : [];
        return {
          ...group,
          excludeGroups: [
            ...group.excludeGroups,
            {
              id: crypto.randomUUID(),
              products: [],
              conditions: initialConditions,
              expanded: true,
              matchType: "ANY",
            },
          ],
        };
      }),
    );
  };

  const removeProductGroupExclude = (groupId: string, excludeGroupId: string) => {
    setAdditionalProductGroups((current) =>
      current.map((group) =>
        group.id === groupId
          ? {
              ...group,
              excludeGroups: group.excludeGroups.filter((eg) => eg.id !== excludeGroupId),
            }
          : group,
      ),
    );
  };

  const removeProductGroupExcludeProduct = (
    groupId: string,
    excludeGroupId: string,
    productId: string,
  ) => {
    setAdditionalProductGroups((current) =>
      current.map((group) =>
        group.id === groupId
          ? {
              ...group,
              excludeGroups: group.excludeGroups.map((eg) =>
                eg.id === excludeGroupId
                  ? { ...eg, products: eg.products.filter((p) => String(p.id) !== productId) }
                  : eg,
              ),
            }
          : group,
      ),
    );
  };

  const addProductGroupExcludeCondition = (
    groupId: string,
    excludeGroupId: string,
    condition: CollectionRuleCondition,
  ) => {
    setAdditionalProductGroups((current) =>
      current.map((group) =>
        group.id === groupId
          ? {
              ...group,
              excludeGroups: group.excludeGroups.map((eg) =>
                eg.id === excludeGroupId
                  ? { ...eg, conditions: [...eg.conditions, condition] }
                  : eg,
              ),
            }
          : group,
      ),
    );
  };

  const updateProductGroupExcludeCondition = (
    groupId: string,
    excludeGroupId: string,
    conditionId: string,
    patch: Partial<CollectionRuleCondition>,
  ) => {
    setAdditionalProductGroups((current) =>
      current.map((group) =>
        group.id === groupId
          ? {
              ...group,
              excludeGroups: group.excludeGroups.map((eg) =>
                eg.id === excludeGroupId
                  ? {
                      ...eg,
                      conditions: eg.conditions.map((c) =>
                        c.id === conditionId ? { ...c, ...patch } : c,
                      ),
                    }
                  : eg,
              ),
            }
          : group,
      ),
    );
  };

  const removeProductGroupExcludeCondition = (
    groupId: string,
    excludeGroupId: string,
    conditionId: string,
  ) => {
    setAdditionalProductGroups((current) =>
      current.map((group) =>
        group.id === groupId
          ? {
              ...group,
              excludeGroups: group.excludeGroups.map((eg) =>
                eg.id === excludeGroupId
                  ? { ...eg, conditions: eg.conditions.filter((c) => c.id !== conditionId) }
                  : eg,
              ),
            }
          : group,
      ),
    );
  };

  const toggleProductGroupExclude = (groupId: string, excludeGroupId: string) => {
    setAdditionalProductGroups((current) =>
      current.map((group) =>
        group.id === groupId
          ? {
              ...group,
              excludeGroups: group.excludeGroups.map((eg) =>
                eg.id === excludeGroupId ? { ...eg, expanded: !eg.expanded } : eg,
              ),
            }
          : group,
      ),
    );
  };

  const updateCollectionGroupById = (
    targetGroupId: string,
    updater: (group: CollectionRuleGroup) => CollectionRuleGroup,
  ) => {
    if (targetGroupId === primaryCollectionGroup.id) {
      setPrimaryCollectionGroup(updater);
      return;
    }
    setExcludeGroups((current) =>
      current.map((eg) => {
        if (eg.id !== targetGroupId) return eg;
        const updated = updater({
          id: eg.id,
          collections: eg.collections ?? [],
          resolvedProductIds: eg.resolvedProductIds ?? {},
        });
        return {
          ...eg,
          collections: updated.collections,
          resolvedProductIds: updated.resolvedProductIds,
        };
      }),
    );
    setAdditionalProductGroups((current) =>
      current.map((pg) => {
        if (pg.collectionGroup.id === targetGroupId) {
          return { ...pg, collectionGroup: updater(pg.collectionGroup) };
        }
        if (pg.excludeGroups.some((eg) => eg.id === targetGroupId)) {
          return {
            ...pg,
            excludeGroups: pg.excludeGroups.map((eg) => {
              if (eg.id !== targetGroupId) return eg;
              const updated = updater({
                id: eg.id,
                collections: eg.collections ?? [],
                resolvedProductIds: eg.resolvedProductIds ?? {},
              });
              return {
                ...eg,
                collections: updated.collections,
                resolvedProductIds: updated.resolvedProductIds,
              };
            }),
          };
        }
        return pg;
      }),
    );
  };

  const removeCollectionFromGroup = (groupId: string, targetCollectionId: string) => {
    updateCollectionGroupById(groupId, (group) => {
      const nextResolved = { ...group.resolvedProductIds };
      delete nextResolved[targetCollectionId];
      return {
        ...group,
        collections: group.collections.filter((col) => col.id !== targetCollectionId),
        resolvedProductIds: nextResolved,
      };
    });
  };

  const activeCollectionGroup = useMemo(() => {
    const allGroups: CollectionRuleGroup[] = [
      primaryCollectionGroup,
      ...excludeGroups.map((eg) => ({
        id: eg.id,
        collections: eg.collections ?? [],
        resolvedProductIds: eg.resolvedProductIds ?? {},
      })),
      ...additionalProductGroups.flatMap((pg) => [
        pg.collectionGroup,
        ...pg.excludeGroups.map((eg) => ({
          id: eg.id,
          collections: eg.collections ?? [],
          resolvedProductIds: eg.resolvedProductIds ?? {},
        })),
      ]),
    ];
    return allGroups.find((g) => g.id === activeCollectionGroupId);
  }, [primaryCollectionGroup, excludeGroups, additionalProductGroups, activeCollectionGroupId]);
  const selectedCollectionIds = useMemo(
    () => new Set((activeCollectionGroup?.collections ?? []).map((col) => col.id)),
    [activeCollectionGroup],
  );
  const pendingCollectionIds = useMemo(
    () => new Set(pendingCollections.map((col) => col.id)),
    [pendingCollections],
  );

  const togglePendingCollection = (collection: ApiCollection) => {
    if (selectedCollectionIds.has(collection.id)) return;
    setPendingCollections((current) =>
      current.some((item) => item.id === collection.id)
        ? current.filter((item) => item.id !== collection.id)
        : [...current, collection],
    );
  };

  const addPendingCollections = async () => {
    if (!activeCollectionGroupId || pendingCollections.length === 0) {
      setIsCollectionPickerOpen(false);
      return;
    }
    const targetGroupId = activeCollectionGroupId;
    const toAdd = [...pendingCollections];
    updateCollectionGroupById(targetGroupId, (group) => {
      const byId = new Map(group.collections.map((c) => [c.id, c]));
      for (const col of toAdd) byId.set(col.id, col);
      return { ...group, collections: [...byId.values()] };
    });
    setPendingCollections([]);
    setIsCollectionPickerOpen(false);

    const details = await Promise.allSettled(
      toAdd.map((col) => fetchCollectionById(col.id)),
    );
    const resolvedMap: Record<string, string[]> = {};
    let failedCount = 0;
    details.forEach((result, index) => {
      if (result.status === "fulfilled") {
        resolvedMap[toAdd[index].id] = (result.value.productIds ?? []).map(String);
      } else {
        failedCount += 1;
      }
    });
    if (failedCount > 0) {
      setNotice("Some selected collections could not be loaded for preview.");
    }
    if (Object.keys(resolvedMap).length > 0) {
      updateCollectionGroupById(targetGroupId, (group) => {
        const activeCollectionIds = new Set(group.collections.map((c) => c.id));
        const filteredResolved: Record<string, string[]> = {};
        for (const [colId, productIds] of Object.entries(resolvedMap)) {
          if (activeCollectionIds.has(colId)) {
            filteredResolved[colId] = productIds;
          }
        }
        if (Object.keys(filteredResolved).length === 0) return group;
        return {
          ...group,
          resolvedProductIds: {
            ...group.resolvedProductIds,
            ...filteredResolved,
          },
        };
      });
    }
  };

  const isExcludeCollectionPicker = useMemo(() => {
    if (!activeCollectionGroupId) return false;
    if (excludeGroups.some((eg) => eg.id === activeCollectionGroupId)) return true;
    return additionalProductGroups.some((pg) =>
      pg.excludeGroups.some((eg) => eg.id === activeCollectionGroupId),
    );
  }, [activeCollectionGroupId, excludeGroups, additionalProductGroups]);

  const handleImageSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploadingImage(true);
    setImageError("");
    try {
      const uploaded = await uploadProductImages([file]);
      if (uploaded[0]?.url) {
        setThumbnail(uploaded[0].url);
      } else {
        setImageError("Image upload failed. Please try again.");
      }
    } catch (err) {
      setImageError(
        err instanceof Error && err.message.trim()
          ? err.message
          : "Image upload failed. Please try again.",
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const handleFooterAddCondition = () => {
    if (primarySource === "Collection") {
      setPrimarySource("Products");
    }
    if (!conditionOpen) {
      toggleCondition();
    }
    conditionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const saveCollection = async () => {
    if (saving || loadingCollection) return;
    if (!title.trim()) {
      setNotice("Enter a collection title first.");
      return;
    }
    const noValueOperators = new Set(
      conditionOperators
        .filter((operator) => ["IS_SET", "IS_NOT_SET"].includes(operator.operator.toUpperCase()))
        .map((operator) => operator.id),
    );
    const incompleteConditions = [
      ...(primarySource === "Collection"
        ? []
        : primarySource === "Variants"
          ? includeConditions
          : [...includeConditions, ...excludeGroups.flatMap((group) => group.conditions)]),
      ...additionalProductGroups.flatMap((group) =>
        group.targetType === "Collection"
          ? []
          : group.targetType === "Variants"
            ? group.conditions
            : [
                ...group.conditions,
                ...group.excludeGroups.flatMap((eg) => eg.conditions),
              ],
      ),
    ].some((condition) =>
      !condition.attributeId ||
      !condition.operatorId ||
      (!noValueOperators.has(condition.operatorId) && !condition.value.trim()),
    );
    if (incompleteConditions) {
      setNotice("Complete or remove each condition before saving.");
      return;
    }
    if (conditionMetadataError) {
      setNotice(conditionMetadataError);
      return;
    }
    setSaving(true);
    setNotice("");
    try {
      const savedRules = collectionRules;

      const allIncludedIds = [...new Set([
        ...(primarySource === "Products" ? selected.map((product) => product.id) : []),
        ...additionalProductGroups.flatMap((group) =>
          group.targetType === "Products" ? group.products.map((product) => product.id) : [],
        ),
      ])];
      const allIncludedVariantIds = [...new Set([
        ...(primarySource === "Variants" ? selectedVariants.map((variant) => variant.id) : []),
        ...additionalProductGroups.flatMap((group) =>
          group.targetType === "Variants"
            ? (group.variants ?? []).map((variant) => variant.id)
            : [],
        ),
      ])];
      const referencedCollectionIds = [...new Set([
        ...(primarySource === "Collection" ? primaryCollectionGroup.collections.map((collection) => collection.id) : []),
        ...additionalProductGroups.flatMap((group) => group.targetType === "Collection"
          ? group.collectionGroup.collections.map((collection) => collection.id)
          : []),
      ])];
      const excludedCollectionIds = [...new Set([
        ...(primarySource === "Collection"
          ? excludeGroups.flatMap((eg) => (eg.collections ?? []).map((collection) => collection.id))
          : []),
        ...additionalProductGroups.flatMap((group) =>
          group.targetType === "Collection"
            ? group.excludeGroups.flatMap((eg) => (eg.collections ?? []).map((collection) => collection.id))
            : [],
        ),
      ])];

      const payload = {
        title: title.trim(),
        description: description.trim() || undefined,
        thumbnail: thumbnail || undefined,
        productIds: allIncludedIds,
        variantIds: allIncludedVariantIds.map(Number),
        collectionIds: referencedCollectionIds,
        excludedCollectionIds,
        collectionRules: savedRules,
      };
      if (collectionId) {
        await updateCollection(collectionId, payload);
        setNotice("Collection updated successfully.");
      } else {
        await createCollection(payload);
        setNotice("Collection created successfully.");
        router.push("/admin/collections");
      }
    } catch (err) {
      setNotice(
        err instanceof Error && err.message.trim()
          ? err.message
          : collectionId
            ? "Collection could not be updated. Please try again."
            : "Collection could not be created. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-8 py-6">
      <CollectionBreadcrumb />
      <div className="mb-4 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => router.push("/admin/collections")}
          disabled={saving}
          className="rounded-md border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-60"
        >
          Cancel
        </button>
        <button type="button" onClick={saveCollection} disabled={saving || loadingCollection || uploadingImage} className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">
          {saving ? "Saving…" : collectionId ? "Save changes" : "Save collection"}
        </button>
      </div>
      {notice && <p role="status" className="mb-3 rounded-md bg-neutral-100 px-3 py-2 text-sm">{notice}</p>}
      {conditionMetadataError && <p role="alert" className="mb-3 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">{conditionMetadataError}</p>}
      {loadingCollection && <p className="mb-3 text-sm text-neutral-500">Loading collection…</p>}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-4">
          <CollectionGeneralCard
            title={title}
            description={description}
            thumbnail={thumbnail}
            uploadingImage={uploadingImage}
            imageError={imageError}
            onTitleChange={(event) => setTitle(event.target.value)}
            onDescriptionChange={(event) => setDescription(event.target.value)}
            onImageSelect={handleImageSelect}
            onRemoveImage={() => {
              setThumbnail(null);
              setImageError("");
            }}
          />
          <CollectionItemsCard
            itemCount={collectionDisplayItems.length}
            displayItems={collectionDisplayItems}
            manualProducts={manualProducts}
            manualProductCount={manualProducts.length + manualVariants.length}
            includedCollectionCount={includedCollectionCount}
            primarySource={primarySource}
            isLoading={previewLoading}
            hasActiveRules={hasActiveRules}
            previewError={previewError}
            onRefreshPreview={() => setPreviewRefreshVersion((current) => current + 1)}
            onAddCondition={handleFooterAddCondition}
            onAddProducts={() => openProductPicker({ type: "INCLUDE" })}
            onAddVariants={() => openProductPicker({ type: "INCLUDE_VARIANTS" })}
            onRemoveProduct={(productId) => {
              setSelected((current) =>
                current.filter((item) => String(item.id) !== productId),
              );
              setAdditionalProductGroups((current) =>
                current.map((group) => ({
                  ...group,
                  products: group.products.filter((item) => String(item.id) !== productId),
                })),
              );
            }}
            onRemoveVariant={(variantId) => {
              setSelectedVariants((current) =>
                current.filter((item) => item.id !== variantId),
              );
              setAdditionalProductGroups((current) =>
                current.map((group) => ({
                  ...group,
                  variants: (group.variants ?? []).filter((item) => item.id !== variantId),
                })),
              );
            }}
            onClearAll={() => {
              setSelected([]);
              setSelectedVariants([]);
              setExcludeGroups([]);
              setIncludeConditions([]);
              setAdditionalProductGroups([]);
              setPrimaryCollectionGroup((current) => ({
                ...current,
                collections: [],
                resolvedProductIds: {},
              }));
            }}
          />
          <CollectionTemplateCard />
        </div>
        <CollectionSidebarCard
          attributes={conditionAttributes}
          manualProductCount={manualProducts.length + manualVariants.length}
          isConditionOpen={conditionOpen}
          conditionRef={conditionRef}
          onToggleCondition={toggleCondition}
          onAddProducts={() => openProductPicker({ type: "INCLUDE" })}
          onAddVariants={() => openProductPicker({ type: "INCLUDE_VARIANTS" })}
          selectedVariants={selectedVariants}
          onRemoveVariant={(variantId) =>
            setSelectedVariants((current) => current.filter((v) => v.id !== variantId))
          }
          excludeGroups={excludeGroups}
          onAddExcludeGroup={addExcludeGroup}
          onRemoveExcludeGroup={removeExcludeGroup}
          onAddExcludeProducts={(groupId) =>
            openProductPicker({ type: "EXCLUDE", groupId })
          }
          onRemoveExcludeProduct={removeExcludeProduct}
          includeConditions={includeConditions}
          onAddIncludeCondition={addIncludeCondition}
          onUpdateIncludeCondition={updateIncludeCondition}
          onRemoveIncludeCondition={removeIncludeCondition}
          onAddExcludeCondition={addExcludeCondition}
          onUpdateExcludeCondition={updateExcludeCondition}
          onRemoveExcludeCondition={removeExcludeCondition}
          onToggleExcludeGroup={toggleExcludeGroup}
          additionalProductGroups={additionalProductGroups}
          onAddProductGroup={addProductGroup}
          onRemoveProductGroup={removeProductGroup}
          onAddProductGroupProducts={(groupId) =>
            openProductPicker({ type: "INCLUDE_GROUP", groupId })
          }
          onAddProductGroupVariants={(groupId) =>
            openProductPicker({ type: "INCLUDE_GROUP_VARIANTS", groupId })
          }
          onRemoveProductGroupProduct={removeProductGroupProduct}
          onRemoveProductGroupVariant={removeProductGroupVariant}
          onAddProductGroupCondition={addProductGroupCondition}
          onUpdateProductGroupCondition={updateProductGroupCondition}
          onRemoveProductGroupCondition={removeProductGroupCondition}
          onAddProductGroupExclude={addProductGroupExclude}
          onRemoveProductGroupExclude={removeProductGroupExclude}
          onAddProductGroupExcludeProducts={(productGroupId, excludeGroupId) =>
            openProductPicker({ type: "EXCLUDE_GROUP", productGroupId, excludeGroupId })
          }
          onRemoveProductGroupExcludeProduct={removeProductGroupExcludeProduct}
          onAddProductGroupExcludeCondition={addProductGroupExcludeCondition}
          onUpdateProductGroupExcludeCondition={updateProductGroupExcludeCondition}
          onRemoveProductGroupExcludeCondition={removeProductGroupExcludeCondition}
          onToggleProductGroupExclude={toggleProductGroupExclude}
          primarySource={primarySource}
          primaryCollectionGroup={primaryCollectionGroup}
          onPrimarySourceChange={handlePrimarySourceChange}
          onProductGroupSourceChange={handleProductGroupSourceChange}
          onOpenCollectionPicker={openCollectionPicker}
          onRemoveCollectionFromGroup={removeCollectionFromGroup}
        />
      </div>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeProductPicker(); }}>
          {isVariantPicker ? (
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="product-picker-title"
              className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            >
              <header className="flex items-center justify-between px-6 py-4">
                <h2 id="product-picker-title" className="text-[15px] font-semibold text-neutral-900">
                  Select variants to include
                </h2>
                <button
                  type="button"
                  onClick={closeProductPicker}
                  aria-label="Close"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-700 shadow-xs transition-colors hover:bg-neutral-50"
                >
                  <X className="h-4 w-4" />
                </button>
              </header>

              <div className="border-y border-neutral-200 px-6 py-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative min-w-[200px] flex-1">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder={
                        variantSearchBy === "SKU"
                          ? "Search by SKU"
                          : variantSearchBy === "TITLE"
                            ? "Search by title"
                            : "Search products"
                      }
                      className="h-9 w-full rounded-full border border-neutral-300 bg-white pl-9 pr-3.5 text-sm text-neutral-900 outline-none placeholder:text-neutral-500 focus:border-neutral-400 focus:ring-2 focus:ring-neutral-200"
                    />
                  </div>
                  <div className="relative shrink-0">
                    <select
                      aria-label="Search by"
                      value={variantSearchBy}
                      onChange={(event) =>
                        setVariantSearchBy(event.target.value as "ALL" | "TITLE" | "SKU")
                      }
                      className="h-9 appearance-none rounded-full border border-neutral-300 bg-white pl-3.5 pr-8 text-sm text-neutral-800 outline-none hover:border-neutral-400 focus:border-neutral-400 focus:ring-2 focus:ring-neutral-200"
                    >
                      <option value="ALL">Search by All</option>
                      <option value="TITLE">Search by Title</option>
                      <option value="SKU">Search by SKU</option>
                    </select>
                    <span className="pointer-events-none absolute right-2.5 top-1/2 flex -translate-y-1/2 flex-col text-neutral-500">
                      <ChevronUp className="-mb-1 h-2.5 w-2.5" />
                      <ChevronDown className="h-2.5 w-2.5" />
                    </span>
                  </div>
                </div>

                <div className="relative mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    aria-expanded={variantFilterOpen}
                    onClick={() => setVariantFilterOpen((open) => !open)}
                    className="inline-flex h-7 items-center gap-1 rounded-full border border-dashed border-neutral-300 bg-white px-3 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-50"
                  >
                    {variantStatusFilter
                      ? `Status: ${variantStatusFilter.charAt(0) + variantStatusFilter.slice(1).toLowerCase()}`
                      : "Add filter"}
                    <Plus className="h-3 w-3 text-neutral-500" />
                  </button>
                  {variantStatusFilter && (
                    <button
                      type="button"
                      aria-label="Clear status filter"
                      onClick={() => {
                        setVariantStatusFilter("");
                        setPage(1);
                        setVariantFilterOpen(false);
                      }}
                      className="inline-flex h-7 items-center gap-1 rounded-full bg-neutral-100 px-2.5 text-xs text-neutral-600 hover:bg-neutral-200"
                    >
                      Clear filter
                      <X className="h-3 w-3" />
                    </button>
                  )}
                  {variantFilterOpen && (
                    <div
                      role="menu"
                      aria-label="Filter by status"
                      className="absolute left-0 top-8 z-30 w-40 rounded-xl border border-neutral-200 bg-white p-1 shadow-lg"
                    >
                      {(["", "ACTIVE", "DRAFT", "ARCHIVED"] as const).map((statusOption) => {
                        const label = statusOption
                          ? statusOption.charAt(0) + statusOption.slice(1).toLowerCase()
                          : "All statuses";
                        const isActive = variantStatusFilter === statusOption;
                        return (
                          <button
                            key={label}
                            type="button"
                            role="menuitemradio"
                            aria-checked={isActive}
                            onClick={() => {
                              setVariantStatusFilter(statusOption);
                              setPage(1);
                              setVariantFilterOpen(false);
                            }}
                            className={`flex w-full items-center rounded-lg px-2.5 py-1.5 text-left text-xs text-neutral-800 hover:bg-neutral-100 ${
                              isActive ? "bg-neutral-100 font-medium" : ""
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="min-h-56 flex-1 overflow-y-auto">
                {loading ? (
                  <div className="flex justify-center py-12 text-neutral-500">
                    <Loader2 className="h-5 w-5 animate-spin" />
                  </div>
                ) : error ? (
                  <p role="alert" className="py-10 text-center text-sm text-red-600">
                    {error}
                  </p>
                ) : (() => {
                  const needle = debouncedSearch.trim().toLowerCase();
                  const filteredGroups = products
                    .map((product) => {
                      const variantsForProduct =
                        variantSearchBy === "SKU" && needle
                          ? product.variants.filter((v) =>
                              (v.sku ?? "").toLowerCase().includes(needle),
                            )
                          : product.variants;
                      if (
                        variantSearchBy === "TITLE" &&
                        needle &&
                        !product.title.toLowerCase().includes(needle)
                      ) {
                        return null;
                      }
                      if (variantsForProduct.length === 0) return null;
                      return { product, variants: variantsForProduct };
                    })
                    .filter(Boolean) as Array<{
                    product: ApiProductDetail;
                    variants: ApiProductVariant[];
                  }>;

                  if (filteredGroups.length === 0) {
                    return (
                      <p className="py-10 text-center text-sm text-neutral-500">
                        No variants found.
                      </p>
                    );
                  }

                  return (
                    <div className="divide-y divide-neutral-200">
                      {filteredGroups.map(({ product, variants }) => {
                        const parentThumb = resolveMediaUrl(imageOf(product));
                        const allVariantIds = variants.map((v) => String(v.id));
                        const selectableIds = allVariantIds.filter(
                          (id) => !selectedVariantIds.has(id),
                        );
                        const checkedCount = allVariantIds.filter(
                          (id) => selectedVariantIds.has(id) || pendingVariantIds.has(id),
                        ).length;
                        const allChecked =
                          allVariantIds.length > 0 && checkedCount === allVariantIds.length;
                        const isIndeterminate =
                          checkedCount > 0 && checkedCount < allVariantIds.length;

                        return (
                          <div key={product.id}>
                            <label className="flex cursor-pointer items-center gap-3 px-6 py-3 hover:bg-neutral-50/80">
                              <input
                                type="checkbox"
                                checked={allChecked}
                                disabled={selectableIds.length === 0}
                                ref={(el) => {
                                  if (el) el.indeterminate = isIndeterminate;
                                }}
                                onChange={() => toggleProductVariants(product)}
                                className="h-4 w-4 shrink-0 rounded border-neutral-300 accent-neutral-900"
                              />
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-neutral-200/80 bg-neutral-100">
                                {parentThumb ? (
                                  <img
                                    src={parentThumb}
                                    alt={product.title}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <ImageIcon className="h-4 w-4 text-neutral-400" aria-hidden="true" />
                                )}
                              </div>
                              <p className="min-w-0 flex-1 line-clamp-2 text-sm font-medium text-neutral-900">
                                {product.title}
                              </p>
                            </label>

                            <div className="divide-y divide-neutral-100 border-t border-neutral-100">
                              {variants.map((rawVariant) => {
                                const variant = buildSelectedVariant(product, rawVariant);
                                const isAlreadySelected = selectedVariantIds.has(variant.id);
                                const isChecked =
                                  isAlreadySelected || pendingVariantIds.has(variant.id);
                                const available = variantAvailableOf(rawVariant);

                                return (
                                  <label
                                    key={variant.id}
                                    className={`flex cursor-pointer items-center gap-3 py-2.5 pl-14 pr-6 transition-colors hover:bg-neutral-50 ${
                                      isAlreadySelected ? "cursor-default opacity-60" : ""
                                    }`}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={isChecked}
                                      disabled={isAlreadySelected}
                                      onChange={() => togglePendingVariant(variant)}
                                      className="h-4 w-4 shrink-0 rounded border-neutral-300 accent-neutral-900"
                                    />
                                    <span className="min-w-0 flex-1 truncate text-sm text-neutral-900">
                                      {variant.title}
                                    </span>
                                    <span className="w-28 shrink-0 text-right text-sm tabular-nums text-neutral-800">
                                      {available.toLocaleString("en-US")} available
                                    </span>
                                    <span className="w-24 shrink-0 text-right text-sm tabular-nums text-neutral-900">
                                      {formatTakaPrice(variant.price)}
                                    </span>
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>

              <footer className="flex items-center justify-between gap-3 border-t border-neutral-200 bg-white px-6 py-3.5">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center rounded-full bg-neutral-100 px-3.5 py-2 text-xs font-medium text-neutral-500">
                    {pendingVariants.length}{" "}
                    {pendingVariants.length === 1 ? "variant" : "variants"} selected
                  </span>
                  {totalPages > 1 && (
                    <div className="flex items-center gap-2 text-xs text-neutral-500">
                      <button
                        type="button"
                        disabled={page <= 1 || loading}
                        onClick={() => setPage((current) => current - 1)}
                        className="rounded-full px-2 py-1 hover:bg-neutral-100 disabled:opacity-40"
                      >
                        Prev
                      </button>
                      <span>
                        {page}/{Math.max(1, totalPages)}
                      </span>
                      <button
                        type="button"
                        disabled={page >= totalPages || loading}
                        onClick={() => setPage((current) => current + 1)}
                        className="rounded-full px-2 py-1 hover:bg-neutral-100 disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={closeProductPicker}
                    className="rounded-full border border-neutral-200 bg-white px-4 py-1.5 text-sm font-medium text-neutral-900 shadow-xs transition-colors hover:bg-neutral-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={pendingVariants.length === 0}
                    onClick={addPending}
                    className="rounded-full bg-neutral-900 px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400"
                  >
                    Add
                  </button>
                </div>
              </footer>
            </section>
          ) : (
            <section role="dialog" aria-modal="true" aria-labelledby="product-picker-title" className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl bg-white shadow-xl">
              <header className="flex items-center justify-between border-b p-4">
                <div>
                  <h2 id="product-picker-title" className="font-semibold">
                    {pickerTarget.type === "EXCLUDE" || pickerTarget.type === "EXCLUDE_GROUP"
                      ? "Exclude products"
                      : "Add products"}
                  </h2>
                  <p className="text-sm text-neutral-500">
                    {activeSelection.length + pending.length} selected
                  </p>
                </div>
                <button type="button" onClick={closeProductPicker} aria-label="Close" className="rounded p-2 hover:bg-neutral-100"><X className="h-4 w-4" /></button>
              </header>
              <div className="relative border-b p-4">
                <Search className="absolute left-7 top-7 h-4 w-4 text-neutral-400" />
                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title, SKU, or product ID" className="w-full rounded-md border py-2 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-neutral-300" />
              </div>
              <div className="min-h-48 flex-1 overflow-y-auto p-4">
                {loading ? <div className="flex justify-center py-12 text-neutral-500"><Loader2 className="h-5 w-5 animate-spin" /></div>
                  : error ? <p role="alert" className="py-10 text-center text-sm text-red-600">{error}</p>
                    : products.length === 0 ? <p className="py-10 text-center text-sm text-neutral-500">No products found.</p>
                      : <div className="divide-y">{products.map((product) => (
                        <label key={product.id} className="flex cursor-pointer items-center gap-3 py-3">
                          <input type="checkbox" checked={selectedIds.has(product.id) || pendingIds.has(product.id)} disabled={selectedIds.has(product.id)} onChange={() => togglePending(product)} className="h-4 w-4 accent-neutral-900" />
                          <div className="h-12 w-12 shrink-0 overflow-hidden rounded bg-neutral-100">{imageOf(product) && <img src={imageOf(product)} alt="" className="h-full w-full object-cover" />}</div>
                          <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{product.title}</p><p className="truncate text-xs text-neutral-500">SKU {skuOf(product)} · ID {product.id}</p></div>
                          <div className="text-right"><p className="text-sm">${priceOf(product)}</p><p className="text-xs text-neutral-500">{product.status}</p></div>
                        </label>
                      ))}</div>}
              </div>
              <footer className="flex items-center justify-between border-t p-4">
                <div className="flex items-center gap-3 text-sm">
                  <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((current) => current - 1)} className="disabled:opacity-40">Previous</button>
                  <span>Page {page} of {Math.max(1, totalPages)}</span>
                  <button type="button" disabled={page >= totalPages || loading} onClick={() => setPage((current) => current + 1)} className="disabled:opacity-40">Next</button>
                </div>
                <button
                  type="button"
                  disabled={pending.length === 0}
                  onClick={addPending}
                  className="flex items-center gap-2 rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                  {pickerTarget.type === "EXCLUDE" || pickerTarget.type === "EXCLUDE_GROUP"
                    ? `Exclude${pending.length > 0 ? ` (${pending.length})` : ""}`
                    : `Add${pending.length > 0 ? ` (${pending.length})` : ""}`}
                </button>
              </footer>
            </section>
          )}
        </div>
      )}
      {isCollectionPickerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeCollectionPicker();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="collection-picker-title"
            className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl bg-white shadow-xl"
          >
            <header className="flex items-center justify-between border-b p-4">
              <div>
                <h2 id="collection-picker-title" className="font-semibold">
                  {isExcludeCollectionPicker ? "Exclude collections" : "Add collections"}
                </h2>
                <p className="text-sm text-neutral-500">
                  {selectedCollectionIds.size + pendingCollections.length} selected
                </p>
              </div>
              <button
                type="button"
                onClick={closeCollectionPicker}
                aria-label="Close"
                className="rounded p-2 hover:bg-neutral-100"
              >
                <X className="h-4 w-4" />
              </button>
            </header>
            <div className="relative border-b p-4">
              <Search className="absolute left-7 top-7 h-4 w-4 text-neutral-400" />
              <input
                value={collectionSearch}
                onChange={(event) => setCollectionSearch(event.target.value)}
                placeholder="Search collections by title"
                className="w-full rounded-md border py-2 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-neutral-300"
              />
            </div>
            <div className="min-h-48 flex-1 overflow-y-auto p-4">
              {collectionLoading ? (
                <div className="flex justify-center py-12 text-neutral-500">
                  <Loader2 className="h-5 w-5 animate-spin" />
                </div>
              ) : collectionError ? (
                <p role="alert" className="py-10 text-center text-sm text-red-600">
                  {collectionError}
                </p>
              ) : availableCollections.length === 0 ? (
                <p className="py-10 text-center text-sm text-neutral-500">
                  No collections found.
                </p>
              ) : (
                <div className="divide-y">
                  {availableCollections.map((col) => (
                    <label
                      key={col.id}
                      className="flex cursor-pointer items-center gap-3 py-3"
                    >
                      <input
                        type="checkbox"
                        checked={
                          selectedCollectionIds.has(col.id) ||
                          pendingCollectionIds.has(col.id)
                        }
                        disabled={selectedCollectionIds.has(col.id)}
                        onChange={() => togglePendingCollection(col)}
                        className="h-4 w-4 accent-neutral-900"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{col.title}</p>
                        <p className="truncate text-xs text-neutral-500">
                          {col.totalProductNumber} products · {col.status}
                        </p>
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </div>
            <footer className="flex items-center justify-between border-t p-4">
              <div className="flex items-center gap-3 text-sm">
                <button
                  type="button"
                  disabled={collectionPage <= 1 || collectionLoading}
                  onClick={() => setCollectionPage((current) => current - 1)}
                  className="disabled:opacity-40"
                >
                  Previous
                </button>
                <span>
                  Page {collectionPage} of {Math.max(1, collectionTotalPages)}
                </span>
                <button
                  type="button"
                  disabled={collectionPage >= collectionTotalPages || collectionLoading}
                  onClick={() => setCollectionPage((current) => current + 1)}
                  className="disabled:opacity-40"
                >
                  Next
                </button>
              </div>
              <button
                type="button"
                disabled={pendingCollections.length === 0}
                onClick={addPendingCollections}
                className="flex items-center gap-2 rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                {isExcludeCollectionPicker
                  ? `Exclude${pendingCollections.length > 0 ? ` (${pendingCollections.length})` : ""}`
                  : `Add${pendingCollections.length > 0 ? ` (${pendingCollections.length})` : ""}`}
              </button>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
}

export default function NewCollectionPage() {
  return <CollectionBuilder />;
}
