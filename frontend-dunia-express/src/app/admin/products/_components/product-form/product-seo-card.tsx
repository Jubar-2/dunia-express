import * as React from "react";
import { AdminCard } from "@/components/common/admin-card";
import { FormField } from "@/components/common/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Pencil } from "lucide-react";

export interface ProductSeoCardProps {
  productTitle: string;
  productDescription: string;
  seoTitle?: string;
  seoDescription?: string;
  seoHandle?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  onSeoTitleChange?: (val: string) => void;
  onSeoDescriptionChange?: (val: string) => void;
  onSeoHandleChange?: (val: string) => void;
  onOgTitleChange?: (val: string) => void;
  onOgDescriptionChange?: (val: string) => void;
  onOgImageChange?: (val: string) => void;
}

export function ProductSeoCard({
  productTitle,
  productDescription,
  seoTitle: controlledSeoTitle,
  seoDescription: controlledSeoDescription,
  seoHandle: controlledSeoHandle,
  ogTitle: controlledOgTitle,
  ogDescription: controlledOgDescription,
  ogImage: controlledOgImage,
  onSeoTitleChange,
  onSeoDescriptionChange,
  onSeoHandleChange,
  onOgTitleChange,
  onOgDescriptionChange,
  onOgImageChange,
}: ProductSeoCardProps) {
  const [isEditing, setIsEditing] = React.useState(false);
  const [internalSeoTitle, setInternalSeoTitle] = React.useState("");
  const [internalSeoDescription, setInternalSeoDescription] = React.useState("");
  const [internalSeoHandle, setInternalSeoHandle] = React.useState("");
  const [internalOgTitle, setInternalOgTitle] = React.useState("");
  const [internalOgDescription, setInternalOgDescription] = React.useState("");
  const [internalOgImage, setInternalOgImage] = React.useState("");

  const seoTitle = controlledSeoTitle ?? internalSeoTitle;
  const seoDescription = controlledSeoDescription ?? internalSeoDescription;
  const seoHandle = controlledSeoHandle ?? internalSeoHandle;
  const ogTitle = controlledOgTitle ?? internalOgTitle;
  const ogDescription = controlledOgDescription ?? internalOgDescription;
  const ogImage = controlledOgImage ?? internalOgImage;

  const setSeoTitle = onSeoTitleChange ?? setInternalSeoTitle;
  const setSeoDescription = onSeoDescriptionChange ?? setInternalSeoDescription;
  const setSeoHandle = onSeoHandleChange ?? setInternalSeoHandle;
  const setOgTitle = onOgTitleChange ?? setInternalOgTitle;
  const setOgDescription = onOgDescriptionChange ?? setInternalOgDescription;
  const setOgImage = onOgImageChange ?? setInternalOgImage;

  const cleanDescription = (productDescription || "")
    .replace(/<[^>]*>?/gm, "")
    .slice(0, 160);

  const displayTitle = seoTitle || productTitle || "Product title";
  const displayDesc =
    seoDescription ||
    cleanDescription ||
    "Add a title and description to see how this product might appear in a search engine listing.";
  const displayHandle =
    seoHandle ||
    (productTitle ? productTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-") : "product-handle");

  return (
    <AdminCard
      title="Search engine listing"
      headerAction={
        <button
          type="button"
          onClick={() => setIsEditing(!isEditing)}
          className="text-neutral-400 hover:text-neutral-700 transition-colors p-1"
          aria-label="Edit website SEO"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
      }
    >
      {/* SERP Snippet Preview */}
      <div className="mb-3 space-y-1">
        <div className="truncate text-[12px] text-neutral-500">
          https://mystore.com/products/{displayHandle}
        </div>
        <div className="line-clamp-1 cursor-pointer text-[16px] font-medium leading-snug tracking-[-0.01em] text-blue-700 hover:underline">
          {displayTitle}
        </div>
        <div className="line-clamp-2 text-[13px] leading-relaxed text-neutral-600">
          {displayDesc}
        </div>
      </div>

      {isEditing && (
        <div className="space-y-3 pt-3 border-t border-neutral-100">
          <FormField label="Page title" helpText={`${seoTitle.length} of 70 characters used`}>
            <Input
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              placeholder={productTitle || "Product title"}
              maxLength={70}
              className="border-neutral-300"
            />
          </FormField>

          <FormField
            label="Meta description"
            helpText={`${seoDescription.length} of 320 characters used`}
          >
            <Textarea
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              placeholder={cleanDescription || "Enter description"}
              rows={3}
              maxLength={320}
              className="border-neutral-300"
            />
          </FormField>

          <FormField label="URL handle">
            <div className="flex">
              <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-neutral-300 bg-neutral-50 text-xs text-neutral-500">
                https://mystore.com/products/
              </span>
              <Input
                value={seoHandle}
                onChange={(e) => setSeoHandle(e.target.value)}
                placeholder={displayHandle}
                className="rounded-l-none border-neutral-300"
              />
            </div>
          </FormField>
          <FormField label="Open Graph title">
            <Input
              value={ogTitle}
              onChange={(e) => setOgTitle(e.target.value)}
              placeholder={productTitle || "Product title"}
              className="border-neutral-300"
            />
          </FormField>
          <FormField label="Open Graph description">
            <Textarea
              value={ogDescription}
              onChange={(e) => setOgDescription(e.target.value)}
              placeholder={cleanDescription || "Product description"}
              rows={3}
              className="border-neutral-300"
            />
          </FormField>
          <FormField label="Open Graph image URL">
            <Input
              type="url"
              value={ogImage}
              onChange={(e) => setOgImage(e.target.value)}
              placeholder="https://example.com/product-image.jpg"
              className="border-neutral-300"
            />
          </FormField>
        </div>
      )}
    </AdminCard>
  );
}
