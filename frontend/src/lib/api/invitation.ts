"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, unwrap, type Schemas } from "./client";
import { ApiError } from "./errors";
import { useSession } from "./hooks";
import { weddingKeys } from "./weddings";

export const invitationKeys = {
  templates: ["invitation-templates"] as const,
  site: (id: string) => ["wedding", id, "invitation"] as const,
};

const wid = (weddingId: string) => ({ params: { path: { wedding_id: weddingId } } });

export function useTemplates() {
  return useQuery({
    queryKey: invitationKeys.templates,
    queryFn: () => unwrap(api.GET("/api/v1/invitation-templates")),
    staleTime: 60 * 60 * 1000,
  });
}

/** Taklifnoma yoʻq boʻlsa `null` (backend 404 qaytaradi) */
export function useSite(weddingId: string) {
  const session = useSession();
  return useQuery({
    queryKey: invitationKeys.site(weddingId),
    queryFn: async () => {
      try {
        return await unwrap(api.GET("/api/v1/weddings/{wedding_id}/invitation", wid(weddingId)));
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }
    },
    enabled: session === "authenticated",
  });
}

function useSiteMutation<TVars>(weddingId: string, fn: (vars: TVars) => Promise<Schemas["SiteOut"]>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (site) => {
      queryClient.setQueryData(invitationKeys.site(weddingId), site);
      return queryClient.invalidateQueries({ queryKey: weddingKeys.dashboard(weddingId) });
    },
  });
}

export function useCreateSite(weddingId: string) {
  return useSiteMutation(weddingId, (templateId: number) =>
    unwrap(api.POST("/api/v1/weddings/{wedding_id}/invitation", { ...wid(weddingId), body: { templateId } })),
  );
}

export function useUpdateSite(weddingId: string) {
  return useSiteMutation(weddingId, (body: Schemas["SiteUpdate"]) =>
    unwrap(api.PATCH("/api/v1/weddings/{wedding_id}/invitation", { ...wid(weddingId), body })),
  );
}

export function usePublishSite(weddingId: string) {
  return useSiteMutation(weddingId, (publish: boolean) =>
    unwrap(
      publish
        ? api.POST("/api/v1/weddings/{wedding_id}/invitation/publish", wid(weddingId))
        : api.POST("/api/v1/weddings/{wedding_id}/invitation/unpublish", wid(weddingId)),
    ),
  );
}

export function useDeleteSite(weddingId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => unwrap(api.DELETE("/api/v1/weddings/{wedding_id}/invitation", wid(weddingId))),
    onSuccess: () => {
      queryClient.setQueryData(invitationKeys.site(weddingId), null);
      return queryClient.invalidateQueries({ queryKey: weddingKeys.dashboard(weddingId) });
    },
  });
}

/** Brauzer ba'zan m4a ni "audio/x-m4a" deb beradi; backend "audio/mp4" kutadi */
function normalizeMime(file: File): string {
  if (/\.m4a$/i.test(file.name) || file.type === "audio/x-m4a") return "audio/mp4";
  if (/\.mp3$/i.test(file.name) && !file.type) return "audio/mpeg";
  return file.type;
}

/** Faylni yuklaydi: ruxsat olish → faylni yuborish → tasdiqlash. Natija `ready` yoki `failed`. */
export async function uploadMedia(file: File, kind: "image" | "audio"): Promise<Schemas["MediaOut"]> {
  const mime = normalizeMime(file);
  const created = await unwrap(
    api.POST("/api/v1/media/uploads", {
      body: { kind, mime, sizeBytes: file.size, filename: file.name.slice(0, 200) },
    }),
  );
  const { url, method, headers } = created.upload;
  const put = await fetch(url, { method, headers, body: file });
  if (!put.ok) throw new ApiError(put.status, "UPLOAD_FAILED", "");
  return unwrap(api.POST("/api/v1/media/{media_id}/complete", { params: { path: { media_id: created.media.id } } }));
}

export const uploadImage = (file: File) => uploadMedia(file, "image");
