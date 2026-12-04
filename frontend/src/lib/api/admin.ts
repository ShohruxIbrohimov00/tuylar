"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, unwrap, type Schemas } from "./client";
import { useSession } from "./hooks";

type Role = Schemas["UserRole"];

export function useAdminStats(enabled: boolean) {
  const session = useSession();
  return useQuery({
    queryKey: ["admin", "stats"],
    queryFn: () => unwrap(api.GET("/api/v1/admin/stats")),
    enabled: enabled && session === "authenticated",
  });
}

export function useAdminUsers(q: string, role: Role | null, page: number, enabled: boolean) {
  return useQuery({
    queryKey: ["admin", "users", q, role, page],
    queryFn: () =>
      unwrap(api.GET("/api/v1/admin/users", { params: { query: { q: q || null, role, page, pageSize: 20 } } })),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: Schemas["AdminUserUpdate"] }) =>
      unwrap(api.PATCH("/api/v1/admin/users/{user_id}", { params: { path: { user_id: id } }, body })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin"] }),
  });
}

export function useAdminVendors(status: Schemas["VendorStatus"] | null, q: string, page: number, enabled: boolean) {
  return useQuery({
    queryKey: ["admin", "vendors", status, q, page],
    queryFn: () =>
      unwrap(api.GET("/api/v1/admin/vendors", { params: { query: { status, q: q || null, page, pageSize: 20 } } })),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useAdminVendor(id: string | null) {
  return useQuery({
    queryKey: ["admin", "vendor", id],
    queryFn: () => unwrap(api.GET("/api/v1/admin/vendors/{vendor_id}", { params: { path: { vendor_id: id! } } })),
    enabled: id !== null,
  });
}

type VendorAction = { id: string; action: "approve" } | { id: string; action: "reject" | "suspend"; reason: string };

export function useVendorAction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (v: VendorAction) => {
      const params = { params: { path: { vendor_id: v.id } } };
      if (v.action === "approve") return unwrap(api.POST("/api/v1/admin/vendors/{vendor_id}/approve", params));
      const body = { reason: v.reason };
      return v.action === "reject"
        ? unwrap(api.POST("/api/v1/admin/vendors/{vendor_id}/reject", { ...params, body }))
        : unwrap(api.POST("/api/v1/admin/vendors/{vendor_id}/suspend", { ...params, body }));
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin"] }),
  });
}

export function useVendorFlags() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: Schemas["VendorFlags"] }) =>
      unwrap(api.PATCH("/api/v1/admin/vendors/{vendor_id}/flags", { params: { path: { vendor_id: id } }, body })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin"] }),
  });
}

export function useAdminReviews(status: Schemas["ReviewStatus"], page: number, enabled: boolean) {
  return useQuery({
    queryKey: ["admin", "reviews", status, page],
    queryFn: () => unwrap(api.GET("/api/v1/admin/reviews", { params: { query: { status, page, pageSize: 20 } } })),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useReviewAction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, approve }: { id: string; approve: boolean }) => {
      const params = { params: { path: { review_id: id } } };
      return unwrap(
        approve
          ? api.POST("/api/v1/admin/reviews/{review_id}/approve", params)
          : api.POST("/api/v1/admin/reviews/{review_id}/reject", params),
      );
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin"] }),
  });
}

export function useAuditLogs(page: number, enabled: boolean) {
  return useQuery({
    queryKey: ["admin", "audit", page],
    queryFn: () => unwrap(api.GET("/api/v1/admin/audit-logs", { params: { query: { page, pageSize: 30 } } })),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useAdminCategories(enabled: boolean) {
  const session = useSession();
  return useQuery({
    queryKey: ["admin", "categories"],
    queryFn: () => unwrap(api.GET("/api/v1/admin/categories")),
    enabled: enabled && session === "authenticated",
  });
}

function useCategoryMutation<V>(fn: (v: V) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
      queryClient.invalidateQueries({ queryKey: ["categories"] }); // ommaviy katalog ham yangilansin
    },
  });
}

export const useCreateCategory = () =>
  useCategoryMutation((body: Schemas["AdminCategoryIn"]) => unwrap(api.POST("/api/v1/admin/categories", { body })));
export const useUpdateCategory = () =>
  useCategoryMutation(({ id, body }: { id: number; body: Schemas["AdminCategoryUpdate"] }) =>
    unwrap(api.PATCH("/api/v1/admin/categories/{category_id}", { params: { path: { category_id: id } }, body })));
export const useDeleteCategory = () =>
  useCategoryMutation((id: number) =>
    unwrap(api.DELETE("/api/v1/admin/categories/{category_id}", { params: { path: { category_id: id } } })));

export function useAdminAttributes(categoryId: number) {
  return useQuery({
    queryKey: ["admin", "categories", categoryId, "attributes"],
    queryFn: () =>
      unwrap(api.GET("/api/v1/admin/categories/{category_id}/attributes", { params: { path: { category_id: categoryId } } })),
  });
}

function useAttrMutation<V>(categoryId: number, fn: (v: V) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "categories", categoryId, "attributes"] });
      queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
  });
}

export const useCreateAttribute = (categoryId: number) =>
  useAttrMutation(categoryId, (body: Schemas["AdminAttributeIn"]) =>
    unwrap(api.POST("/api/v1/admin/categories/{category_id}/attributes", { params: { path: { category_id: categoryId } }, body })));
export const useUpdateAttribute = (categoryId: number) =>
  useAttrMutation(categoryId, ({ id, body }: { id: number; body: Schemas["AdminAttributeUpdate"] }) =>
    unwrap(api.PATCH("/api/v1/admin/category-attributes/{attribute_id}", { params: { path: { attribute_id: id } }, body })));
export const useDeleteAttribute = (categoryId: number) =>
  useAttrMutation(categoryId, (id: number) =>
    unwrap(api.DELETE("/api/v1/admin/category-attributes/{attribute_id}", { params: { path: { attribute_id: id } } })));
