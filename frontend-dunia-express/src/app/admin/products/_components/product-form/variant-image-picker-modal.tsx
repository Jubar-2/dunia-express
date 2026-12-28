"use client";

import * as React from "react";
import {
  ArrowUpDown,
  Check,
  ImagePlus,
  LayoutGrid,
  List,
  Loader2,
  Search,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { MediaItem } from "@/components/common/media-upload";
import { ApiError, resolveMediaUrl } from "@/lib/api-client";
import { fetchProducts, type ApiProductImage } from "../../_api/products.api";

export interface SelectedVariantImage {
  url: string;
  file?: File;
  name: string;
}

interface GalleryItem {
  id: string;
  rawUrl: string;
  displayUrl: string;
  name: string;
  source: "upload" | "product" | "library";
  file?: File;
}

export interface VariantImagePickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (image: SelectedVariantImage) => void;
  initialUrl?: string | null;
  productMedia?: MediaItem[];
  variantLabel?: string;
}

const ACCEPTED_TYPES = /^image\/(jpeg|jpg|png|webp|gif|avif)$/;
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const MAX_VISIBLE_IMAGES = 30;

function extractFilename(url: string, fallback?: string | null): string {
  if (fallback && fallback.trim()) return fallback.trim();
  try {
    const pathname = url.split("?")[0];
    const last = pathname.split("/").pop();
    if (last) return decodeURIComponent(last);
  } catch {
    // Ignore decode errors
  }
  return "image";
}

