"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, Lock, Package, X } from "lucide-react";
import { FormBreadcrumb } from "@/components/common/form-breadcrumb";
import { StickySaveBar } from "@/components/common/sticky-save-bar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError, resolveMediaUrl } from "@/lib/api-client";
import {
  ProductGeneralCard,
  ProductMediaCard,
  ProductPricingCard,
  ProductInventoryCard,
  ProductShippingCard,
  ProductVariantsCard,
  ProductSeoCard,
  ProductStatusCard,
  ProductPublishingCard,
  ProductOrganizationCard,
} from "../_components";
import type { VariantOptionItem } from "../_components/product-form/product-variants-card";
import {
  INITIAL_PRODUCT_FORM_VALUES,
  PRODUCT_WEIGHT_UNITS,
  type ProductFormValues,
} from "../_types";
import {
  fetchProductByIdOrSlug,
  fetchBrands,
  fetchCategories,
  fetchCollections,
  loginAdmin,
  uploadProductImages,
  updateProduct,
  type ApiBrand,
  type ApiCategory,
  type ApiCollection,
  type ApiProductDetail,
  type CreateProductImagePayload,
  type CreateProductPayload,
  type CreateProductVariantPayload,
  type UpdateProductPayload,
  fetchProducts,
  createTag,
  type ApiProductImage,
} from "../_api/products.api";
import {
  getProductMutationErrorMessage,
  useCreateProduct,
} from "../_api/products.queries";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export default function NewProductPage() {
  const router = useRouter();
  const params = useParams<{ id?: string }>();
  const productId = params?.id;
  const isEditing = Boolean(productId);
  const [form, setForm] = React.useState<ProductFormValues>(
    INITIAL_PRODUCT_FORM_VALUES
  );
  const [productOptions, setProductOptions] = React.useState<VariantOptionItem[]>([]);
  const [loadedProduct, setLoadedProduct] = React.useState<ApiProductDetail | null>(null);
  const [isLoadingProduct, setIsLoadingProduct] = React.useState(isEditing);
  const [isDirty, setIsDirty] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const createProductMutation = useCreateProduct();
  const isSubmitting = isSaving || createProductMutation.isPending;
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>(
    {}
  );
  const [errorBanner, setErrorBanner] = React.useState<string | null>(null);
  const [successBanner, setSuccessBanner] = React.useState<string | null>(null);
  const [existingMedia, setExistingMedia] = React.useState<ApiProductImage[]>([]);
  const [loadedImageMeta, setLoadedImageMeta] = React.useState<
    Map<string, { isThumbnail: boolean; position: number }>
  >(new Map());
  const [isMediaLibraryOpen, setIsMediaLibraryOpen] = React.useState(false);
  const [isLoadingMediaLibrary, setIsLoadingMediaLibrary] = React.useState(false);
  const submittingRef = React.useRef(false);

  const [categories, setCategories] = React.useState<ApiCategory[]>([]);
  const [brands, setBrands] = React.useState<ApiBrand[]>([]);

  const { data: availableCollections = [] } = useQuery<ApiCollection[]>({
    queryKey: ["admin-product-collections"],
    queryFn: fetchCollections,
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: false,
  });

  // Inline auth modal state when backend returns 401
  const [showAuthModal, setShowAuthModal] = React.useState(false);
  const [authEmail, setAuthEmail] = React.useState("");
  const [authPassword, setAuthPassword] = React.useState("");
  const [authError, setAuthError] = React.useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = React.useState(false);
  const pendingStatusRef = React.useRef<"ACTIVE" | "DRAFT" | undefined>(
    undefined
  );

  React.useEffect(() => {
    let mounted = true;
    async function loadOptions() {
      const [catRes, brandRes] = await Promise.allSettled([
        fetchCategories(),
        fetchBrands(),
      ]);
      if (!mounted) return;
      if (catRes.status === "fulfilled") setCategories(catRes.value);
      if (brandRes.status === "fulfilled") setBrands(brandRes.value);
    }
    void loadOptions();
    return () => {
      mounted = false;
    };
  }, []);

  React.useEffect(() => {
    if (!productId) return;

    const currentProductId = productId;
    let mounted = true;
    async function loadProduct() {
      setIsLoadingProduct(true);
      setErrorBanner(null);
      try {
        const product = await fetchProductByIdOrSlug(currentProductId);
        if (!mounted) return;
        const firstVariant = product.variants[0];
        const options = (product.options ?? []).map((option, index) => ({
          id: `${product.id}-option-${index}`,
          name: option.name,
          values: option.values,
        }));
        const hasConfiguredVariants = options.length > 0 || product.variants.length > 1;
        setLoadedProduct(product);
        setProductOptions(options);
        setLoadedImageMeta(
          new Map(
            (product.images ?? []).map((image) => [
              String(image.id),
              { isThumbnail: image.isThumbnail, position: image.position },
            ]),
          ),
        );
        setForm({
          ...INITIAL_PRODUCT_FORM_VALUES,
          title: product.title,
          description: product.description ?? "",
          media: (product.images ?? []).map((image) => ({
            id: String(image.id),
            url: resolveMediaUrl(image.url),
            name: image.altText || product.title,
          })),
          category: product.category?.id ?? "",
          price: firstVariant?.price ?? "0",
          compareAtPrice: firstVariant?.compareAtPrice ?? "",
          costPerItem: firstVariant?.buyAmount ?? "",
          unitPriceEnabled: Boolean(firstVariant?.unitPrice),
          unitPriceTotalAmount: firstVariant?.unitPrice?.totalAmount ?? "",
          unitPriceTotalUnit: firstVariant?.unitPrice?.subUnit ?? "g",
          unitPriceBaseMeasureAmount: firstVariant?.unitPrice?.baseMeasureAmount ?? "1",
          unitPriceUnit: firstVariant?.unitPrice?.unit ?? "kg",
          sku: firstVariant?.sku ?? "",
          barcode: firstVariant?.barcode ?? "",
          locationQuantity: String(firstVariant?.onHand ?? firstVariant?.quantity ?? 0),
          isPhysicalProduct: product.productType === "PHYSICAL",
          status: product.status.toLowerCase() as ProductFormValues["status"],
          featured: Boolean(product.featured),
          productType: product.productType,
          vendor: product.brandId ?? "",
          collections: (product.collections ?? []).map((collection) => collection.id),
          tags: (product.tags ?? []).map((tag) => tag.value),
          seoTitle: product.metaTitle ?? "",
          seoDescription: product.metaDescription ?? "",
          seoHandle: product.slug,
          ogTitle: product.ogTitle ?? "",
          ogDescription: product.ogDescription ?? "",
          ogImage: product.ogImage ?? "",
          variants: hasConfiguredVariants
            ? product.variants.map((variant) => ({
                id: String(variant.id),
                sku: variant.sku ?? "",
                barcode: variant.barcode ?? "",
                price: variant.price,
                compareAtPrice: variant.compareAtPrice ?? "",
                quantity: String(variant.onHand ?? variant.quantity ?? 0),
                onHand:
                  variant.onHand !== undefined
                    ? String(variant.onHand)
                    : undefined,
                locationId: variant.locationId,
                buyAmount: variant.buyAmount ?? "0",
                taxAmount: variant.taxAmount ?? "0",
                image: variant.image ?? undefined,
                label:
                  variant.optionValues?.map((value) => value.value).join(" / ") ||
                  variant.sku ||
                  "",
                optionValues: variant.optionValues,
                unitPrice: variant.unitPrice,
              }))
            : [],
        });
        setIsDirty(false);
      } catch (error) {
        if (mounted) {
          setErrorBanner(error instanceof ApiError ? error.message : "Could not load product details.");
        }
      } finally {
        if (mounted) setIsLoadingProduct(false);
      }
    }

    void loadProduct();
    return () => {
      mounted = false;
    };
  }, [productId]);

  function updateField<K extends keyof ProductFormValues>(
    key: K,
    val: ProductFormValues[K]
  ) {
    setForm((prev) => ({ ...prev, [key]: val }));
    setIsDirty(true);
    if (fieldErrors[key as string]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key as string];
        return next;
      });
    }
  }

  async function openExistingMedia() {
    setIsMediaLibraryOpen(true);
    if (existingMedia.length > 0) return;
    setIsLoadingMediaLibrary(true);
    try {
      const response = await fetchProducts({ page: 1, limit: 100 });
      const uniqueImages = new Map<string, ApiProductImage>();
      for (const product of response.items) {
        for (const image of product.images ?? []) {
          if (image.url && !uniqueImages.has(image.url)) {
            uniqueImages.set(image.url, image);
          }
        }
      }
      setExistingMedia(Array.from(uniqueImages.values()));
    } catch (error) {
      setErrorBanner(error instanceof ApiError ? error.message : "Could not load existing images.");
      setIsMediaLibraryOpen(false);
    } finally {
      setIsLoadingMediaLibrary(false);
    }
  }

  function selectExistingImage(image: ApiProductImage) {
    const url = resolveMediaUrl(image.url);
    updateField("media", [
      ...form.media,
      { id: `existing-${image.id}-${form.media.length}`, url, name: image.altText || "Existing image" },
    ]);
    setIsMediaLibraryOpen(false);
  }

  function validateForm(): boolean {
    const errors: Record<string, string> = {};
    const trimmedTitle = form.title.trim();

    if (!trimmedTitle) {
      errors.title = "Product title is required";
    } else if (trimmedTitle.length < 2) {
      errors.title = "Product title must be at least 2 characters";
    }

    const hasVariantPricing =
      !isEditing ||
      Boolean(loadedProduct?.variants.length || form.variants?.length);
    const parsedPrice = Number(form.price);
    if (
      hasVariantPricing &&
      (!form.price.trim() || Number.isNaN(parsedPrice) || parsedPrice < 0.01)
    ) {
      errors.price = "Price must be at least 0.01";
    }
    if (form.sku.trim().length > 100) errors.sku = "SKU must be 100 characters or fewer";
    if (form.tags.some((tag) => tag.length > 255)) errors.tags = "Tags must be 255 characters or fewer";

    const variants = form.variants ?? [];
    const seenSkus = new Set<string>();
    variants.forEach((variant, index) => {
      const parsedVariantPrice = Number(variant.price);
      if (!variant.price.trim() || !Number.isFinite(parsedVariantPrice) || parsedVariantPrice < 0) {
        errors[`variants.${index}.price`] = "Variant price must be zero or greater";
      }
      if (form.compareAtPrice.trim() && Number.isFinite(Number(form.compareAtPrice)) && Number(form.compareAtPrice) < parsedVariantPrice) {
        errors[`variants.${index}.compareAtPrice`] = "Compare-at price must be at least the variant price";
      }
      const quantity = Number(variant.quantity);
      if (!variant.quantity.trim() || !Number.isInteger(quantity) || quantity < 0) {
        errors[`variants.${index}.quantity`] = "Inventory must be a whole number of zero or greater";
      }
      const sku = variant.sku.trim().toUpperCase();
      if (sku.length > 100) errors[`variants.${index}.sku`] = "SKU must be 100 characters or fewer";
      if (sku && seenSkus.has(sku)) errors[`variants.${index}.sku`] = "Variant SKUs must be unique";
      if (sku) seenSkus.add(sku);
      const barcode = (variant.barcode ?? "").trim();
      if (barcode.length > 100) errors[`variants.${index}.barcode`] = "Barcode must be 100 characters or fewer";
      const cost = variant.buyAmount?.trim() || form.costPerItem.trim();
      if (cost && (!Number.isFinite(Number(cost)) || Number(cost) < 0)) {
        errors[`variants.${index}.buyAmount`] = "Cost must be zero or greater";
      }
    });

    if (form.costPerItem.trim() && (!Number.isFinite(Number(form.costPerItem)) || Number(form.costPerItem) < 0)) {
      errors.costPerItem = "Cost per item must be zero or greater";
    }
    if (variants.length === 0 && hasVariantPricing) {
      const defaultQuantity = Number(form.locationQuantity);
      if (!form.locationQuantity.trim() || !Number.isInteger(defaultQuantity) || defaultQuantity < 0) {
        errors.locationQuantity = "Inventory must be a whole number of zero or greater";
      }
    }

    const imageFiles = Array.from(
      new Set([
        ...form.media.flatMap((media) => (media.file instanceof File ? [media.file] : [])),
        ...variants.flatMap((variant) => (variant.imageFile ? [variant.imageFile] : [])),
      ]),
    );
    if (imageFiles.length > 10) errors.media = "Upload no more than 10 images per product.";
    if (imageFiles.some((file) => !/^image\/(jpeg|jpg|png|webp|gif|avif)$/.test(file.type))) {
      errors.media = "Only JPEG, PNG, WebP, GIF, and AVIF images are supported.";
    }
    if (imageFiles.some((file) => file.size > 5 * 1024 * 1024)) {
      errors.media = "Each image must be 5 MB or smaller.";
    }

    if (form.compareAtPrice.trim()) {
      const parsedCompare = Number(form.compareAtPrice);
      if (!Number.isFinite(parsedCompare) || parsedCompare < 0) {
        errors.compareAtPrice = "Compare-at price must be a valid number";
      } else if (hasVariantPricing && parsedCompare < parsedPrice) {
        errors.compareAtPrice =
          "Compare-at price must be greater than or equal to Price";
      }
    }

    if (form.unitPriceEnabled) {
      const totalAmount = Number(form.unitPriceTotalAmount);
      if (!form.unitPriceTotalAmount.trim() || !Number.isFinite(totalAmount) || totalAmount <= 0) {
        errors.unitPriceTotalAmount = "Total amount must be a positive number";
      }

      const baseMeasureAmount = Number(form.unitPriceBaseMeasureAmount);
      if (!form.unitPriceBaseMeasureAmount.trim() || !Number.isFinite(baseMeasureAmount) || baseMeasureAmount <= 0) {
        errors.unitPriceBaseMeasureAmount = "Base measure must be a positive number";
      }
      if (!PRODUCT_WEIGHT_UNITS.some((unit) => unit.value === form.unitPriceUnit)) {
        errors.unitPriceBaseMeasureAmount = "Select a valid base measure unit";
      }
      if (!PRODUCT_WEIGHT_UNITS.some((unit) => unit.value === form.unitPriceTotalUnit)) {
        errors.unitPriceTotalAmount = "Select a valid total amount unit";
      }
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setErrorBanner(`Please fix the highlighted fields before saving. ${Object.values(errors)[0]}`);
      return false;
    }
    return true;
  }

  function buildVariantsPayload(uploadedUrls: Map<File, string>): CreateProductVariantPayload[] {
    if (
      isEditing &&
      loadedProduct &&
      (loadedProduct.variants.length === 0 ||
        (Boolean(loadedProduct.options?.length) &&
          productOptions.length === 0 &&
          (form.variants?.length ?? 0) === 0))
    ) {
      return [];
    }

    const compareAtPrice = form.compareAtPrice.trim() ? Number(form.compareAtPrice) : undefined;
    const commonCost = form.costPerItem.trim() ? Number(form.costPerItem) : 0;
    const optionValuesForLabel = (label?: string) => {
      if (!label || productOptions.length === 0) return undefined;
      const values = label.split(" / ");
      return productOptions
        .map((option, index) => {
          const value = values[index];
          return value ? { name: option.name, value } : undefined;
        })
        .filter((value): value is { name: string; value: string } => Boolean(value));
    };
    const unitPricePayload = form.unitPriceEnabled
    ? {
        totalAmount: Number(form.unitPriceTotalAmount),
        baseMeasureAmount: Number(form.unitPriceBaseMeasureAmount),
        unit: form.unitPriceUnit,
        subUnit: form.unitPriceTotalUnit,
      }
    : null;
    if (form.variants?.length) {
    return form.variants.map((variant, index) => {
        const imageFile = variant.imageFile;
        const variantCompareAt = variant.compareAtPrice?.trim()
          ? Number(variant.compareAtPrice)
          : isEditing
            ? undefined
            : compareAtPrice;
        return ({
        ...(variant.id && Number.isSafeInteger(Number(variant.id))
          ? { id: Number(variant.id) }
          : {}),
        sku: variant.sku.trim() || null,
        barcode: variant.barcode?.trim() || null,
        price: Number(variant.price),
        ...(variantCompareAt !== undefined
          ? { compareAtPrice: variantCompareAt }
          : isEditing
            ? { compareAtPrice: null }
            : {}),
        quantity: form.inventoryTracked ? Number(variant.quantity) : 0,
        buyAmount: variant.buyAmount?.trim() ? Number(variant.buyAmount) : commonCost,
        taxAmount: variant.taxAmount?.trim() ? Number(variant.taxAmount) : 0,
        ...(variant.locationId ? { locationId: variant.locationId } : {}),
        ...(variant.onHand !== undefined
          ? { onHand: form.inventoryTracked ? Number(variant.quantity) : 0 }
          : {}),
        optionValues:
          optionValuesForLabel(variant.label) ??
          (isEditing ? [] : variant.optionValues ?? []),
        ...(index === 0 && (form.unitPriceEnabled || isEditing)
          ? { unitPrice: unitPricePayload }
          : variant.unitPrice
            ? {
                unitPrice: {
                  totalAmount: Number(variant.unitPrice.totalAmount),
                  baseMeasureAmount: Number(variant.unitPrice.baseMeasureAmount),
                  unit: variant.unitPrice.unit,
                  subUnit: variant.unitPrice.subUnit,
                },
              }
            : {}),
        ...(imageFile && uploadedUrls.has(imageFile)
          ? { image: uploadedUrls.get(imageFile), altText: variant.label || form.title.trim() }
          : variant.image
            ? { image: variant.image, altText: variant.label || form.title.trim() }
            : variant.image === null
              ? { image: null }
              : {}),
        });
      });
    }

    const existingVariant = loadedProduct?.variants[0];
    return [{
      ...(existingVariant ? { id: existingVariant.id } : {}),
      sku: form.sku.trim() || null,
      barcode: form.barcode.trim() || null,
      price: Number(form.price),
      ...(compareAtPrice !== undefined
        ? { compareAtPrice }
        : isEditing
          ? { compareAtPrice: null }
          : {}),
      quantity: form.inventoryTracked ? Number(form.locationQuantity) || 0 : 0,
      buyAmount: commonCost,
      taxAmount: Number(existingVariant?.taxAmount ?? 0),
      ...(existingVariant?.locationId ? { locationId: existingVariant.locationId } : {}),
      ...(existingVariant && (existingVariant.inventory?.length || existingVariant.locationId)
        ? { onHand: form.inventoryTracked ? Number(form.locationQuantity) || 0 : 0 }
        : {}),
      ...(isEditing ? { optionValues: [] } : {}),
      ...(form.unitPriceEnabled || isEditing ? { unitPrice: unitPricePayload } : {}),
      ...(existingVariant?.image
        ? { image: existingVariant.image, altText: existingVariant.altText || form.title.trim() }
        : {}),
    }];
  }

  async function submitProduct(overrideStatus?: "ACTIVE" | "DRAFT") {
    if (isSubmitting || submittingRef.current) return;

    setErrorBanner(null);
    setSuccessBanner(null);

    if (!validateForm()) return;

    submittingRef.current = true;
    setIsSaving(true);
    pendingStatusRef.current = overrideStatus;

    try {
      // 1. Upload any newly selected local image files
      const pendingFiles = form.media
        .filter((m) => m.file instanceof File)
        .map((m) => m.file as File);
      const variantFiles = form.variants?.flatMap((variant) => variant.imageFile ? [variant.imageFile] : []) ?? [];
      const filesToUpload = Array.from(
        new Set([...pendingFiles, ...variantFiles]),
      );

      let uploadedResults: { url: string; originalName: string }[] = [];
      if (filesToUpload.length > 0) {
        uploadedResults = await uploadProductImages(filesToUpload);
      }
      if (uploadedResults.length !== filesToUpload.length || uploadedResults.some((result) => !result.url)) {
        throw new ApiError("One or more product images could not be uploaded.", 422);
      }

      const uploadedUrls = new Map<File, string>();
      filesToUpload.forEach((file, index) => {
        const url = uploadedResults[index]?.url;
        if (url) uploadedUrls.set(file, url);
      });

      const hasLoadedThumbnail = form.media.some(
        (media) => loadedImageMeta.get(media.id)?.isThumbnail,
      );
      const imagesPayload: CreateProductImagePayload[] = form.media
        .map((m, idx) => {
          let resolvedUrl = m.url;
          if (m.file instanceof File) {
            resolvedUrl = uploadedUrls.get(m.file) || "";
          }
          const imageMeta = loadedImageMeta.get(m.id);
          return {
            url: resolvedUrl,
            altText: m.name || form.title.trim(),
            isThumbnail: Boolean(imageMeta?.isThumbnail || (!hasLoadedThumbnail && idx === 0)),
            position: imageMeta?.position ?? idx,
          };
        })
        .filter((img) => img.url && !img.url.startsWith("blob:"));

      const sellingPrice = Number(form.price);
      const compareAt = form.compareAtPrice.trim()
        ? Number(form.compareAtPrice)
        : undefined;

      const targetStatus =
        overrideStatus ??
        (form.status === "active" ? "ACTIVE" : form.status === "archived" ? "ARCHIVED" : "DRAFT");

      const payload: CreateProductPayload = {
        title: form.title.trim(),
        slug: form.seoHandle?.trim() || undefined,
        description: form.description?.trim() || undefined,
        price: sellingPrice,
        compareAtPrice: compareAt,
        sku: form.sku.trim() || null,
        featured: form.featured,
        status: targetStatus,
        productType: form.isPhysicalProduct ? "PHYSICAL" : "DIGITAL",
        brandId: UUID_REGEX.test(form.vendor) ? form.vendor : undefined,
        categoryId: UUID_REGEX.test(form.category) ? form.category : undefined,
        collectionIds: form.collections.filter((id) => UUID_REGEX.test(id)),
        variants: buildVariantsPayload(uploadedUrls),
        images: imagesPayload,
        tags: form.tags,
        metaTitle: form.seoTitle?.trim() || undefined,
        metaDescription: form.seoDescription?.trim() || undefined,
        metaKeywords: form.tags.length > 0 ? form.tags.join(", ") : undefined,
        ogTitle: form.ogTitle?.trim() || form.seoTitle?.trim() || form.title.trim(),
        ogDescription: form.ogDescription?.trim() || form.seoDescription?.trim() || form.description.trim() || undefined,
        ogImage: form.ogImage?.trim() || undefined,
      };

      const updatePayload: UpdateProductPayload = {
        ...payload,
        description: form.description.trim() || null,
        categoryId: form.category || null,
        brandId: form.vendor || null,
        metaTitle: form.seoTitle?.trim() || null,
        metaDescription: form.seoDescription?.trim() || null,
        metaKeywords: loadedProduct?.metaKeywords ?? null,
        ogTitle: form.ogTitle?.trim() || null,
        ogDescription: form.ogDescription?.trim() || null,
        ogImage: form.ogImage?.trim() || null,
      };
      if (loadedProduct?.variants.length === 0) {
        delete updatePayload.price;
      }

      const saved =
        isEditing && productId
          ? await updateProduct(productId, updatePayload)
          : await createProductMutation.mutateAsync(payload);

      setIsDirty(false);
      setLoadedProduct(saved);
      setSuccessBanner(
        `Product "${saved.title}" ${isEditing ? "updated" : "created"} successfully (${saved.status}).`,
      );

      if (!isEditing) {
        setTimeout(() => {
          router.push("/admin/products");
        }, 600);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setShowAuthModal(true);
      }
      setErrorBanner(
        getProductMutationErrorMessage(err, isEditing ? "update" : "create"),
      );
    } finally {
      submittingRef.current = false;
      setIsSaving(false);
    }
  }

  async function handleAdminLogin(e: React.FormEvent) {
    e.preventDefault();
    if (isLoggingIn) return;
    setAuthError(null);
    setIsLoggingIn(true);
    try {
      await loginAdmin(authEmail.trim(), authPassword);
      setShowAuthModal(false);
      setAuthPassword("");
      setErrorBanner(null);
      await submitProduct(pendingStatusRef.current);
    } catch (err) {
      setAuthError(
        err instanceof ApiError ? err.message : "Failed to sign in."
      );
    } finally {
      setIsLoggingIn(false);
    }
  }

  function handleDiscard() {
    if (isEditing) {
      window.location.reload();
      return;
    }
    setForm(INITIAL_PRODUCT_FORM_VALUES);
    setFieldErrors({});
    setErrorBanner(null);
    setSuccessBanner(null);
    setIsDirty(false);
  }

  if (isLoadingProduct) {
    return (
      <div
        className="mx-auto max-w-6xl px-8 py-8 font-sans text-[13.5px] font-medium text-neutral-500 antialiased"
        role="status"
      >
        Loading product details...
      </div>
    );
  }

  if (isEditing && !loadedProduct) {
    return (
      <div className="mx-auto max-w-6xl px-8 py-8 font-sans antialiased">
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium leading-relaxed text-rose-800">
          {errorBanner || "Could not load product details."}
        </div>
        <Button type="button" variant="outline" className="mt-4" onClick={() => router.push("/admin/products")}>
          Back to products
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-8 py-7 font-sans text-[13.5px] text-neutral-900 antialiased">
      {/* Breadcrumb Header matching collections/new standard */}
      <FormBreadcrumb
        title={isEditing ? "Edit product" : "Add product"}
        icon={Package}
        parentHref="/admin/products"
      />

      {errorBanner && (
        <div
          role="alert"
          className="mb-4 flex items-start justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium leading-relaxed text-rose-800"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{errorBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="text-rose-500 hover:text-rose-700"
            aria-label="Dismiss error"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {successBanner && (
        <div
          role="status"
          className="mb-4 flex items-center gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium leading-relaxed text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{successBanner}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5">
        {/* Main Left Column */}
        <div className="flex flex-col gap-5">
          <ProductGeneralCard
            title={form.title}
            description={form.description}
            titleError={fieldErrors.title}
            onTitleChange={(v) => updateField("title", v)}
            onDescriptionChange={(v) => updateField("description", v)}
          />

          <ProductMediaCard
            media={form.media}
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            onSelectExisting={() => void openExistingMedia()}
            onUpload={(files) => {
              const newItems = Array.from(files).map((f, idx) => ({
                id: `${f.name}-${Date.now()}-${idx}`,
                url: URL.createObjectURL(f),
                name: f.name,
                file: f,
              }));
              updateField("media", [...form.media, ...newItems]);
            }}
            onRemoveItem={(id) => {
              const target = form.media.find((m) => m.id === id);
              if (target?.url.startsWith("blob:")) {
                URL.revokeObjectURL(target.url);
              }
              updateField(
                "media",
                form.media.filter((m) => m.id !== id)
              );
            }}
          />

          <ProductPricingCard
            price={form.price}
            compareAtPrice={form.compareAtPrice}
            costPerItem={form.costPerItem}
            costPerItemError={fieldErrors.costPerItem}
            unitPriceEnabled={form.unitPriceEnabled}
            unitPriceTotalAmount={form.unitPriceTotalAmount}
            unitPriceTotalUnit={form.unitPriceTotalUnit}
            unitPriceBaseMeasureAmount={form.unitPriceBaseMeasureAmount}
            unitPriceUnit={form.unitPriceUnit}
            chargeTax={form.chargeTax}
            priceError={fieldErrors.price}
            compareAtPriceError={fieldErrors.compareAtPrice}
            unitPriceTotalAmountError={fieldErrors.unitPriceTotalAmount}
            unitPriceBaseMeasureAmountError={fieldErrors.unitPriceBaseMeasureAmount}
            onPriceChange={(v) => updateField("price", v)}
            onCompareAtPriceChange={(v) => updateField("compareAtPrice", v)}
            onCostPerItemChange={(v) => updateField("costPerItem", v)}
            onUnitPriceEnabledChange={(enabled) => updateField("unitPriceEnabled", enabled)}
            onUnitPriceTotalAmountChange={(v) => updateField("unitPriceTotalAmount", v)}
            onUnitPriceTotalUnitChange={(v) => updateField("unitPriceTotalUnit", v)}
            onUnitPriceBaseMeasureAmountChange={(v) => updateField("unitPriceBaseMeasureAmount", v)}
            onUnitPriceUnitChange={(v) => updateField("unitPriceUnit", v)}
            onChargeTaxChange={(v) => updateField("chargeTax", v)}
          />

          <ProductInventoryCard
            inventoryTracked={form.inventoryTracked}
            sellOutOfStock={form.sellOutOfStock}
            sku={form.sku}
            skuError={fieldErrors.sku}
            barcode={form.barcode}
            quantity={form.locationQuantity}
            quantityError={fieldErrors.locationQuantity}
            onInventoryTrackedChange={(v) => updateField("inventoryTracked", v)}
            onSellOutOfStockChange={(v) => updateField("sellOutOfStock", v)}
            onSkuChange={(v) => updateField("sku", v)}
            onBarcodeChange={(v) => updateField("barcode", v)}
            onQuantityChange={(v) => updateField("locationQuantity", v)}
          />

          <ProductShippingCard
            isPhysicalProduct={form.isPhysicalProduct}
            weight={form.weight}
            weightUnit={form.weightUnit}
            packageType={form.packageType}
            countryOfOrigin={form.countryOfOrigin}
            hsCode={form.hsCode}
            onPhysicalProductChange={(v) => updateField("isPhysicalProduct", v)}
            onWeightChange={(v) => updateField("weight", v)}
            onWeightUnitChange={(v) => updateField("weightUnit", v)}
            onPackageTypeChange={(v) => updateField("packageType", v)}
            onCountryChange={(v) => updateField("countryOfOrigin", v)}
            onHsCodeChange={(v) => updateField("hsCode", v)}
          />

          <ProductVariantsCard
            key={loadedProduct?.id ?? "new-product"}
            defaultPrice={form.price}
            variants={form.variants}
            productMedia={form.media}
            initialOptions={isEditing ? productOptions : undefined}
            onOptionsChange={(options) => {
              setProductOptions(options);
              setIsDirty(true);
            }}
            onVariantsChange={(v) => updateField("variants", v)}
            fieldErrors={fieldErrors}
          />

          <ProductSeoCard
            productTitle={form.title}
            productDescription={form.description}
            seoTitle={form.seoTitle}
            seoDescription={form.seoDescription}
            seoHandle={form.seoHandle}
            ogTitle={form.ogTitle}
            ogDescription={form.ogDescription}
            ogImage={form.ogImage}
            onSeoTitleChange={(v) => updateField("seoTitle", v)}
            onSeoDescriptionChange={(v) => updateField("seoDescription", v)}
            onSeoHandleChange={(v) => updateField("seoHandle", v)}
            onOgTitleChange={(v) => updateField("ogTitle", v)}
            onOgDescriptionChange={(v) => updateField("ogDescription", v)}
            onOgImageChange={(v) => updateField("ogImage", v)}
          />
        </div>

        {/* Right Sidebar Column */}
        <div className="flex flex-col gap-5">
          <ProductStatusCard
            status={form.status}
            featured={form.featured}
            onStatusChange={(v) => updateField("status", v)}
            onFeaturedChange={(v) => updateField("featured", v)}
          />

          <ProductOrganizationCard
            category={form.category}
            productType={form.productType}
            vendor={form.vendor}
            collections={form.collections}
            tags={form.tags}
            categories={categories}
            brands={brands}
            availableCollections={availableCollections}
            onCategoryChange={(v) => updateField("category", v)}
            onProductTypeChange={(v) => updateField("productType", v)}
            onVendorChange={(v) => updateField("vendor", v)}
            onAddCollection={(col) =>
              updateField("collections", [...form.collections, col])
            }
            onRemoveCollection={(col) =>
              updateField(
                "collections",
                form.collections.filter((c) => c !== col)
              )
            }
            onAddTag={(tag) => updateField("tags", [...form.tags, tag])}
            onCreateTag={createTag}
            onRemoveTag={(tag) =>
              updateField(
                "tags",
                form.tags.filter((t) => t.toLocaleLowerCase() !== tag.toLocaleLowerCase())
              )
            }
          />

          {/* <ProductTemplateCard
            themeTemplate={form.themeTemplate}
            onThemeTemplateChange={(v) => updateField("themeTemplate", v)}
          /> */}
        </div>
      </div>

      {/* Sticky Save Bar */}
      <StickySaveBar
        isDirty={isDirty}
        isSaving={isSubmitting}
        saveLabel={isEditing ? "Update product" : "Create product"}
        saveDraftLabel="Save as draft"
        onSave={() => void submitProduct()}
        onSaveDraft={() => void submitProduct("DRAFT")}
        onDiscard={handleDiscard}
      />

      {isMediaLibraryOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="existing-media-title"
            className="w-full max-w-3xl rounded-xl border border-neutral-200 bg-white p-5 shadow-xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 id="existing-media-title" className="text-[15px] font-semibold tracking-[-0.01em] text-neutral-900">Select existing image</h2>
              <button type="button" onClick={() => setIsMediaLibraryOpen(false)} aria-label="Close image library" className="text-neutral-400 hover:text-neutral-700">
                <X className="h-4 w-4" />
              </button>
            </div>
            {isLoadingMediaLibrary ? (
              <p className="py-8 text-center text-[13px] text-neutral-500">Loading images…</p>
            ) : existingMedia.length === 0 ? (
              <p className="py-8 text-center text-[13px] text-neutral-500">No saved product images are available.</p>
            ) : (
              <div className="grid max-h-[60vh] grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-4">
                {existingMedia.map((image) => (
                  <button
                    key={image.id}
                    type="button"
                    onClick={() => selectExistingImage(image)}
                    className="overflow-hidden rounded-lg border border-neutral-200 text-left hover:border-neutral-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-500"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={resolveMediaUrl(image.url)} alt={image.altText || "Saved product image"} className="aspect-square w-full object-cover" />
                    <span className="block truncate px-2 py-1.5 text-xs text-neutral-600">{image.altText || "Product image"}</span>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Inline Admin Sign-In Modal if 401 Unauthorized */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-[15px] font-semibold tracking-[-0.01em] text-neutral-900">
                <Lock className="h-4 w-4 text-neutral-600" />
                <span>Admin Sign In</span>
              </div>
              <button
                type="button"
                onClick={() => setShowAuthModal(false)}
                className="text-neutral-400 hover:text-neutral-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mb-4 text-[12.5px] leading-relaxed text-neutral-500">
              Sign in with an admin or e-commerce manager account to save this
              product.
            </p>
            {authError && (
              <div className="mb-3 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {authError}
              </div>
            )}
            <form onSubmit={handleAdminLogin} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-neutral-700">
                  Email
                </label>
                <Input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="admin@example.com"
                  className="border-neutral-300"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-neutral-700">
                  Password
                </label>
                <Input
                  type="password"
                  required
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••"
                  className="border-neutral-300"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowAuthModal(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoggingIn}>
                  {isLoggingIn ? "Signing in..." : "Sign in & Save"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
