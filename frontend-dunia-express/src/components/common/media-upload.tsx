"use client";

import * as React from "react";
import { Plus, UploadCloud, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface MediaItem {
  id: string;
  url: string;
  name?: string;
  size?: string;
  file?: File;
}

export interface MediaUploadProps {
  items?: MediaItem[];
  onUpload?: (files: FileList) => void;
  onSelectExisting?: () => void;
  onRemoveItem?: (id: string) => void;
  accept?: string;
  hint?: string;
  className?: string;
}

function isVideo(item: MediaItem): boolean {
  return Boolean(
    item.file?.type.startsWith("video/") ||
      /\.(mp4|mov|webm|ogg)(\?.*)?$/i.test(item.url),
  );
}

export function MediaUpload({
  items = [],
  onUpload,
  onSelectExisting,
  onRemoveItem,
  accept = "image/*,video/*",
  className,
}: MediaUploadProps) {
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = React.useState(false);

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (event.dataTransfer.files.length > 0) onUpload?.(event.dataTransfer.files);
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    if (event.target.files?.length) onUpload?.(event.target.files);
    event.target.value = "";
  }

  return (
    <div className={cn("space-y-3", className)}>
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={accept}
        onChange={handleFileChange}
        className="hidden"
        aria-label="Upload product media"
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
        className={cn(
          items.length === 0
            ? "flex min-h-40 w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-6 text-center transition-colors"
            : "flex max-w-full items-start gap-2 overflow-x-auto pb-1",
          items.length === 0 && (isDragging ? "border-neutral-900 bg-neutral-50" : "border-neutral-300 bg-white hover:border-neutral-400"),
          items.length > 0 && isDragging && "rounded-lg bg-neutral-50",
        )}
      >
        {items.length === 0 ? (
          <>
            <div className="mb-1 flex h-10 w-10 items-center justify-center rounded-full bg-neutral-100 text-neutral-600">
              <UploadCloud className="h-5 w-5" />
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                className="h-8 border-neutral-300 text-neutral-700 font-medium"
              >
                Upload new
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={onSelectExisting}
                disabled={!onSelectExisting}
                className="h-8 text-neutral-700 hover:bg-neutral-100"
              >
                Select existing
              </Button>
            </div>
            <p className="mt-1 text-xs text-neutral-400">Accepts images </p>
          </>
        ) : (
          <>
            {items.map((item, index) => (
              <div
                key={item.id}
                className={cn(
                  "group relative shrink-0 overflow-hidden rounded-lg border border-neutral-300 bg-neutral-50",
                  index === 0 ? "h-56 w-56 sm:h-60 sm:w-60" : "h-24 w-24 sm:h-28 sm:w-28",
                  isDragging && "border-neutral-500",
                )}
              >
                {isVideo(item) ? (
                  <video
                    src={item.url}
                    muted
                    playsInline
                    className="h-full w-full object-cover"
                    aria-label={item.name || "Product video"}
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.url}
                    alt={item.name || `Product media ${index + 1}`}
                    className="h-full w-full object-contain"
                  />
                )}
                {onRemoveItem && (
                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.id)}
                    className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-neutral-900/75 text-white opacity-0 shadow-sm transition-opacity hover:bg-neutral-900 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white group-hover:opacity-100"
                    aria-label={`Remove ${item.name || `media ${index + 1}`}`}
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(event) => {
                event.preventDefault();
                setIsDragging(true);
              }}
              className={cn(
                "flex h-24 w-24 shrink-0 items-center justify-center rounded-lg border border-dashed border-neutral-300 bg-neutral-50 text-neutral-700 transition-colors hover:border-neutral-400 hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 sm:h-28 sm:w-28",
                isDragging && "border-neutral-700 bg-neutral-100",
              )}
              aria-label="Add product media"
              title="Add media"
            >
              <Plus className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {items.length > 0 && onSelectExisting && (
        <button
          type="button"
          onClick={onSelectExisting}
          className="text-xs font-medium text-neutral-600 underline-offset-2 hover:text-neutral-900 hover:underline"
        >
          Select existing
        </button>
      )}
    </div>
  );
}
