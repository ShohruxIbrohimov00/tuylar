"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { CircleAlert, FolderCog, Plus, Wallet } from "lucide-react";
import { EmptyState } from "@/components/app/empty-state";
import { MoneyBar } from "@/components/app/money-bar";
import { PageHeader } from "@/components/app/page-header";
import { Panel } from "@/components/app/panel";
import { ErrorScreen, LoadingScreen } from "@/components/app/status-screen";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useBudgetCategories,
  useBudgetSummary,
  useExpenses,
} from "@/lib/api/budget";
import type { Schemas } from "@/lib/api/client";
import { canEdit, useDashboard } from "@/lib/api/weddings";
import { formatSom, formatSomShort } from "@/lib/format";
import { useErrorText } from "@/lib/use-error-text";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/config";
import { CategorySheet } from "./category-sheet";
import { ExpenseSheet } from "./expense-sheet";

type Expense = Schemas["ExpenseOut"];
const UNCATEGORIZED = "none";

export function BudgetView({ weddingId }: { weddingId: string }) {
  const t = useTranslations("budget");
  const locale = useLocale() as Locale;
  const errorText = useErrorText();
  const role = useDashboard(weddingId).data?.wedding.myRole;
  const editable = role ? canEdit(role) : false;
  const summary = useBudgetSummary(weddingId);
  const categories = useBudgetCategories(weddingId);
  const expenses = useExpenses(weddingId);

  const [filter, setFilter] = useState<string | null>(null); // null — hammasi
  const [sheet, setSheet] = useState<{
    open: boolean;
    expense: Expense | null;
  }>({ open: false, expense: null });

  const failed = summary.error ?? categories.error ?? expenses.error;
  if (failed) {
    return (
      <ErrorScreen
        message={errorText(failed)}
        onRetry={() => {
          summary.refetch();
          categories.refetch();
          expenses.refetch();
        }}
      />
    );
  }
  if (!summary.data || !categories.data || !expenses.data)
    return <LoadingScreen />;

  const s = summary.data;
  const cats = categories.data;
  const nameOf = (id: string | null) =>
    id ? (cats.find((c) => c.id === id)?.name ?? "") : t("noCategory");
  const visible = expenses.data.filter((e) =>
    filter === null
      ? true
      : filter === UNCATEGORIZED
        ? e.categoryId === null
        : e.categoryId === filter,
  );
  const over = s.budgetTotal !== null ? s.expectedTotal - s.budgetTotal : 0;
  const openNew = () => setSheet({ open: true, expense: null });
  const amountOf = (e: Expense) => e.actualAmount ?? e.plannedAmount ?? 0;
  const rows = s.categories.filter(
    (c) => c.planned > 0 || c.actual > 0 || c.paid > 0 || c.allocated !== null,
  );

  return (
    <>
      <PageHeader
        title={t("title")}
        hint={t("hint")}
        action={
          editable && (
            <div className="flex flex-wrap gap-2">
              <CategorySheet
                weddingId={weddingId}
                categories={cats}
                trigger={
                  <Button size="lg" variant="secondary">
                    <FolderCog aria-hidden />
                    {t("manageCategories")}
                  </Button>
                }
              />
              <Button size="lg" onClick={openNew}>
                <Plus aria-hidden />
                {t("add")}
              </Button>
            </div>
          )
        }
      />

      <section
        aria-label={t("title")}
        className="rounded-3xl bg-primary p-5 text-white shadow-nav md:p-7"
      >
        <p className="text-white/90">{t("paidSoFar")}</p>
        <p className="mt-1 text-4xl font-bold">
          {formatSomShort(s.paidTotal, locale)}
        </p>
        <MoneyBar
          value={s.paidTotal}
          total={s.expectedTotal}
          label={t("paidPart")}
          className="mt-4 bg-white/30 [&>[data-slot=progress-indicator]]:bg-white"
        />
        <dl className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
          <div>
            <dt className="text-sm text-white/90">{t("total")}</dt>
            <dd className="text-xl font-bold">
              {formatSomShort(s.expectedTotal, locale)}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-white/90">{t("toPay")}</dt>
            <dd className="text-xl font-bold">
              {formatSomShort(s.remainingToPay, locale)}
            </dd>
          </div>
          <div className="col-span-2 md:col-span-1">
            <dt className="text-sm text-white/90">{t("limit")}</dt>
            <dd className="text-xl font-bold">
              {s.budgetTotal === null
                ? t("limitNotSet")
                : formatSomShort(s.budgetTotal, locale)}
            </dd>
          </div>
        </dl>
        {s.isOverBudget && (
          <p
            role="status"
            className="mt-4 flex items-center gap-2 rounded-2xl bg-white px-4 py-2 font-semibold text-destructive"
          >
            <CircleAlert aria-hidden className="size-5 shrink-0" />
            {t("overBudget", { amount: formatSom(over, locale) })}
          </p>
        )}
      </section>

      {rows.length > 0 && (
        <Panel title={t("byCategory")}>
          <ul className="divide-y">
            {rows.map((c) => {
              const name = c.name ?? t("noCategory");
              const limit = c.allocated;
              const overBy = limit !== null ? c.actual - limit : 0;
              const used = c.actual || c.planned;
              return (
                <li
                  key={c.categoryId ?? UNCATEGORIZED}
                  className="space-y-2 px-5 py-4"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="font-semibold">{name}</p>
                    <p className="font-bold tabular-nums">
                      {formatSom(used, locale)}
                    </p>
                  </div>
                  {limit !== null && limit > 0 && (
                    <MoneyBar
                      value={used}
                      total={limit}
                      label={t("usedBar", { name })}
                    />
                  )}
                  <div className="flex flex-wrap justify-between gap-x-4 text-sm">
                    {overBy > 0 ? (
                      <span className="flex items-center gap-1.5 font-semibold text-destructive">
                        <CircleAlert aria-hidden className="size-4 shrink-0" />
                        {t("overBy", { amount: formatSom(overBy, locale) })}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">
                        {limit !== null
                          ? t("limitOf", { amount: formatSom(limit, locale) })
                          : ""}
                      </span>
                    )}
                    <span className="text-muted-foreground">
                      {t("paid", { amount: formatSom(c.paid, locale) })}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>
      )}

      <Panel title={t("expensesTitle")}>
        {expenses.data.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title={t("emptyTitle")}
            text={t("emptyText")}
            action={
              editable && (
                <Button size="lg" onClick={openNew}>
                  <Plus aria-hidden />
                  {t("add")}
                </Button>
              )
            }
          />
        ) : (
          <>
            <div
              className="flex gap-2 overflow-x-auto px-5 py-3"
              role="group"
              aria-label={t("fieldCategory")}
            >
              {[
                { id: null as string | null, name: t("filterAll") },
                ...cats.map((c) => ({
                  id: c.id as string | null,
                  name: c.name,
                })),
              ].map((c) => (
                <Button
                  key={c.id ?? "all"}
                  size="sm"
                  variant={filter === c.id ? "default" : "secondary"}
                  aria-pressed={filter === c.id}
                  onClick={() => setFilter(c.id)}
                  className="shrink-0"
                >
                  {c.name}
                </Button>
              ))}
              {expenses.data.some((e) => e.categoryId === null) && (
                <Button
                  size="sm"
                  variant={filter === UNCATEGORIZED ? "default" : "secondary"}
                  aria-pressed={filter === UNCATEGORIZED}
                  onClick={() => setFilter(UNCATEGORIZED)}
                  className="shrink-0"
                >
                  {t("noCategory")}
                </Button>
              )}
            </div>

            {/* Telefon: karta */}
            <ul className="divide-y md:hidden">
              {visible.map((e) => (
                <li key={e.id}>
                  <button
                    type="button"
                    onClick={() => setSheet({ open: true, expense: e })}
                    className="w-full space-y-1 px-5 py-4 text-left outline-none focus-visible:bg-secondary"
                  >
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="font-semibold">{e.title}</span>
                      <span className="font-bold tabular-nums">
                        {formatSom(amountOf(e), locale)}
                      </span>
                    </span>
                    <span className="block text-sm text-muted-foreground">
                      {nameOf(e.categoryId)}
                    </span>
                    <PaidLine e={e} locale={locale} />
                  </button>
                </li>
              ))}
            </ul>

            {/* Planshet va kompyuter: jadval */}
            <Table className="hidden text-base md:table">
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-5">{t("fieldTitle")}</TableHead>
                  <TableHead>{t("fieldCategory")}</TableHead>
                  <TableHead className="text-right">{t("total")}</TableHead>
                  <TableHead className="pr-5 text-right">
                    {t("paidHead")}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((e) => (
                  <TableRow
                    key={e.id}
                    className="cursor-pointer"
                    onClick={() => setSheet({ open: true, expense: e })}
                  >
                    <TableCell className="py-4 pl-5 font-semibold whitespace-normal">
                      <button
                        type="button"
                        className="text-left outline-none focus-visible:underline"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          setSheet({ open: true, expense: e });
                        }}
                      >
                        {e.title}
                      </button>
                    </TableCell>
                    <TableCell className="whitespace-normal text-muted-foreground">
                      {nameOf(e.categoryId)}
                    </TableCell>
                    <TableCell className="text-right font-bold tabular-nums">
                      {formatSom(amountOf(e), locale)}
                    </TableCell>
                    <TableCell className="pr-5 text-right whitespace-normal">
                      <PaidLine e={e} locale={locale} align="right" />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </>
        )}
      </Panel>

      <ExpenseSheet
        weddingId={weddingId}
        // To'lov qo'shilganda oynadagi hisob yangilanishi uchun ro'yxatdagi joriy nusxa olinadi
        expense={expenses.data.find((e) => e.id === sheet.expense?.id) ?? sheet.expense}
        categories={cats}
        defaultCategoryId={filter && filter !== UNCATEGORIZED ? filter : null}
        open={sheet.open}
        onOpenChange={(open) => setSheet((prev) => ({ ...prev, open }))}
        readOnly={!editable}
      />
    </>
  );
}

function PaidLine({
  e,
  locale,
  align,
}: {
  e: Expense;
  locale: Locale;
  align?: "right";
}) {
  const t = useTranslations("budget");
  return (
    <span className={cn("block text-sm", align === "right" && "text-right")}>
      <span className="tabular-nums">
        {t("paid", { amount: formatSom(e.paidAmount, locale) })}
      </span>
      {e.isOverpaid ? (
        <span className="ml-2 font-semibold text-destructive">
          {t("overpaid")}
        </span>
      ) : (
        e.remainingAmount > 0 && (
          <span className="ml-2 text-muted-foreground">
            {t("remaining", { amount: formatSom(e.remainingAmount, locale) })}
          </span>
        )
      )}
    </span>
  );
}
