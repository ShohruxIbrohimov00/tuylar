"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Panel } from "@/components/app/panel";
import { Button } from "@/components/ui/button";
import { useAuditLogs } from "@/lib/api/admin";
import { formatDate } from "@/lib/format";
import type { Locale } from "@/i18n/config";

export function AuditTab() {
  const t = useTranslations("admin.audit");
  const locale = useLocale() as Locale;
  const [page, setPage] = useState(1);
  const logs = useAuditLogs(page, true);
  const pages = logs.data ? Math.max(1, Math.ceil(logs.data.total / 30)) : 1;
  return (
    <div className="mt-3">
      <Panel>
        {logs.data && logs.data.items.length === 0 && <p className="p-5">{t("empty")}</p>}
        <ul className="divide-y">
          {logs.data?.items.map((l) => (
            <li key={l.id} className="space-y-0.5 px-5 py-3">
              <p className="font-semibold">{l.action} <span className="font-normal text-muted-foreground">· {l.entityType}</span></p>
              <p className="text-sm text-muted-foreground">
                {t("by", { name: l.actorName ?? t("system") })} · {formatDate(l.createdAt.slice(0, 10), locale)} {l.createdAt.slice(11, 16)}
              </p>
              {l.changes && <p className="font-mono text-xs break-all text-muted-foreground">{JSON.stringify(l.changes)}</p>}
            </li>
          ))}
        </ul>
        {pages > 1 && (
          <div className="flex items-center justify-between border-t px-5 py-3">
            <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>←</Button>
            <span className="text-sm text-muted-foreground">{page} / {pages}</span>
            <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>→</Button>
          </div>
        )}
      </Panel>
    </div>
  );
}
