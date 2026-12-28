import { ApiError, apiRequest, clearClientCsrfToken } from "@/lib/api-client";

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName?: string;
}

export interface LoginResponse {
  user: AuthenticatedUser;
  expires_in: number;
}

export function fetchCurrentUser(signal?: AbortSignal): Promise<AuthenticatedUser> {
  return apiRequest<AuthenticatedUser>("/api/auth/me", { method: "GET", signal });
}

export function loginAdmin(
  email: string,
  password: string
): Promise<LoginResponse> {
  return apiRequest<LoginResponse>("/api/auth/login", {
    method: "POST",
    body: { email, password },
    skipAuth: true,
  });
}

export async function logoutAdmin(): Promise<void> {
  try {
    await apiRequest<{ message: string }>("/api/auth/logout", {
      method: "POST",
      skipAuth: true,
    });
  } catch (err) {
    if (!(err instanceof ApiError && err.status === 401)) {
      throw err;
    }
  } finally {
    clearClientCsrfToken();
  }
  if (typeof window !== "undefined") {
    window.location.replace("/admin/login");
  }
}
