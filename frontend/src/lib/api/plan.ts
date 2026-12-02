"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, unwrap, type Schemas } from "./client";
import { useSession } from "./hooks";
import { weddingKeys } from "./weddings";

export const planKeys = {
  tasks: (id: string) => ["wedding", id, "plan", "tasks"] as const,
  timeline: (id: string) => ["wedding", id, "plan", "timeline"] as const,
};

const path = (weddingId: string) => ({ params: { path: { wedding_id: weddingId } } });

/** Ishlar oʻzgarsa bosh sahifadagi "navbatdagi ishlar" ham yangilanishi kerak */
function useRefresh(weddingId: string) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["wedding", weddingId, "plan"] }),
      queryClient.invalidateQueries({ queryKey: weddingKeys.dashboard(weddingId) }),
    ]);
}

export function useTasks(weddingId: string) {
  const session = useSession();
  return useQuery({
    queryKey: planKeys.tasks(weddingId),
    queryFn: () => unwrap(api.GET("/api/v1/weddings/{wedding_id}/tasks", path(weddingId))),
    enabled: session === "authenticated",
  });
}

export function useSaveTask(weddingId: string) {
  const refresh = useRefresh(weddingId);
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: Schemas["TaskUpdate"] }) =>
      id
        ? unwrap(
            api.PATCH("/api/v1/weddings/{wedding_id}/tasks/{task_id}", {
              params: { path: { wedding_id: weddingId, task_id: id } },
              body,
            }),
          )
        : unwrap(api.POST("/api/v1/weddings/{wedding_id}/tasks", { ...path(weddingId), body: { ...body, title: body.title ?? "" } })),
    onSuccess: refresh,
  });
}

export function useDeleteTask(weddingId: string) {
  const refresh = useRefresh(weddingId);
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        api.DELETE("/api/v1/weddings/{wedding_id}/tasks/{task_id}", {
          params: { path: { wedding_id: weddingId, task_id: id } },
        }),
      ),
    onSuccess: refresh,
  });
}

export function useTimeline(weddingId: string) {
  const session = useSession();
  return useQuery({
    queryKey: planKeys.timeline(weddingId),
    queryFn: () => unwrap(api.GET("/api/v1/weddings/{wedding_id}/timeline", path(weddingId))),
    enabled: session === "authenticated",
  });
}

export function useSaveTimelineEvent(weddingId: string) {
  const refresh = useRefresh(weddingId);
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: Schemas["TimelineIn"] }) =>
      id
        ? unwrap(
            api.PATCH("/api/v1/weddings/{wedding_id}/timeline/{event_id}", {
              params: { path: { wedding_id: weddingId, event_id: id } },
              body,
            }),
          )
        : unwrap(api.POST("/api/v1/weddings/{wedding_id}/timeline", { ...path(weddingId), body })),
    onSuccess: refresh,
  });
}

export function useDeleteTimelineEvent(weddingId: string) {
  const refresh = useRefresh(weddingId);
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(
        api.DELETE("/api/v1/weddings/{wedding_id}/timeline/{event_id}", {
          params: { path: { wedding_id: weddingId, event_id: id } },
        }),
      ),
    onSuccess: refresh,
  });
}
