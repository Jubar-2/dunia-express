"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Loader2, Trash2, X } from "lucide-react";
import {
  AdminEmptyState,
  AdminFooterLink,
  AdminTableContainer,
  EmptyStateIllustration,
  TableColumnSettings,
  TableSearchFilter,
} from "@/components/common";
import { useTableSelection } from "@/hooks/use-table-selection";
import { useTableSettings } from "@/hooks/use-table-settings";
import {
  BrandHeader,
  BrandTable,
  BrandFormModal,
} from "./_components";
import {
  createBrand,
  deleteBrand,
  updateBrand,
  type CreateBrandPayload,
  type UpdateBrandPayload,
} from "./_api/brands.api";
import {
  adminBrandsQueryKeys,
  adminBrandsQueryOptions,
} from "./_api/brands.queries";
import type {
  Brand,
  BrandFeatured,
  BrandFormData,
  BrandStatus,
} from "./_types/brand.types";

const BRAND_COLUMNS = [
  { key: "brand", label: "Brand", disableToggle: true },
  { key: "website", label: "Website" },
  { key: "products", label: "Products" },
  { key: "featured", label: "Featured" },
  { key: "status", label: "Status" },
  { key: "createdAt", label: "Created At" },
  { key: "updatedAt", label: "Updated At" },
  { key: "actions", label: "Actions", disableToggle: true },
];

const BRAND_SORT_OPTIONS = [
  { label: "Name (A–Z)", value: "name_asc" },
  { label: "Name (Z–A)", value: "name_desc" },
  { label: "Products count (High to Low)", value: "productsCount_desc" },
  { label: "Products count (Low to High)", value: "productsCount_asc" },
  { label: "Created At (Newest first)", value: "createdAt_desc" },
  { label: "Created At (Oldest first)", value: "createdAt_asc" },
  { label: "Updated At (Newest first)", value: "updatedAt_desc" },
];

const DEFAULT_VISIBLE_COLUMNS = [
  "brand",
  "website",
  "products",
  "featured",
  "status",
  "createdAt",
  "updatedAt",
  "actions",
];

const PAGE_LIMIT = 10;
const TOAST_DURATION_MS = 4000;

