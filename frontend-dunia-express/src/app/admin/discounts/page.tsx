"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import {
  AdminFooterLink,
  AdminTableContainer,
  StatusBadge,
  TableSearchFilter,
} from "@/components/common";
import {
  DiscountsHeader,
  DiscountsEmptyState,
  DiscountTypeModal,
} from "./_components";
import { useAdminAuth } from "../_components/admin-auth-guard";
import {
  deleteDiscount,
  fetchDiscountsPaginated,
  formatDiscountSummary,
  type ApiDiscountDetail,
  type ApiDiscountMethod,
  type ApiDiscountStatus,
  type ApiDiscountType,
} from "./_api/discounts.api";
import type { DiscountType } from "./_types/discount.types";

const PAGE_LIMIT = 10;

const METHOD_LABELS: Record<ApiDiscountMethod, string> = {
  PRODUCT: "Amount off products",
  ORDER: "Amount off order",
  BUY_X_GET_Y: "Buy X get Y",
  FREE_SHIPPING: "Free shipping",
};

const TYPE_TO_METHOD_MAP: Record<DiscountType, ApiDiscountMethod> = {
  "amount-off-products": "PRODUCT",
  "amount-off-order": "ORDER",
  "buy-x-get-y": "BUY_X_GET_Y",
  "free-shipping": "FREE_SHIPPING",
};

function statusBadgeVariant(status: ApiDiscountStatus) {
  if (status === "ACTIVE") return "active" as const;
  if (status === "SCHEDULED") return "warning" as const;
  if (status === "EXPIRED") return "neutral" as const;
  return "archived" as const;
}

