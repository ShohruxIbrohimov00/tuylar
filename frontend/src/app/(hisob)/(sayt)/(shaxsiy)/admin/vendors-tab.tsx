"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { Panel } from "@/components/app/panel";
import { ResponsiveSheet } from "@/components/app/responsive-sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { useAdminVendor, useAdminVendors, useVendorAction, useVendorFlags } from "@/lib/api/admin";
import type { Schemas } from "@/lib/api/client";
import { useErrorText } from "@/lib/use-error-text";

type Status = Schemas["VendorStatus"];
const STATUSES: Status[] = ["pending", "active", "draft", "rejected", "suspended"];

export function VendorsTab() {
  const t = useTranslations("admin.vendors");
  const tb = useTranslations("biz.status");
  const locale = useLocale();
  const errorText = useErrorText();
  const [status, setStatus] = useState<Status | null>("pending");
  const [query, setQuery] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);
  const [reasonFor, setReasonFor] = useState<{ id: string; action: "reject" | "suspend" } | null>(null);
  useEffect(() => {
    const id = setTimeout(() => { setQ(query.trim()); setPage(1); }, 300);
    return () => clearTimeout(id);
  }, [query]);
  const vendors = useAdminVendors(status, q, page, true);
  const action = useVendorAction();
  const pages = vendors.data ? Math.max(1, Math.ceil(vendors.data.total / 20)) : 1;
  const nm = (n: { uz: string; ru: string }) => (locale === "ru" ? n.ru : n.uz);

  return (
    <div className="mt-3 space-y-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative lg:w-80">
          <Search aria-hidden className="absolute top-3.5 left-4 size-5 text-muted-foreground" />
          <Input aria-label={t("search")} placeholder={t("search")} value={query} onChange={(e) => setQuery(e.target.value)} className="border-0 pl-12 shadow-soft" />
        </div>
        <div role="group" aria-label={t("all")} className="flex gap-2 overflow-x-auto">
          {[null, ...STATUSES].map((s) => (
            <Button key={s ?? "all"} size="sm" variant={status === s ? "default" : "secondary"} aria-pressed={status === s} onClick={() => { setStatus(s); setPage(1); }} className="shrink-0">
              {s ? tb(s) : t("all")}
            </Button>
          ))}
        </div>
      </div>
      <Panel>
        {vendors.data && vendors.data.items.length === 0 && <p className="p-5">{t("empty")}</p>}
        <ul className="divide-y">
          {vendors.data?.items.map((v) => (
            <li key={v.id} className="space-y-2 px-5 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-lg font-semibold">{v.name}</p>
                <Badge variant={v.status === "active" ? "default" : "secondary"}>{tb(v.status)}</Badge>
                {v.isVerified && <Badge variant="outline">✓</Badge>}
                {v.isPro && <Badge variant="outline">PRO</Badge>}
              </div>
              <p className="text-sm text-muted-foreground">
                {[nm(v.category.name), v.region && nm(v.region.name), v.ownerPhone && t("owner", { phone: v.ownerPhone })].filter(Boolean).join(" · ")}
              </p>
              {v.rejectReason && <p className="text-sm font-semibold text-destructive">{v.rejectReason}</p>}
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" onClick={() => setOpenId(v.id)}>{t("open")}</Button>
                {(v.status === "pending" || v.status === "suspended") && (
                  <Button size="sm" disabled={action.isPending} onClick={() => action.mutate({ id: v.id, action: "approve" })}>{t("approve")}</Button>
                )}
                {v.status === "pending" && (
                  <Button size="sm" variant="outline" onClick={() => setReasonFor({ id: v.id, action: "reject" })}>{t("reject")}</Button>
                )}
                {v.status === "active" && (
                  <Button size="sm" variant="outline" onClick={() => setReasonFor({ id: v.id, action: "suspend" })}>{t("suspend")}</Button>
                )}
              </div>
            </li>
          ))}
        </ul>
        {action.isError && <p role="alert" className="px-5 pb-4 font-semibold text-destructive">{errorText(action.error)}</p>}
        {pages > 1 && (
          <div className="flex items-center justify-between border-t px-5 py-3">
            <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>←</Button>
            <span className="text-sm text-muted-foreground">{page} / {pages}</span>
            <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>→</Button>
          </div>
        )}
      </Panel>

      <ResponsiveSheet open={openId !== null} onOpenChange={(o) => !o && setOpenId(null)} title={t("detail")} description="">
        {openId && <VendorDetail id={openId} />}
      </ResponsiveSheet>
      <ResponsiveSheet open={reasonFor !== null} onOpenChange={(o) => !o && setReasonFor(null)} title={t("reasonTitle")} description={t("reasonText")}>
        {reasonFor && (
          <ReasonForm
            pending={action.isPending}
            onSubmit={(reason) => action.mutate({ id: reasonFor.id, action: reasonFor.action, reason }, { onSuccess: () => setReasonFor(null) })}
          />
        )}
      </ResponsiveSheet>
    </div>
  );
}

