"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { ErrorScreen, LoadingScreen } from "@/components/app/status-screen";
import { AppShell } from "@/components/layout/app-shell";
import { useNavItems } from "@/components/layout/nav-items";
import { Button } from "@/components/ui/button";
import { useDaysText } from "@/components/wedding/days-text";
import { ApiError } from "@/lib/api/errors";
import { useMe } from "@/lib/api/hooks";
import { useDealsUnread } from "@/lib/api/deals";
import { useUnreadCount } from "@/lib/api/team";
import { coupleName, useDashboard } from "@/lib/api/weddings";
import { saveLastWedding } from "@/lib/last-wedding";
import { useErrorText } from "@/lib/use-error-text";

/** Tayyor boʻlimlar. Yangi sahifa qoʻshilganda shu roʻyxatga yozilsa, menyuda yoqiladi. */
const READY = ["", "xarajatlar", "mehmonlar", "ishlar", "mutaxassislar", "reja", "taklifnoma", "yordamchilar", "xabarlar", "toy", "sozlamalar"] as const;

export function WeddingShell({ children }: { children: React.ReactNode }) {
  const { weddingId } = useParams<{ weddingId: string }>();
  const base = `/toylar/${weddingId}`;
  const t = useTranslations();
  const me = useMe();
  const dashboard = useDashboard(weddingId);
  const unread = useUnreadCount();
  const deals = useDealsUnread();
  const nav = useNavItems(base, READY, {
    authed: true,
    role: me.data?.role,
    dealsUnread: (deals.data?.client ?? 0) + (deals.data?.vendor ?? 0),
  });
  const daysText = useDaysText();
  const errorText = useErrorText();

  const loadedId = dashboard.data?.wedding.id;
  useEffect(() => {
    if (loadedId) saveLastWedding(loadedId);
  }, [loadedId]);

  // 404: toʻy yoʻq yoki aʼzo emas (backend farqini oshkor qilmaydi). 422: manzildagi ID notoʻgʻri.
  // Keshda eski maʼlumot boʻlsa ham koʻrsatilmaydi: ruxsat olib tashlangan boʻlishi mumkin.
  const status = dashboard.error instanceof ApiError ? dashboard.error.status : null;
  if (status === 404 || status === 422) {
    return (
      <ErrorScreen message={t("weddings.notFound")}>
        <Button asChild size="lg" className="w-full">
          <Link href="/toylar">{t("weddings.toList")}</Link>
        </Button>
      </ErrorScreen>
    );
  }
  if (!dashboard.data) {
    return dashboard.isError ? (
      <ErrorScreen message={errorText(dashboard.error)} onRetry={() => dashboard.refetch()} />
    ) : (
      <LoadingScreen />
    );
  }

  const { wedding, daysLeft } = dashboard.data;
  return (
    <AppShell
      nav={nav}
      title={coupleName(wedding)}
      subtitle={daysText(daysLeft)}
      user={me.data?.name || me.data?.phone || ""}
      role={t(`roles.${wedding.myRole}`)}
      accountHref="/profil"
      notifications={{ href: `${base}/xabarlar`, unread: unread.data?.count ?? 0 }}
      immersive={[`${base}/toy`]}
    >
      {children}
    </AppShell>
  );
}
