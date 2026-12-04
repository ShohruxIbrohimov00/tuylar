"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, unwrap, type Schemas } from "./client";
import { ApiError } from "./errors";
import { useSession } from "./hooks";

export const bizKeys = {
  vendor: ["biz", "vendor"] as const,
  stats: ["biz", "stats"] as const,
  inquiries: (status: string | null, page: number) => ["biz", "inquiries", status, page] as const,
  reviews: (page: number) => ["biz", "reviews", page] as const,
};

/** Profil yo'q bo'lsa `null` (backend 404 VENDOR_NOT_FOUND qaytaradi) */
export function useOwnVendor() {
  const session = useSession();
  return useQuery({
    queryKey: bizKeys.vendor,
    queryFn: async () => {
      try {
        return await unwrap(api.GET("/api/v1/me/vendor"));
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }
    },
    enabled: session === "authenticated",
  });
}

function useVendorMutation<TVars>(fn: (vars: TVars) => Promise<Schemas["VendorOwnerOut"]>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (vendor) => {
      queryClient.setQueryData(bizKeys.vendor, vendor);
      // Rol o'zgargan bo'lishi mumkin (couple → vendor)
      queryClient.invalidateQueries({ queryKey: ["me"] });
    },
  });
}

/** Profil ichidagi ro'yxatlar (zal, paket, rasm) o'zgarganda profilni qayta olish */
function useRefreshVendor() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: bizKeys.vendor });
}

export const useCreateVendor = () =>
  useVendorMutation((body: Schemas["VendorCreate"]) => unwrap(api.POST("/api/v1/me/vendor", { body })));
export const useUpdateVendor = () =>
  useVendorMutation((body: Schemas["VendorUpdate"]) => unwrap(api.PATCH("/api/v1/me/vendor", { body })));
export const useSubmitVendor = () => useVendorMutation(() => unwrap(api.POST("/api/v1/me/vendor/submit")));
export const useSetFeatures = () =>
  useVendorMutation((featureIds: number[]) => unwrap(api.PUT("/api/v1/me/vendor/features", { body: { featureIds } })));
export const useSetVenue = () =>
  useVendorMutation((body: Schemas["VenueIn"]) => unwrap(api.PUT("/api/v1/me/vendor/venue", { body })));
export const useAddPortfolio = () =>
  useVendorMutation((body: Schemas["PortfolioIn"]) => unwrap(api.POST("/api/v1/me/vendor/portfolio", { body })));

export function useDeletePortfolio() {
  const refresh = useRefreshVendor();
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(api.DELETE("/api/v1/me/vendor/portfolio/{item_id}", { params: { path: { item_id: id } } })),
    onSuccess: refresh,
  });
}

export function useSaveHall() {
  const refresh = useRefreshVendor();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: Schemas["HallIn"] }) =>
      id
        ? unwrap(api.PUT("/api/v1/me/vendor/halls/{hall_id}", { params: { path: { hall_id: id } }, body }))
        : unwrap(api.POST("/api/v1/me/vendor/halls", { body })),
    onSuccess: refresh,
  });
}

export function useDeleteHall() {
  const refresh = useRefreshVendor();
  return useMutation({
    mutationFn: (id: string) => unwrap(api.DELETE("/api/v1/me/vendor/halls/{hall_id}", { params: { path: { hall_id: id } } })),
    onSuccess: refresh,
  });
}

export function useSaveService() {
  const refresh = useRefreshVendor();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: Schemas["ServiceIn"] }) =>
      id
        ? unwrap(api.PATCH("/api/v1/me/vendor/services/{service_id}", { params: { path: { service_id: id } }, body }))
        : unwrap(api.POST("/api/v1/me/vendor/services", { body })),
    onSuccess: refresh,
  });
}

export function useDeleteService() {
  const refresh = useRefreshVendor();
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(api.DELETE("/api/v1/me/vendor/services/{service_id}", { params: { path: { service_id: id } } })),
    onSuccess: refresh,
  });
}

export const useSetAttributes = () =>
  useVendorMutation((values: Record<string, never>) => unwrap(api.PUT("/api/v1/me/vendor/attributes", { body: { values } })));

export const useSetDeliveryZones = () =>
  useVendorMutation((body: Schemas["DeliveryZonesIn"]) => unwrap(api.PUT("/api/v1/me/vendor/delivery-zones", { body })));

export function useSetBusyDates() {
  const refresh = useRefreshVendor();
  return useMutation({
    mutationFn: (body: Schemas["BusyDatesIn"]) => unwrap(api.PUT("/api/v1/me/vendor/busy-dates", { body })),
    onSuccess: refresh,
  });
}

export function useVendorStats() {
  const session = useSession();
  return useQuery({
    queryKey: bizKeys.stats,
    queryFn: () => unwrap(api.GET("/api/v1/me/vendor/stats")),
    enabled: session === "authenticated",
  });
}

export function useVendorInquiries(status: Schemas["InquiryStatus"] | null, page: number, enabled: boolean) {
  return useQuery({
    queryKey: bizKeys.inquiries(status, page),
    queryFn: () =>
      unwrap(
        api.GET("/api/v1/me/vendor/inquiries", { params: { query: { status, page, pageSize: 20 } } }),
      ),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useSetInquiryStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: Schemas["InquiryStatus"] }) =>
      unwrap(
        api.PATCH("/api/v1/me/vendor/inquiries/{inquiry_id}", { params: { path: { inquiry_id: id } }, body: { status } }),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["biz", "inquiries"] });
      queryClient.invalidateQueries({ queryKey: bizKeys.stats });
    },
  });
}

export function useVendorReviews(page: number, enabled: boolean) {
  return useQuery({
    queryKey: bizKeys.reviews(page),
    queryFn: () => unwrap(api.GET("/api/v1/me/vendor/reviews", { params: { query: { page, pageSize: 10 } } })),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useReplyReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, text }: { id: string; text: string }) =>
      unwrap(api.POST("/api/v1/me/vendor/reviews/{review_id}/reply", { params: { path: { review_id: id } }, body: { text } })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["biz", "reviews"] }),
  });
}
