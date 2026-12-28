export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000"
)
  .replace(/\/+$/, "")
  .replace(/\/api$/i, "");

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const AUTH_NO_REFRESH_PATHS = new Set([
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/refresh",
  "/api/auth/logout",
]);

let inMemoryCsrfToken: string | null = null;
let refreshPromise: Promise<boolean> | null = null;

function readCsrfCookie(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((entry) => entry.startsWith("csrfToken="));
  if (!match) return null;
  const value = decodeURIComponent(match.slice("csrfToken=".length));
  return value.trim() || null;
}

function getCsrfToken(): string | null {
  return readCsrfCookie() ?? inMemoryCsrfToken;
}

function captureCsrfHeader(response: Response): void {
  const token = response.headers.get("x-csrf-token");
  if (token && token.trim()) {
    inMemoryCsrfToken = token.trim();
  }
}

export function clearClientCsrfToken(): void {
  inMemoryCsrfToken = null;
}

export function resolveMediaUrl(url: string | null | undefined): string {
  if (!url) return "";
  if (
    url.startsWith("http://") ||
    url.startsWith("https://") ||
    url.startsWith("blob:") ||
    url.startsWith("data:")
  ) {
    return url;
  }
  const normalized = url.startsWith("/") ? url : `/${url}`;
  return `${API_BASE_URL}${normalized}`;
}

export class ApiError extends Error {
  readonly status: number;
  readonly details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

interface StandardApiResponse<T> {
  success?: boolean;
  data?: T;
  error?: string;
  message?: string | string[];
}

function extractErrorMessage(
  payload: StandardApiResponse<unknown> | null,
  fallbackStatus: number
): string {
  if (payload) {
    if (typeof payload.error === "string" && payload.error.trim()) {
      return payload.error;
    }
    if (Array.isArray(payload.message) && payload.message.length > 0) {
      return payload.message.join("; ");
    }
    if (typeof payload.message === "string" && payload.message.trim()) {
      return payload.message;
    }
  }
  if (fallbackStatus === 401) {
    return "Your session has expired or you are not signed in. Please sign in to continue.";
  }
  if (fallbackStatus === 403) {
    return "You do not have permission to perform this action.";
  }
  return `Request failed with status ${fallbackStatus}`;
}

async function performRefreshRequest(): Promise<boolean> {
  try {
    const headers = new Headers();
    const csrfToken = getCsrfToken();
    if (csrfToken) {
      headers.set("X-CSRF-Token", csrfToken);
    }

    const res = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
      method: "POST",
      headers,
      credentials: "include",
    });
    captureCsrfHeader(res);
    return res.ok;
  } catch {
    return false;
  }
}

async function tryRefreshAccessToken(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = performRefreshRequest().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

export interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  skipAuth?: boolean;
  preserveEnvelope?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const {
    body,
    headers: customHeaders,
    skipAuth = false,
    preserveEnvelope = false,
    ...rest
  } = options;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const pathWithoutQuery = normalizedPath.split("?")[0];
  const url = `${API_BASE_URL}${normalizedPath}`;

  const execute = async (): Promise<Response> => {
    const headers = new Headers(customHeaders);
    const method = (rest.method || "GET").toUpperCase();
    const isFormData =
      typeof FormData !== "undefined" && body instanceof FormData;

    if (!isFormData && body !== undefined && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    if (MUTATING_METHODS.has(method) && !headers.has("X-CSRF-Token")) {
      const csrfToken = getCsrfToken();
      if (csrfToken) {
        headers.set("X-CSRF-Token", csrfToken);
      }
    }

    try {
      const res = await fetch(url, {
        ...rest,
        cache: rest.cache ?? "no-store",
        headers,
        credentials: "include",
        body:
          body === undefined
            ? undefined
            : isFormData
              ? (body as FormData)
              : JSON.stringify(body),
      });
      captureCsrfHeader(res);
      return res;
    } catch {
      throw new ApiError(
        "Unable to reach the server. Please check your connection and make sure the backend API is running.",
        0
      );
    }
  };

  let response = await execute();

  const shouldAttemptRefresh =
    response.status === 401 &&
    !skipAuth &&
    !AUTH_NO_REFRESH_PATHS.has(pathWithoutQuery);

  if (shouldAttemptRefresh) {
    const refreshed = await tryRefreshAccessToken();
    if (refreshed) {
      response = await execute();
    } else {
      clearClientCsrfToken();
      if (
        typeof window !== "undefined" &&
        window.location.pathname.startsWith("/admin") &&
        window.location.pathname !== "/admin/login"
      ) {
        const currentPath = `${window.location.pathname}${window.location.search}`;
        window.location.replace(`/admin/login?next=${encodeURIComponent(currentPath)}`);
      }
    }
  }

  let parsed: StandardApiResponse<T> | null = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      parsed = (await response.json()) as StandardApiResponse<T>;
    } catch {
      parsed = null;
    }
  }

  if (!response.ok || (parsed && parsed.success === false)) {
    throw new ApiError(
      extractErrorMessage(parsed, response.status),
      response.status,
      parsed
    );
  }

  if (!preserveEnvelope && parsed && typeof parsed === "object" && "data" in parsed) {
    return parsed.data as T;
  }

  return parsed as T;
}
