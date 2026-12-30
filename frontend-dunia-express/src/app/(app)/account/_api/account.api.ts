import { ApiError, apiRequest, clearClientCsrfToken } from "@/lib/api-client";
import type { CustomerProfile } from "../_types";

const CUSTOMER_ME_ENDPOINT = "/api/customer-auth/me";
const CUSTOMER_REFRESH_ENDPOINT = "/api/customer-auth/refresh";
const CUSTOMER_LOGOUT_ENDPOINT = "/api/customer-auth/logout";

let customerRefreshPromise: Promise<boolean> | null = null;

async function refreshCustomerSession(): Promise<boolean> {
  if (!customerRefreshPromise) {
    customerRefreshPromise = apiRequest<{ expires_in: number }>(
      CUSTOMER_REFRESH_ENDPOINT,
      {
        method: "POST",
        skipAuth: true,
      },
    )
      .then(() => true)
      .catch(() => false)
      .finally(() => {
        customerRefreshPromise = null;
      });
  }
  return customerRefreshPromise;
}

export async function fetchCustomerProfile(
  signal?: AbortSignal,
): Promise<CustomerProfile> {
  try {
    return await apiRequest<CustomerProfile>(CUSTOMER_ME_ENDPOINT, {
      method: "GET",
      signal,
      skipAuth: true,
    });
  } catch (err) {
    if (err instanceof ApiError && err.status === 401 && !signal?.aborted) {
      const refreshed = await refreshCustomerSession();
      if (refreshed) {
        return apiRequest<CustomerProfile>(CUSTOMER_ME_ENDPOINT, {
          method: "GET",
          signal,
          skipAuth: true,
        });
      }
    }
    throw err;
  }
}

export async function logoutCustomer(): Promise<void> {
  try {
    await apiRequest<{ message: string }>(CUSTOMER_LOGOUT_ENDPOINT, {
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
}