export default function DiscountsPage() {
  const router = useRouter();
  const { authorized } = useAdminAuth();
  const [response, setResponse] = React.useState<{
    key: string;
    items: ApiDiscountDetail[];
    total: number;
    totalPages: number;
    error: string;
  } | null>(null);
  const [page, setPage] = React.useState(1);
  const [searchValue, setSearchValue] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"" | ApiDiscountStatus>("");
  const [typeFilter, setTypeFilter] = React.useState<"" | ApiDiscountType>("");
  const [methodFilter, setMethodFilter] = React.useState<"" | ApiDiscountMethod>("");
  const [refreshVersion, setRefreshVersion] = React.useState(0);
  const [notice, setNotice] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [deletingDiscount, setDeletingDiscount] =
    React.useState<ApiDiscountDetail | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  React.useEffect(() => {
    if (searchValue === debouncedSearch) return;
    const timer = setTimeout(() => {
      setDebouncedSearch(searchValue);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchValue, debouncedSearch]);

  const requestKey = React.useMemo(
    () =>
      JSON.stringify([
        page,
        debouncedSearch,
        statusFilter,
        typeFilter,
        methodFilter,
        refreshVersion,
      ]),
    [page, debouncedSearch, statusFilter, typeFilter, methodFilter, refreshVersion],
  );
  const isCurrent = response?.key === requestKey;
  const loading = !authorized || !isCurrent;
  const error = isCurrent ? response.error : "";
  const discounts = isCurrent ? response.items : [];
  const total = isCurrent ? response.total : (response?.total ?? 0);
  const totalPages = isCurrent ? response.totalPages : (response?.totalPages ?? 1);

  React.useEffect(() => {
    if (!authorized) return;
    const controller = new AbortController();

    fetchDiscountsPaginated({
      page,
      limit: PAGE_LIMIT,
      search: debouncedSearch,
      status: statusFilter || undefined,
      type: typeFilter || undefined,
      method: methodFilter || undefined,
      signal: controller.signal,
    })
      .then((res) => {
        if (controller.signal.aborted) return;
        setResponse({
          key: requestKey,
          items: res.items,
          total: res.meta.total,
          totalPages: Math.max(1, res.meta.totalPages),
          error: "",
        });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setResponse({
          key: requestKey,
          items: [],
          total: 0,
          totalPages: 1,
          error:
            err instanceof Error && err.message.trim()
              ? err.message
              : "Discounts could not be loaded. Please try again.",
        });
      });

    return () => controller.abort();
  }, [authorized, page, debouncedSearch, statusFilter, typeFilter, methodFilter, requestKey]);

  const handleSelectDiscountType = React.useCallback(
    (type: DiscountType) => {
      setIsModalOpen(false);
      router.push(`/admin/discounts/new?method=${TYPE_TO_METHOD_MAP[type]}`);
    },
    [router],
  );

  const handleConfirmDelete = async () => {
    if (!deletingDiscount || deleting) return;
    const deletedId = deletingDiscount.id;
    setDeleting(true);
    setNotice(null);
    try {
      await deleteDiscount(deletedId);
      setNotice({ type: "success", text: "Discount deleted successfully." });
      setDeletingDiscount(null);
      setResponse((prev) => {
        if (!prev) return prev;
        const nextItems = prev.items.filter((item) => item.id !== deletedId);
        const nextTotal = Math.max(0, prev.total - 1);
        return {
          ...prev,
          items: nextItems,
          total: nextTotal,
          totalPages: Math.max(1, Math.ceil(nextTotal / PAGE_LIMIT)),
        };
      });
      if (discounts.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        setRefreshVersion((v) => v + 1);
      }
      router.refresh();
    } catch (err) {
      setDeletingDiscount(null);
      setNotice({
        type: "error",
        text:
          err instanceof Error && err.message.trim()
            ? err.message
            : "Could not delete discount. Please try again.",
      });
    } finally {
      setDeleting(false);
    }
  };

  const hasFilters = Boolean(
    debouncedSearch || statusFilter || typeFilter || methodFilter,
  );

  return (
    <div className="w-full px-8 py-6 text-sm text-neutral-900">
      <DiscountsHeader onCreateDiscount={() => setIsModalOpen(true)} />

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
            {(["", "ACTIVE", "SCHEDULED", "EXPIRED", "DISABLED"] as const).map(
              (st) => {
                const label = st
                  ? st.charAt(0) + st.slice(1).toLowerCase()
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
              },
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              aria-label="Filter by type"
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value as "" | ApiDiscountType);
                setPage(1);
              }}
              className="h-8 rounded-md border border-neutral-300 bg-white px-2 text-xs text-neutral-800"
            >
              <option value="">All types</option>
              <option value="CODE">Code</option>
              <option value="AUTOMATIC">Automatic</option>
            </select>
            <select
              aria-label="Filter by method"
              value={methodFilter}
              onChange={(e) => {
                setMethodFilter(e.target.value as "" | ApiDiscountMethod);
                setPage(1);
              }}
              className="h-8 rounded-md border border-neutral-300 bg-white px-2 text-xs text-neutral-800"
            >
              <option value="">All methods</option>
              <option value="PRODUCT">Product</option>
              <option value="ORDER">Order</option>
              <option value="BUY_X_GET_Y">Buy X Get Y</option>
              <option value="FREE_SHIPPING">Free shipping</option>
            </select>
          </div>
        </div>

        <TableSearchFilter
          searchValue={searchValue}
          onSearchChange={setSearchValue}
          placeholder="Search discounts by title or code..."
          showColumnsButton={false}
        />

        {loading ? (
          <div className="flex flex-col items-center justify-center gap-2 py-16 text-xs text-neutral-500">
            <Loader2 className="h-5 w-5 animate-spin text-neutral-500" />
            <span>Loading discounts…</span>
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
        ) : discounts.length === 0 ? (
          hasFilters ? (
            <div className="px-6 py-12 text-center text-xs text-neutral-500">
              No discounts match your search or filters.
            </div>
          ) : (
            <DiscountsEmptyState onCreateDiscount={() => setIsModalOpen(true)} />
          )
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[12px]">
                <thead>
                  <tr className="border-b border-neutral-200 bg-neutral-50/70 text-[12px] font-medium text-neutral-500">
                    <th className="py-2.5 px-4">Title / Code</th>
                    <th className="py-2.5 px-3">Method</th>
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3">Summary</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Used</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {discounts.map((discount) => (
                    <tr
                      key={discount.id}
                      className="transition-colors hover:bg-neutral-50/70"
                    >
                      <td className="py-3 px-4">
                        <Link
                          href={`/admin/discounts/${discount.id}/edit`}
                          className="font-medium text-neutral-900 hover:underline"
                        >
                          {discount.title}
                        </Link>
                        {discount.codes.length > 0 && (
                          <p className="mt-0.5 font-mono text-[11px] text-neutral-500">
                            {discount.codes.map((c) => c.code).join(", ")}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-3 text-neutral-700">
                        {METHOD_LABELS[discount.method]}
                      </td>
                      <td className="py-3 px-3 text-neutral-600">
                        {discount.type === "CODE" ? "Code" : "Automatic"}
                      </td>
                      <td className="py-3 px-3 text-neutral-700">
                        {formatDiscountSummary(discount)}
                      </td>
                      <td className="py-3 px-3">
                        <StatusBadge
                          variant={statusBadgeVariant(discount.status)}
                          status={
                            discount.status.charAt(0) +
                            discount.status.slice(1).toLowerCase()
                          }
                          size="sm"
                        />
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-neutral-700">
                        {discount.usedCount}
                        {discount.usageLimitTotal != null
                          ? ` / ${discount.usageLimitTotal}`
                          : ""}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/admin/discounts/${discount.id}/edit`}
                            className="rounded-md border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                          >
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeletingDiscount(discount)}
                            className="rounded-md border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between border-t border-neutral-200 px-4 py-3 text-xs text-neutral-600">
              <span>
                Showing {(page - 1) * PAGE_LIMIT + 1}–
                {Math.min(page * PAGE_LIMIT, total)} of {total}{" "}
                {total === 1 ? "discount" : "discounts"}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((p) => p - 1)}
                  className="rounded-md border border-neutral-300 px-2.5 py-1 hover:bg-neutral-50 disabled:opacity-40"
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
                  className="rounded-md border border-neutral-300 px-2.5 py-1 hover:bg-neutral-50 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </AdminTableContainer>

      <AdminFooterLink href="#" label="Learn more about discounts" />

      <DiscountTypeModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSelectType={handleSelectDiscountType}
      />

      {deletingDiscount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-neutral-900/40 backdrop-blur-xs"
            onClick={() => {
              if (!deleting) setDeletingDiscount(null);
            }}
          />
          <div
            role="alertdialog"
            aria-modal="true"
            className="relative z-10 w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-xl"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600">
                <Trash2 className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-neutral-900">
                  Delete discount?
                </h3>
                <p className="mt-1 text-xs text-neutral-600">
                  Are you sure you want to delete{" "}
                  <strong>{deletingDiscount.title}</strong>? All associated codes,
                  rules, targets, and eligibility records will be removed.
                </p>
              </div>
            </div>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeletingDiscount(null)}
                className="rounded-md border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-1.5 rounded-md bg-rose-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
