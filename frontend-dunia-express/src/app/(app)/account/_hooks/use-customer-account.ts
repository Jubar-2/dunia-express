"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api-client";
import { fetchCustomerProfile, logoutCustomer } from "../_api";
import type { CustomerProfile } from "../_types";

export const customerAccountQueryKey = ["customer-account", "me"] as const;

export function useCustomerProfile() {
  return useQuery<CustomerProfile | null, Error>({
    queryKey: customerAccountQueryKey,
    queryFn: ({ signal }) => fetchCustomerProfile(signal),
    retry: (failureCount, error) => {
      if (error instanceof ApiError && error.status === 401) {
        return false;
      }
      return failureCount < 1;
    },
    staleTime: 60 * 1000,
  });
}

export function useLogoutCustomerMutation() {
  const queryClient = useQueryClient();

  return useMutation<void, Error>({
    mutationFn: logoutCustomer,
    onSuccess: () => {
      queryClient.setQueryData<CustomerProfile | null>(
        customerAccountQueryKey,
        null,
      );
    },
  });
}
