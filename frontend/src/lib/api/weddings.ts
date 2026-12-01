"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, unwrap, type Schemas } from "./client";
import { useSession } from "./hooks";

export const weddingKeys = {
  list: ["weddings"] as const,
  one: (id: string) => ["wedding", id] as const,
  dashboard: (id: string) => ["wedding", id, "dashboard"] as const,
  members: (id: string) => ["wedding", id, "members"] as const,
};

/** Oʻzgartirish huquqi backend bilan bir xil: kuzatuvchidan boshqa hamma */
export const canEdit = (role: Schemas["WeddingRole"]) => role !== "viewer";
export const canManage = (role: Schemas["WeddingRole"]) => role === "owner";

export const coupleName = (w: Schemas["WeddingOut"]) => w.title || `${w.brideName} & ${w.groomName}`;

export function useWeddings() {
  const session = useSession();
  return useQuery({
    queryKey: weddingKeys.list,
    queryFn: () => unwrap(api.GET("/api/v1/weddings")),
    enabled: session === "authenticated",
  });
}

export function useDashboard(weddingId: string) {
  const session = useSession();
  return useQuery({
    queryKey: weddingKeys.dashboard(weddingId),
    queryFn: () =>
      unwrap(api.GET("/api/v1/weddings/{wedding_id}/dashboard", { params: { path: { wedding_id: weddingId } } })),
    enabled: session === "authenticated",
  });
}

export function useMembers(weddingId: string) {
  return useQuery({
    queryKey: weddingKeys.members(weddingId),
    queryFn: () =>
      unwrap(api.GET("/api/v1/weddings/{wedding_id}/members", { params: { path: { wedding_id: weddingId } } })),
  });
}

export function useCreateWedding() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Schemas["WeddingCreate"]) => unwrap(api.POST("/api/v1/weddings", { body })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: weddingKeys.list }),
  });
}

export function useUpdateWedding(weddingId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Schemas["WeddingUpdate"]) =>
      unwrap(api.PATCH("/api/v1/weddings/{wedding_id}", { params: { path: { wedding_id: weddingId } }, body })),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: weddingKeys.list }),
        queryClient.invalidateQueries({ queryKey: weddingKeys.one(weddingId) }),
      ]),
  });
}

export function useDeleteWedding(weddingId: string) {
  return useMutation({
    mutationFn: () =>
      unwrap(api.DELETE("/api/v1/weddings/{wedding_id}", { params: { path: { wedding_id: weddingId } } })),
  });
}

export function useSetTaskDone(weddingId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, isDone }: { taskId: string; isDone: boolean; title: string }) =>
      unwrap(
        api.PATCH("/api/v1/weddings/{wedding_id}/tasks/{task_id}", {
          params: { path: { wedding_id: weddingId, task_id: taskId } },
          body: { isDone },
        }),
      ),
    // Yangi roʻyxat kelguncha tugma "band" holatda qoladi
    onSuccess: () => queryClient.invalidateQueries({ queryKey: weddingKeys.dashboard(weddingId) }),
  });
}
