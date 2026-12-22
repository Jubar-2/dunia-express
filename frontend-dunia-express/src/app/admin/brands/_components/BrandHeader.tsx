"use client";

import * as React from "react";
import { Award, Plus } from "lucide-react";
import { AdminPageHeader } from "@/components/common/admin-page-header";

export interface BrandHeaderProps {
  onAddBrand?: () => void;
  isDataAvailable?: boolean;
}

export function BrandHeader({
  onAddBrand,
  isDataAvailable = true,
}: BrandHeaderProps) {
  return (
    <AdminPageHeader
      title="Brands"
      icon={Award}
      subtitle="Manage brand identities, logos, website links, status, and featured placement"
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
