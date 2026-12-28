import {
  useMutation,
  useQueryClient,
  type UseMutationOptions,
} from "@tanstack/react-query";
import { ApiError } from "@/lib/api-client";
import {
  createProduct,
  type ApiProductDetail,
  type ApiProductStatus,
  type CreateProductPayload,
} from "./products.api";

export interface AdminProductsListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: ApiProductStatus;
}

export const adminProductsQueryKeys = {
  all: ["admin-products"] as const,
  lists: () => [...adminProductsQueryKeys.all, "list"] as const,
  list: (params: AdminProductsListParams) =>
    [...adminProductsQueryKeys.lists(), params] as const,
  details: () => [...adminProductsQueryKeys.all, "detail"] as const,
  detail: (idOrSlug: number | string) =>
    [...adminProductsQueryKeys.details(), String(idOrSlug)] as const,
};

export function getProductMutationErrorMessage(
  err: unknown,
  action: "create" | "update",
): string {
  const verb = action === "create" ? "create" : "update";

  if (err instanceof ApiError) {
    if (err.status === 0) {
      return "Unable to reach the server. Please check your connection and try again.";
    }
    if (err.status === 400 || err.status === 422) {
      return err.message.trim() || "Validation failed. Please review your product details.";
    }
    if (err.status === 401) {
      return `Authentication required. Please sign in with your admin account to ${verb} products.`;
    }
    if (err.status === 403) {
      return `You do not have permission to ${verb} products.`;
    }
    if (err.status === 409) {
      return err.message.trim() || "A product with the same unique value (slug or SKU) already exists.";
    }
    if (err.status >= 500) {
      return `Server error while trying to ${verb} the product. Please try again later.`;
    }
    if (err.message.trim()) {
      return err.message;
    }
  }

  return `An unexpected error occurred while ${verb === "create" ? "creating" : "updating"} the product.`;
}

export type UseCreateProductOptions = Omit<
  UseMutationOptions<ApiProductDetail, Error, CreateProductPayload>,
  "mutationFn"
>;

export function useCreateProduct(options?: UseCreateProductOptions) {
  const queryClient = useQueryClient();

  return useMutation<ApiProductDetail, Error, CreateProductPayload>({
    mutationFn: createProduct,
    ...options,
    onSuccess: async (data, variables, onMutateResult, context) => {
      await queryClient.invalidateQueries({
        queryKey: adminProductsQueryKeys.all,
        refetchType: "active",
      });
      await options?.onSuccess?.(data, variables, onMutateResult, context);
    },
  });
}
