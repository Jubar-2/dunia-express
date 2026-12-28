"use client";

import * as React from "react";
import { Award, Plus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminPageHeader } from "@/components/common/admin-page-header";

export interface BrandHeaderProps {
  onAddBrand?: () => void;
  isDataAvailable?: boolean;
  onReload?: () => void;
  canReload?: boolean;
  isReloading?: boolean;
}

export function BrandHeader({
  onAddBrand,
  isDataAvailable = true,
  onReload,
  canReload = false,
  isReloading = false,
}: BrandHeaderProps) {
  return (
    <AdminPageHeader
      title="Brands"
      icon={Award}
      subtitle="Manage brand identities, logos, website links, status, and featured placement"
      actions={
        <Button
          type="button"
          variant="outline"
          onClick={onReload}
          disabled={!canReload || isReloading}
          aria-busy={isReloading}
          className="h-8 border-neutral-300 text-neutral-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            className={`mr-1.5 h-3.5 w-3.5 ${isReloading ? "animate-spin" : ""}`}
          />
          {isReloading ? "Reloading..." : "Reload"}
        </Button>
      }
      primaryAction={
        isDataAvailable
          ? {
              label: "Add brand",
              onClick: onAddBrand,
              icon: Plus,
            }
          : undefined
      }
    />
  );
}