export default function BrandsPage() {
  const queryClient = useQueryClient();

  const [page, setPage] = React.useState(1);
  const [searchValue, setSearchValue] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"" | BrandStatus>("");
  const [featuredFilter, setFeaturedFilter] = React.useState<"" | BrandFeatured>("");
  const [notice, setNotice] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [toastMessage, setToastMessage] = React.useState<string | null>(null);
  const [isReloading, setIsReloading] = React.useState(false);

  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [editingBrand, setEditingBrand] = React.useState<Brand | null>(null);
  const [deletingBrand, setDeletingBrand] = React.useState<Brand | null>(null);

  const toastTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevSearchRef = React.useRef("");

  const showToast = React.useCallback((message: string) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToastMessage(message);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, TOAST_DURATION_MS);
  }, []);

  React.useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const {
    visibleColumns,
    toggleColumn,
    showColumn,
    resetColumns,
    showAllColumns,
    activeSort,
    setActiveSort,
  } = useTableSettings({
    storageKey: "brands_table_v2",
    defaultVisibleColumns: DEFAULT_VISIBLE_COLUMNS,
    defaultSort: { field: "name_asc", order: "asc" },
  });

  React.useEffect(() => {
    const timer = setTimeout(() => {
      if (prevSearchRef.current !== searchValue) {
        prevSearchRef.current = searchValue;
        setDebouncedSearch(searchValue);
        setPage(1);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchValue]);

  const sortParams = React.useMemo((): {
    sortBy: "name" | "status" | "featured" | "createdAt" | "updatedAt" | "productsCount";
    sortOrder: "asc" | "desc";
  } => {
    const raw = activeSort?.field ?? "name_asc";
    if (raw === "name_desc") return { sortBy: "name", sortOrder: "desc" };
    if (raw === "productsCount_desc")
      return { sortBy: "productsCount", sortOrder: "desc" };
    if (raw === "productsCount_asc")
      return { sortBy: "productsCount", sortOrder: "asc" };
    if (raw === "createdAt_desc")
      return { sortBy: "createdAt", sortOrder: "desc" };
    if (raw === "createdAt_asc")
      return { sortBy: "createdAt", sortOrder: "asc" };
    if (raw === "updatedAt_desc")
      return { sortBy: "updatedAt", sortOrder: "desc" };
    return { sortBy: "name", sortOrder: "asc" };
  }, [activeSort]);

  const queryParams = React.useMemo(
    () => ({
      page,
      limit: PAGE_LIMIT,
      search: debouncedSearch.trim() || undefined,
      status: statusFilter || undefined,
      featured: featuredFilter || undefined,
      sortBy: sortParams.sortBy,
      sortOrder: sortParams.sortOrder,
    }),
    [page, debouncedSearch, statusFilter, featuredFilter, sortParams],
  );

  const brandsQuery = useQuery(adminBrandsQueryOptions(queryParams));

  const hasCachedData = brandsQuery.data !== undefined;
  const loading = brandsQuery.isPending && !hasCachedData;
  const error =
    !hasCachedData && brandsQuery.isError
      ? brandsQuery.error instanceof Error && brandsQuery.error.message.trim()
        ? brandsQuery.error.message
        : "Brands could not be loaded. Please try again."
      : "";
  const brands = brandsQuery.data?.items ?? [];
  const total = brandsQuery.data?.meta.total ?? 0;
  const totalPages = Math.max(1, brandsQuery.data?.meta.totalPages ?? 1);
  const isFetchingOrReloading = isReloading || brandsQuery.isFetching;

  const invalidateBrands = React.useCallback(async () => {
    await queryClient.invalidateQueries({
      queryKey: adminBrandsQueryKeys.all,
      refetchType: "active",
    });
  }, [queryClient]);

  const createBrandMutation = useMutation({
    mutationFn: (payload: CreateBrandPayload) => createBrand(payload),
    onSuccess: async () => {
      await invalidateBrands();
      setNotice({ type: "success", text: "Brand created successfully." });
    },
  });

  const updateBrandMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateBrandPayload }) =>
      updateBrand(id, payload),
    onSuccess: async () => {
      await invalidateBrands();
      setNotice({ type: "success", text: "Brand updated successfully." });
    },
  });

  const deleteBrandMutation = useMutation({
    mutationFn: (id: string) => deleteBrand(id),
    onSuccess: async () => {
      setNotice({ type: "success", text: "Brand deleted successfully." });
      setDeletingBrand(null);
      if (brands.length === 1 && page > 1) {
        setPage((p) => p - 1);
      }
      await invalidateBrands();
    },
    onError: (err) => {
      setDeletingBrand(null);
      setNotice({
        type: "error",
        text:
          err instanceof Error && err.message.trim()
            ? err.message
            : "Could not delete brand. Please try again.",
      });
    },
  });

  const saving = createBrandMutation.isPending || updateBrandMutation.isPending;
  const deleting = deleteBrandMutation.isPending;

  const { checked, allChecked, someChecked, toggleAll, toggleOne } =
    useTableSelection(brands.length);

  const handleOpenAddModal = () => {
    setEditingBrand(null);
    setIsModalOpen(true);
  };

  const handleEditBrand = (brand: Brand) => {
    setEditingBrand(brand);
    setIsModalOpen(true);
  };

  const handleReload = React.useCallback(async () => {
    if (!hasCachedData || isReloading || brandsQuery.isFetching) return;
    setIsReloading(true);
    setNotice(null);
    try {
      const result = await brandsQuery.refetch({ cancelRefetch: false });
      if (result.status === "success" && !result.isError) {
        showToast("All data is loaded");
      } else {
        const message =
          result.error instanceof Error && result.error.message.trim()
            ? result.error.message
            : "Brands could not be reloaded. Please try again.";
        setNotice({ type: "error", text: message });
      }
    } finally {
      setIsReloading(false);
    }
  }, [hasCachedData, isReloading, brandsQuery, showToast]);

  const handleSaveBrand = async (
    formData: BrandFormData,
    editingId?: string,
  ) => {
    setNotice(null);
    const payload = {
      name: formData.name,
      logo: formData.logo || null,
      siteUrl: formData.siteUrl || null,
      status: formData.status,
      featured: formData.featured,
    };

    if (editingId) {
      await updateBrandMutation.mutateAsync({ id: editingId, payload });
    } else {
      await createBrandMutation.mutateAsync(payload);
    }
  };

  const handleConfirmDelete = () => {
    if (!deletingBrand || deleting) return;
    setNotice(null);
    deleteBrandMutation.mutate(deletingBrand.id);
  };

  const hasFilters = Boolean(debouncedSearch.trim() || statusFilter || featuredFilter);
  const isCompletelyEmpty =
    !loading && !error && hasCachedData && brands.length === 0 && !hasFilters;
  const hasDeleteBlockers =
    deletingBrand !== null && deletingBrand.productsCount > 0;

  return (
    <div className="w-full px-8 py-6 text-sm text-neutral-900">
      <BrandHeader
        onAddBrand={handleOpenAddModal}
        isDataAvailable={total > 0 || !isCompletelyEmpty}
        onReload={() => {
          void handleReload();
        }}
        canReload={hasCachedData}
        isReloading={isFetchingOrReloading && hasCachedData}
      />

      {notice && (
        <div
          role={notice.type === "error" ? "alert" : "status"}
          className={`mb-4 flex items-center justify-between rounded-lg border px-4 py-2.5 text-xs ${
            notice.type === "error"
              ? "border-rose-200 bg-rose-50 text-rose-800"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="ml-4 font-medium underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <AdminTableContainer>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(["", "active", "inactive"] as const).map((st) => {
              const label = st
                ? st.charAt(0).toUpperCase() + st.slice(1)
                : "All statuses";
              const isActive = statusFilter === st;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    setStatusFilter(st);
                    setPage(1);
                  }}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    isActive
                      ? "bg-neutral-900 text-white"
                      : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="brand-featured-filter"
              className="text-xs text-neutral-500"
            >
              Featured:
            </label>
            <select
              id="brand-featured-filter"
              value={featuredFilter}
              onChange={(e) => {
                setFeaturedFilter(e.target.value as "" | BrandFeatured);
                setPage(1);
              }}
              className="h-8 rounded-md border border-neutral-300 bg-white px-2 text-xs text-neutral-800 outline-none focus:border-neutral-900"
            >
              <option value="">All</option>
              <option value="featured">Featured</option>
              <option value="standard">Standard</option>
            </select>
          </div>
        </div>

        <TableSearchFilter
          searchValue={searchValue}
          onSearchChange={setSearchValue}
          placeholder="Search brands by name..."
          showColumnsButton={false}
          rightSlot={
            <TableColumnSettings
              columns={BRAND_COLUMNS}
              visibleColumns={visibleColumns}
              onToggleColumn={toggleColumn}
              sortOptions={BRAND_SORT_OPTIONS}
              activeSort={activeSort}
              onSortChange={setActiveSort}
              onResetColumns={resetColumns}
              onShowAllColumns={() =>
                showAllColumns(BRAND_COLUMNS.map((c) => c.key))
              }
              triggerVariant={brands.length === 0 ? "ghost" : "outline"}
              triggerSize={brands.length === 0 ? "icon-sm" : "sm"}
              triggerLabel={brands.length === 0 ? null : "Columns"}
            />
          }
        />

        {loading ? (
          <div className="flex flex-col items-center justify-center gap-2 py-16 text-xs text-neutral-500">
            <Loader2 className="h-5 w-5 animate-spin text-neutral-500" />
            <span>Loading brands…</span>
          </div>
        ) : error ? (
          <div role="alert" className="px-6 py-12 text-center">
            <p className="text-sm text-rose-600">{error}</p>
            <button
              type="button"
              onClick={() => {
                void brandsQuery.refetch();
              }}
              className="mt-3 rounded-md border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
            >
              Retry
            </button>
          </div>
        ) : brands.length === 0 ? (
          <AdminEmptyState
            illustration={!hasFilters ? <EmptyStateIllustration /> : undefined}
            title={hasFilters ? "No brands found" : "Manage your brands"}
            description={
              hasFilters
                ? "No brands match the current search or filters. Try clearing filters."
                : "Add brand profiles to organize products and highlight featured partners."
            }
            primaryAction={
              !hasFilters
                ? {
                    label: "Add brand",
                    onClick: handleOpenAddModal,
                  }
                : undefined
            }
          />
        ) : (
          <>
            <BrandTable
              brands={brands}
              checked={checked}
              allChecked={allChecked}
              someChecked={someChecked}
              onToggleAll={toggleAll}
              onToggleOne={toggleOne}
              showColumn={showColumn}
              onEdit={handleEditBrand}
              onDelete={(b) => setDeletingBrand(b)}
            />
            <div className="flex items-center justify-between border-t border-neutral-200 px-4 py-3 text-xs text-neutral-600">
              <span>
                Showing {(page - 1) * PAGE_LIMIT + 1}–
                {Math.min(page * PAGE_LIMIT, total)} of {total}{" "}
                {total === 1 ? "brand" : "brands"}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1 || isFetchingOrReloading}
                  onClick={() => setPage((p) => p - 1)}
                  className="rounded-md border border-neutral-300 px-2.5 py-1 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>
                <span>
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages || isFetchingOrReloading}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-md border border-neutral-300 px-2.5 py-1 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </AdminTableContainer>

      <AdminFooterLink
        href="#"
        label="Learn more about managing partner brands"
      />

      <BrandFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveBrand}
        editingBrand={editingBrand}
        saving={saving}
      />

      {deletingBrand && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-neutral-900/40 backdrop-blur-xs"
            onClick={() => {
              if (!deleting) setDeletingBrand(null);
            }}
          />
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-brand-title"
            className="relative z-10 w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-xl"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600">
                <Trash2 className="h-4 w-4" />
              </div>
              <div>
                <h3
                  id="delete-brand-title"
                  className="text-sm font-semibold text-neutral-900"
                >
                  {hasDeleteBlockers ? "Cannot delete brand" : "Delete brand?"}
                </h3>
                <p className="mt-1 text-xs text-neutral-600">
                  {hasDeleteBlockers
                    ? `"${deletingBrand.name}" is assigned to ${deletingBrand.productsCount} ${deletingBrand.productsCount === 1 ? "product" : "products"}. Unassign products first.`
                    : `Are you sure you want to delete "${deletingBrand.name}"? This action cannot be undone.`}
                </p>
              </div>
            </div>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeletingBrand(null)}
                className="rounded-md border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
              >
                {hasDeleteBlockers ? "Close" : "Cancel"}
              </button>
              {!hasDeleteBlockers && (
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleConfirmDelete}
                  className="inline-flex items-center gap-1.5 rounded-md bg-rose-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-50"
                >
                  {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Delete
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg border border-neutral-800 bg-neutral-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{toastMessage}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => {
              if (toastTimerRef.current) {
                clearTimeout(toastTimerRef.current);
                toastTimerRef.current = null;
              }
              setToastMessage(null);
            }}
            className="ml-1 rounded p-0.5 text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
