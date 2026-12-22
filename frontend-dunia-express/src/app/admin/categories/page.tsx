"use client";

import * as React from "react";
import { Loader2, Trash2 } from "lucide-react";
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
  CategoryHeader,
  CategoryTable,
  CategoryFormModal,
} from "./_components";
import {
  createCategory,
  deleteCategory,
  fetchCategoriesPaginated,
  fetchCategoryOptions,
  updateCategory,
} from "./_api/categories.api";
import type { Category, CategoryFormData } from "./_types/category.types";

const CATEGORY_COLUMNS = [
  { key: "title", label: "Category", disableToggle: true },
  { key: "color", label: "Color" },
  { key: "parent", label: "Parent Category" },
  { key: "layer", label: "Layer" },
  { key: "products", label: "Products" },
  { key: "seo", label: "SEO Meta Title" },
  { key: "actions", label: "Actions", disableToggle: true },
];

const CATEGORY_SORT_OPTIONS = [
  { label: "Layer (Low to High)", value: "layer_asc" },
  { label: "Layer (High to Low)", value: "layer_desc" },
  { label: "Title (A–Z)", value: "title_asc" },
  { label: "Title (Z–A)", value: "title_desc" },
  { label: "Products count (High to Low)", value: "productsCount_desc" },
  { label: "Products count (Low to High)", value: "productsCount_asc" },
  { label: "Color (A–Z)", value: "color_asc" },
];

const DEFAULT_VISIBLE_COLUMNS = [
  "title",
  "color",
  "parent",
  "layer",
  "products",
  "seo",
  "actions",
];

const PAGE_LIMIT = 10;

