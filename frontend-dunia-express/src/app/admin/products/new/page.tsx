"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Lock, Package, X } from "lucide-react";
import { FormBreadcrumb } from "@/components/common/form-breadcrumb";
import { StickySaveBar } from "@/components/common/sticky-save-bar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api-client";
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
import {
  INITIAL_PRODUCT_FORM_VALUES,
  PRODUCT_WEIGHT_UNITS,
  type ProductFormValues,
} from "../_types";
import {
  createProduct,
  fetchBrands,
  fetchCategories,
  fetchCollections,
  loginAdmin,
  uploadProductImages,
  type ApiBrand,
  type ApiCategory,
  type ApiCollection,
  type CreateProductImagePayload,
  type CreateProductPayload,
  type CreateProductVariantPayload,
} from "../_api/products.api";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export default function NewProductPage() {
  const router = useRouter();
  const [form, setForm] = React.useState<ProductFormValues>(
    INITIAL_PRODUCT_FORM_VALUES
  );
  const [isDirty, setIsDirty] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>(
    {}
  );
  const [errorBanner, setErrorBanner] = React.useState<string | null>(null);
  const [successBanner, setSuccessBanner] = React.useState<string | null>(null);

  const [categories, setCategories] = React.useState<ApiCategory[]>([]);
  const [brands, setBrands] = React.useState<ApiBrand[]>([]);
  const [availableCollections, setAvailableCollections] = React.useState<
    ApiCollection[]
  >([]);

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
      const [catRes, brandRes, colRes] = await Promise.allSettled([
        fetchCategories(),
        fetchBrands(),
        fetchCollections(),
      ]);
      if (!mounted) return;
      if (catRes.status === "fulfilled") setCategories(catRes.value);
      if (brandRes.status === "fulfilled") setBrands(brandRes.value);
      if (colRes.status === "fulfilled") setAvailableCollections(colRes.value);
    }
    void loadOptions();
    return () => {
      mounted = false;
    };
  }, []);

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

  function validateForm(): boolean {
    const errors: Record<string, string> = {};
    const trimmedTitle = form.title.trim();

    if (!trimmedTitle) {
      errors.title = "Product title is required";
    } else if (trimmedTitle.length < 2) {
      errors.title = "Product title must be at least 2 characters";
    }

    const parsedPrice = Number(form.price);
    if (!form.price.trim() || Number.isNaN(parsedPrice) || parsedPrice < 0.01) {
      errors.price = "Price must be at least 0.01";
    }

    if (form.compareAtPrice.trim()) {
      const parsedCompare = Number(form.compareAtPrice);
      if (Number.isNaN(parsedCompare) || parsedCompare < 0) {
        errors.compareAtPrice = "Compare-at price must be a valid number";
      } else if (!Number.isNaN(parsedPrice) && parsedCompare < parsedPrice) {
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
      setErrorBanner("Please fix the highlighted fields before saving.");
      return false;
    }
    return true;
  }

  function buildVariantsPayload(): CreateProductVariantPayload[] | undefined {
    if (form.variants && form.variants.length > 0) {
      return form.variants
        .filter((v) => v.sku.trim())
        .map((v) => ({
          sku: v.sku.trim(),
          price: Number(v.price) || Number(form.price),
          quantity: Math.max(0, parseInt(v.quantity, 10) || 0),
        }));
    }

    if (form.sku.trim()) {
      const priceNum = Number(form.price);
      const compareNum = form.compareAtPrice.trim()
        ? Number(form.compareAtPrice)
        : undefined;
      return [
        {
          sku: form.sku.trim(),
          price: priceNum,
          ...(compareNum !== undefined && !Number.isNaN(compareNum)
            ? { compareAtPrice: compareNum }
            : {}),
          quantity: Math.max(0, parseInt(form.locationQuantity, 10) || 0),
        },
      ];
    }

    return undefined;
  }

  async function submitProduct(overrideStatus?: "ACTIVE" | "DRAFT") {
    if (isSaving) return;

    setErrorBanner(null);
    setSuccessBanner(null);

    if (!validateForm()) return;

    setIsSaving(true);
    pendingStatusRef.current = overrideStatus;

    try {
      // 1. Upload any newly selected local image files
      const pendingFiles = form.media
        .filter((m) => m.file instanceof File)
        .map((m) => m.file as File);

      let uploadedResults: { url: string; originalName: string }[] = [];
      if (pendingFiles.length > 0) {
        uploadedResults = await uploadProductImages(pendingFiles);
      }

      let uploadedCursor = 0;
      const imagesPayload: CreateProductImagePayload[] = form.media
        .map((m, idx) => {
          let resolvedUrl = m.url;
          if (m.file instanceof File) {
            const uploaded = uploadedResults[uploadedCursor++];
            resolvedUrl = uploaded?.url || "";
          }
          return {
            url: resolvedUrl,
            altText: m.name || form.title.trim(),
            isThumbnail: idx === 0,
            position: idx,
          };
        })
        .filter((img) => img.url && !img.url.startsWith("blob:"));

      // 2. Map pricing: regularPrice >= offerPrice
      const sellingPrice = Number(form.price);
      const compareAt = form.compareAtPrice.trim()
        ? Number(form.compareAtPrice)
        : undefined;

      const regularPrice =
        compareAt !== undefined && compareAt > sellingPrice
          ? compareAt
          : sellingPrice;
      const offerPrice =
        compareAt !== undefined && compareAt > sellingPrice
          ? sellingPrice
          : undefined;

      const targetStatus: "ACTIVE" | "DRAFT" =
        overrideStatus ?? (form.status === "active" ? "ACTIVE" : "DRAFT");

      const payload: CreateProductPayload = {
        title: form.title.trim(),
        slug: form.seoHandle?.trim() || undefined,
        description: form.description?.trim() || undefined,
        regularPrice,
        offerPrice,
        status: targetStatus,
        productType: form.isPhysicalProduct ? "PHYSICAL" : "DIGITAL",
        brandId: UUID_REGEX.test(form.vendor) ? form.vendor : undefined,
        categoryId: UUID_REGEX.test(form.category) ? form.category : undefined,
        collectionIds:
          form.collections.filter((id) => UUID_REGEX.test(id)).length > 0
            ? form.collections.filter((id) => UUID_REGEX.test(id))
            : undefined,
        variants: buildVariantsPayload(),
        images: imagesPayload.length > 0 ? imagesPayload : undefined,
        metaTitle: form.seoTitle?.trim() || undefined,
        metaDescription: form.seoDescription?.trim() || undefined,
      };

      const created = await createProduct(payload);

      setIsDirty(false);
      setSuccessBanner(
        `Product "${created.title}" created successfully (${created.status}).`
      );

      setTimeout(() => {
        router.push(`/admin/products/${created.id}`);
      }, 600);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          setShowAuthModal(true);
          setErrorBanner(
            "Authentication required. Please sign in with your admin account to create products."
          );
        } else {
          setErrorBanner(err.message);
        }
      } else {
        setErrorBanner(
          "An unexpected error occurred while creating the product."
        );
      }
    } finally {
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
    setForm(INITIAL_PRODUCT_FORM_VALUES);
    setFieldErrors({});
    setErrorBanner(null);
    setSuccessBanner(null);
    setIsDirty(false);
  }

  return (
    <div className="mx-auto max-w-6xl px-8 py-6 text-sm text-neutral-900">
      {/* Breadcrumb Header matching collections/new standard */}
      <FormBreadcrumb
        title="Add product"
        icon={Package}
        parentHref="/admin/products"
      />

      {errorBanner && (
        <div
          role="alert"
          className="mb-4 flex items-start justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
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
          className="mb-4 flex items-center gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{successBanner}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4">
        {/* Main Left Column */}
        <div className="flex flex-col gap-4">
          <ProductGeneralCard
            title={form.title}
            description={form.description}
            titleError={fieldErrors.title}
            onTitleChange={(v) => updateField("title", v)}
            onDescriptionChange={(v) => updateField("description", v)}
          />

          <ProductMediaCard
            media={form.media}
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
            barcode={form.barcode}
            quantity={form.locationQuantity}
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
            defaultPrice={form.price}
            baseSku={form.sku}
            variants={form.variants}
            onVariantsChange={(v) => updateField("variants", v)}
          />

          <ProductSeoCard
            productTitle={form.title}
            productDescription={form.description}
            seoTitle={form.seoTitle}
            seoDescription={form.seoDescription}
            seoHandle={form.seoHandle}
            onSeoTitleChange={(v) => updateField("seoTitle", v)}
            onSeoDescriptionChange={(v) => updateField("seoDescription", v)}
            onSeoHandleChange={(v) => updateField("seoHandle", v)}
          />
        </div>

        {/* Right Sidebar Column */}
        <div className="flex flex-col gap-4">
          <ProductStatusCard
            status={form.status}
            onStatusChange={(v) => updateField("status", v)}
          />

          <ProductPublishingCard channels={["Online Store", "Point of Sale"]} />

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
            onRemoveTag={(tag) =>
              updateField(
                "tags",
                form.tags.filter((t) => t !== tag)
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
        isSaving={isSaving}
        saveLabel="Create product"
        saveDraftLabel="Save as draft"
        onSave={() => void submitProduct()}
        onSaveDraft={() => void submitProduct("DRAFT")}
        onDiscard={handleDiscard}
      />

      {/* Inline Admin Sign-In Modal if 401 Unauthorized */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-neutral-900">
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
            <p className="mb-4 text-xs text-neutral-500">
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
