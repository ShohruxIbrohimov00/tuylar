"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, unwrap, type Schemas } from "./client";
import { useSession } from "./hooks";

export const weddingVendorKeys = {
  list: (weddingId: string) => ["wedding", weddingId, "vendors"] as const,
};

export function useWeddingVendors(weddingId: string) {
  const session = useSession();
  return useQuery({
    queryKey: weddingVendorKeys.list(weddingId),
    queryFn: () =>
      unwrap(api.GET("/api/v1/weddings/{wedding_id}/vendors", { params: { path: { wedding_id: weddingId } } })),
    enabled: session === "authenticated",
  });
}

export function useAddWeddingVendor(weddingId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Schemas["WeddingVendorIn"]) =>
      unwrap(api.POST("/api/v1/weddings/{wedding_id}/vendors", { params: { path: { wedding_id: weddingId } }, body })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: weddingVendorKeys.list(weddingId) }),
  });
}

export function useUpdateWeddingVendor(weddingId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: Schemas["WeddingVendorUpdate"] }) =>
      unwrap(
        api.PATCH("/api/v1/weddings/{wedding_id}/vendors/{item_id}", {
          params: { path: { wedding_id: weddingId, item_id: id } },
          body,
        }),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: weddingVendorKeys.list(weddingId) }),
  });
}

export function useDeleteWeddingVendor(weddingId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        api.DELETE("/api/v1/weddings/{wedding_id}/vendors/{item_id}", {
          params: { path: { wedding_id: weddingId, item_id: id } },
        }),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: weddingVendorKeys.list(weddingId) }),
  });
}

/** Katalogdan istalgan toʻyga qoʻshish (toʻy tanlanganda ID beriladi) */
export function useAddCatalogVendor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ weddingId, vendorId }: { weddingId: string; vendorId: string }) =>
      unwrap(api.POST("/api/v1/weddings/{wedding_id}/vendors", { params: { path: { wedding_id: weddingId } }, body: { vendorId, status: "considering" } })),
    onSuccess: (_d, { weddingId }) => queryClient.invalidateQueries({ queryKey: weddingVendorKeys.list(weddingId) }),
  });
}

/** Mutaxassis narxini toʻy budjetiga xarajat sifatida qoʻshadi/yangilaydi */
export function useSetVendorBudget(weddingId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: Schemas["WeddingVendorBudgetIn"] }) =>
      unwrap(
        api.PUT("/api/v1/weddings/{wedding_id}/vendors/{item_id}/budget", {
          params: { path: { wedding_id: weddingId, item_id: id } },
          body,
        }),
      ),
    // Budjet xulosasi, xarajatlar roʻyxati va bosh sahifa ham yangilansin
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["wedding", weddingId] }),
  });
}
