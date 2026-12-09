export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000"
).replace(/\/+$/, "");

const TOKEN_STORAGE_KEYS = ["access_token", "accessToken"] as const;

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  for (const key of TOKEN_STORAGE_KEYS) {
    const val = window.localStorage.getItem(key);
    if (val && val.trim()) return val.trim();
  }
  return null;
}

export function setAccessToken(token: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem("access_token", token);
}

export function clearAccessToken(): void {
  if (typeof window === "undefined") return;
  for (const key of TOKEN_STORAGE_KEYS) {
    window.localStorage.removeItem(key);
  }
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

async function tryRefreshAccessToken(): Promise<string | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
      method: "POST",
      credentials: "include",
    });
    if (!res.ok) return null;
    const json = (await res.json()) as StandardApiResponse<{
      access_token?: string;
    }> & { access_token?: string };
    const newToken = json?.data?.access_token ?? json?.access_token;
    if (newToken) {
      setAccessToken(newToken);
      return newToken;
    }
    return null;
  } catch {
    return null;
  }
}

export interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  skipAuth?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const { body, headers: customHeaders, skipAuth = false, ...rest } = options;
  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;

  const execute = async (overrideToken?: string | null): Promise<Response> => {
    const headers = new Headers(customHeaders);
    const isFormData =
      typeof FormData !== "undefined" && body instanceof FormData;

    if (!isFormData && body !== undefined && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    if (!skipAuth) {
      const token = overrideToken ?? getAccessToken();
      if (token && !headers.has("Authorization")) {
        headers.set("Authorization", `Bearer ${token}`);
      }
    }

    try {
      return await fetch(url, {
        ...rest,
        headers,
        credentials: "include",
        body:
          body === undefined
            ? undefined
            : isFormData
              ? (body as FormData)
              : JSON.stringify(body),
      });
    } catch {
      throw new ApiError(
        "Unable to reach the server. Please check your connection and make sure the backend API is running.",
        0
      );
    }
  };

  let response = await execute();

  if (response.status === 401 && !skipAuth) {
    const refreshed = await tryRefreshAccessToken();
    if (refreshed) {
      response = await execute(refreshed);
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

  if (parsed && typeof parsed === "object" && "data" in parsed) {
    return parsed.data as T;
  }

  return parsed as T;
}