export default function CategoriesPage() {
  const [response, setResponse] = React.useState<{
    key: string;
    categories: Category[];
    allOptions: Category[];
    total: number;
    totalPages: number;
    error: string;
  } | null>(null);
  const [page, setPage] = React.useState(1);
  const [searchValue, setSearchValue] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [notice, setNotice] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [refreshVersion, setRefreshVersion] = React.useState(0);

  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [editingCategory, setEditingCategory] = React.useState<Category | null>(
    null,
  );
  const [saving, setSaving] = React.useState(false);

  const [deletingCategory, setDeletingCategory] =
    React.useState<Category | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const {
    visibleColumns,
    toggleColumn,
    showColumn,
    resetColumns,
    showAllColumns,
    activeSort,
    setActiveSort,
  } = useTableSettings({
    storageKey: "categories_table_v3",
    defaultVisibleColumns: DEFAULT_VISIBLE_COLUMNS,
    defaultSort: { field: "layer_asc", order: "asc" },
  });

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchValue);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchValue]);

  const sortParams = React.useMemo((): {
    sortBy: "id" | "title" | "color" | "layer" | "productsCount";
    sortOrder: "asc" | "desc";
  } => {
    const raw = activeSort?.field ?? "layer_asc";
    if (raw === "layer_desc") return { sortBy: "layer", sortOrder: "desc" };
    if (raw === "title_asc") return { sortBy: "title", sortOrder: "asc" };
    if (raw === "title_desc") return { sortBy: "title", sortOrder: "desc" };
    if (raw === "productsCount_desc")
      return { sortBy: "productsCount", sortOrder: "desc" };
    if (raw === "productsCount_asc")
      return { sortBy: "productsCount", sortOrder: "asc" };
    if (raw === "color_asc") return { sortBy: "color", sortOrder: "asc" };
    return { sortBy: "layer", sortOrder: "asc" };
  }, [activeSort]);

  const requestKey = React.useMemo(
    () => JSON.stringify([page, debouncedSearch, sortParams, refreshVersion]),
    [page, debouncedSearch, sortParams, refreshVersion],
  );
  const isCurrentResponse = response?.key === requestKey;
  const loading = !isCurrentResponse;
  const error = isCurrentResponse ? response.error : "";
  const categories = isCurrentResponse ? response.categories : [];
  const allOptions = response?.allOptions ?? [];
  const total = isCurrentResponse ? response.total : (response?.total ?? 0);
  const totalPages = isCurrentResponse
    ? response.totalPages
    : (response?.totalPages ?? 1);

  React.useEffect(() => {
    const controller = new AbortController();

    Promise.all([
      fetchCategoriesPaginated({
        page,
        limit: PAGE_LIMIT,
        search: debouncedSearch,
        sortBy: sortParams.sortBy,
        sortOrder: sortParams.sortOrder,
        signal: controller.signal,
      }),
      fetchCategoryOptions(undefined, controller.signal),
    ])
      .then(([paginated, options]) => {
        if (controller.signal.aborted) return;
        const labelMap = new Map(options.map((opt) => [opt.id, opt.label]));
        setResponse({
          key: requestKey,
          allOptions: options.map((opt) => ({
            ...opt,
            parentLabel: opt.parentId
              ? labelMap.get(opt.parentId) ?? null
              : null,
          })),
          categories: paginated.items.map((item) => ({
            ...item,
            parentLabel: item.parentId
              ? labelMap.get(item.parentId) ?? null
              : null,
          })),
          total: paginated.meta.total,
          totalPages: Math.max(1, paginated.meta.totalPages),
          error: "",
        });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setResponse((prev) => ({
          key: requestKey,
          categories: [],
          allOptions: prev?.allOptions ?? [],
          total: 0,
          totalPages: 1,
          error:
            err instanceof Error && err.message.trim()
              ? err.message
              : "Categories could not be loaded. Please try again.",
        }));
      });

    return () => controller.abort();
  }, [page, debouncedSearch, sortParams, requestKey]);

  const { checked, allChecked, someChecked, toggleAll, toggleOne } =
    useTableSelection(categories.length);

  const handleOpenAddModal = () => {
    setEditingCategory(null);
    setIsModalOpen(true);
  };

  const handleEditCategory = (category: Category) => {
    setEditingCategory(category);
    setIsModalOpen(true);
  };

  const handleSaveCategory = async (
    formData: CategoryFormData,
    editingId?: string,
  ) => {
    setSaving(true);
    setNotice(null);
    const payload = {
      title: formData.title,
      color: formData.color || null,
      image: formData.image || null,
      parentId: formData.parentId || null,
      metaTitle: formData.metaTitle || null,
      metaDescription: formData.metaDescription || null,
      metaKeywords: formData.metaKeywords || null,
    };

    try {
      if (editingId) {
        await updateCategory(editingId, payload);
        setNotice({ type: "success", text: "Category updated successfully." });
      } else {
        await createCategory(payload);
        setNotice({ type: "success", text: "Category created successfully." });
      }
      setRefreshVersion((v) => v + 1);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingCategory || deleting) return;
    setDeleting(true);
    setNotice(null);
    try {
      await deleteCategory(deletingCategory.id);
      setNotice({ type: "success", text: "Category deleted successfully." });
      setDeletingCategory(null);
      if (categories.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        setRefreshVersion((v) => v + 1);
      }
    } catch (err) {
      setDeletingCategory(null);
      setNotice({
        type: "error",
        text:
          err instanceof Error && err.message.trim()
            ? err.message
            : "Could not delete category. Please try again.",
      });
    } finally {
      setDeleting(false);
    }
  };

  const isCompletelyEmpty =
    !loading && !error && categories.length === 0 && !debouncedSearch;

  const hasDeleteBlockers =
    deletingCategory !== null &&
    (deletingCategory.childrenCount > 0 || deletingCategory.productsCount > 0);

  return (
    <div className="w-full px-8 py-6 text-sm text-neutral-900">
      <CategoryHeader
        onAddCategory={handleOpenAddModal}
        isDataAvailable={total > 0 || !isCompletelyEmpty}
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
        <TableSearchFilter
          searchValue={searchValue}
          onSearchChange={setSearchValue}
          placeholder="Search categories by title..."
          showColumnsButton={false}
          rightSlot={
            <TableColumnSettings
              columns={CATEGORY_COLUMNS}
              visibleColumns={visibleColumns}
              onToggleColumn={toggleColumn}
              sortOptions={CATEGORY_SORT_OPTIONS}
              activeSort={activeSort}
              onSortChange={setActiveSort}
              onResetColumns={resetColumns}
              onShowAllColumns={() =>
                showAllColumns(CATEGORY_COLUMNS.map((c) => c.key))
              }
              triggerVariant={categories.length === 0 ? "ghost" : "outline"}
              triggerSize={categories.length === 0 ? "icon-sm" : "sm"}
              triggerLabel={categories.length === 0 ? null : "Columns"}
            />
          }
        />

        {loading ? (
          <div className="flex flex-col items-center justify-center gap-2 py-16 text-xs text-neutral-500">
            <Loader2 className="h-5 w-5 animate-spin text-neutral-500" />
            <span>Loading categories…</span>
          </div>
        ) : error ? (
          <div role="alert" className="px-6 py-12 text-center">
            <p className="text-sm text-rose-600">{error}</p>
            <button
              type="button"
              onClick={() => setRefreshVersion((v) => v + 1)}
              className="mt-3 rounded-md border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
            >
              Retry
            </button>
          </div>
        ) : categories.length === 0 ? (
          <AdminEmptyState
            illustration={
              !debouncedSearch ? <EmptyStateIllustration /> : undefined
            }
            title={
              debouncedSearch ? "No categories found" : "Manage your categories"
            }
            description={
              debouncedSearch
                ? `No categories matching "${debouncedSearch}". Try clearing your search.`
                : "Organize products into hierarchical categories to help customers navigate your store."
            }
            primaryAction={
              !debouncedSearch
                ? {
                    label: "Add category",
                    onClick: handleOpenAddModal,
                  }
                : undefined
            }
          />
        ) : (
          <>
            <CategoryTable
              categories={categories}
              checked={checked}
              allChecked={allChecked}
              someChecked={someChecked}
              onToggleAll={toggleAll}
              onToggleOne={toggleOne}
              showColumn={showColumn}
              onEdit={handleEditCategory}
              onDelete={(cat) => setDeletingCategory(cat)}
            />
            <div className="flex items-center justify-between border-t border-neutral-200 px-4 py-3 text-xs text-neutral-600">
              <span>
                Showing {(page - 1) * PAGE_LIMIT + 1}–
                {Math.min(page * PAGE_LIMIT, total)} of {total}{" "}
                {total === 1 ? "category" : "categories"}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1 || loading}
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
                  disabled={page >= totalPages || loading}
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
        label="Learn more about managing product categories"
      />

      <CategoryFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveCategory}
        editingCategory={editingCategory}
        existingCategories={allOptions}
        saving={saving}
      />

      {deletingCategory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-neutral-900/40 backdrop-blur-xs"
            onClick={() => {
              if (!deleting) setDeletingCategory(null);
            }}
          />
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-category-title"
            className="relative z-10 w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-xl"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600">
                <Trash2 className="h-4 w-4" />
              </div>
              <div>
                <h3
                  id="delete-category-title"
                  className="text-sm font-semibold text-neutral-900"
                >
                  {hasDeleteBlockers
                    ? "Cannot delete category"
                    : "Delete category?"}
                </h3>
                <p className="mt-1 text-xs text-neutral-600">
                  {deletingCategory.childrenCount > 0
                    ? `"${deletingCategory.label}" has ${deletingCategory.childrenCount} child ${deletingCategory.childrenCount === 1 ? "category" : "categories"}. Reassign or delete child categories first.`
                    : deletingCategory.productsCount > 0
                      ? `"${deletingCategory.label}" is assigned to ${deletingCategory.productsCount} ${deletingCategory.productsCount === 1 ? "product" : "products"}. Unassign products first.`
                      : `Are you sure you want to delete "${deletingCategory.label}"? This action cannot be undone.`}
                </p>
              </div>
            </div>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeletingCategory(null)}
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
    </div>
  );
}