export function VariantImagePickerModal({
  isOpen,
  onClose,
  onSelect,
  initialUrl,
  productMedia = [],
  variantLabel,
}: VariantImagePickerModalProps) {
  const [search, setSearch] = React.useState("");
  const [sortOrder, setSortOrder] = React.useState<"asc" | "desc">("asc");
  const [viewMode, setViewMode] = React.useState<"grid" | "list">("grid");
  const [isDragging, setIsDragging] = React.useState(false);
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const [libraryError, setLibraryError] = React.useState<string | null>(null);
  const [isLoadingLibrary, setIsLoadingLibrary] = React.useState(true);
  const [libraryImages, setLibraryImages] = React.useState<ApiProductImage[]>([]);
  const [localUploads, setLocalUploads] = React.useState<GalleryItem[]>([]);
  const [userSelectedId, setUserSelectedId] = React.useState<string | null>(null);

  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const localObjectUrlsRef = React.useRef<string[]>([]);

  // Revoke any object URLs created inside this modal when unmounting
  React.useEffect(() => {
    const urls = localObjectUrlsRef.current;
    return () => {
      for (const url of urls) {
        URL.revokeObjectURL(url);
      }
    };
  }, []);

  // Load existing product images when mounted/opened
  React.useEffect(() => {
    if (!isOpen) return;

    let active = true;

    fetchProducts({ page: 1, limit: 100 })
      .then((response) => {
        if (!active) return;
        const unique = new Map<string, ApiProductImage>();
        for (const product of response.items) {
          for (const image of product.images ?? []) {
            if (image.url && !unique.has(image.url)) {
              unique.set(image.url, image);
            }
          }
        }
        setLibraryImages(Array.from(unique.values()));
      })
      .catch((err) => {
        if (!active) return;
        setLibraryError(
          err instanceof ApiError
            ? err.message
            : "Could not load existing images.",
        );
      })
      .finally(() => {
        if (active) setIsLoadingLibrary(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen]);

  // Close on Escape key
  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const galleryItems = React.useMemo<GalleryItem[]>(() => {
    const seenUrls = new Set<string>();
    const items: GalleryItem[] = [];

    for (const upload of localUploads) {
      seenUrls.add(upload.rawUrl);
      items.push(upload);
    }

    for (const media of productMedia) {
      if (!media.url || seenUrls.has(media.url)) continue;
      seenUrls.add(media.url);
      items.push({
        id: `product-${media.id}`,
        rawUrl: media.url,
        displayUrl: resolveMediaUrl(media.url),
        name: extractFilename(media.url, media.name),
        source: "product",
        file: media.file,
      });
    }

    for (const image of libraryImages) {
      if (!image.url || seenUrls.has(image.url)) continue;
      seenUrls.add(image.url);
      items.push({
        id: `library-${image.id}`,
        rawUrl: image.url,
        displayUrl: resolveMediaUrl(image.url),
        name: extractFilename(image.url, image.altText),
        source: "library",
      });
    }

    return items;
  }, [localUploads, productMedia, libraryImages]);

  // Resolve effective selected ID (user selection overrides initialUrl match)
  const selectedId = React.useMemo(() => {
    if (userSelectedId !== null) return userSelectedId;
    if (!initialUrl) return null;
    const matched = galleryItems.find(
      (item) => item.rawUrl === initialUrl || item.displayUrl === initialUrl,
    );
    return matched?.id ?? null;
  }, [userSelectedId, initialUrl, galleryItems]);

  const filteredItems = React.useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = query
      ? galleryItems.filter((item) => item.name.toLowerCase().includes(query))
      : [...galleryItems];

    list.sort((a, b) => {
      // Keep fresh local uploads pinned first when search is empty
      if (!query && a.source === "upload" && b.source !== "upload") return -1;
      if (!query && b.source === "upload" && a.source !== "upload") return 1;
      const cmp = a.name.localeCompare(b.name);
      return sortOrder === "asc" ? cmp : -cmp;
    });

    return list.slice(0, MAX_VISIBLE_IMAGES);
  }, [galleryItems, search, sortOrder]);

  const selectedItem = React.useMemo(
    () => galleryItems.find((item) => item.id === selectedId) ?? null,
    [galleryItems, selectedId],
  );

  function handleIncomingFiles(files: FileList | File[]) {
    setUploadError(null);
    const list = Array.from(files);
    if (list.length === 0) return;

    const validEntries: GalleryItem[] = [];
    for (const file of list) {
      if (!ACCEPTED_TYPES.test(file.type)) {
        setUploadError(
          "Only JPEG, PNG, WebP, GIF, and AVIF images are supported.",
        );
        continue;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        setUploadError("Each image must be 5 MB or smaller.");
        continue;
      }
      const objectUrl = URL.createObjectURL(file);
      localObjectUrlsRef.current.push(objectUrl);
      validEntries.push({
        id: `upload-${file.name}-${Date.now()}-${validEntries.length}`,
        rawUrl: objectUrl,
        displayUrl: objectUrl,
        name: file.name,
        source: "upload",
        file,
      });
    }

    if (validEntries.length > 0) {
      setLocalUploads((prev) => [...validEntries, ...prev]);
      setUserSelectedId(validEntries[0].id);
    }
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (event.dataTransfer.files.length > 0) {
      handleIncomingFiles(event.dataTransfer.files);
    }
  }

  function handleConfirm() {
    if (!selectedItem) return;
    onSelect({
      url: selectedItem.rawUrl,
      file: selectedItem.file,
      name: selectedItem.name,
    });
    onClose();
  }

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="variant-image-picker-title"
        className="flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-neutral-200/90 bg-white font-sans shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 pb-4 pt-5">
          <div>
            <h2
              id="variant-image-picker-title"
              className="text-[16px] font-semibold tracking-[-0.01em] text-neutral-900"
            >
              Select image
            </h2>
            {variantLabel && (
              <p className="mt-0.5 text-[12px] text-neutral-500">
                Choose or upload an image for {variantLabel}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close select image modal"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search & View Toolbar */}
        <div className="flex items-center gap-2.5 px-6 pb-4">
          <div className="relative flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
            />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search files"
              aria-label="Search files"
              className="h-10 w-full rounded-full border border-neutral-200 bg-white pl-10 pr-10 text-[13px] text-neutral-900 outline-none transition-all placeholder:text-neutral-400 focus:border-neutral-400 focus:ring-2 focus:ring-neutral-900/10"
            />
            <button
              type="button"
              onClick={() =>
                setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))
              }
              title={
                sortOrder === "asc" ? "Sorted A–Z (toggle)" : "Sorted Z–A (toggle)"
              }
              aria-label="Toggle sort order"
              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              setViewMode((prev) => (prev === "grid" ? "list" : "grid"))
            }
            aria-label={
              viewMode === "grid" ? "Switch to list view" : "Switch to grid view"
            }
            title={viewMode === "grid" ? "List view" : "Grid view"}
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
          >
            {viewMode === "grid" ? (
              <List className="h-4 w-4" />
            ) : (
              <LayoutGrid className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-5">
          {/* Drag and drop zone */}
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            onChange={(event) => {
              if (event.target.files?.length) {
                handleIncomingFiles(event.target.files);
              }
              event.target.value = "";
            }}
            className="hidden"
          />

          <div
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                setIsDragging(false);
              }
            }}
            onDrop={handleDrop}
            className={`mb-5 flex min-h-36 flex-col items-center justify-center rounded-xl border border-dashed px-4 py-7 text-center transition-colors ${
              isDragging
                ? "border-neutral-900 bg-neutral-50"
                : "border-neutral-300 bg-white hover:border-neutral-400"
            }`}
          >
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="cursor-pointer rounded-full border border-neutral-200/80 bg-neutral-100 px-4 py-1.5 text-[12.5px] font-medium text-neutral-800 transition-colors hover:bg-neutral-200/80"
              >
                Upload image
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Choose image from computer"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-neutral-200/80 bg-neutral-50 text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
              >
                <ImagePlus className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2.5 text-[12.5px] text-neutral-500">
              Drag and drop images
            </p>
            {uploadError && (
              <p
                role="alert"
                className="mt-2 text-[12px] font-medium text-rose-600"
              >
                {uploadError}
              </p>
            )}
          </div>

          {libraryError && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12.5px] text-rose-700"
            >
              {libraryError}
            </div>
          )}

          {/* Gallery */}
          {isLoadingLibrary && filteredItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-[13px] text-neutral-500">
              <Loader2 className="h-5 w-5 animate-spin text-neutral-400" />
              <span>Loading images…</span>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="py-12 text-center text-[13px] text-neutral-500">
              {search.trim()
                ? `No images match "${search.trim()}".`
                : "No images yet. Upload an image above to get started."}
            </div>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7">
              {filteredItems.map((item) => {
                const isSelected = selectedId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setUserSelectedId(item.id)}
                    onDoubleClick={() => {
                      onSelect({
                        url: item.rawUrl,
                        file: item.file,
                        name: item.name,
                      });
                      onClose();
                    }}
                    className="group flex min-w-0 cursor-pointer flex-col text-left focus-visible:outline-none"
                  >
                    <div
                      className={`relative aspect-square w-full overflow-hidden rounded-xl border bg-white p-1 transition-all ${
                        isSelected
                          ? "border-neutral-900 ring-2 ring-neutral-900/15"
                          : "border-neutral-200 group-hover:border-neutral-400"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.displayUrl}
                        alt={item.name}
                        className="h-full w-full rounded-lg object-cover"
                      />
                      {isSelected && (
                        <span
                          aria-hidden="true"
                          className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-neutral-900 text-white shadow-sm"
                        >
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </div>
                    <span
                      title={item.name}
                      className="mt-1.5 block w-full truncate text-center text-[11px] font-medium text-neutral-600"
                    >
                      {item.name}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="divide-y divide-neutral-100 rounded-xl border border-neutral-200 bg-white">
              {filteredItems.map((item) => {
                const isSelected = selectedId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setUserSelectedId(item.id)}
                    onDoubleClick={() => {
                      onSelect({
                        url: item.rawUrl,
                        file: item.file,
                        name: item.name,
                      });
                      onClose();
                    }}
                    className={`flex w-full cursor-pointer items-center gap-3 px-3.5 py-2.5 text-left transition-colors ${
                      isSelected ? "bg-neutral-50" : "hover:bg-neutral-50/70"
                    }`}
                  >
                    <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-neutral-200 bg-white">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.displayUrl}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-neutral-900">
                        {item.name}
                      </p>
                      <p className="text-[11.5px] text-neutral-500">
                        {item.source === "upload"
                          ? "New upload"
                          : item.source === "product"
                            ? "Product media"
                            : "Library"}
                      </p>
                    </div>
                    {isSelected && (
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-white">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-neutral-100 bg-white px-6 py-3.5">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-9 rounded-lg border-neutral-200 px-4 text-[13px] font-medium text-neutral-700 hover:bg-neutral-50"
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!selectedItem}
            onClick={handleConfirm}
            className="h-9 rounded-lg bg-neutral-900 px-5 text-[13px] font-medium text-white hover:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400"
          >
            Done
          </Button>
        </div>
      </section>
    </div>
  );
}
