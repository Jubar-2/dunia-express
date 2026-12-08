"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Package } from "lucide-react";
import { AdminCard } from "@/components/common/admin-card";
import { StatusBadge } from "@/components/common/status-badge";
import { resolveMediaUrl } from "@/lib/api-client";
import {
  fetchProductByIdOrSlug,
  type ApiProductDetail,
} from "../_api/products.api";

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const productId = params?.id;

  const [product, setProduct] = React.useState<ApiProductDetail | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!productId) return;
    let mounted = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchProductByIdOrSlug(productId);
        if (mounted) setProduct(data);
      } catch (err) {
        if (mounted) {
          setError(
            err instanceof Error ? err.message : "Failed to load product"
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    void load();
    return () => {
      mounted = false;
    };
  }, [productId]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-8 py-8 text-sm text-neutral-500">
        Loading product details...
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-5xl px-8 py-8 text-sm">
        <Link
          href="/admin/products"
          className="mb-4 inline-flex items-center gap-1.5 text-neutral-600 hover:text-neutral-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to products
        </Link>
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-rose-800">
          {error || "Product not found."}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-8 py-6 text-sm text-neutral-900">
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/products"
            className="rounded-md border border-neutral-200 p-1.5 text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900"
            aria-label="Back to products"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="flex items-center gap-2">
            <Package className="h-5 w-5 text-neutral-600" />
            <h1 className="text-xl font-semibold text-neutral-900">
              {product.title}
            </h1>
          </div>
          <StatusBadge
            variant={product.status === "ACTIVE" ? "active" : "draft"}
            size="sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-4">
        <div className="flex flex-col gap-4">
          <AdminCard title="Product Overview">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <dt className="text-neutral-500">ID</dt>
                <dd className="mt-1 font-mono text-neutral-800">
                  {product.id}
                </dd>
              </div>
              <div>
                <dt className="text-neutral-500">Slug</dt>
                <dd className="mt-1 font-mono text-neutral-800">
                  {product.slug}
                </dd>
              </div>
              <div>
                <dt className="text-neutral-500">Regular Price</dt>
                <dd className="mt-1 font-semibold text-neutral-900">
                  ৳{product.regularPrice}
                </dd>
              </div>
              <div>
                <dt className="text-neutral-500">Offer Price</dt>
                <dd className="mt-1 font-semibold text-neutral-900">
                  {product.offerPrice ? `৳${product.offerPrice}` : "—"}
                </dd>
              </div>
            </dl>
            {product.description && (
              <div className="mt-4 border-t border-neutral-100 pt-3">
                <div className="mb-1 text-xs text-neutral-500">Description</div>
                <div
                  className="prose prose-sm max-w-none text-neutral-800"
                  dangerouslySetInnerHTML={{ __html: product.description }}
                />
              </div>
            )}
          </AdminCard>

          {product.images && product.images.length > 0 && (
            <AdminCard title="Media">
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                {product.images.map((img) => (
                  <div
                    key={img.id}
                    className="aspect-square overflow-hidden rounded-lg border border-neutral-200 bg-neutral-50"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolveMediaUrl(img.url)}
                      alt={img.altText || product.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ))}
              </div>
            </AdminCard>
          )}

          {product.variants && product.variants.length > 0 && (
            <AdminCard title="Variants">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-neutral-200 text-neutral-500">
                    <tr>
                      <th className="py-2 pr-3 font-medium">SKU</th>
                      <th className="py-2 pr-3 font-medium">Price</th>
                      <th className="py-2 pr-3 font-medium">Compare-at</th>
                      <th className="py-2 font-medium">Quantity</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {product.variants.map((v) => (
                      <tr key={v.id}>
                        <td className="py-2 pr-3 font-mono">{v.sku}</td>
                        <td className="py-2 pr-3">৳{v.price}</td>
                        <td className="py-2 pr-3">
                          {v.compareAtPrice ? `৳${v.compareAtPrice}` : "—"}
                        </td>
                        <td className="py-2">{v.quantity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </AdminCard>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <AdminCard title="Organization">
            <dl className="space-y-3 text-xs">
              <div>
                <dt className="text-neutral-500">Product Type</dt>
                <dd className="mt-0.5 font-medium text-neutral-900">
                  {product.productType}
                </dd>
              </div>
              <div>
                <dt className="text-neutral-500">Brand</dt>
                <dd className="mt-0.5 font-medium text-neutral-900">
                  {product.brand?.name || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-neutral-500">Category</dt>
                <dd className="mt-0.5 font-medium text-neutral-900">
                  {product.category?.name || product.category?.title || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-neutral-500">Collections</dt>
                <dd className="mt-0.5 font-medium text-neutral-900">
                  {product.collections && product.collections.length > 0
                    ? product.collections
                        .map((c) => c.title || c.name || c.id)
                        .join(", ")
                    : "—"}
                </dd>
              </div>
            </dl>
          </AdminCard>
        </div>
      </div>
    </div>
  );
}

