"use client";

import { keepPreviousData, useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, unwrap, type Schemas } from "./client";
import { ApiError } from "./errors";
import { useSession } from "./hooks";
import type { Slot } from "@/lib/slots";

export type VendorFilters = {
  category: string | null;
  q: string;
  regionId: number | null;
  priceMax: number | null;
  capacity: number | null;
  venueTypeId: number | null;
  featureIds: number[];
  homeVisit: boolean;
  date: string;
  slot: Slot | "";
  /** Bo'lim xususiyatlari filtri: `genres:pop`, `seats>=7`, `with_driver:true` */
  attrs: string[];
  minRating: number | null;
  sort: "rating" | "price_asc" | "price_desc" | "new" | "popular";
  page: number;
};
export const CATALOG_PAGE_SIZE = 12;

export const marketKeys = {
  categories: ["categories"] as const,
  venueTypes: ["venue-types"] as const,
  features: ["features"] as const,
  list: (f: VendorFilters) => ["vendors", "list", f] as const,
  vendor: (slug: string) => ["vendors", "one", slug] as const,
  availability: (slug: string, month: string) => ["vendors", "availability", slug, month] as const,
  reviews: (slug: string, page: number) => ["vendors", "reviews", slug, page] as const,
  myReview: (slug: string) => ["vendors", "my-review", slug] as const,
  favIds: ["favorites", "ids"] as const,
  favorites: (page: number) => ["favorites", "list", page] as const,
  myInquiries: (page: number) => ["my-inquiries", page] as const,
};

const HOUR = 60 * 60 * 1000;

export function useCategories() {
  return useQuery({
    queryKey: marketKeys.categories,
    queryFn: () => unwrap(api.GET("/api/v1/categories")),
    staleTime: 5 * 60 * 1000, // admin boʻlim yoki xususiyat qoʻshsa tez yangilansin
  });
}

export function useVenueTypes() {
  return useQuery({
    queryKey: marketKeys.venueTypes,
    queryFn: () => unwrap(api.GET("/api/v1/venue-types")),
    staleTime: HOUR,
  });
}

export function useFeatures() {
  return useQuery({
    queryKey: marketKeys.features,
    queryFn: () => unwrap(api.GET("/api/v1/features")),
    staleTime: HOUR,
  });
}

export function useVendors(f: VendorFilters) {
  return useQuery({
    queryKey: marketKeys.list(f),
    queryFn: () =>
      unwrap(
        api.GET("/api/v1/vendors", {
          params: {
            query: {
              category: f.category,
              q: f.q || null,
              regionId: f.regionId,
              priceMax: f.priceMax,
              capacity: f.capacity,
              venueTypeId: f.venueTypeId,
              featureIds: f.featureIds,
              homeVisit: f.homeVisit || null,
              date: f.date || null,
              slot: f.date && f.slot ? f.slot : null,
              attrs: f.attrs,
              minRating: f.minRating,
              sort: f.sort,
              page: f.page,
              pageSize: CATALOG_PAGE_SIZE,
            },
          },
        }),
      ),
    placeholderData: keepPreviousData,
  });
}

export function useVendor(slug: string) {
  return useQuery({
    queryKey: marketKeys.vendor(slug),
    queryFn: () => unwrap(api.GET("/api/v1/vendors/{slug}", { params: { path: { slug } } })),
    retry: false,
  });
}

export function useAvailability(slug: string, month: string) {
  return useQuery({
    queryKey: marketKeys.availability(slug, month),
    queryFn: () =>
      unwrap(api.GET("/api/v1/vendors/{slug}/availability", { params: { path: { slug }, query: { month } } })),
    placeholderData: keepPreviousData,
  });
}

/** Bir nechta vendor bir vaqtda (solishtirish uchun); kesh `useVendor` bilan umumiy */
export function useVendorsMany(slugs: string[]) {
  return useQueries({
    queries: slugs.map((slug) => ({
      queryKey: marketKeys.vendor(slug),
      queryFn: () => unwrap(api.GET("/api/v1/vendors/{slug}", { params: { path: { slug } } })),
      retry: false,
    })),
  });
}

export function useAvailabilityMany(slugs: string[], month: string) {
  return useQueries({
    queries: slugs.map((slug) => ({
      queryKey: marketKeys.availability(slug, month),
      queryFn: () =>
        unwrap(api.GET("/api/v1/vendors/{slug}/availability", { params: { path: { slug }, query: { month } } })),
      enabled: !!month,
    })),
  });
}

export function useReviews(slug: string, page: number) {
  return useQuery({
    queryKey: marketKeys.reviews(slug, page),
    queryFn: () =>
      unwrap(api.GET("/api/v1/vendors/{slug}/reviews", { params: { path: { slug }, query: { page, pageSize: 10 } } })),
    placeholderData: keepPreviousData,
  });
}

/** Foydalanuvchining o'z sharhi; yo'q bo'lsa `null` */
export function useMyReview(slug: string) {
  const session = useSession();
  return useQuery({
    queryKey: marketKeys.myReview(slug),
    queryFn: async () => {
      try {
        return await unwrap(api.GET("/api/v1/vendors/{slug}/reviews/mine", { params: { path: { slug } } }));
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }
    },
    enabled: session === "authenticated",
  });
}

export function useCreateReview(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Schemas["ReviewCreate"]) =>
      unwrap(api.POST("/api/v1/vendors/{slug}/reviews", { params: { path: { slug } }, body })),
    onSuccess: (review) => queryClient.setQueryData(marketKeys.myReview(slug), review),
  });
}

export function useCreateInquiry(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Schemas["InquiryCreate"]) =>
      unwrap(api.POST("/api/v1/vendors/{slug}/inquiries", { params: { path: { slug } }, body })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["my-inquiries"] }),
  });
}

export function useFavoriteIds() {
  const session = useSession();
  return useQuery({
    queryKey: marketKeys.favIds,
    queryFn: () => unwrap(api.GET("/api/v1/me/favorites/ids")),
    enabled: session === "authenticated",
  });
}

export function useToggleFavorite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, on }: { id: string; on: boolean }) =>
      unwrap(
        on
          ? api.PUT("/api/v1/me/favorites/{vendor_id}", { params: { path: { vendor_id: id } } })
          : api.DELETE("/api/v1/me/favorites/{vendor_id}", { params: { path: { vendor_id: id } } }),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["favorites"] }),
  });
}

export function useFavorites(page: number) {
  const session = useSession();
  return useQuery({
    queryKey: marketKeys.favorites(page),
    queryFn: () => unwrap(api.GET("/api/v1/me/favorites", { params: { query: { page, pageSize: 12 } } })),
    enabled: session === "authenticated",
    placeholderData: keepPreviousData,
  });
}

export function useMyInquiries(page: number) {
  const session = useSession();
  return useQuery({
    queryKey: marketKeys.myInquiries(page),
    queryFn: () => unwrap(api.GET("/api/v1/me/inquiries", { params: { query: { page, pageSize: 20 } } })),
    enabled: session === "authenticated",
    placeholderData: keepPreviousData,
  });
}
