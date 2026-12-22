import * as React from "react";
import { ArrowUpFromLine, Users2, ChevronDown, Loader2, X, Check } from "lucide-react";
import { resolveMediaUrl } from "@/lib/api-client";
import type { CollectionGeneralCardProps } from "../../_types";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const CHANNEL_OPTIONS = ["Online Store", "Point of Sale"] as const;

export function CollectionGeneralCard({
  title,
  description,
  thumbnail,
  uploadingImage = false,
  imageError = "",
  onTitleChange,
  onDescriptionChange,
  onImageSelect,
  onRemoveImage,
  onChannelsClick,
}: CollectionGeneralCardProps) {
  const [channelsOpen, setChannelsOpen] = React.useState(false);
  const [selectedChannels, setSelectedChannels] = React.useState<string[]>([
    ...CHANNEL_OPTIONS,
  ]);
  const channelsRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!channelsOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (!channelsRef.current?.contains(event.target as Node)) {
        setChannelsOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setChannelsOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [channelsOpen]);

  const toggleChannel = (channel: string) => {
    setSelectedChannels((current) =>
      current.includes(channel)
        ? current.filter((item) => item !== channel)
        : [...current, channel],
    );
  };

  const resolvedThumbnail = resolveMediaUrl(thumbnail);

  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
      <div className="flex gap-4">
        <div className="relative h-27.5 w-27.5 shrink-0">
          <label
            aria-label="Upload collection image"
            className={`flex h-full w-full cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-lg border-2 border-dashed border-neutral-300 text-neutral-400 transition-colors hover:border-neutral-400 ${
              uploadingImage ? "pointer-events-none opacity-70" : ""
            }`}
          >
            {uploadingImage ? (
              <Loader2 className="h-5 w-5 animate-spin text-neutral-500" />
            ) : resolvedThumbnail ? (
              <img
                src={resolvedThumbnail}
                alt={title || "Collection thumbnail"}
                className="h-full w-full object-cover"
              />
            ) : (
              <ArrowUpFromLine className="h-5 w-5" />
            )}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              disabled={uploadingImage}
              onChange={onImageSelect}
            />
          </label>
          {resolvedThumbnail && !uploadingImage && onRemoveImage && (
            <button
              type="button"
              aria-label="Remove collection image"
              onClick={onRemoveImage}
              className="absolute right-1.5 top-1.5 rounded-full bg-white/90 p-1 text-neutral-500 shadow-sm hover:bg-neutral-100 hover:text-neutral-900"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <div className="flex-1">
          <Input
            value={title}
            onChange={onTitleChange}
            placeholder="Add title"
            className="w-full border-none bg-transparent text-[20px] text-[#616161] placeholder:text-[#616161] placeholder:text-[20px] placeholder:font-[600] placeholder:text-[#a3a3a3] focus:outline-none focus-visible:ring-0 font-[600]"
          />
          <Textarea
            value={description}
            onChange={onDescriptionChange}
            placeholder="Add description"
            rows={2}
            className="mt-1 w-full resize-none border-none bg-transparent text-[13px] text-[#616161] placeholder:text-[13px] placeholder:font-normal placeholder:text-[#616161] focus:outline-none focus-visible:ring-0"
          />
          {imageError && (
            <p role="alert" className="mt-1 text-xs text-red-600">
              {imageError}
            </p>
          )}
          <div className="mt-3 flex justify-end">
            <div className="relative" ref={channelsRef}>
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={channelsOpen}
                onClick={() => {
                  setChannelsOpen((open) => !open);
                  onChannelsClick?.();
                }}
                className="flex items-center gap-1.5 rounded-md border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
              >
                <Users2 className="h-3.5 w-3.5" />
                {selectedChannels.length}{" "}
                {selectedChannels.length === 1 ? "channel" : "channels"}
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {channelsOpen && (
                <div
                  role="menu"
                  aria-label="Sales channels"
                  className="absolute right-0 top-9 z-30 w-56 rounded-lg border border-neutral-200 bg-white p-1.5 shadow-md"
                >
                  {CHANNEL_OPTIONS.map((channel) => {
                    const isChecked = selectedChannels.includes(channel);
                    return (
                      <button
                        key={channel}
                        type="button"
                        role="menuitemcheckbox"
                        aria-checked={isChecked}
                        onClick={() => toggleChannel(channel)}
                        className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-neutral-800 hover:bg-neutral-100"
                      >
                        {isChecked ? (
                          <Check className="h-3.5 w-3.5 text-neutral-900" />
                        ) : (
                          <span className="h-3.5 w-3.5" />
                        )}
                        <span>{channel}</span>
                      </button>
                    );
                  })}
                  <p className="mt-1 border-t border-neutral-100 px-2 pt-1.5 text-[11px] text-neutral-500">
                    Channel selection is local only; backend persistence is not yet available.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
