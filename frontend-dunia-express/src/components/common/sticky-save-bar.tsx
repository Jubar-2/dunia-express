"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface StickySaveBarProps {
  isDirty?: boolean;
  onSave?: () => void;
  onSaveDraft?: () => void;
  onDiscard?: () => void;
  isSaving?: boolean;
  saveLabel?: string;
  saveDraftLabel?: string;
  discardLabel?: string;
  message?: string;
  className?: string;
}

export function StickySaveBar({
  isDirty = true,
  onSave,
  onSaveDraft,
  onDiscard,
  isSaving = false,
  saveLabel = "Save",
  saveDraftLabel = "Save as draft",
  discardLabel = "Discard",
  message = "Unsaved changes",
  className,
}: StickySaveBarProps) {
  if (!isDirty) return null;

  return (
    <div
      className={cn(
        "sticky bottom-4 z-30 mx-auto mt-6 flex max-w-4xl items-center justify-between gap-4 rounded-xl border border-neutral-800 bg-neutral-900 px-5 py-3 text-white shadow-2xl transition-all animate-in fade-in slide-in-from-bottom-2",
        className
      )}
    >
      <span className="text-[13px] font-medium tracking-[-0.005em] text-neutral-100">{message}</span>
      <div className="flex items-center gap-2">
        {onDiscard && (
          <Button
            type="button"
            variant="ghost"
            onClick={onDiscard}
            className="h-8 text-neutral-300 hover:bg-neutral-800 hover:text-white"
          >
            {discardLabel}
          </Button>
        )}
        {onSaveDraft && (
          <Button
            type="button"
            variant="outline"
            onClick={onSaveDraft}
            disabled={isSaving}
            className="h-8 border-neutral-700 bg-transparent text-neutral-200 hover:bg-neutral-800 hover:text-white"
          >
            {saveDraftLabel}
          </Button>
        )}
        <Button
          type="button"
          onClick={onSave}
          disabled={isSaving}
          className="h-8 bg-white text-neutral-900 font-medium hover:bg-neutral-100"
        >
          {isSaving ? "Saving..." : saveLabel}
        </Button>
      </div>
    </div>
  );
}
