"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { fetchCollections, type ApiCollection, type PaginatedCollectionsResponse } from "./_api/collections.api";
import { useCollectionSelection } from "./_hooks";
import { useTableSettings } from "@/hooks/use-table-settings";
import {
  AdminEmptyState,
  AdminFooterLink,
  EmptyStateIllustration,
  TableColumnSettings,
} from "@/components/common";
import { CollectionHeader } from "./_components/collection-filters/collection-header";
import { CollectionTableFilter } from "./_components/collection-filters/collection-table-filter";
import { CollectionTable } from "./_components/collection-table/collection-table";
import type { Collection } from "./_types";

const COLLECTION_COLUMNS = [
  { key: "title", label: "Title", disableToggle: true },
  { key: "products", label: "Products count" },
  { key: "conditions", label: "Conditions" },
  { key: "status", label: "Status" },
  { key: "updatedAt", label: "Updated at" },
];

const COLLECTION_SORT_OPTIONS = [
  { label: "Title A–Z", value: "title" },
  { label: "Products count", value: "products" },
  { label: "Updated date", value: "updatedAt" },
  { label: "Status", value: "status" },
];

const DEFAULT_VISIBLE_COLUMNS = [
  "title",
  "products",
  "conditions",
  "status",
  "updatedAt",
];

const PAGE_SIZE = 10;

function mapCollection(item: ApiCollection): Collection {
  const status = item.status.toUpperCase();
  return {
    id: item.id,
    title: item.title,
    products: item.totalProductNumber ?? 0,
    conditions: "—",
    swatch: "bg-neutral-100",
    status: status === "ACTIVE" ? "Active" : status === "DRAFT" ? "Draft" : "Archived",
    updatedAt: item.updatedAt ? new Date(item.updatedAt).toLocaleDateString() : "—",
  };
}

