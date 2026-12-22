"use client";

import * as React from "react";
import { FolderTree, Plus } from "lucide-react";
import { AdminPageHeader } from "@/components/common/admin-page-header";

export interface CategoryHeaderProps {
  onAddCategory?: () => void;
  isDataAvailable?: boolean;
}

export function CategoryHeader({
  onAddCategory,
  isDataAvailable = true,
}: CategoryHeaderProps) {
  return (
    <AdminPageHeader
      title="Categories"
      icon={FolderTree}
      subtitle="Organize products into hierarchical categories"
      primaryAction={
        isDataAvailable
          ? {
              label: "Add category",
              onClick: onAddCategory,
              icon: Plus,
            }
          : undefined
      }
    />
  );
}
