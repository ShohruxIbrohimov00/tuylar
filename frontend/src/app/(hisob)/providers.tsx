"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ApiError } from "@/lib/api/errors";
import { getEpoch, getStatus, subscribe } from "@/lib/api/session";

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            // 4xx ni takrorlash foydasiz; tarmoq va server xatosida bir marta qayta uriniladi
            retry: (count, error) => count < 1 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
          },
        },
      }),
  );

  // Foydalanuvchi almashganda yoki chiqqanda oldingi hisob maʼlumoti keshda qolmasin
  useEffect(() => {
    let epoch = getEpoch();
    return subscribe(() => {
      if (getEpoch() !== epoch) {
        epoch = getEpoch();
        // Token bor boʻlsa yangi hisob maʼlumoti qayta olinadi; boʻlmasa faqat oʻchiriladi (aks holda 401 soʻrov ketadi)
        if (getStatus() === "authenticated") queryClient.resetQueries();
        else queryClient.removeQueries();
      }
    });
  }, [queryClient]);

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
