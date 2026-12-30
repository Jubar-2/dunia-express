import axios from "axios";
import { axiosInstance } from "./axios";

export interface ApiCategoryItem {
  id: string;
  title: string;
  label: string;
  image: string | null;
  color: string | null;
  parentId: string | null;
  layer: number;
  metaTitle?: string | null;
  metaDescription?: string | null;
  metaKeywords?: string | null;
  productsCount: number;
  childrenCount: number;
}

interface CategoriesApiEnvelope {
  success?: boolean;
  data?: ApiCategoryItem[] | { items?: ApiCategoryItem[] };
  items?: ApiCategoryItem[];
}

function sanitizeCategoriesError(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const status = err.response?.status;
    if (status === 404) {
      return "Categories could not be found.";
    }
    if (status && status >= 500) {
      return "Unable to load categories right now. Please try again.";
    }
    if (err.code === "ECONNABORTED") {
      return "Category request timed out. Please try again.";
    }
    if (!err.response) {
      return "Unable to reach the categories service.";
    }
  }
  return "Failed to load categories.";
}

export async function fetchCategories(): Promise<ApiCategoryItem[]> {
  try {
    const response =
      await axiosInstance.get<CategoriesApiEnvelope | ApiCategoryItem[]>(
        "/categories",
        {
          headers: {
            "Cache-Control": "no-store, no-cache, must-revalidate",
            Pragma: "no-cache",
          },
        },
      );
    const payload = response.data;

    if (Array.isArray(payload)) {
      return payload;
    }

    if (payload && typeof payload === "object") {
      if (Array.isArray(payload.data)) {
        return payload.data;
      }
      if (
        payload.data &&
        typeof payload.data === "object" &&
        Array.isArray(payload.data.items)
      ) {
        return payload.data.items;
      }
      if (Array.isArray(payload.items)) {
        return payload.items;
      }
    }

    return [];
  } catch (err) {
    throw new Error(sanitizeCategoriesError(err));
  }
}

