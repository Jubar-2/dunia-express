"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronsUpDown,
  Gift,
  Globe,
  Hash,
  Inbox,
  Layers,
  Loader2,
  Minus,
  Pencil,
  Plus,
  PlusCircle,
  Search,
  ShoppingBag,
  ShoppingCart,
  Store,
  Tag,
  Truck,
  Users,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  fetchProducts,
  type ApiProductDetail,
} from "../../products/_api/products.api";
import {
  fetchCollections,
  type ApiCollection,
} from "../../collections/_api/collections.api";
import { useAdminAuth } from "../../_components/admin-auth-guard";
import {
  createDiscount,
  fetchDiscountById,
  updateDiscount,
  type ApiDiscountBuyRequirement,
  type ApiDiscountEligibilityType,
  type ApiDiscountMethod,
  type ApiDiscountRewardType,
  type ApiDiscountStatus,
  type ApiDiscountTarget,
  type ApiDiscountTargetMode,
  type ApiDiscountType,
  type ApiDiscountValueType,
  type UpsertDiscountPayload,
} from "../_api/discounts.api";

type AppliesToChoice = "ALL_PRODUCTS" | "SPECIFIC_COLLECTIONS" | "SPECIFIC_PRODUCTS";
type MinimumReqChoice = "NONE" | "MINIMUM_AMOUNT" | "MINIMUM_QUANTITY";

const METHOD_TITLES: Record<ApiDiscountMethod, string> = {
  PRODUCT: "Amount off products",
  ORDER: "Amount off order",
  BUY_X_GET_Y: "Buy X get Y",
  FREE_SHIPPING: "Free shipping",
};

const METHOD_CATEGORY_LABELS: Record<ApiDiscountMethod, string> = {
  PRODUCT: "Product discount",
  ORDER: "Order discount",
  BUY_X_GET_Y: "Buy X get Y",
  FREE_SHIPPING: "Shipping discount",
};

function formatSummaryDate(localValue: string): string {
  if (!localValue) return "today";
  const date = new Date(localValue);
  if (isNaN(date.getTime())) return "today";
  const now = new Date();
  if (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  ) {
    return "today";
  }
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(date.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}),
  });
}

function toDateTimeLocal(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function getDefaultStartLocal(): string {
  const now = new Date();
  now.setSeconds(0, 0);
  return toDateTimeLocal(now.toISOString());
}

function formatScheduleLabel(localValue: string): string {
  if (!localValue) return "Select start date";
  const date = new Date(localValue);
  if (isNaN(date.getTime())) return "Select date";
  const monthDay = date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
  const time = date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  return `${monthDay} at ${time}`;
}

function getTimezoneLabel(): string {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZoneName: "short",
    }).formatToParts(new Date());
    return parts.find((p) => p.type === "timeZoneName")?.value ?? "UTC";
  } catch {
    return "UTC";
  }
}

function generateRandomCode(length = 10): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let result = "";
  const bytes = new Uint8Array(length);
  if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
    for (let i = 0; i < length; i++) {
      result += chars[bytes[i] % chars.length];
    }
  } else {
    for (let i = 0; i < length; i++) {
      result += chars[Math.floor(Math.random() * chars.length)];
    }
  }
  return result;
}

function SelectWrapper({
  value,
  onChange,
  ariaLabel,
  children,
  className = "",
}: {
  value: string;
  onChange: (value: string) => void;
  ariaLabel?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-full appearance-none rounded-[10px] border border-neutral-300 bg-white pl-3 pr-8 text-[13px] text-neutral-900 shadow-none outline-none transition-colors focus:border-neutral-500"
      >
        {children}
      </select>
      <ChevronsUpDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500" />
    </div>
  );
}

