"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { BriefcaseBusiness, CalendarCheck, Pencil, Phone, Plus, Store, Trash2 } from "lucide-react";
import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { Panel } from "@/components/app/panel";
import { PhoneField } from "@/components/app/phone-field";
import { ResponsiveSheet } from "@/components/app/responsive-sheet";
import { ErrorScreen, LoadingScreen } from "@/components/app/status-screen";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Schemas } from "@/lib/api/client";
import { useCategories } from "@/lib/api/market";
import {
  useAddWeddingVendor,
  useDeleteWeddingVendor,
  useUpdateWeddingVendor,
  useWeddingVendors,
} from "@/lib/api/wedding-vendors";
import { canEdit, useDashboard } from "@/lib/api/weddings";
import { formatDate, formatSom } from "@/lib/format";
import { useErrorText } from "@/lib/use-error-text";
import type { Locale } from "@/i18n/config";
import { BudgetForm } from "./budget-sheet";

type Item = Schemas["WeddingVendorOut"];
type Status = Schemas["WeddingVendorStatus"];
const STATUSES: Status[] = ["considering", "booked", "paid"];
const NONE = "none";

export function VendorsView({ weddingId }: { weddingId: string }) {
  const t = useTranslations("mv");
  const ts = useTranslations("slots");
  const locale = useLocale();
  const errorText = useErrorText();
  const dash = useDashboard(weddingId).data;
  const role = dash?.wedding.myRole;
  const guests = dash?.wedding.guestEstimate ?? null;
  const editable = role ? canEdit(role) : false;
  const list = useWeddingVendors(weddingId);
  const update = useUpdateWeddingVendor(weddingId);
  const [sheet, setSheet] = useState<{ open: boolean; item: Item | null }>({ open: false, item: null });
  const [budget, setBudget] = useState<{ open: boolean; item: Item | null }>({ open: false, item: null });

  if (list.isError) return <ErrorScreen message={errorText(list.error)} onRetry={() => list.refetch()} />;
  if (!list.data) return <LoadingScreen />;

  const nm = (n: { uz: string; ru: string }) => (locale === "ru" ? n.ru : n.uz);
  const catalogButton = (
    <Button asChild size="lg" variant="secondary">
      <Link href="/katalog">
        <Store aria-hidden />
        {t("fromCatalog")}
      </Link>
    </Button>
  );
  const addButton = editable && (
    <Button size="lg" onClick={() => setSheet({ open: true, item: null })}>
      <Plus aria-hidden />
      {t("add")}
    </Button>
  );

  return (
    <>
      <PageHeader
        title={t("title")}
        hint={t("hint")}
        action={
          <div className="flex flex-wrap gap-2">
            {catalogButton}
            {addButton}
          </div>
        }
      />
      <Panel>
        {list.data.length === 0 ? (
          <EmptyState icon={BriefcaseBusiness} title={t("empty")} text={t("emptyText")} action={catalogButton} />
        ) : (
          <ul className="divide-y">
            {list.data.map((v) => (
              <li key={v.id} className="space-y-2 px-5 py-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-lg font-semibold">
                      {v.vendorSlug ? (
                        <Link href={`/katalog/${v.vendorSlug}`} className="underline-offset-4 hover:underline">
                          {v.name}
                        </Link>
                      ) : (
                        v.name
                      )}
                    </p>
                    {v.categoryName && <Badge variant="secondary">{nm(v.categoryName)}</Badge>}
                  </div>
                  {/* Sayt orqali bron qilingan bo'lsa holat kelishuvdan boshqariladi (bekor qilish ham o'sha yerda) */}
                  {editable && !v.booking ? (
                    <Select value={v.status} onValueChange={(s) => update.mutate({ id: v.id, body: { status: s as Status } })}>
                      <SelectTrigger aria-label={t("changeStatus", { name: v.name })} className="h-11! w-48 rounded-full bg-card px-4 text-base">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUSES.map((s) => (
                          <SelectItem key={s} value={s}>
                            {t(`status.${s}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Badge>{t(`status.${v.status}`)}</Badge>
                  )}
                </div>
                {v.note && <p className="whitespace-pre-line text-muted-foreground">{v.note}</p>}
                {v.booking && (
                  <div className="space-y-1 rounded-2xl bg-success-soft px-4 py-3">
                    <p className="flex items-center gap-2 font-semibold">
                      <CalendarCheck aria-hidden className="size-4" />
                      {t("booking.title")}
                    </p>
                    <p>
                      {v.booking.title} · {formatDate(v.booking.eventDate, locale as Locale)}
                      {v.booking.slot ? ` · ${ts(v.booking.slot as "morning")}` : ""}
                      {v.booking.startTime ? ` · ${v.booking.startTime.slice(0, 5)}` : ""}
                    </p>
                    <Link href={`/kelishuv/${v.booking.inquiryId}`} className="text-sm font-semibold text-primary-ink underline-offset-4 hover:underline">
                      {t("booking.open")} →
                    </Link>
                  </div>
                )}
                {v.expenseId && v.plannedAmount != null ? (
                  <p className="rounded-2xl bg-secondary/60 px-4 py-2 font-semibold">
                    {t("budget.inBudget", { amount: formatSom(v.plannedAmount, locale as Locale) })}
                    {v.paidAmount > 0 && <span className="font-normal text-muted-foreground"> · {t("budget.paid", { amount: formatSom(v.paidAmount, locale as Locale) })}</span>}
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  {v.phone && (
                    <Button asChild variant="secondary" size="sm">
                      <a href={`tel:${v.phone}`}>
                        <Phone aria-hidden />
                        {v.phone}
                      </a>
                    </Button>
                  )}
                  {editable && (
                    <Button variant="secondary" size="sm" onClick={() => setBudget({ open: true, item: v })}>
                      {v.expenseId ? t("budget.change") : t("budget.add")}
                    </Button>
                  )}
                  {v.expenseId && (
                    <Button asChild variant="ghost" size="sm">
                      <Link href={`/toylar/${weddingId}/xarajatlar`}>{t("budget.toExpenses")}</Link>
                    </Button>
                  )}
                  {editable && (
                    <Button variant="ghost" size="sm" aria-label={`${t("editTitle")}: ${v.name}`} onClick={() => setSheet({ open: true, item: v })}>
                      <Pencil aria-hidden />
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        {update.isError && (
          <p role="alert" className="px-5 pb-4 font-semibold text-destructive">
            {errorText(update.error)}
          </p>
        )}
      </Panel>
      <ResponsiveSheet
        open={sheet.open}
        onOpenChange={(open) => setSheet((p) => ({ ...p, open }))}
        title={t(sheet.item ? "editTitle" : "newTitle")}
        description={t(sheet.item ? "editText" : "newText")}
      >
        {sheet.open && <ItemForm key={sheet.item?.id ?? "new"} weddingId={weddingId} item={sheet.item} close={() => setSheet((p) => ({ ...p, open: false }))} />}
      </ResponsiveSheet>
      <ResponsiveSheet
        open={budget.open}
        onOpenChange={(open) => setBudget((p) => ({ ...p, open }))}
        title={t(budget.item?.expenseId ? "budget.edit" : "budget.title")}
        description={budget.item?.name ?? ""}
      >
        {budget.open && budget.item && <BudgetForm key={budget.item.id} weddingId={weddingId} item={budget.item} guests={guests} close={() => setBudget((p) => ({ ...p, open: false }))} />}
      </ResponsiveSheet>
    </>
  );
}

function ItemForm({ weddingId, item, close }: { weddingId: string; item: Item | null; close: () => void }) {
  const t = useTranslations("mv");
  const tc = useTranslations("common");
  const locale = useLocale();
  const errorText = useErrorText();
  const categories = useCategories();
  const add = useAddWeddingVendor(weddingId);
  const update = useUpdateWeddingVendor(weddingId);
  const remove = useDeleteWeddingVendor(weddingId);
  const [name, setName] = useState(item?.name ?? "");
  const [phone, setPhone] = useState(item?.phone ? item.phone.replace(/\D/g, "").slice(-9) : "");
  const [category, setCategory] = useState(item?.categoryId ? String(item.categoryId) : NONE);
  const [status, setStatus] = useState<Status>(item?.status ?? "considering");
  const [note, setNote] = useState(item?.note ?? "");
  const [errors, setErrors] = useState<{ name?: boolean; phone?: boolean }>({});
  const [confirm, setConfirm] = useState(false);
  const pending = add.isPending || update.isPending;
  const error = add.error ?? update.error ?? remove.error;

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const next = { name: !name.trim(), phone: phone.length > 0 && phone.length !== 9 };
        if (next.name || next.phone) {
          setErrors(next);
          return;
        }
        const common = { name: name.trim(), phone: phone ? `+998${phone}` : null, categoryId: category === NONE ? null : Number(category), status, note: note.trim() || null };
        if (item) update.mutate({ id: item.id, body: common }, { onSuccess: close });
        else add.mutate(common, { onSuccess: close });
      }}
    >
      <FieldGroup className="gap-4">
        <Field data-invalid={errors.name || undefined}>
          <FieldLabel htmlFor="mv-name" className="text-base">{t("name")}</FieldLabel>
          <Input id="mv-name" value={name} maxLength={150} placeholder={t("namePh")} aria-invalid={errors.name} onChange={(e) => { setName(e.target.value); setErrors((p) => ({ ...p, name: false })); }} className="h-12" />
          {errors.name && <p className="text-sm font-semibold text-destructive">{t("needName")}</p>}
        </Field>
        <Field data-invalid={errors.phone || undefined}>
          <FieldLabel htmlFor="mv-phone" className="text-base">{t("phone")}</FieldLabel>
          <PhoneField id="mv-phone" value={phone} onChange={(v) => { setPhone(v); setErrors((p) => ({ ...p, phone: false })); }} />
          {errors.phone && <p className="text-sm font-semibold text-destructive">{t("phoneInvalid")}</p>}
        </Field>
        <Field>
          <FieldLabel htmlFor="mv-cat" className="text-base">{t("category")}</FieldLabel>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger id="mv-cat" className="h-12! w-full rounded-full bg-card px-4 text-base"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>{t("categoryNone")}</SelectItem>
              {(categories.data ?? []).map((c) => (<SelectItem key={c.id} value={String(c.id)}>{locale === "ru" ? c.name.ru : c.name.uz}</SelectItem>))}
            </SelectContent>
          </Select>
        </Field>
        <div role="group" aria-label={t("changeStatus", { name: "" })} className="flex flex-wrap gap-2">
          {STATUSES.map((s) => (
            <Button key={s} type="button" size="sm" variant={status === s ? "default" : "secondary"} aria-pressed={status === s} onClick={() => setStatus(s)}>
              {t(`status.${s}`)}
            </Button>
          ))}
        </div>
        <Field>
          <FieldLabel htmlFor="mv-note" className="text-base">{t("note")}</FieldLabel>
          <textarea id="mv-note" rows={3} maxLength={2000} value={note} placeholder={t("notePh")} onChange={(e) => setNote(e.target.value)} className="w-full rounded-3xl border border-input bg-background px-4 py-3 text-base outline-none focus-visible:ring-4 focus-visible:ring-ring/30" />
        </Field>
        {error && <p role="alert" className="font-semibold text-destructive">{errorText(error)}</p>}
        <Button type="submit" size="lg" disabled={pending}>{tc(pending ? "saving" : "save")}</Button>
        {item && (
          <div className="space-y-2 border-t pt-4">
            {confirm ? (
              <>
                <p className="text-sm text-muted-foreground">{t("deleteWarn")}</p>
                <Button type="button" variant="destructive" size="lg" className="w-full" disabled={remove.isPending} onClick={() => remove.mutate(item.id, { onSuccess: close })}>
                  {t("confirmDelete")}
                </Button>
              </>
            ) : (
              <Button type="button" variant="ghost" size="lg" className="w-full text-destructive" onClick={() => setConfirm(true)}>
                <Trash2 aria-hidden />
                {t("delete", { name: item.name })}
              </Button>
            )}
          </div>
        )}
      </FieldGroup>
    </form>
  );
}
