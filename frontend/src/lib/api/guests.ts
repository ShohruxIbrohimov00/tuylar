"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, unwrap, type Schemas } from "./client";
import { useSession } from "./hooks";
import { weddingKeys } from "./weddings";

export type GuestFilters = {
  q: string;
  rsvp: "attending" | "declined" | "maybe" | "none" | null;
  /** Taklif holati: "not_sent" — hali yuborilmaganlar */
  invite?: "not_sent" | "sent" | "opened" | null;
  groupId: string | null;
  page: number;
};
export const PAGE_SIZE = 20;

export const guestKeys = {
  all: (id: string) => ["wedding", id, "guests"] as const,
  list: (id: string, f: GuestFilters) => ["wedding", id, "guests", "list", f] as const,
  stats: (id: string) => ["wedding", id, "guests", "stats"] as const,
  groups: (id: string) => ["wedding", id, "guests", "groups"] as const,
  link: (id: string, guestId: string) => ["wedding", id, "guests", "link", guestId] as const,
};

const wid = (weddingId: string) => ({ params: { path: { wedding_id: weddingId } } });
const gid = (weddingId: string, guestId: string) => ({ params: { path: { wedding_id: weddingId, guest_id: guestId } } });

/** Mehmonlar oʻzgarsa roʻyxat, statistika, guruhlar soni va bosh sahifa yangilanadi */
function useRefresh(weddingId: string) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: guestKeys.all(weddingId) }),
      queryClient.invalidateQueries({ queryKey: weddingKeys.dashboard(weddingId) }),
    ]);
}

export function useGuests(weddingId: string, f: GuestFilters) {
  const session = useSession();
  return useQuery({
    queryKey: guestKeys.list(weddingId, f),
    queryFn: () =>
      unwrap(
        api.GET("/api/v1/weddings/{wedding_id}/guests", {
          params: {
            path: { wedding_id: weddingId },
            query: { q: f.q || null, rsvp: f.rsvp, invite: f.invite ?? null, groupId: f.groupId, page: f.page, pageSize: PAGE_SIZE },
          },
        }),
      ),
    enabled: session === "authenticated",
    placeholderData: keepPreviousData,
  });
}

export function useGuestStats(weddingId: string) {
  const session = useSession();
  return useQuery({
    queryKey: guestKeys.stats(weddingId),
    queryFn: () => unwrap(api.GET("/api/v1/weddings/{wedding_id}/guests/stats", wid(weddingId))),
    enabled: session === "authenticated",
  });
}

export function useGuestGroups(weddingId: string) {
  const session = useSession();
  return useQuery({
    queryKey: guestKeys.groups(weddingId),
    queryFn: () => unwrap(api.GET("/api/v1/weddings/{wedding_id}/guest-groups", wid(weddingId))),
    enabled: session === "authenticated",
  });
}

export function useSaveGuest(weddingId: string) {
  const refresh = useRefresh(weddingId);
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: Schemas["GuestIn"] }) =>
      id
        ? unwrap(api.PATCH("/api/v1/weddings/{wedding_id}/guests/{guest_id}", { ...gid(weddingId, id), body }))
        : unwrap(api.POST("/api/v1/weddings/{wedding_id}/guests", { ...wid(weddingId), body })),
    onSuccess: refresh,
  });
}

export function useDeleteGuest(weddingId: string) {
  const refresh = useRefresh(weddingId);
  return useMutation({
    mutationFn: (id: string) => unwrap(api.DELETE("/api/v1/weddings/{wedding_id}/guests/{guest_id}", gid(weddingId, id))),
    onSuccess: refresh,
  });
}

export function useSaveGroup(weddingId: string) {
  const refresh = useRefresh(weddingId);
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: Schemas["GroupIn"] }) =>
      id
        ? unwrap(
            api.PATCH("/api/v1/weddings/{wedding_id}/guest-groups/{group_id}", {
              params: { path: { wedding_id: weddingId, group_id: id } },
              body,
            }),
          )
        : unwrap(api.POST("/api/v1/weddings/{wedding_id}/guest-groups", { ...wid(weddingId), body })),
    onSuccess: refresh,
  });
}

export function useDeleteGroup(weddingId: string) {
  const refresh = useRefresh(weddingId);
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        api.DELETE("/api/v1/weddings/{wedding_id}/guest-groups/{group_id}", {
          params: { path: { wedding_id: weddingId, group_id: id } },
        }),
      ),
    onSuccess: refresh,
  });
}

/** Qoʻlda javob: `status` null boʻlsa javob oʻchiriladi */
export function useSetRsvp(weddingId: string) {
  const refresh = useRefresh(weddingId);
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: Schemas["ManualRsvpIn"] | null }) =>
      body
        ? unwrap(api.PUT("/api/v1/weddings/{wedding_id}/guests/{guest_id}/rsvp", { ...gid(weddingId, id), body }))
        : unwrap(api.DELETE("/api/v1/weddings/{wedding_id}/guests/{guest_id}/rsvp", gid(weddingId, id))),
    onSuccess: refresh,
  });
}

export function useMarkSent(weddingId: string) {
  const refresh = useRefresh(weddingId);
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(api.POST("/api/v1/weddings/{wedding_id}/guests/{guest_id}/mark-sent", gid(weddingId, id))),
    onSuccess: refresh,
  });
}

export function useInviteLink(weddingId: string, guestId: string) {
  return useQuery({
    queryKey: guestKeys.link(weddingId, guestId),
    queryFn: () => unwrap(api.GET("/api/v1/weddings/{wedding_id}/guests/{guest_id}/invite-link", gid(weddingId, guestId))),
  });
}

export function useRegenerateLink(weddingId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(api.POST("/api/v1/weddings/{wedding_id}/guests/{guest_id}/regenerate-link", gid(weddingId, id))),
    onSuccess: (_data, id) => queryClient.invalidateQueries({ queryKey: guestKeys.link(weddingId, id) }),
  });
}

export function useImportGuests(weddingId: string) {
  const refresh = useRefresh(weddingId);
  return useMutation({
    mutationFn: (file: File) =>
      unwrap(
        api.POST("/api/v1/weddings/{wedding_id}/guests/import", {
          ...wid(weddingId),
          // Fayl maydoni FormData orqali yuboriladi (OpenAPI tipi `string`)
          body: { file: "" },
          bodySerializer: () => {
            const form = new FormData();
            form.append("file", file);
            return form;
          },
        }),
      ),
    onSuccess: refresh,
  });
}

/** CSV'ni brauzerda yuklab olish */
export function useExportGuests(weddingId: string) {
  return useMutation({
    mutationFn: async () => {
      const blob = await unwrap(
        api.GET("/api/v1/weddings/{wedding_id}/guests/export", { ...wid(weddingId), parseAs: "blob" }),
      );
      const url = URL.createObjectURL(blob as Blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "mehmonlar.csv";
      a.click();
      URL.revokeObjectURL(url);
    },
  });
}
