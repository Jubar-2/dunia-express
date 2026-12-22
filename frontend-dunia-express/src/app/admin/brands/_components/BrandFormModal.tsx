"use client";

import * as React from "react";
import { X, Upload, Loader2, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { resolveMediaUrl } from "@/lib/api-client";
import { uploadProductImages } from "../../products/_api/products.api";
import type {
  Brand,
  BrandFeatured,
  BrandFormData,
  BrandStatus,
} from "../_types/brand.types";

export interface BrandFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: BrandFormData, editingId?: string) => Promise<void>;
  editingBrand?: Brand | null;
  saving?: boolean;
}

export function BrandFormModal({
  isOpen,
  onClose,
  onSave,
  editingBrand,
  saving = false,
}: BrandFormModalProps) {
  if (!isOpen) return null;

  return (
    <BrandFormModalContent
      key={editingBrand?.id ?? "new"}
      onClose={onClose}
      onSave={onSave}
      editingBrand={editingBrand}
      saving={saving}
    />
  );
}

function BrandFormModalContent({
  onClose,
  onSave,
  editingBrand,
  saving = false,
}: Omit<BrandFormModalProps, "isOpen">) {
  const [name, setName] = React.useState(editingBrand?.name ?? "");
  const [logo, setLogo] = React.useState(editingBrand?.logo ?? "");
  const [siteUrl, setSiteUrl] = React.useState(editingBrand?.siteUrl ?? "");
  const [status, setStatus] = React.useState<BrandStatus>(
    editingBrand?.status ?? "active",
  );
  const [featured, setFeatured] = React.useState<BrandFeatured>(
    editingBrand?.featured ?? "standard",
  );
  const [uploading, setUploading] = React.useState(false);
  const [formError, setFormError] = React.useState("");
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setFormError("");
    try {
      const uploaded = await uploadProductImages([file]);
      if (uploaded[0]?.url) {
        setLogo(uploaded[0].url);
      }
    } catch (err) {
      setFormError(
        err instanceof Error && err.message.trim()
          ? err.message
          : "Logo upload failed. Please try again.",
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || uploading) return;
    setFormError("");

    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError("Brand name is required.");
      return;
    }

    const trimmedUrl = siteUrl.trim();
    if (trimmedUrl) {
      try {
        const parsed = new URL(trimmedUrl);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          setFormError("Website URL must start with http:// or https://.");
          return;
        }
      } catch {
        setFormError("Enter a valid website URL (e.g. https://example.com).");
        return;
      }
    }

    try {
      await onSave(
        {
          name: trimmedName,
          logo: logo.trim(),
          siteUrl: trimmedUrl,
          status,
          featured,
        },
        editingBrand?.id,
      );
      onClose();
    } catch (err) {
      setFormError(
        err instanceof Error && err.message.trim()
          ? err.message
          : "Could not save brand. Please try again.",
      );
    }
  };

  const previewUrl = logo ? resolveMediaUrl(logo) : "";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-neutral-900/40 backdrop-blur-xs transition-opacity"
        onClick={() => {
          if (!saving) onClose();
        }}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="brand-modal-title"
        className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-neutral-200 bg-white p-6 shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-neutral-100 pb-3.5">
          <div>
            <h2
              id="brand-modal-title"
              className="text-base font-semibold text-neutral-900"
            >
              {editingBrand ? "Edit brand" : "Add brand"}
            </h2>
            <p className="mt-0.5 text-xs text-neutral-500">
              {editingBrand
                ? "Update brand name, logo, website, status, and featured flag"
                : "Create a new brand profile for your products"}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close"
            disabled={saving}
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-md text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4 text-xs">
          {formError && (
            <div
              role="alert"
              className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
            >
              {formError}
            </div>
          )}

          <div>
            <label
              htmlFor="brand-name-input"
              className="mb-1 block text-xs font-semibold text-neutral-800"
            >
              Name <span className="text-rose-500">*</span>
            </label>
            <Input
              id="brand-name-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Apple"
              required
              maxLength={255}
              className="h-9 text-xs"
            />
          </div>

          <div>
            <label
              htmlFor="brand-logo-input"
              className="mb-1 block text-xs font-semibold text-neutral-800"
            >
              Logo
            </label>
            <div className="flex items-center gap-2">
              <Input
                id="brand-logo-input"
                value={logo}
                onChange={(e) => setLogo(e.target.value)}
                placeholder="https://example.com/logo.png or /uploads/..."
                className="h-9 flex-1 text-xs"
              />
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleLogoUpload}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploading || saving}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-neutral-300 bg-white px-3 text-xs font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
              >
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                Upload
              </button>
            </div>
            {previewUrl && (
              <div className="mt-2 flex items-center gap-3 rounded-lg border border-neutral-200 bg-neutral-50 p-2">
                <img
                  src={previewUrl}
                  alt="Brand logo preview"
                  className="h-12 w-12 rounded-md border border-neutral-200 object-cover"
                />
                <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-neutral-600">
                  {logo}
                </span>
                <button
                  type="button"
                  aria-label="Remove logo"
                  onClick={() => setLogo("")}
                  className="rounded p-1 text-neutral-400 hover:bg-neutral-200/70 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="brand-site-url-input"
              className="mb-1 block text-xs font-semibold text-neutral-800"
            >
              Website URL
            </label>
            <Input
              id="brand-site-url-input"
              type="url"
              value={siteUrl}
              onChange={(e) => setSiteUrl(e.target.value)}
              placeholder="https://www.example.com"
              className="h-9 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="brand-status-select"
                className="mb-1 block text-xs font-semibold text-neutral-800"
              >
                Status
              </label>
              <select
                id="brand-status-select"
                value={status}
                onChange={(e) => setStatus(e.target.value as BrandStatus)}
                className="h-9 w-full rounded-md border border-neutral-300 bg-white px-2.5 text-xs text-neutral-800 outline-none focus:border-neutral-900"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="brand-featured-select"
                className="mb-1 block text-xs font-semibold text-neutral-800"
              >
                Featured
              </label>
              <select
                id="brand-featured-select"
                value={featured}
                onChange={(e) => setFeatured(e.target.value as BrandFeatured)}
                className="h-9 w-full rounded-md border border-neutral-300 bg-white px-2.5 text-xs text-neutral-800 outline-none focus:border-neutral-900"
              >
                <option value="standard">Standard</option>
                <option value="featured">Featured</option>
              </select>
            </div>
          </div>

          <div className="mt-2 flex items-center justify-end gap-2 border-t border-neutral-100 pt-3">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="rounded-md border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="inline-flex items-center gap-1.5 rounded-md bg-neutral-900 px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
