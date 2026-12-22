"use client";

import * as React from "react";
import Link from "next/link";
import { MoreHorizontal, Pencil, Eye, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import type { Brand } from "../_types/brand.types";

export interface BrandRowActionsProps {
  brand: Brand;
  onEdit: (brand: Brand) => void;
  onDelete: (brand: Brand) => void;
}

export function BrandRowActions({
  brand,
  onEdit,
  onDelete,
}: BrandRowActionsProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="flex h-7 w-7 items-center justify-center rounded-md text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
        title="More actions"
      >
        <MoreHorizontal className="h-4 w-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44 text-[12px]">
        <DropdownMenuItem
          onClick={() => onEdit(brand)}
          className="flex cursor-pointer items-center gap-2 px-2.5 py-1.5 text-[12px]"
        >
          <Pencil className="h-3.5 w-3.5 text-neutral-500" />
          <span>Edit brand</span>
        </DropdownMenuItem>

        <DropdownMenuItem className="p-0">
          <Link
            href="/admin/products"
            className="flex w-full cursor-pointer items-center gap-2 px-2.5 py-1.5 text-[12px]"
          >
            <Eye className="h-3.5 w-3.5 text-neutral-500" />
            <span>View products ({brand.productsCount})</span>
          </Link>
        </DropdownMenuItem>

        <DropdownMenuSeparator className="my-1" />

        <DropdownMenuItem
          onClick={() => onDelete(brand)}
          className="flex cursor-pointer items-center gap-2 px-2.5 py-1.5 text-[12px] text-rose-600 focus:text-rose-600"
        >
          <Trash2 className="h-3.5 w-3.5 text-rose-600" />
          <span>Delete brand</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
