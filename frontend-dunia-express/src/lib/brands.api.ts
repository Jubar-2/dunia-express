import axios from "axios";
import { axiosInstance } from "./axios";

export interface ApiBrandItem {
  id: string;
  name: string;
  logo?: string | null;
  siteUrl?: string | null;
  status?: "active" | "inactive" | string;
  featured?: "featured" | "standard" | string;
  productsCount: number;
}

interface BrandsApiEnvelope {
  success?: boolean;
  data?: ApiBrandItem[] | { items?: ApiBrandItem[] };
  items?: ApiBrandItem[];
}

function sanitizeBrandsError(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const status = err.response?.status;
    if (status === 404) {
      return "Brands could not be found.";
    }
    if (status && status >= 500) {
      return "Unable to load brands right now. Please try again.";
    }
    if (err.code === "ECONNABORTED") {
      return "Brand request timed out. Please try again.";
    }
    if (!err.response) {
      return "Unable to reach the brands service.";
    }
  }
  return "Failed to load brands.";
}

export async function fetchBrands(): Promise<ApiBrandItem[]> {
  try {
    const response =
      await axiosInstance.get<BrandsApiEnvelope | ApiBrandItem[]>("/brands", {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
          Pragma: "no-cache",
        },
      });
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
    throw new Error(sanitizeBrandsError(err));
  }
}
