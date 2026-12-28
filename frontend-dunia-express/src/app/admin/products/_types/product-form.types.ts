import type { MediaItem } from "@/components/common/media-upload";

export interface ProductVariantOption {
  name: string;
  values: string[];
}

export interface ProductVariantInput {
  id?: string;
  sku: string;
  barcode?: string;
  price: string;
  compareAtPrice?: string;
  quantity: string;
  label?: string;
  buyAmount?: string;
  taxAmount?: string;
  image?: string | null;
  locationId?: string;
  onHand?: string;
  optionValues?: Array<{ name: string; value: string }>;
  unitPrice?: {
    totalAmount: string;
    baseMeasureAmount: string;
    unit: string;
    subUnit: string;
  } | null;
  imageFile?: File;
}

export const PRODUCT_WEIGHT_UNITS = [
  { value: "kg", label: "kg" },
  { value: "g", label: "g" },
  { value: "lb", label: "lb" },
  { value: "oz", label: "oz" },
] as const;

export interface ProductFormValues {
  title: string;
  description: string;
  media: MediaItem[];
  category: string;
  price: string;
  compareAtPrice: string;
  costPerItem: string;
  unitPriceEnabled: boolean;
  unitPriceTotalAmount: string;
  unitPriceTotalUnit: string;
  unitPriceBaseMeasureAmount: string;
  unitPriceUnit: string;
  chargeTax: boolean;
  inventoryTracked: boolean;
  sellOutOfStock: boolean;
  sku: string;
  barcode: string;
  locationQuantity: string;
  isPhysicalProduct: boolean;
  weight: string;
  weightUnit: string;
  packageType: string;
  countryOfOrigin: string;
  hsCode: string;
  status: "active" | "draft" | "archived";
  featured: boolean;
  salesChannels: string[];
  productType: string;
  vendor: string;
  collections: string[];
  tags: string[];
  themeTemplate: string;
  seoTitle?: string;
  seoDescription?: string;
  seoHandle?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  variants?: ProductVariantInput[];
}

export const INITIAL_PRODUCT_FORM_VALUES: ProductFormValues = {
  title: "",
  description: "",
  media: [],
  category: "",
  price: "",
  compareAtPrice: "",
  costPerItem: "",
  unitPriceEnabled: false,
  unitPriceTotalAmount: "",
  unitPriceTotalUnit: "g",
  unitPriceBaseMeasureAmount: "1",
  unitPriceUnit: "kg",
  chargeTax: true,
  inventoryTracked: true,
  sellOutOfStock: false,
  sku: "",
  barcode: "",
  locationQuantity: "0",
  isPhysicalProduct: true,
  weight: "0.0",
  weightUnit: "kg",
  packageType: "default",
  countryOfOrigin: "",
  hsCode: "",
  status: "active",
  featured: false,
  salesChannels: ["online-store", "pos"],
  productType: "",
  vendor: "",
  collections: [],
  tags: [],
  themeTemplate: "default",
  seoTitle: "",
  seoDescription: "",
  seoHandle: "",
  ogTitle: "",
  ogDescription: "",
  ogImage: "",
  variants: [],
};
