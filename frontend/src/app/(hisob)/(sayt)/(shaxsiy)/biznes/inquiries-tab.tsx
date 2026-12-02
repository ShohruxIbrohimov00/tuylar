"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Panel } from "@/components/app/panel";
import { DealRow } from "@/components/deals/deal-row";
import { Button } from "@/components/ui/button";
import { useVendorInquiries } from "@/lib/api/business";
import type { Schemas } from "@/lib/api/client";

type Status = Schemas["InquiryStatus"];
const FILTERS: (Status | null)[] = [null, "new", "replied", "offered", "booked", "cancelled", "lost"];

/** Vendor: kelgan so'rovlar → kelishuv sahifasi (yozishma, taklif, bron). */
export function InquiriesTab() {
  const t = useTranslations("biz.i");
  const td = useTranslations("deal.status");
  const [status, setStatus] = useState<Status | null>(null);
  const [page, setPage] = useState(1);
  const inquiries = useVendorInquiries(status, page, true);
  const pages = inquiries.data ? Math.max(1, Math.ceil(inquiries.data.total / 20)) : 1;

  return (
    <div className="mt-3">
      <Panel title={t("title")}>
        <p className="px-5 text-muted-foreground">{t("hint")}</p>
        <div role="group" aria-label={t("title")} className="flex gap-2 overflow-x-auto px-5 py-3">
          {FILTERS.map((s) => (
            <Button key={s ?? "all"} size="sm" variant={status === s ? "default" : "secondary"} aria-pressed={status === s} onClick={() => { setStatus(s); setPage(1); }} className="shrink-0">
              {s ? td(s) : t("all")}
            </Button>
          ))}
        </div>
        {inquiries.data && inquiries.data.items.length === 0 && <p className="px-5 pb-5">{t("empty")}</p>}
        <ul className="divide-y">
          {inquiries.data?.items.map((i) => (
            <DealRow key={i.id} item={i} side="vendor" />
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
