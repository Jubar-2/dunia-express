import axios from "axios";

export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api"
).replace(/\/+$/, "");

export const INTERNAL_API_URL = (
  process.env.API_INTERNAL_URL || API_URL
).replace(/\/+$/, "");

export const API_ORIGIN = API_URL.replace(/\/api$/i, "");

export const axiosInstance = axios.create({
  baseURL: typeof window === "undefined" ? INTERNAL_API_URL : API_URL,
  timeout: 15000,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

export function resolveApiMediaUrl(url: string | null | undefined): string {
  if (!url) return "";
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("blob:") ||
    trimmed.startsWith("data:")
  ) {
    return trimmed;
  }
  const normalized = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `${API_ORIGIN}${normalized}`;
}