function ValueStepperInput({
  value,
  onChange,
  suffix,
  min = 0,
  max,
  step = 1,
  placeholder,
  ariaLabel,
}: {
  value: string;
  onChange: (next: string) => void;
  suffix?: string;
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
  ariaLabel?: string;
}) {
  const adjust = (delta: number) => {
    const current = value.trim() === "" ? 0 : Number(value);
    const safe = Number.isFinite(current) ? current : 0;
    let next = Math.round((safe + delta) * 100) / 100;
    if (next < min) next = min;
    if (max != null && next > max) next = max;
    onChange(String(next));
  };

  return (
    <div className="flex h-9 items-center rounded-[10px] border border-neutral-300 bg-white px-3 transition-colors focus-within:border-neutral-500">
      <input
        type="number"
        aria-label={ariaLabel}
        min={min}
        max={max}
        step="any"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full min-w-0 bg-transparent text-[13px] text-neutral-900 outline-none placeholder:text-neutral-400 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
      {suffix && (
        <span className="ml-2 mr-2 shrink-0 text-[13px] text-neutral-500">
          {suffix}
        </span>
      )}
      <div className="ml-2 inline-flex shrink-0 items-center overflow-hidden rounded-full bg-neutral-100 p-0.5">
        <button
          type="button"
          onClick={() => adjust(-step)}
          aria-label="Decrease value"
          className="flex h-5 w-5 items-center justify-center rounded-full text-neutral-600 transition-colors hover:bg-white hover:text-neutral-900"
        >
          <Minus className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={() => adjust(step)}
          aria-label="Increase value"
          className="flex h-5 w-5 items-center justify-center rounded-full text-neutral-600 transition-colors hover:bg-white hover:text-neutral-900"
        >
          <Plus className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}

function SectionCard({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-[13px] font-semibold tracking-[-0.01em] text-neutral-900">
          {title}
        </h2>
        {action}
      </div>
      <div className="rounded-[14px] border border-neutral-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        {children}
      </div>
    </section>
  );
}

function RadioCircle({
  checked,
  onClick,
  label,
  description,
  children,
}: {
  checked: boolean;
  onClick: () => void;
  label: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <div>
      <button
        type="button"
        onClick={onClick}
        className="flex w-full items-start gap-2.5 text-left"
      >
        <span
          className={`mt-0.5 flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded-full border transition-colors ${
            checked
              ? "border-[5px] border-neutral-950 bg-white"
              : "border-neutral-300 bg-white hover:border-neutral-400"
          }`}
        />
        <span className="min-w-0">
          <span className="block text-[13px] leading-snug text-neutral-900">
            {label}
          </span>
          {description && (
            <span className="mt-0.5 block text-[11.5px] text-neutral-500">
              {description}
            </span>
          )}
        </span>
      </button>
      {checked && children && <div className="mt-2 pl-[27px]">{children}</div>}
    </div>
  );
}

function CheckCircle({
  checked,
  onToggle,
  label,
  description,
  children,
}: {
  checked: boolean;
  onToggle: () => void;
  label: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-start gap-2.5 text-left"
      >
        <span
          className={`mt-0.5 flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded-[5px] border transition-colors ${
            checked
              ? "border-neutral-950 bg-neutral-950 text-white"
              : "border-neutral-300 bg-white hover:border-neutral-400"
          }`}
        >
          {checked && <Check className="h-3 w-3 stroke-[3]" />}
        </span>
        <span className="min-w-0">
          <span className="block text-[13px] leading-snug text-neutral-900">
            {label}
          </span>
          {description && (
            <span className="mt-0.5 block text-[11.5px] text-neutral-500">
              {description}
            </span>
          )}
        </span>
      </button>
      {checked && children && <div className="mt-2 pl-[27px]">{children}</div>}
    </div>
  );
}

export function DiscountBuilder({ discountId }: { discountId?: string }) {
  const router = useRouter();
  const { authorized } = useAdminAuth();
  const searchParams = useSearchParams();
  const queryMethod = searchParams.get("method") as ApiDiscountMethod | null;
  const initialMethod: ApiDiscountMethod =
    queryMethod &&
    ["PRODUCT", "ORDER", "BUY_X_GET_Y", "FREE_SHIPPING"].includes(queryMethod)
      ? queryMethod
      : "PRODUCT";

  const [loading, setLoading] = React.useState(Boolean(discountId));
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState("");

  // Core discount fields
  const [title, setTitle] = React.useState("");
  const [method, setMethod] = React.useState<ApiDiscountMethod>(initialMethod);
  const [type, setType] = React.useState<ApiDiscountType>("CODE");
  const [status, setStatus] = React.useState<ApiDiscountStatus>("ACTIVE");
  const [codesText, setCodesText] = React.useState("");
  const [limitTotalEnabled, setLimitTotalEnabled] = React.useState(false);
  const [usageLimitTotal, setUsageLimitTotal] = React.useState("");
  const [oncePerCustomer, setOncePerCustomer] = React.useState(false);
  const [startsAt, setStartsAt] = React.useState(() =>
    discountId ? "" : getDefaultStartLocal(),
  );
  const [showEndDate, setShowEndDate] = React.useState(false);
  const [endsAt, setEndsAt] = React.useState("");
  const [combinations, setCombinations] = React.useState<{
    product: boolean;
    order: boolean;
    shipping: boolean;
  }>({ product: false, order: false, shipping: false });
  const [combinationsOpen, setCombinationsOpen] = React.useState(false);
  const combinationsRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!combinationsOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        combinationsRef.current &&
        !combinationsRef.current.contains(event.target as Node)
      ) {
        setCombinationsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCombinationsOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [combinationsOpen]);

  // Product rule
  const [prodValueType, setProdValueType] =
    React.useState<ApiDiscountValueType>("PERCENTAGE");
  const [prodValue, setProdValue] = React.useState("");
  const [appliesTo, setAppliesTo] =
    React.useState<AppliesToChoice>("SPECIFIC_COLLECTIONS");

  // Order rule
  const [orderValueType, setOrderValueType] =
    React.useState<ApiDiscountValueType>("PERCENTAGE");
  const [orderValue, setOrderValue] = React.useState("");

  // Shared minimum purchase requirements UI (persisted directly for ORDER rules)
  const [minReqChoice, setMinReqChoice] =
    React.useState<MinimumReqChoice>("NONE");
  const [minAmount, setMinAmount] = React.useState("");
  const [minQty, setMinQty] = React.useState("");

  // Buy X Get Y rule
  const [buyReq, setBuyReq] =
    React.useState<ApiDiscountBuyRequirement>("QUANTITY");
  const [buyQty, setBuyQty] = React.useState("2");
  const [buyAmount, setBuyAmount] = React.useState("1000");
  const [buyAppliesTo, setBuyAppliesTo] =
    React.useState<AppliesToChoice>("SPECIFIC_PRODUCTS");
  const [getQty, setGetQty] = React.useState("1");
  const [getAppliesTo, setGetAppliesTo] =
    React.useState<AppliesToChoice>("SPECIFIC_PRODUCTS");
  const [rewardType, setRewardType] =
    React.useState<ApiDiscountRewardType>("PERCENTAGE");
  const [rewardValue, setRewardValue] = React.useState("");
  const [maxUsesPerOrderEnabled, setMaxUsesPerOrderEnabled] =
    React.useState(false);
  const [maxUsesPerOrder, setMaxUsesPerOrder] = React.useState("");
  const [buyTargetSearch, setBuyTargetSearch] = React.useState("");
  const [getTargetSearch, setGetTargetSearch] = React.useState("");

  // Free shipping rule
  const [maxShippingAmount, setMaxShippingAmount] = React.useState("");

  // Targets & eligibility
  const [selectedProductIds, setSelectedProductIds] = React.useState<string[]>(
    [],
  );
  const [selectedCollectionIds, setSelectedCollectionIds] = React.useState<
    string[]
  >([]);
  const [eligibilityType, setEligibilityType] =
    React.useState<ApiDiscountEligibilityType>("EVERYONE");
  const [customerIdsText, setCustomerIdsText] = React.useState("");
  const [segmentIdsText, setSegmentIdsText] = React.useState("");

  // Target search & browse modal
  const [targetSearch, setTargetSearch] = React.useState("");
  const [browseOpen, setBrowseOpen] = React.useState(false);
  const [browseSearch, setBrowseSearch] = React.useState("");
  const [browseMode, setBrowseMode] = React.useState<"COLLECTION" | "PRODUCT">(
    "COLLECTION",
  );
  const [browseDraftIds, setBrowseDraftIds] = React.useState<string[]>([]);

  // Reference options
  const [products, setProducts] = React.useState<ApiProductDetail[]>([]);
  const [collections, setCollections] = React.useState<ApiCollection[]>([]);

  const startInputRef = React.useRef<HTMLInputElement>(null);
  const endInputRef = React.useRef<HTMLInputElement>(null);
  const timezoneLabel = React.useMemo(() => getTimezoneLabel(), []);

  React.useEffect(() => {
    if (!authorized) return;
    const controller = new AbortController();
    Promise.allSettled([
      fetchProducts({ page: 1, limit: 100, signal: controller.signal }),
      fetchCollections({ page: 1, limit: 100, signal: controller.signal }),
    ]).then(([prodRes, colRes]) => {
      if (controller.signal.aborted) return;
      if (prodRes.status === "fulfilled") setProducts(prodRes.value.items);
      if (colRes.status === "fulfilled") setCollections(colRes.value.data);
    });
    return () => controller.abort();
  }, [authorized]);

  React.useEffect(() => {
    if (!authorized || !browseOpen) return;
    const controller = new AbortController();
    if (browseMode === "COLLECTION") {
      fetchCollections({ page: 1, limit: 100, signal: controller.signal })
        .then((res) => {
          if (!controller.signal.aborted) setCollections(res.data);
        })
        .catch(() => undefined);
    } else {
      fetchProducts({ page: 1, limit: 100, signal: controller.signal })
        .then((res) => {
          if (!controller.signal.aborted) setProducts(res.items);
        })
        .catch(() => undefined);
    }
    return () => controller.abort();
  }, [authorized, browseOpen, browseMode]);

  React.useEffect(() => {
    if (!authorized || !discountId) return;
    const controller = new AbortController();
    fetchDiscountById(discountId, controller.signal)
      .then((d) => {
        if (controller.signal.aborted) return;
        setTitle(d.title);
        setMethod(d.method);
        setType(d.type);
        setStatus(d.status);
        setCodesText(d.codes.map((c) => c.code).join(", "));
        if (d.usageLimitTotal != null) {
          setLimitTotalEnabled(true);
          setUsageLimitTotal(String(d.usageLimitTotal));
        } else {
          setLimitTotalEnabled(false);
          setUsageLimitTotal("");
        }
        setOncePerCustomer(d.oncePerCustomer);
        setStartsAt(toDateTimeLocal(d.startsAt));
        if (d.endsAt) {
          setShowEndDate(true);
          setEndsAt(toDateTimeLocal(d.endsAt));
        } else {
          setShowEndDate(false);
          setEndsAt("");
        }

        const loadedProdIds = d.targets
          .filter((t) => t.targetGroup === "PRODUCT" && t.productId != null)
          .map((t) => String(t.productId!));
        const loadedColIds = d.targets
          .filter((t) => t.targetGroup === "COLLECTION" && t.collectionId)
          .map((t) => t.collectionId!);
        setSelectedProductIds(loadedProdIds);
        setSelectedCollectionIds(loadedColIds);

        if (d.productRule) {
          setProdValueType(d.productRule.valueType);
          setProdValue(String(Number(d.productRule.value)));
          if (d.productRule.targetMode === "ALL_PRODUCTS") {
            setAppliesTo("ALL_PRODUCTS");
          } else if (loadedProdIds.length > 0 && loadedColIds.length === 0) {
            setAppliesTo("SPECIFIC_PRODUCTS");
          } else {
            setAppliesTo("SPECIFIC_COLLECTIONS");
          }
        }
        if (d.orderRule) {
          setOrderValueType(d.orderRule.valueType);
          setOrderValue(String(Number(d.orderRule.value)));
          if (
            d.orderRule.requirementType === "MINIMUM_AMOUNT" &&
            d.orderRule.minimumAmount != null &&
            Number(d.orderRule.minimumAmount) > 0
          ) {
            setMinReqChoice("MINIMUM_AMOUNT");
            setMinAmount(String(Number(d.orderRule.minimumAmount)));
          } else if (
            d.orderRule.requirementType === "MINIMUM_QUANTITY" &&
            d.orderRule.minimumQuantity != null
          ) {
            setMinReqChoice("MINIMUM_QUANTITY");
            setMinQty(String(d.orderRule.minimumQuantity));
          } else {
            setMinReqChoice("NONE");
          }
        }
        if (d.buyXGetYRule) {
          const defaultSpecificChoice: AppliesToChoice =
            loadedColIds.length > 0 && loadedProdIds.length === 0
              ? "SPECIFIC_COLLECTIONS"
              : "SPECIFIC_PRODUCTS";
          setBuyReq(d.buyXGetYRule.buyRequirement);
          setBuyQty(
            d.buyXGetYRule.buyQuantity != null
              ? String(d.buyXGetYRule.buyQuantity)
              : "",
          );
          setBuyAmount(
            d.buyXGetYRule.buyAmount != null
              ? String(Number(d.buyXGetYRule.buyAmount))
              : "",
          );
          setBuyAppliesTo(
            d.buyXGetYRule.buyTargetMode === "ALL_PRODUCTS"
              ? "ALL_PRODUCTS"
              : defaultSpecificChoice,
          );
          setGetQty(String(d.buyXGetYRule.getQuantity));
          setGetAppliesTo(
            d.buyXGetYRule.getTargetMode === "ALL_PRODUCTS"
              ? "ALL_PRODUCTS"
              : defaultSpecificChoice,
          );
          setRewardType(d.buyXGetYRule.rewardType);
          setRewardValue(String(Number(d.buyXGetYRule.rewardValue)));
          if (d.buyXGetYRule.maxUsesPerOrder != null) {
            setMaxUsesPerOrderEnabled(true);
            setMaxUsesPerOrder(String(d.buyXGetYRule.maxUsesPerOrder));
          } else {
            setMaxUsesPerOrderEnabled(false);
            setMaxUsesPerOrder("");
          }
        }
        if (d.freeShippingRule) {
          setMaxShippingAmount(
            d.freeShippingRule.maximumShippingAmount != null
              ? String(Number(d.freeShippingRule.maximumShippingAmount))
              : "",
          );
        }
        if (d.eligibility) {
          setEligibilityType(d.eligibility.eligibilityType);
          setCustomerIdsText(d.eligibility.customerIds.join(", "));
          setSegmentIdsText(d.eligibility.segmentIds.join(", "));
        }
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof Error && err.message.trim()
            ? err.message
            : "Could not load discount.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [authorized, discountId]);

  const activeTargetKind: "COLLECTION" | "PRODUCT" =
    appliesTo === "SPECIFIC_PRODUCTS" ? "PRODUCT" : "COLLECTION";

  const filteredTargetSuggestions = React.useMemo(() => {
    const q = targetSearch.trim().toLowerCase();
    if (!q) return [];
    if (activeTargetKind === "COLLECTION") {
      return collections
        .filter((c) => c.title.toLowerCase().includes(q))
        .slice(0, 6)
        .map((c) => ({ id: c.id, label: c.title }));
    }
    return products
      .filter((p) => p.title.toLowerCase().includes(q))
      .slice(0, 6)
      .map((p) => ({ id: p.id, label: p.title }));
  }, [activeTargetKind, collections, products, targetSearch]);

  const filteredBrowseItems = React.useMemo(() => {
    const q = browseSearch.trim().toLowerCase();
    if (browseMode === "COLLECTION") {
      return collections
        .filter((c) => !q || c.title.toLowerCase().includes(q))
        .map((c) => ({ id: c.id, label: c.title }));
    }
    return products
      .filter((p) => !q || p.title.toLowerCase().includes(q))
      .map((p) => ({ id: p.id, label: p.title }));
  }, [browseMode, browseSearch, collections, products]);

  const openBrowseModal = (mode: "COLLECTION" | "PRODUCT") => {
    setBrowseMode(mode);
    setBrowseSearch("");
    setBrowseDraftIds(
      mode === "COLLECTION"
        ? [...selectedCollectionIds]
        : [...selectedProductIds],
    );
    setBrowseOpen(true);
  };

  const confirmBrowseSelection = () => {
    if (browseMode === "COLLECTION") {
      setSelectedCollectionIds(browseDraftIds);
    } else {
      setSelectedProductIds(browseDraftIds);
    }
    setBrowseOpen(false);
  };

  const toggleId = (
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    id: string,
  ) => {
    setter((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError("");

    const codes = codesText
      .split(",")
      .map((c) => c.trim().toUpperCase())
      .filter(Boolean);

    if (type === "CODE" && codes.length === 0) {
      setError("Enter at least one discount code.");
      return;
    }

    const resolvedTitle =
      type === "CODE" ? title.trim() || codes[0] || "" : title.trim();

    if (!resolvedTitle) {
      setError("Discount title is required.");
      return;
    }

    if (method === "PRODUCT") {
      const numericValue = Number(prodValue);
      if (prodValue.trim() === "" || !Number.isFinite(numericValue) || numericValue < 0) {
        setError("Enter a valid discount value.");
        return;
      }
      if (prodValueType === "PERCENTAGE" && numericValue > 100) {
        setError("Percentage discount value cannot exceed 100.");
        return;
      }
    }

    if (method === "ORDER") {
      const numericValue = Number(orderValue);
      if (orderValue.trim() === "" || !Number.isFinite(numericValue) || numericValue < 0) {
        setError("Enter a valid discount value.");
        return;
      }
      if (orderValueType === "PERCENTAGE" && numericValue > 100) {
        setError("Percentage discount value cannot exceed 100.");
        return;
      }
    }

    if (method === "BUY_X_GET_Y") {
      if (buyReq === "QUANTITY" && (!buyQty.trim() || Number(buyQty) < 1)) {
        setError("Enter a buy quantity of at least 1.");
        return;
      }
      if (
        buyReq === "AMOUNT" &&
        (buyAmount.trim() === "" || !Number.isFinite(Number(buyAmount)) || Number(buyAmount) < 0)
      ) {
        setError("Enter a valid minimum purchase amount.");
        return;
      }
      if (!getQty.trim() || Number(getQty) < 1) {
        setError("Enter a get quantity of at least 1.");
        return;
      }
      if (rewardType !== "FREE") {
        const numericReward = Number(rewardValue);
        if (rewardValue.trim() === "" || !Number.isFinite(numericReward) || numericReward < 0) {
          setError("Enter a valid reward discount value.");
          return;
        }
        if (rewardType === "PERCENTAGE" && numericReward > 100) {
          setError("Percentage discount value cannot exceed 100.");
          return;
        }
      }
    }

    const buyTargetMode: ApiDiscountTargetMode =
      buyAppliesTo === "ALL_PRODUCTS" ? "ALL_PRODUCTS" : "SPECIFIC_TARGETS";
    const getTargetMode: ApiDiscountTargetMode =
      getAppliesTo === "ALL_PRODUCTS" ? "ALL_PRODUCTS" : "SPECIFIC_TARGETS";

    const targets: ApiDiscountTarget[] =
      method === "PRODUCT"
        ? appliesTo === "SPECIFIC_COLLECTIONS"
          ? selectedCollectionIds.map((collectionId) => ({
              targetGroup: "COLLECTION" as const,
              collectionId,
            }))
          : appliesTo === "SPECIFIC_PRODUCTS"
            ? selectedProductIds.map((productId) => ({
                targetGroup: "PRODUCT" as const,
                productId: Number(productId),
              }))
            : []
        : method === "BUY_X_GET_Y"
          ? [
              ...selectedProductIds.map((productId) => ({
                targetGroup: "PRODUCT" as const,
                productId: Number(productId),
              })),
              ...selectedCollectionIds.map((collectionId) => ({
                targetGroup: "COLLECTION" as const,
                collectionId,
              })),
            ]
          : [];

    const customerIds = customerIdsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const segmentIds = segmentIdsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const effectiveOrderRequirement =
      minReqChoice === "MINIMUM_QUANTITY"
        ? ("MINIMUM_QUANTITY" as const)
        : ("MINIMUM_AMOUNT" as const);

    const payload: UpsertDiscountPayload = {
      title: resolvedTitle,
      method,
      type,
      status,
      usageLimitTotal:
        limitTotalEnabled && usageLimitTotal.trim()
          ? Number(usageLimitTotal)
          : null,
      oncePerCustomer,
      startsAt: startsAt ? new Date(startsAt).toISOString() : null,
      endsAt:
        showEndDate && endsAt ? new Date(endsAt).toISOString() : null,
      codes: type === "CODE" ? codes : [],
      targets,
      eligibility: {
        eligibilityType,
        customerIds: eligibilityType === "CUSTOMERS" ? customerIds : [],
        segmentIds: eligibilityType === "SEGMENTS" ? segmentIds : [],
      },
      productRule:
        method === "PRODUCT"
          ? {
              valueType: prodValueType,
              value: Number(prodValue),
              targetMode:
                appliesTo === "ALL_PRODUCTS"
                  ? "ALL_PRODUCTS"
                  : "SPECIFIC_TARGETS",
            }
          : null,
      orderRule:
        method === "ORDER"
          ? {
              valueType: orderValueType,
              value: Number(orderValue),
              requirementType: effectiveOrderRequirement,
              minimumAmount:
                effectiveOrderRequirement === "MINIMUM_AMOUNT"
                  ? minReqChoice === "MINIMUM_AMOUNT" && minAmount.trim()
                    ? Number(minAmount)
                    : 0
                  : null,
              minimumQuantity:
                effectiveOrderRequirement === "MINIMUM_QUANTITY"
                  ? minQty.trim()
                    ? Number(minQty)
                    : 1
                  : null,
            }
          : null,
      buyXGetYRule:
        method === "BUY_X_GET_Y"
          ? {
              buyRequirement: buyReq,
              buyQuantity:
                buyReq === "QUANTITY" && buyQty.trim() ? Number(buyQty) : null,
              buyAmount:
                buyReq === "AMOUNT" && buyAmount.trim()
                  ? Number(buyAmount)
                  : null,
              buyTargetMode,
              getQuantity: Number(getQty),
              getTargetMode,
              rewardType,
              rewardValue: rewardType === "FREE" ? 100 : Number(rewardValue),
              maxUsesPerOrder:
                maxUsesPerOrderEnabled && maxUsesPerOrder.trim()
                  ? Number(maxUsesPerOrder)
                  : null,
            }
          : null,
      freeShippingRule:
        method === "FREE_SHIPPING"
          ? {
              maximumShippingAmount: maxShippingAmount.trim()
                ? Number(maxShippingAmount)
                : null,
            }
          : null,
    };

    setSaving(true);
    try {
      if (discountId) {
        await updateDiscount(discountId, payload);
      } else {
        await createDiscount(payload);
      }
      router.push("/admin/discounts");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error && err.message.trim()
          ? err.message
          : "Could not save discount. Please check your inputs.",
      );
    } finally {
      setSaving(false);
    }
  };

  const selectedCollectionItems = collections.filter((c) =>
    selectedCollectionIds.includes(c.id),
  );
  const selectedProductItems = products.filter((p) =>
    selectedProductIds.includes(String(p.id)),
  );

  // Live summary derived values
  const primaryCode = codesText
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean)[0];
  const summaryHeading =
    type === "CODE"
      ? primaryCode || "No discount code yet"
      : title.trim() || "No title yet";
  const summaryMethodLabel = type === "CODE" ? "Code" : "Automatic";
  const summaryHasHeadingValue =
    type === "CODE" ? Boolean(primaryCode) : Boolean(title.trim());

  const summaryValueText = (() => {
    if (method === "PRODUCT" && prodValue.trim() && Number(prodValue) > 0) {
      const amountText =
        prodValueType === "PERCENTAGE"
          ? `${Number(prodValue)}% off`
          : `৳${Number(prodValue).toFixed(2)} off`;
      if (appliesTo === "ALL_PRODUCTS") return `${amountText} all products`;
      if (appliesTo === "SPECIFIC_COLLECTIONS") {
        const count = selectedCollectionIds.length;
        return count > 0
          ? `${amountText} ${count} collection${count === 1 ? "" : "s"}`
          : `${amountText} specific collections`;
      }
      const count = selectedProductIds.length;
      return count > 0
        ? `${amountText} ${count} product${count === 1 ? "" : "s"}`
        : `${amountText} specific products`;
    }
    if (method === "ORDER" && orderValue.trim() && Number(orderValue) > 0) {
      return orderValueType === "PERCENTAGE"
        ? `${Number(orderValue)}% off entire order`
        : `৳${Number(orderValue).toFixed(2)} off entire order`;
    }
    if (method === "BUY_X_GET_Y" && getQty.trim()) {
      const buyLabel =
        buyReq === "QUANTITY"
          ? `Buy ${buyQty || 0}`
          : `Spend ৳${Number(buyAmount || 0).toFixed(2)}`;
      const rewardLabel =
        rewardType === "FREE"
          ? "free"
          : rewardType === "PERCENTAGE"
            ? `${Number(rewardValue || 0)}% off`
            : `৳${Number(rewardValue || 0).toFixed(2)} off`;
      return `${buyLabel}, get ${getQty} ${rewardLabel}`;
    }
    if (method === "FREE_SHIPPING") {
      return maxShippingAmount.trim()
        ? `Free shipping up to ৳${Number(maxShippingAmount).toFixed(2)}`
        : "Free shipping";
    }
    return null;
  })();

  const summaryEligibilityText =
    eligibilityType === "SEGMENTS"
      ? "Specific customer segments"
      : eligibilityType === "CUSTOMERS"
        ? "Specific customers"
        : "All customers";

  const summaryChannelText =
    type === "CODE" ? "For Online Store" : "POS excluded";

  const renderBxgyTargetPicker = (
    kind: "COLLECTION" | "PRODUCT",
    searchValue: string,
    setSearchValue: React.Dispatch<React.SetStateAction<string>>,
  ) => {
    const q = searchValue.trim().toLowerCase();
    const suggestions = !q
      ? []
      : kind === "COLLECTION"
        ? collections
            .filter((c) => c.title.toLowerCase().includes(q))
            .slice(0, 6)
            .map((c) => ({ id: c.id, label: c.title }))
        : products
            .filter((p) => p.title.toLowerCase().includes(q))
            .slice(0, 6)
            .map((p) => ({ id: p.id, label: p.title }));

    const selectedItems =
      kind === "COLLECTION" ? selectedCollectionItems : selectedProductItems;
    const selectedIds =
      kind === "COLLECTION" ? selectedCollectionIds : selectedProductIds;
    const setIds =
      kind === "COLLECTION" ? setSelectedCollectionIds : setSelectedProductIds;

    return (
      <div className="mt-2.5">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder={
                kind === "COLLECTION"
                  ? "Search collections"
                  : "Search products"
              }
              className="h-9 w-full rounded-[10px] border border-neutral-300 bg-white pl-8 pr-3 text-[13px] text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-neutral-500"
            />
            {suggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-20 rounded-[10px] border border-neutral-200 bg-white py-1 shadow-lg">
                {suggestions.map((item) => {
                  const itemId = String(item.id);
                  const isSelected = selectedIds.includes(itemId);
                  return (
                    <button
                      key={itemId}
                      type="button"
                      onClick={() => {
                        if (!selectedIds.includes(itemId)) {
                          setIds((prev) => [...prev, itemId]);
                        }
                        setSearchValue("");
                      }}
                      className="flex w-full items-center justify-between px-3 py-1.5 text-left text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                    >
                      <span className="truncate">{item.label}</span>
                      {isSelected && (
                        <Check className="h-3.5 w-3.5 shrink-0 text-neutral-500" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => openBrowseModal(kind)}
            className="h-9 shrink-0 rounded-full border border-neutral-300 bg-neutral-100/80 px-4 text-[12.5px] font-medium text-neutral-800 transition-colors hover:bg-neutral-200/80"
          >
            Browse
          </button>
        </div>

        {selectedItems.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {selectedItems.map((item) => (
              <span
                key={item.id}
                className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2.5 py-1 text-[12px] text-neutral-800"
              >
                {item.title}
                <button
                  type="button"
                  onClick={() => toggleId(setIds, String(item.id))}
                  aria-label={`Remove ${item.title}`}
                  className="rounded-full p-0.5 text-neutral-500 hover:bg-neutral-200 hover:text-neutral-900"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
    );
  };

  const summaryMinReqText =
    method === "BUY_X_GET_Y"
      ? buyReq === "QUANTITY"
        ? buyQty.trim()
          ? `Buy ${buyQty} item${Number(buyQty) === 1 ? "" : "s"}`
          : "Buy minimum quantity"
        : buyAmount.trim()
          ? `Minimum purchase of ৳${Number(buyAmount).toFixed(2)}`
          : "Minimum purchase amount"
      : minReqChoice === "MINIMUM_AMOUNT"
        ? minAmount.trim()
          ? `Minimum purchase of ৳${Number(minAmount).toFixed(2)}`
          : "Minimum purchase amount"
        : minReqChoice === "MINIMUM_QUANTITY"
          ? minQty.trim()
            ? `Minimum purchase of ${minQty} item${Number(minQty) === 1 ? "" : "s"}`
            : "Minimum quantity of items"
          : "No minimum purchase requirement";

  const summaryUsageParts: string[] = [];
  if (limitTotalEnabled && usageLimitTotal.trim()) {
    const n = Number(usageLimitTotal);
    summaryUsageParts.push(
      `Limit of ${usageLimitTotal} ${n === 1 ? "use" : "uses"}`,
    );
  }
  if (oncePerCustomer) {
    summaryUsageParts.push("One use per customer");
  }
  const summaryUsageText =
    summaryUsageParts.length > 0
      ? summaryUsageParts.join(" • ")
      : type === "CODE"
        ? "No usage limits"
        : null;

  const summaryStartLabel = formatSummaryDate(startsAt);
  const summaryScheduleText =
    showEndDate && endsAt
      ? `Active from ${summaryStartLabel} to ${formatSummaryDate(endsAt)}`
      : `Active from ${summaryStartLabel}`;

  const MethodIcon =
    method === "ORDER"
      ? ShoppingBag
      : method === "BUY_X_GET_Y"
        ? Gift
        : method === "FREE_SHIPPING"
          ? Truck
          : Tag;

  const selectedCombinations = [
    ...(combinations.product
      ? [
          {
            key: "product" as const,
            title: "Product discounts",
            description:
              "Multiple can apply per order · One per product (best value wins)",
            icon: Tag,
          },
        ]
      : []),
    ...(combinations.order
      ? [
          {
            key: "order" as const,
            title: "Order discounts",
            description: "Multiple can apply per order",
            icon: Inbox,
          },
        ]
      : []),
    ...(combinations.shipping
      ? [
          {
            key: "shipping" as const,
            title: "Shipping discounts",
            description: "Only one can apply per order (best value wins)",
            icon: Truck,
          },
        ]
      : []),
  ];

  const summaryCombineText = (() => {
    const names: string[] = [];
    if (combinations.product) names.push("product");
    if (combinations.order) names.push("order");
    if (combinations.shipping) names.push("shipping");
    if (names.length === 0) return "Can’t combine with other discounts";
    if (names.length === 1) return `Combines with ${names[0]} discounts`;
    if (names.length === 2) {
      return `Combines with ${names[0]} & ${names[1]} discounts`;
    }
    return "Combines with product, order & shipping discounts";
  })();

  const summaryDetailRows: Array<{
    key: string;
    icon: React.ComponentType<{ className?: string }>;
    text: string;
  }> = [
    { key: "eligibility", icon: Users, text: summaryEligibilityText },
    {
      key: "channel",
      icon: type === "CODE" ? Globe : Store,
      text: summaryChannelText,
    },
    { key: "minimum", icon: ShoppingCart, text: summaryMinReqText },
    ...(summaryUsageText
      ? [{ key: "usage", icon: Hash, text: summaryUsageText }]
      : []),
    {
      key: "combine",
      icon: Layers,
      text: summaryCombineText,
    },
    { key: "schedule", icon: Calendar, text: summaryScheduleText },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-sm text-neutral-500">
        <Loader2 className="h-5 w-5 animate-spin" />
        Loading discount…
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto w-full max-w-[1040px] px-4 py-6 text-neutral-900"
    >
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link
            href="/admin/discounts"
            className="-ml-1.5 rounded-full p-1.5 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
            aria-label="Back to discounts"
          >
            <ChevronLeft className="h-4 w-4" />
          </Link>
          <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-neutral-950">
            {discountId ? "Edit discount" : "Create discount"}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {discountId && (
            <SelectWrapper
              ariaLabel="Discount status"
              value={status}
              onChange={(v) => setStatus(v as ApiDiscountStatus)}
              className="w-[120px]"
            >
              <option value="ACTIVE">Active</option>
              <option value="SCHEDULED">Scheduled</option>
              <option value="EXPIRED">Expired</option>
              <option value="DISABLED">Disabled</option>
            </SelectWrapper>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={() => router.push("/admin/discounts")}
            className="h-8 rounded-full border border-neutral-300 bg-white px-3.5 text-[12px] font-medium text-neutral-700 transition-colors hover:bg-neutral-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-neutral-950 px-4 text-[12px] font-medium text-white transition-colors hover:bg-neutral-800 disabled:opacity-50"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Save
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-[10px] border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12.5px] text-rose-800"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* Left side — Form sections */}
        <div className="min-w-0 space-y-6">
        {/* 1. Method / Code or Automatic */}
        <SectionCard title={METHOD_TITLES[method]}>
          <div className="space-y-3.5">
            <div>
              <p className="mb-2 text-[12.5px] font-medium text-neutral-800">
                Method
              </p>
              <div className="inline-flex items-center rounded-[10px] bg-neutral-100 p-0.5">
                <button
                  type="button"
                  onClick={() => setType("CODE")}
                  className={`rounded-[8px] px-3 py-1.5 text-[12px] font-medium transition-colors ${
                    type === "CODE"
                      ? "bg-neutral-200/90 text-neutral-950 shadow-[0_1px_1px_rgba(0,0,0,0.04)]"
                      : "text-neutral-600 hover:text-neutral-900"
                  }`}
                >
                  Discount code
                </button>
                <button
                  type="button"
                  onClick={() => setType("AUTOMATIC")}
                  className={`rounded-[8px] px-3 py-1.5 text-[12px] font-medium transition-colors ${
                    type === "AUTOMATIC"
                      ? "bg-neutral-200/90 text-neutral-950 shadow-[0_1px_1px_rgba(0,0,0,0.04)]"
                      : "text-neutral-600 hover:text-neutral-900"
                  }`}
                >
                  Automatic discount
                </button>
              </div>
            </div>

            {type === "CODE" ? (
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="discount-code-input"
                    className="text-[12.5px] font-medium text-neutral-800"
                  >
                    Discount code
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const nextCode = generateRandomCode(10);
                      setCodesText(nextCode);
                      if (!discountId) setTitle(nextCode);
                    }}
                    className="text-[12px] font-medium text-blue-600 hover:text-blue-700 hover:underline"
                  >
                    Generate random code
                  </button>
                </div>
                <Input
                  id="discount-code-input"
                  value={codesText}
                  onChange={(e) => {
                    setCodesText(e.target.value);
                  }}
                  placeholder=""
                  className="h-9 rounded-[10px] border-neutral-300 text-[13px] shadow-none focus-visible:ring-0 focus-visible:border-neutral-500"
                />
                <p className="mt-1.5 text-[11.5px] text-neutral-500">
                  Customers must enter this code at checkout.
                </p>
              </div>
            ) : (
              <div>
                <label
                  htmlFor="discount-title-input"
                  className="mb-1.5 block text-[12.5px] font-medium text-neutral-800"
                >
                  Title
                </label>
                <Input
                  id="discount-title-input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Summer sale"
                  className="h-9 rounded-[10px] border-neutral-300 text-[13px] shadow-none focus-visible:ring-0 focus-visible:border-neutral-500"
                />
                <p className="mt-1.5 text-[11.5px] text-neutral-500">
                  Customers will see this in their cart and at checkout.
                </p>
              </div>
            )}
          </div>
        </SectionCard>

        {/* 2. Discount value */}
        {method === "PRODUCT" && (
          <SectionCard title="Discount value">
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_190px]">
                <SelectWrapper
                  ariaLabel="Discount value type"
                  value={prodValueType}
                  onChange={(v) => setProdValueType(v as ApiDiscountValueType)}
                >
                  <option value="PERCENTAGE">Percentage</option>
                  <option value="AMOUNT_OFF">Fixed amount</option>
                </SelectWrapper>

                <ValueStepperInput
                  ariaLabel="Discount value"
                  value={prodValue}
                  onChange={setProdValue}
                  suffix={prodValueType === "PERCENTAGE" ? "%" : "৳"}
                  min={0}
                  max={prodValueType === "PERCENTAGE" ? 100 : undefined}
                  step={1}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[12.5px] font-medium text-neutral-800">
                  Applies to
                </label>
                <SelectWrapper
                  ariaLabel="Applies to"
                  value={appliesTo}
                  onChange={(v) => {
                    setAppliesTo(v as AppliesToChoice);
                    setTargetSearch("");
                  }}
                >
                  <option value="SPECIFIC_COLLECTIONS">
                    Specific collections
                  </option>
                  <option value="SPECIFIC_PRODUCTS">Specific products</option>
                  <option value="ALL_PRODUCTS">All products</option>
                </SelectWrapper>

                {appliesTo !== "ALL_PRODUCTS" && (
                  <div className="mt-2.5">
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
                        <input
                          type="text"
                          value={targetSearch}
                          onChange={(e) => setTargetSearch(e.target.value)}
                          placeholder={
                            activeTargetKind === "COLLECTION"
                              ? "Search collections"
                              : "Search products"
                          }
                          className="h-9 w-full rounded-[10px] border border-neutral-300 bg-white pl-8 pr-3 text-[13px] text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-neutral-500"
                        />

                        {filteredTargetSuggestions.length > 0 && (
                          <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-20 rounded-[10px] border border-neutral-200 bg-white py-1 shadow-lg">
                            {filteredTargetSuggestions.map((item) => {
                              const itemId = String(item.id);
                              const isSelected =
                                activeTargetKind === "COLLECTION"
                                  ? selectedCollectionIds.includes(itemId)
                                  : selectedProductIds.includes(itemId);
                              return (
                                <button
                                  key={itemId}
                                  type="button"
                                  onClick={() => {
                                    if (activeTargetKind === "COLLECTION") {
                                      if (!selectedCollectionIds.includes(itemId)) {
                                        setSelectedCollectionIds((prev) => [
                                          ...prev,
                                          itemId,
                                        ]);
                                      }
                                    } else {
                                      if (!selectedProductIds.includes(itemId)) {
                                        setSelectedProductIds((prev) => [
                                          ...prev,
                                          itemId,
                                        ]);
                                      }
                                    }
                                    setTargetSearch("");
                                  }}
                                  className="flex w-full items-center justify-between px-3 py-1.5 text-left text-[12.5px] text-neutral-800 hover:bg-neutral-50"
                                >
                                  <span className="truncate">{item.label}</span>
                                  {isSelected && (
                                    <Check className="h-3.5 w-3.5 shrink-0 text-neutral-500" />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => openBrowseModal(activeTargetKind)}
                        className="h-9 shrink-0 rounded-full border border-neutral-300 bg-neutral-100/80 px-4 text-[12.5px] font-medium text-neutral-800 transition-colors hover:bg-neutral-200/80"
                      >
                        Browse
                      </button>
                    </div>

                    {activeTargetKind === "COLLECTION" &&
                      selectedCollectionIds.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {selectedCollectionItems.map((col) => (
                            <span
                              key={col.id}
                              className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2.5 py-1 text-[12px] text-neutral-800"
                            >
                              {col.title}
                              <button
                                type="button"
                                onClick={() =>
                                  toggleId(setSelectedCollectionIds, col.id)
                                }
                                aria-label={`Remove ${col.title}`}
                                className="rounded-full p-0.5 text-neutral-500 hover:bg-neutral-200 hover:text-neutral-900"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}

                    {activeTargetKind === "PRODUCT" &&
                      selectedProductIds.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {selectedProductItems.map((prod) => (
                            <span
                              key={prod.id}
                              className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2.5 py-1 text-[12px] text-neutral-800"
                            >
                              {prod.title}
                              <button
                                type="button"
                                onClick={() =>
                                  toggleId(setSelectedProductIds, String(prod.id))
                                }
                                aria-label={`Remove ${prod.title}`}
                                className="rounded-full p-0.5 text-neutral-500 hover:bg-neutral-200 hover:text-neutral-900"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                  </div>
                )}
              </div>
            </div>
          </SectionCard>
        )}

        {method === "ORDER" && (
          <SectionCard title="Discount value">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_190px]">
              <SelectWrapper
                ariaLabel="Order discount value type"
                value={orderValueType}
                onChange={(v) => setOrderValueType(v as ApiDiscountValueType)}
              >
                <option value="PERCENTAGE">Percentage</option>
                <option value="AMOUNT_OFF">Fixed amount</option>
              </SelectWrapper>

              <ValueStepperInput
                ariaLabel="Order discount value"
                value={orderValue}
                onChange={setOrderValue}
                suffix={orderValueType === "PERCENTAGE" ? "%" : "৳"}
                min={0}
                max={orderValueType === "PERCENTAGE" ? 100 : undefined}
                step={1}
              />
            </div>
          </SectionCard>
        )}

        {method === "BUY_X_GET_Y" && (
          <SectionCard title="Discount value">
            <div className="space-y-6">
              {/* Customer buys */}
              <div className="space-y-3.5">
                <h3 className="text-[13px] font-semibold tracking-[-0.01em] text-neutral-900">
                  Customer buys
                </h3>

                <div className="space-y-2.5">
                  <RadioCircle
                    checked={buyReq === "QUANTITY"}
                    onClick={() => setBuyReq("QUANTITY")}
                    label="Minimum quantity of items"
                  />
                  <RadioCircle
                    checked={buyReq === "AMOUNT"}
                    onClick={() => setBuyReq("AMOUNT")}
                    label="Minimum purchase amount"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-[175px_1fr]">
                  <div>
                    <label className="mb-1.5 block text-[12.5px] font-medium text-neutral-800">
                      {buyReq === "QUANTITY" ? "Quantity" : "Amount"}
                    </label>
                    {buyReq === "QUANTITY" ? (
                      <ValueStepperInput
                        ariaLabel="Buy quantity"
                        value={buyQty}
                        onChange={setBuyQty}
                        min={1}
                        step={1}
                      />
                    ) : (
                      <ValueStepperInput
                        ariaLabel="Buy amount"
                        value={buyAmount}
                        onChange={setBuyAmount}
                        suffix="৳"
                        min={0}
                        step={1}
                      />
                    )}
                  </div>

                  <div>
                    <label className="mb-1.5 block text-[12.5px] font-medium text-neutral-800">
                      Any items from
                    </label>
                    <SelectWrapper
                      ariaLabel="Customer buys items from"
                      value={buyAppliesTo}
                      onChange={(v) => {
                        setBuyAppliesTo(v as AppliesToChoice);
                        setBuyTargetSearch("");
                      }}
                    >
                      <option value="SPECIFIC_PRODUCTS">
                        Specific products
                      </option>
                      <option value="SPECIFIC_COLLECTIONS">
                        Specific collections
                      </option>
                      <option value="ALL_PRODUCTS">All products</option>
                    </SelectWrapper>
                  </div>
                </div>

                {buyAppliesTo !== "ALL_PRODUCTS" &&
                  renderBxgyTargetPicker(
                    buyAppliesTo === "SPECIFIC_COLLECTIONS"
                      ? "COLLECTION"
                      : "PRODUCT",
                    buyTargetSearch,
                    setBuyTargetSearch,
                  )}
              </div>

              {/* Customer gets */}
              <div className="space-y-3.5 border-t border-neutral-100 pt-5">
                <div>
                  <h3 className="text-[13px] font-semibold tracking-[-0.01em] text-neutral-900">
                    Customer gets
                  </h3>
                  <p className="mt-1 text-[12.5px] text-neutral-600">
                    Customers must add the quantity of items specified below to
                    their cart.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-[175px_1fr]">
                  <div>
                    <label className="mb-1.5 block text-[12.5px] font-medium text-neutral-800">
                      Quantity
                    </label>
                    <ValueStepperInput
                      ariaLabel="Customer gets quantity"
                      value={getQty}
                      onChange={setGetQty}
                      min={1}
                      step={1}
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-[12.5px] font-medium text-neutral-800">
                      Any items from
                    </label>
                    <SelectWrapper
                      ariaLabel="Customer gets items from"
                      value={getAppliesTo}
                      onChange={(v) => {
                        setGetAppliesTo(v as AppliesToChoice);
                        setGetTargetSearch("");
                      }}
                    >
                      <option value="SPECIFIC_PRODUCTS">
                        Specific products
                      </option>
                      <option value="SPECIFIC_COLLECTIONS">
                        Specific collections
                      </option>
                      <option value="ALL_PRODUCTS">All products</option>
                    </SelectWrapper>
                  </div>
                </div>

                {getAppliesTo !== "ALL_PRODUCTS" && (
                  <div>
                    {renderBxgyTargetPicker(
                      getAppliesTo === "SPECIFIC_COLLECTIONS"
                        ? "COLLECTION"
                        : "PRODUCT",
                      getTargetSearch,
                      setGetTargetSearch,
                    )}
                    {buyAppliesTo !== "ALL_PRODUCTS" && (
                      <p className="mt-2 text-[11.5px] text-neutral-500">
                        Note: selected products/collections are shared as target
                        items in the current schema.
                      </p>
                    )}
                  </div>
                )}

                <div className="pt-1">
                  <p className="mb-2.5 text-[12.5px] font-semibold text-neutral-900">
                    At a discounted value
                  </p>
                  <div className="space-y-2.5">
                    <RadioCircle
                      checked={rewardType === "PERCENTAGE"}
                      onClick={() => setRewardType("PERCENTAGE")}
                      label="Percentage"
                    >
                      <div className="max-w-35">
                        <ValueStepperInput
                          ariaLabel="Reward percentage"
                          value={rewardValue}
                          onChange={setRewardValue}
                          suffix="%"
                          min={0}
                          max={100}
                          step={1}
                        />
                      </div>
                    </RadioCircle>

                    <RadioCircle
                      checked={rewardType === "AMOUNT_OFF"}
                      onClick={() => setRewardType("AMOUNT_OFF")}
                      label="Amount off each"
                    >
                      <div className="max-w-40">
                        <ValueStepperInput
                          ariaLabel="Reward amount off"
                          value={rewardValue}
                          onChange={setRewardValue}
                          suffix="৳"
                          min={0}
                          step={1}
                        />
                      </div>
                    </RadioCircle>

                    <RadioCircle
                      checked={rewardType === "FREE"}
                      onClick={() => setRewardType("FREE")}
                      label="Free"
                    />
                  </div>
                </div>

                <div className="border-t border-neutral-100 pt-4">
                  <CheckCircle
                    checked={maxUsesPerOrderEnabled}
                    onToggle={() => setMaxUsesPerOrderEnabled((v) => !v)}
                    label="Set a maximum number of uses per order"
                  >
                    <div className="max-w-35">
                      <ValueStepperInput
                        ariaLabel="Maximum uses per order"
                        value={maxUsesPerOrder}
                        onChange={setMaxUsesPerOrder}
                        min={1}
                        step={1}
                      />
                    </div>
                  </CheckCircle>
                </div>
              </div>
            </div>
          </SectionCard>
        )}

        {method === "FREE_SHIPPING" && (
          <SectionCard title="Shipping rate">
            <div className="max-w-xs">
              <label className="mb-1.5 block text-[12.5px] font-medium text-neutral-800">
                Maximum shipping amount (optional)
              </label>
              <ValueStepperInput
                value={maxShippingAmount}
                onChange={setMaxShippingAmount}
                suffix="৳"
                min={0}
                placeholder="No limit"
              />
            </div>
          </SectionCard>
        )}

        {/* 3. Eligibility */}
        <SectionCard title="Eligibility">
          <div className="space-y-3">
            <SelectWrapper
              ariaLabel="Customer eligibility"
              value={eligibilityType}
              onChange={(v) =>
                setEligibilityType(v as ApiDiscountEligibilityType)
              }
            >
              <option value="EVERYONE">All customers</option>
              <option value="SEGMENTS">Specific customer segments</option>
              <option value="CUSTOMERS">Specific customers</option>
            </SelectWrapper>

            {eligibilityType === "SEGMENTS" && (
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
                  <input
                    type="text"
                    value={segmentIdsText}
                    onChange={(e) => setSegmentIdsText(e.target.value)}
                    placeholder="Search customer segments"
                    className="h-9 w-full rounded-[10px] border border-neutral-300 bg-white pl-8 pr-3 text-[13px] text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-neutral-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    document
                      .querySelector<HTMLInputElement>(
                        'input[placeholder="Search customer segments"]',
                      )
                      ?.focus()
                  }
                  className="h-9 shrink-0 rounded-full border border-neutral-300 bg-neutral-100/80 px-4 text-[12.5px] font-medium text-neutral-800 transition-colors hover:bg-neutral-200/80"
                >
                  Browse
                </button>
              </div>
            )}

            {eligibilityType === "CUSTOMERS" && (
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
                  <input
                    type="text"
                    value={customerIdsText}
                    onChange={(e) => setCustomerIdsText(e.target.value)}
                    placeholder="Search customers"
                    className="h-9 w-full rounded-[10px] border border-neutral-300 bg-white pl-8 pr-3 text-[13px] text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-neutral-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    document
                      .querySelector<HTMLInputElement>(
                        'input[placeholder="Search customers"]',
                      )
                      ?.focus()
                  }
                  className="h-9 shrink-0 rounded-full border border-neutral-300 bg-neutral-100/80 px-4 text-[12.5px] font-medium text-neutral-800 transition-colors hover:bg-neutral-200/80"
                >
                  Browse
                </button>
              </div>
            )}
          </div>
        </SectionCard>

        {/* 4. Minimum purchase requirements */}
        {method !== "BUY_X_GET_Y" && (
          <SectionCard title="Minimum purchase requirements">
          <div className="space-y-2.5">
            <RadioCircle
              checked={minReqChoice === "NONE"}
              onClick={() => setMinReqChoice("NONE")}
              label="No minimum requirements"
            />
            <RadioCircle
              checked={minReqChoice === "MINIMUM_AMOUNT"}
              onClick={() => setMinReqChoice("MINIMUM_AMOUNT")}
              label="Minimum purchase amount (৳)"
            >
              <div className="max-w-[200px]">
                <ValueStepperInput
                  ariaLabel="Minimum purchase amount"
                  value={minAmount}
                  onChange={setMinAmount}
                  suffix="৳"
                  min={0}
                  placeholder="0.00"
                />
              </div>
            </RadioCircle>
            <RadioCircle
              checked={minReqChoice === "MINIMUM_QUANTITY"}
              onClick={() => setMinReqChoice("MINIMUM_QUANTITY")}
              label="Minimum quantity of items"
            >
              <div className="max-w-[200px]">
                <Input
                  type="number"
                  min={1}
                  aria-label="Minimum quantity of items"
                  value={minQty}
                  onChange={(e) => setMinQty(e.target.value)}
                  placeholder="1"
                  className="h-9 rounded-[10px] border-neutral-300 text-[13px] shadow-none"
                />
              </div>
            </RadioCircle>

            {method !== "ORDER" && minReqChoice !== "NONE" && (
              <p className="pt-1 text-[11.5px] text-amber-700">
                Note: minimum purchase thresholds are currently saved for Order
                discounts only in the database schema.
              </p>
            )}
          </div>
          </SectionCard>
        )}

        {/* 5. Maximum discount uses */}
        <SectionCard title="Maximum discount uses">
          <div className="space-y-2.5">
            <CheckCircle
              checked={limitTotalEnabled}
              onToggle={() => setLimitTotalEnabled((v) => !v)}
              label="Limit number of times this discount can be used in total"
            >
              <div className="max-w-[140px]">
                <ValueStepperInput
                  ariaLabel="Total usage limit"
                  value={usageLimitTotal}
                  onChange={setUsageLimitTotal}
                  min={1}
                  step={1}
                />
              </div>
            </CheckCircle>

            <CheckCircle
              checked={oncePerCustomer}
              onToggle={() => setOncePerCustomer((v) => !v)}
              label="Limit to one use per customer"
              description="Tracked by email or phone number used at checkout."
            />
          </div>
        </SectionCard>

        {/* 6. Combinations */}
        <SectionCard
          title="Combinations"
          action={
            <div ref={combinationsRef} className="relative">
              <button
                type="button"
                onClick={() => setCombinationsOpen((v) => !v)}
                aria-label={
                  selectedCombinations.length > 0
                    ? "Edit combinations"
                    : "Add combinations"
                }
                aria-expanded={combinationsOpen}
                className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
                  selectedCombinations.length > 0 || combinationsOpen
                    ? "bg-neutral-200/80 text-neutral-800 hover:bg-neutral-200"
                    : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200/80 hover:text-neutral-900"
                }`}
              >
                {selectedCombinations.length > 0 ? (
                  <Pencil className="h-3.5 w-3.5" />
                ) : (
                  <PlusCircle className="h-4 w-4" />
                )}
              </button>

              {combinationsOpen && (
                <div
                  role="dialog"
                  aria-label="Allow this discount to combine with other discounts"
                  className="absolute right-0 top-[calc(100%+8px)] z-30 w-[min(390px,calc(100vw-2rem))] rounded-[16px] border border-neutral-200 bg-white p-4 shadow-[0_12px_32px_rgba(0,0,0,0.12)] lg:left-0 lg:right-auto lg:w-[360px] xl:w-[410px]"
                >
                  <p className="mb-3 text-[13px] font-semibold tracking-[-0.01em] text-neutral-900">
                    Allow this discount to combine with other discounts
                  </p>
                  <div className="space-y-3">
                    {(
                      [
                        {
                          key: "product",
                          title: "Product discounts",
                          description:
                            "Multiple can apply per order · One per product (best value wins)",
                        },
                        {
                          key: "order",
                          title: "Order discounts",
                          description: "Multiple can apply per order",
                        },
                        {
                          key: "shipping",
                          title: "Shipping discounts",
                          description:
                            "Only one can apply per order (best value wins)",
                        },
                      ] as const
                    ).map((option) => {
                      const checked = combinations[option.key];
                      return (
                        <button
                          key={option.key}
                          type="button"
                          onClick={() =>
                            setCombinations((prev) => ({
                              ...prev,
                              [option.key]: !prev[option.key],
                            }))
                          }
                          className="flex w-full items-start gap-2.5 text-left"
                        >
                          <span
                            className={`mt-0.5 flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded-[5px] border transition-colors ${
                              checked
                                ? "border-neutral-950 bg-neutral-950 text-white"
                                : "border-neutral-300 bg-white hover:border-neutral-400"
                            }`}
                          >
                            {checked && <Check className="h-3 w-3 stroke-[3]" />}
                          </span>
                          <span className="min-w-0">
                            <span className="block text-[13px] font-medium leading-snug text-neutral-900">
                              {option.title}
                            </span>
                            <span className="mt-0.5 block text-[11.5px] leading-snug text-neutral-500">
                              {option.description}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          }
        >
          {selectedCombinations.length === 0 ? (
            <p className="text-[12.5px] leading-relaxed text-neutral-800">
              This discount won&apos;t combine with other product, order, or
              shipping discounts in the customer&apos;s cart.
            </p>
          ) : (
            <div>
              <p className="text-[12.5px] leading-relaxed text-neutral-800">
                This discount can be combined with the following discounts in
                the customer&apos;s cart:
              </p>
              <div className="mt-3 overflow-hidden rounded-[12px] border border-neutral-200 divide-y divide-neutral-200">
                {selectedCombinations.map(
                  ({ key, title: itemTitle, description, icon: Icon }) => (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-3 px-3.5 py-3"
                    >
                      <div className="flex min-w-0 items-start gap-2.5">
                        <Icon className="mt-0.5 h-4 w-4 shrink-0 text-neutral-700" />
                        <div className="min-w-0">
                          <p className="text-[13px] font-medium leading-snug text-neutral-900">
                            {itemTitle}
                          </p>
                          <p className="mt-0.5 text-[11.5px] leading-snug text-neutral-500">
                            {description}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-md bg-neutral-100 px-1.5 text-[11.5px] font-medium text-neutral-500">
                          0
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setCombinations((prev) => ({
                              ...prev,
                              [key]: false,
                            }))
                          }
                          aria-label={`Remove ${itemTitle}`}
                          className="rounded-full p-1 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ),
                )}
              </div>
            </div>
          )}
        </SectionCard>

        {/* 7. Schedule */}
        <SectionCard title="Schedule">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative inline-flex h-9 min-w-[215px] items-center justify-between gap-3 rounded-[10px] border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 transition-colors hover:border-neutral-400">
              <span className="truncate">{formatScheduleLabel(startsAt)}</span>
              <span className="shrink-0 text-[12px] text-neutral-400">
                {timezoneLabel}
              </span>
              <input
                ref={startInputRef}
                type="datetime-local"
                aria-label="Start date and time"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                onClick={() => startInputRef.current?.showPicker?.()}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
            </div>

            {!showEndDate ? (
              <button
                type="button"
                onClick={() => setShowEndDate(true)}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-neutral-100 px-3.5 text-[12px] font-medium text-neutral-800 transition-colors hover:bg-neutral-200/80"
              >
                <Plus className="h-3.5 w-3.5 text-neutral-600" />
                Set end date
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <div className="relative inline-flex h-9 min-w-[215px] items-center justify-between gap-3 rounded-[10px] border border-neutral-300 bg-white px-3 text-[13px] text-neutral-900 transition-colors hover:border-neutral-400">
                  <span
                    className={`truncate ${endsAt ? "text-neutral-900" : "text-neutral-400"}`}
                  >
                    {endsAt ? formatScheduleLabel(endsAt) : "Select end date"}
                  </span>
                  <span className="shrink-0 text-[12px] text-neutral-400">
                    {timezoneLabel}
                  </span>
                  <input
                    ref={endInputRef}
                    type="datetime-local"
                    aria-label="End date and time"
                    value={endsAt}
                    onChange={(e) => setEndsAt(e.target.value)}
                    onClick={() => endInputRef.current?.showPicker?.()}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowEndDate(false);
                    setEndsAt("");
                  }}
                  aria-label="Remove end date"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </SectionCard>
        </div>

        {/* Right side — Live summary card */}
        <aside className="lg:sticky lg:top-6">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-[13px] font-semibold tracking-[-0.01em] text-neutral-900">
              Summary
            </h2>
          </div>

          <div className="overflow-hidden rounded-[14px] border border-neutral-200/90 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            {/* Header: Code / Title + Method badge */}
            <div className="border-b border-neutral-100 bg-neutral-50/70 px-4 py-3.5">
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0 flex-1">
                  <p
                    className={`break-words leading-snug ${
                      summaryHasHeadingValue
                        ? type === "CODE"
                          ? "font-mono text-[14px] font-semibold uppercase tracking-wide text-neutral-950"
                          : "text-[14.5px] font-semibold tracking-[-0.01em] text-neutral-950"
                        : "text-[13.5px] font-medium text-neutral-400"
                    }`}
                  >
                    {summaryHeading}
                  </p>
                </div>

                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                    summaryHasHeadingValue
                      ? "bg-neutral-900 text-white"
                      : "bg-neutral-200/80 text-neutral-600"
                  }`}
                >
                  {summaryMethodLabel}
                </span>
              </div>

              {summaryValueText && (
                <div className="mt-2.5 inline-flex items-center rounded-md border border-emerald-200/80 bg-emerald-50 px-2.5 py-1 text-[12px] font-medium text-emerald-800">
                  {summaryValueText}
                </div>
              )}
            </div>

            {/* Type */}
            <div className="border-b border-neutral-100 px-4 py-3.5">
              <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.04em] text-neutral-400">
                Type
              </h3>
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-neutral-600">
                  <MethodIcon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium leading-tight text-neutral-900">
                    {METHOD_TITLES[method]}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-neutral-500">
                    {METHOD_CATEGORY_LABELS[method]}
                  </p>
                </div>
              </div>
            </div>

            {/* Details */}
            <div className="px-4 py-3.5">
              <h3 className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-neutral-400">
                Details
              </h3>
              <ul className="space-y-2.5 text-[12.5px] leading-snug text-neutral-700">
                {summaryDetailRows.map(({ key, icon: Icon, text }) => (
                  <li key={key} className="flex items-start gap-2.5">
                    <Icon className="mt-[2px] h-3.5 w-3.5 shrink-0 text-neutral-400" />
                    <span className="min-w-0">{text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </aside>
      </div>

      {/* Browse Modal */}
      {browseOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-neutral-900/40 backdrop-blur-xs"
            onClick={() => setBrowseOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            className="relative z-10 flex max-h-[80vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-3.5">
              <h3 className="text-[14px] font-semibold text-neutral-900">
                {browseMode === "COLLECTION"
                  ? "Select collections"
                  : "Select products"}
              </h3>
              <button
                type="button"
                onClick={() => setBrowseOpen(false)}
                aria-label="Close"
                className="rounded-full p-1 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="border-b border-neutral-100 px-5 py-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  value={browseSearch}
                  onChange={(e) => setBrowseSearch(e.target.value)}
                  placeholder={
                    browseMode === "COLLECTION"
                      ? "Search collections"
                      : "Search products"
                  }
                  className="h-9 w-full rounded-[10px] border border-neutral-300 bg-white pl-8 pr-3 text-[13px] outline-none focus:border-neutral-500"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-2">
              {filteredBrowseItems.length === 0 ? (
                <p className="py-8 text-center text-[12.5px] text-neutral-400">
                  No{" "}
                  {browseMode === "COLLECTION" ? "collections" : "products"}{" "}
                  found.
                </p>
              ) : (
                filteredBrowseItems.map((item) => {
                  const itemId = String(item.id);
                  const checked = browseDraftIds.includes(itemId);
                  return (
                    <button
                      key={itemId}
                      type="button"
                      onClick={() => toggleId(setBrowseDraftIds, itemId)}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-[13px] text-neutral-800 hover:bg-neutral-50"
                    >
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          checked
                            ? "border-neutral-950 bg-neutral-950 text-white"
                            : "border-neutral-300 bg-white"
                        }`}
                      >
                        {checked && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-between border-t border-neutral-200 px-5 py-3">
              <span className="text-[12px] text-neutral-500">
                {browseDraftIds.length} selected
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBrowseOpen(false)}
                  className="h-8 rounded-full border border-neutral-300 px-3.5 text-[12px] font-medium text-neutral-700 hover:bg-neutral-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmBrowseSelection}
                  className="h-8 rounded-full bg-neutral-950 px-4 text-[12px] font-medium text-white hover:bg-neutral-800"
                >
                  Add
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}

function NewDiscountPageContent() {
  const searchParams = useSearchParams();
  const queryMethod = searchParams.get("method") as ApiDiscountMethod | null;
  const initialMethod: ApiDiscountMethod =
    queryMethod &&
    ["PRODUCT", "ORDER", "BUY_X_GET_Y", "FREE_SHIPPING"].includes(queryMethod)
      ? queryMethod
      : "PRODUCT";

  return <DiscountBuilder key={initialMethod} />;
}

export default function NewDiscountPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex items-center justify-center py-24 text-sm text-neutral-500">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      }
    >
      <NewDiscountPageContent />
    </React.Suspense>
  );
}