function ReasonForm({ onSubmit, pending }: { onSubmit: (reason: string) => void; pending: boolean }) {
  const t = useTranslations("admin.vendors");
  const [reason, setReason] = useState("");
  const [error, setError] = useState(false);
  return (
    <form
      noValidate
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (reason.trim().length < 3) {
          setError(true);
          return;
        }
        onSubmit(reason.trim());
      }}
    >
      <label htmlFor="reason" className="text-base font-semibold">{t("reasonLabel")}</label>
      <textarea id="reason" rows={3} maxLength={500} value={reason} aria-invalid={error} placeholder={t("reasonPh")} onChange={(e) => { setReason(e.target.value); setError(false); }} className="w-full rounded-3xl border border-input bg-background px-4 py-3 text-base outline-none focus-visible:ring-4 focus-visible:ring-ring/30" />
      {error && <p className="text-sm font-semibold text-destructive">{t("reasonNeed")}</p>}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>{t("confirm")}</Button>
    </form>
  );
}

function VendorDetail({ id }: { id: string }) {
  const t = useTranslations("admin.vendors");
  const tm = useTranslations("biz.missing");
  const vendor = useAdminVendor(id);
  const flags = useVendorFlags();
  const v = vendor.data;
  if (!v) return null;
  return (
    <div className="space-y-4">
      <p className="text-2xl font-semibold">{v.name}</p>
      {v.description && <p className="whitespace-pre-line">{v.description.uz}</p>}
      <p className="text-sm text-muted-foreground">
        {[v.phone, v.address, t("photos", { count: v.portfolio.length }), t("services", { count: v.services.length })].filter(Boolean).join(" · ")}
      </p>
      {v.missing.length > 0 && <p className="text-sm text-destructive">{t("missing")} {v.missing.map((m) => tm(m as "description")).join(", ")}</p>}
      {v.portfolio.length > 0 && (
        <ul className="grid grid-cols-3 gap-2">
          {v.portfolio.slice(0, 6).map((p) => (
            <li key={p.id} className="aspect-4/3 overflow-hidden rounded-xl bg-secondary">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.media.thumbUrl ?? p.media.url} alt="" className="size-full object-cover" />
            </li>
          ))}
        </ul>
      )}
      <label className="flex items-center gap-3 font-semibold">
        <Checkbox checked={v.isVerified} disabled={flags.isPending} onCheckedChange={(c) => flags.mutate({ id, body: { isVerified: c === true } })} className="size-6" />
        {t("verify")}
      </label>
      <label className="flex items-center gap-3 font-semibold">
        <Checkbox checked={v.isPro} disabled={flags.isPending} onCheckedChange={(c) => flags.mutate({ id, body: { isPro: c === true } })} className="size-6" />
        {t("pro")}
      </label>
      {v.status === "active" && (
        <Button asChild variant="secondary">
          <Link href={`/katalog/${v.slug}`}>{t("view")}</Link>
        </Button>
      )}
    </div>
  );
}
