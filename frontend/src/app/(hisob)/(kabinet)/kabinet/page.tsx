"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ErrorScreen, LoadingScreen } from "@/components/app/status-screen";
import { useWeddings } from "@/lib/api/weddings";
import { readLastWedding } from "@/lib/last-wedding";
import { useErrorText } from "@/lib/use-error-text";

/** Kirgandan keyingi yoʻnaltiruvchi: toʻy boʻlsa uning bosh sahifasi, boʻlmasa yaratish. */
export default function CabinetPage() {
  const router = useRouter();
  const weddings = useWeddings();
  const errorText = useErrorText();

  useEffect(() => {
    // Keshdagi eski roʻyxat boʻyicha qaror qilinmaydi
    if (!weddings.data || weddings.isFetching) return;
    const last = readLastWedding();
    const target = weddings.data.find((w) => w.id === last) ?? weddings.data[0];
    router.replace(target ? `/toylar/${target.id}` : "/toylar/yangi");
  }, [weddings.data, weddings.isFetching, router]);

  if (weddings.isError) return <ErrorScreen message={errorText(weddings.error)} onRetry={() => weddings.refetch()} />;
  return <LoadingScreen />;
}
