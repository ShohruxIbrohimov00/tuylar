"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, unwrap, type Schemas } from "./client";
import { useSession } from "./hooks";
import { weddingKeys } from "./weddings";

export const teamKeys = {
  invites: (id: string) => ["wedding", id, "invites"] as const,
  notifications: ["notifications"] as const,
  unread: ["notifications", "unread"] as const,
  invitePreview: (token: string) => ["wedding-invite", token] as const,
};

const wid = (weddingId: string) => ({ params: { path: { wedding_id: weddingId } } });

export function useInvites(weddingId: string, enabled: boolean) {
  return useQuery({
    queryKey: teamKeys.invites(weddingId),
    queryFn: () => unwrap(api.GET("/api/v1/weddings/{wedding_id}/member-invites", wid(weddingId))),
    enabled,
  });
}

export function useCreateInvite(weddingId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Schemas["InviteCreate"]) =>
      unwrap(api.POST("/api/v1/weddings/{wedding_id}/member-invites", { ...wid(weddingId), body })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: teamKeys.invites(weddingId) }),
  });
}

export function useRevokeInvite(weddingId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (inviteId: string) =>
      unwrap(
        api.DELETE("/api/v1/weddings/{wedding_id}/member-invites/{invite_id}", {
          params: { path: { wedding_id: weddingId, invite_id: inviteId } },
        }),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: teamKeys.invites(weddingId) }),
  });
}

export function useChangeRole(weddingId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: Schemas["WeddingRole"] }) =>
      unwrap(
        api.PATCH("/api/v1/weddings/{wedding_id}/members/{user_id}", {
          params: { path: { wedding_id: weddingId, user_id: userId } },
          body: { role },
        }),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: weddingKeys.members(weddingId) }),
  });
}

/** Oʻzini chiqarish yoki (egasi) boshqasini olib tashlash */
export function useRemoveMember(weddingId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) =>
      unwrap(
        api.DELETE("/api/v1/weddings/{wedding_id}/members/{user_id}", {
          params: { path: { wedding_id: weddingId, user_id: userId } },
        }),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: weddingKeys.members(weddingId) }),
  });
}

export function useInvitePreview(token: string) {
  return useQuery({
    queryKey: teamKeys.invitePreview(token),
    queryFn: () => unwrap(api.GET("/api/v1/wedding-invites/{token}", { params: { path: { token } } })),
    retry: false,
  });
}

export function useAcceptInvite(token: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => unwrap(api.POST("/api/v1/wedding-invites/{token}/accept", { params: { path: { token } } })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: weddingKeys.list }),
  });
}

export function useNotifications() {
  const session = useSession();
  return useQuery({
    queryKey: teamKeys.notifications,
    queryFn: () => unwrap(api.GET("/api/v1/me/notifications", { params: { query: { pageSize: 50 } } })),
    enabled: session === "authenticated",
  });
}

export function useUnreadCount() {
  const session = useSession();
  return useQuery({
    queryKey: teamKeys.unread,
    queryFn: () => unwrap(api.GET("/api/v1/me/notifications/unread-count")),
    enabled: session === "authenticated",
    refetchInterval: 60_000,
  });
}

/** Diqqat: `ids` boʻsh yuborilsa backend hammasini oʻqilgan qiladi, shuning uchun bu yerda har doim ID beriladi */
export function useMarkRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) => unwrap(api.POST("/api/v1/me/notifications/read", { body: { ids } })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: teamKeys.notifications }),
  });
}

export function useMarkAllRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => unwrap(api.POST("/api/v1/me/notifications/read", { body: { ids: [] } })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: teamKeys.notifications }),
  });
}
