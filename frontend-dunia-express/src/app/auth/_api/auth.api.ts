import { apiRequest } from "@/lib/api-client";

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName?: string;
}

export function fetchCurrentUser(signal?: AbortSignal): Promise<AuthenticatedUser> {
  return apiRequest<AuthenticatedUser>("/api/auth/me", { method: "GET", signal });
}
