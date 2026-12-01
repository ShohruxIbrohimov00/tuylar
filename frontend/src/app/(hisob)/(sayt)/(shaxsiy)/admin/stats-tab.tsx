"use client";

import { useTranslations } from "next-intl";
import { Panel } from "@/components/app/panel";
import { LoadingScreen } from "@/components/app/status-screen";
import { useAdminStats } from "@/lib/api/admin";

export function StatsTab() {
  const t = useTranslations("admin");
  const tb = useTranslations("biz.status");
  const stats = useAdminStats(true);
  if (!stats.data) return <LoadingScreen />;
  const s = stats.data;
  const cards = [
    [t("stat.users"), s.usersTotal],
    [t("stat.weddings"), s.weddingsTotal],
    [t("stat.inquiries"), s.inquiriesTotal],
    [t("stat.invitations"), s.invitationsPublished],
    [t("stat.vendorsActive"), s.vendorsByStatus.active ?? 0],
    [t("stat.vendorsPending"), s.vendorsByStatus.pending ?? 0],
    [t("stat.reviewsPending"), s.reviewsPending],
  ] as const;
  return (
    <div className="mt-3 space-y-4">
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map(([label, value]) => (
          <div key={label} className="rounded-3xl bg-card p-4 shadow-soft">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="mt-1 text-3xl font-bold">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-4 md:grid-cols-2">
        <Panel title={t("stat.byRole")}>
          <ul className="divide-y px-5 pb-3">
            {Object.entries(s.usersByRole).map(([role, n]) => (
              <li key={role} className="flex justify-between py-2"><span>{t(`role.${role as "admin"}`)}</span><b>{n}</b></li>
            ))}
          </ul>
        </Panel>
        <Panel title={t("stat.byStatus")}>
          <ul className="divide-y px-5 pb-3">
            {Object.entries(s.vendorsByStatus).map(([st, n]) => (
              <li key={st} className="flex justify-between py-2"><span>{tb(st as "draft")}</span><b>{n}</b></li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