export default function CollectionsPage() {
  const [searchValue, setSearchValue] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [response, setResponse] = React.useState<PaginatedCollectionsResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [retry, setRetry] = React.useState(0);
  const activeRequest = React.useRef<AbortController | null>(null);

  const {
    visibleColumns,
    toggleColumn,
    showColumn,
    resetColumns,
    showAllColumns,
    activeSort,
    setActiveSort,
  } = useTableSettings({
    storageKey: "collections_table",
    defaultVisibleColumns: DEFAULT_VISIBLE_COLUMNS,
    defaultSort: { field: "title", order: "asc" },
  });

  React.useEffect(() => {
    activeRequest.current?.abort();
    const timer = window.setTimeout(() => {
      const nextSearch = searchValue.trim();
      if (nextSearch !== debouncedSearch) {
        setPage(1);
        setDebouncedSearch(nextSearch);
      }
    }, searchValue ? 300 : 0);
    return () => window.clearTimeout(timer);
  }, [searchValue, debouncedSearch]);

  React.useEffect(() => {
    const controller = new AbortController();
    activeRequest.current = controller;
    fetchCollections({ page, limit: PAGE_SIZE, search: debouncedSearch, signal: controller.signal })
      .then((result) => {
        if (!controller.signal.aborted) {
          setResponse(result);
          setError("");
        }
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setError(cause instanceof Error ? cause.message : "Unable to load collections.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => {
      controller.abort();
      if (activeRequest.current === controller) activeRequest.current = null;
    };
  }, [page, debouncedSearch, retry]);

  const filteredAndSortedCollections = React.useMemo(() => {
    const list = (response?.data ?? []).map(mapCollection);

    if (activeSort?.field) {
      list.sort((a, b) => {
        if (activeSort.field === "title") {
          return activeSort.order === "asc"
            ? a.title.localeCompare(b.title)
            : b.title.localeCompare(a.title);
        }
        if (activeSort.field === "products") {
          return activeSort.order === "asc"
            ? a.products - b.products
            : b.products - a.products;
        }
        if (activeSort.field === "updatedAt") {
          return activeSort.order === "asc"
            ? (a.updatedAt ?? "").localeCompare(b.updatedAt ?? "")
            : (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "");
        }
        if (activeSort.field === "status") {
          return activeSort.order === "asc"
            ? (a.status ?? "").localeCompare(b.status ?? "")
            : (b.status ?? "").localeCompare(a.status ?? "");
        }
        return 0;
      });
    }

    return list;
  }, [response, activeSort]);

  const { setChecked, ...selection } = useCollectionSelection(filteredAndSortedCollections.length);
  const { checked, allChecked, someChecked, toggleAll, toggleOne } = selection;
  React.useEffect(() => {
    setChecked(Array.from({ length: filteredAndSortedCollections.length }, () => false));
  }, [filteredAndSortedCollections, setChecked]);

  return (
    <div className="w-full px-8 py-6">
      <CollectionHeader isDataAvailable={filteredAndSortedCollections.length > 0} />

      <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm">
        <CollectionTableFilter
          searchValue={searchValue}
          onSearchChange={(value) => {
            if (value.trim() !== debouncedSearch) {
              setLoading(true);
              setError("");
            }
            setSearchValue(value);
          }}
          rightSlot={
            <TableColumnSettings
              columns={COLLECTION_COLUMNS}
              visibleColumns={visibleColumns}
              onToggleColumn={toggleColumn}
              sortOptions={COLLECTION_SORT_OPTIONS}
              activeSort={activeSort}
              onSortChange={setActiveSort}
              onResetColumns={resetColumns}
              onShowAllColumns={() =>
                showAllColumns(COLLECTION_COLUMNS.map((c) => c.key))
              }
              triggerVariant={filteredAndSortedCollections.length === 0 ? "ghost" : "outline"}
              triggerSize={filteredAndSortedCollections.length === 0 ? "icon-sm" : "sm"}
              triggerLabel={filteredAndSortedCollections.length === 0 ? null : "Columns"}
            />
          }
        />

        {loading ? (
          <div className="space-y-3 p-5" aria-label="Loading collections">
            {Array.from({ length: 5 }, (_, index) => (
              <div key={index} className="h-12 animate-pulse rounded bg-neutral-100" />
            ))}
          </div>
        ) : error ? (
          <AdminEmptyState
            title="Couldn’t load collections"
            description={error}
            primaryAction={{ label: "Retry", onClick: () => { setLoading(true); setRetry((value) => value + 1); } }}
          />
        ) : filteredAndSortedCollections.length === 0 ? (
          <AdminEmptyState
            illustration={!searchValue ? <EmptyStateIllustration /> : undefined}
            title={searchValue ? "No collections found" : "Manage your collections"}
            description={
              searchValue
                ? `No collections matching "${searchValue}". Try clearing filters.`
                : "Group your products into categories to help customers find what they are looking for."
            }
            primaryAction={
              !searchValue
                ? {
                    label: "Create collection",
                    href: "/admin/collections/new",
                  }
                : undefined
            }
          />
        ) : (
          <CollectionTable
            collections={filteredAndSortedCollections}
            checked={checked}
            allChecked={allChecked}
            someChecked={someChecked}
            onToggleAll={toggleAll}
            onToggleOne={toggleOne}
            showColumn={showColumn}
          />
        )}

        {!loading && !error && filteredAndSortedCollections.length > 0 && (
          <div className="flex items-center justify-between border-t border-neutral-200 px-4 py-3 text-xs text-neutral-600">
            <span>{response?.meta.total ?? filteredAndSortedCollections.length} collections</span>
            <div className="flex items-center gap-3">
              <span>Page {response?.meta.page ?? page} of {Math.max(response?.meta.totalPages ?? 1, 1)}</span>
              <Button variant="outline" size="sm" disabled={page <= 1 || loading} onClick={() => { setLoading(true); setPage((value) => Math.max(1, value - 1)); }}>Previous</Button>
              <Button variant="outline" size="sm" disabled={page >= (response?.meta.totalPages ?? 1) || loading} onClick={() => { setLoading(true); setPage((value) => value + 1); }}>Next</Button>
            </div>
          </div>
        )}
      </div>

      <AdminFooterLink
        href="#"
        label="Learn more about collections"
      />
    </div>
  );
}
