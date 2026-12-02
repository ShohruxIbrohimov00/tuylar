"use client";

import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { api, unwrap, type Schemas } from "./client";
import { useSession } from "./hooks";

/** Kelishuvlar: so'rov ichidagi yozishma, takliflar va bron (mijoz ham, vendor ham shu hooklardan foydalanadi). */
export const dealKeys = {
  unread: ["deals", "unread"] as const,
  thread: (id: string) => ["deals", "thread", id] as const,
};

export type Thread = Schemas["ThreadOut"];
export type Offer = Schemas["OfferOut"];

export function useDealsUnread() {
  const session = useSession();
  return useQuery({
    queryKey: dealKeys.unread,
    queryFn: () => unwrap(api.GET("/api/v1/inquiries/unread")),
    enabled: session === "authenticated",
    refetchInterval: 60_000,
  });
}

export function useThread(id: string) {
  const session = useSession();
  return useQuery({
    queryKey: dealKeys.thread(id),
    queryFn: () => unwrap(api.GET("/api/v1/inquiries/{inquiry_id}", { params: { path: { inquiry_id: id } } })),
    enabled: session === "authenticated",
    refetchInterval: 15_000, // ikkinchi tomon yozsa tez ko'rinsin
    retry: false,
  });
}

/** Bron to'y, budjet, ishlar va vendor kalendariga ta'sir qiladi — hammasi yangilanadi. */
function refreshAll(queryClient: QueryClient, id: string, thread?: Thread) {
  if (thread) queryClient.setQueryData(dealKeys.thread(id), thread);
  else queryClient.invalidateQueries({ queryKey: dealKeys.thread(id) });
  queryClient.invalidateQueries({ queryKey: dealKeys.unread });
  queryClient.invalidateQueries({ queryKey: ["my-inquiries"] });
  queryClient.invalidateQueries({ queryKey: ["biz"] });
  queryClient.invalidateQueries({ queryKey: ["wedding"] });
  queryClient.invalidateQueries({ queryKey: ["vendors", "availability"] });
}

const path = (id: string) => ({ params: { path: { inquiry_id: id } } });
const offerPath = (id: string, offerId: string) => ({ params: { path: { inquiry_id: id, offer_id: offerId } } });

export function useSendMessage(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (text: string) => unwrap(api.POST("/api/v1/inquiries/{inquiry_id}/messages", { ...path(id), body: { text } })),
    onSuccess: () => refreshAll(queryClient, id),
  });
}

export function useMakeOffer(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Schemas["OfferIn"]) => unwrap(api.POST("/api/v1/inquiries/{inquiry_id}/offers", { ...path(id), body })),
    onSuccess: () => refreshAll(queryClient, id),
  });
}

export function useAcceptOffer(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ offerId, weddingId }: { offerId: string; weddingId?: string | null }) =>
      unwrap(
        api.POST("/api/v1/inquiries/{inquiry_id}/offers/{offer_id}/accept", {
          ...offerPath(id, offerId),
          body: { weddingId: weddingId ?? null },
        }),
      ),
    onSuccess: (thread) => refreshAll(queryClient, id, thread),
  });
}

export function useDeclineOffer(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ offerId, reason }: { offerId: string; reason?: string }) =>
      unwrap(
        api.POST("/api/v1/inquiries/{inquiry_id}/offers/{offer_id}/decline", {
          ...offerPath(id, offerId),
          body: { reason: reason || null },
        }),
      ),
    onSuccess: (thread) => refreshAll(queryClient, id, thread),
  });
}

export function useWithdrawOffer(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (offerId: string) =>
      unwrap(api.POST("/api/v1/inquiries/{inquiry_id}/offers/{offer_id}/withdraw", offerPath(id, offerId))),
    onSuccess: (thread) => refreshAll(queryClient, id, thread),
  });
}

export function useCancelDeal(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (reason?: string) =>
      unwrap(api.POST("/api/v1/inquiries/{inquiry_id}/cancel", { ...path(id), body: { reason: reason || null } })),
    onSuccess: (thread) => refreshAll(queryClient, id, thread),
  });
}
