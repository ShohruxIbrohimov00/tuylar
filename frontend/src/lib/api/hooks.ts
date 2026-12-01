"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useSyncExternalStore } from "react";
import { api, unwrap, type Schemas } from "./client";
import { getStatus, restoreSession, subscribe, type SessionStatus } from "./session";

export const queryKeys = {
  me: ["me"] as const,
  regions: ["regions"] as const,
};

/** Sessiya holati; birinchi chaqiruvda cookie orqali tiklanadi. */
export function useSession(): SessionStatus {
  const status = useSyncExternalStore(subscribe, getStatus, () => "unknown" as const);
  useEffect(() => {
    restoreSession();
  }, []);
  return status;
}

export function useMe() {
  const status = useSession();
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: () => unwrap(api.GET("/api/v1/me")),
    enabled: status === "authenticated",
  });
}

export function useUpdateMe() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Schemas["UserUpdate"]) => unwrap(api.PATCH("/api/v1/me", { body })),
    onSuccess: (user) => queryClient.setQueryData(queryKeys.me, user),
  });
}

export function useRegions() {
  return useQuery({
    queryKey: queryKeys.regions,
    queryFn: () => unwrap(api.GET("/api/v1/regions")),
    staleTime: 60 * 60 * 1000,
  });
}
