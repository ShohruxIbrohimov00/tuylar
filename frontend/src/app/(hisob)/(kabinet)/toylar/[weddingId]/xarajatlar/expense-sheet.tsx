"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { MoneyField } from "@/components/app/money-field";
import { ResponsiveSheet } from "@/components/app/responsive-sheet";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useAddPayment,
  useDeleteExpense,
  useDeletePayment,
  useSaveExpense,
} from "@/lib/api/budget";
import type { Schemas } from "@/lib/api/client";
import { formatDate, formatSom } from "@/lib/format";
import { useErrorText } from "@/lib/use-error-text";
import type { Locale } from "@/i18n/config";

type Expense = Schemas["ExpenseOut"];
type Category = Schemas["app__modules__budget__schemas__CategoryOut"];
const NONE = "none";
const METHODS = ["cash", "card", "transfer", "other"] as const;

/** `expense` yoʻq boʻlsa — yangi xarajat. Yopilganda forma holati tozalanadi (key orqali). */
export function ExpenseSheet({
  weddingId,
  expense,
  categories,
  defaultCategoryId,
  open,
  onOpenChange,
  readOnly,
}: {
  weddingId: string;
  expense: Expense | null;
  categories: Category[];
  defaultCategoryId: string | null;
  readOnly: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("budget");
  return (
    <ResponsiveSheet
      open={open}
      onOpenChange={onOpenChange}
      title={t(expense ? "editTitle" : "newTitle")}
      description={t(expense ? "editText" : "newText")}
    >
      {open && (
        <ExpenseForm
          key={expense?.id ?? "new"}
          weddingId={weddingId}
          expense={expense}
          categories={categories}
          defaultCategoryId={defaultCategoryId}
          readOnly={readOnly}
          close={() => onOpenChange(false)}
        />
      )}
    </ResponsiveSheet>
  );
}

function ExpenseForm({
  weddingId,
  expense,
  categories,
  defaultCategoryId,
  readOnly,
  close,
}: {
  weddingId: string;
  expense: Expense | null;
  categories: Category[];
  defaultCategoryId: string | null;
  readOnly: boolean;
  close: () => void;
}) {
  const t = useTranslations("budget");
  const errorText = useErrorText();
  const save = useSaveExpense(weddingId);
  const remove = useDeleteExpense(weddingId);
  const [title, setTitle] = useState(expense?.title ?? "");
  const [categoryId, setCategoryId] = useState<string>(
    expense?.categoryId ?? defaultCategoryId ?? NONE,
  );
  const [planned, setPlanned] = useState<number | null>(
    expense?.plannedAmount ?? null,
  );
  const [actual, setActual] = useState<number | null>(
    expense?.actualAmount ?? null,
  );
  const [dueDate, setDueDate] = useState(expense?.dueDate ?? "");
  const [vendorName, setVendorName] = useState(expense?.vendorName ?? "");
  const [vendorPhone, setVendorPhone] = useState(expense?.vendorPhone ?? "");
  const [note, setNote] = useState(expense?.note ?? "");
  const [titleError, setTitleError] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setTitleError(true);
      return;
    }
    save.mutate(
      {
        id: expense?.id,
        body: {
          title: title.trim(),
          categoryId: categoryId === NONE ? null : categoryId,
          plannedAmount: planned,
          actualAmount: actual,
          dueDate: dueDate || null,
          vendorName: vendorName.trim() || null,
          vendorPhone: vendorPhone.trim() || null,
          note: note.trim() || null,
        },
      },
      { onSuccess: close },
    );
  }

  return (
    <div className="space-y-6">
      <form onSubmit={submit} noValidate>
        <fieldset disabled={readOnly} className="contents">
          <FieldGroup className="gap-4">
            <Field data-invalid={titleError || undefined}>
              <FieldLabel htmlFor="exp-title" className="text-base">
                {t("fieldTitle")}
              </FieldLabel>
              <Input
                id="exp-title"
                value={title}
                maxLength={200}
                placeholder={t("fieldTitlePh")}
                aria-invalid={titleError}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setTitleError(false);
                }}
                className="h-12"
              />
              {titleError && (
                <p className="text-sm font-semibold text-destructive">
                  {t("needTitle")}
                </p>
              )}
            </Field>
            <Field>
              <FieldLabel htmlFor="exp-category" className="text-base">
                {t("fieldCategory")}
              </FieldLabel>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger id="exp-category" className="h-12! rounded-full bg-card px-4 text-base w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>{t("fieldCategoryNone")}</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="exp-planned" className="text-base">
                {t("fieldPlanned")}
              </FieldLabel>
              <MoneyField
                id="exp-planned"
                value={planned}
                onChange={setPlanned}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="exp-actual" className="text-base">
                {t("fieldActual")}
              </FieldLabel>
              <MoneyField id="exp-actual" value={actual} onChange={setActual} />
              <p className="text-sm text-muted-foreground">
                {t("fieldActualHint")}
              </p>
            </Field>
            <Field>
              <FieldLabel htmlFor="exp-due" className="text-base">
                {t("fieldDue")}
              </FieldLabel>
              <Input
                id="exp-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="h-12"
              />
            </Field>
            <details className="rounded-2xl bg-secondary/60 px-4 py-3">
              <summary className="cursor-pointer font-semibold">
                {t("more")}
              </summary>
              <FieldGroup className="mt-3 gap-4">
                <Field>
                  <FieldLabel htmlFor="exp-vendor">
                    {t("fieldVendor")}
                  </FieldLabel>
                  <Input
                    id="exp-vendor"
                    value={vendorName}
                    maxLength={200}
                    onChange={(e) => setVendorName(e.target.value)}
                    className="h-12 bg-background"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="exp-phone">
                    {t("fieldVendorPhone")}
                  </FieldLabel>
                  <Input
                    id="exp-phone"
                    type="tel"
                    inputMode="tel"
                    value={vendorPhone}
                    maxLength={32}
                    onChange={(e) => setVendorPhone(e.target.value)}
                    className="h-12 bg-background"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="exp-note">{t("fieldNote")}</FieldLabel>
                  <Input
                    id="exp-note"
                    value={note}
                    maxLength={1000}
                    onChange={(e) => setNote(e.target.value)}
                    className="h-12 bg-background"
                  />
                </Field>
              </FieldGroup>
            </details>
            {save.isError && (
              <p role="alert" className="font-semibold text-destructive">
                {errorText(save.error)}
              </p>
            )}
            {!readOnly && (
              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={save.isPending}
              >
                <SaveLabel pending={save.isPending} />
              </Button>
            )}
          </FieldGroup>
        </fieldset>
      </form>

      {expense && (
        <>
          <Payments
            weddingId={weddingId}
            expense={expense}
            readOnly={readOnly}
          />
          {!readOnly && (
            <div className="space-y-2 border-t pt-4">
              {confirmDelete ? (
                <>
                  <p className="text-sm text-muted-foreground">
                    {t("deleteWarn")}
                  </p>
                  {remove.isError && (
                    <p role="alert" className="font-semibold text-destructive">
                      {errorText(remove.error)}
                    </p>
                  )}
                  <Button
                    variant="destructive"
                    size="lg"
                    className="w-full"
                    disabled={remove.isPending}
                    onClick={() =>
                      remove.mutate(expense.id, { onSuccess: close })
                    }
                  >
                    {t("confirmDelete")}
                  </Button>
                </>
              ) : (
                <Button
                  variant="ghost"
                  size="lg"
                  className="w-full text-destructive"
                  onClick={() => setConfirmDelete(true)}
                >
                  <Trash2 aria-hidden />
                  {t("deleteExpense")}
                </Button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function SaveLabel({ pending }: { pending: boolean }) {
  const t = useTranslations("common");
  return <>{t(pending ? "saving" : "save")}</>;
}

function Payments({
  weddingId,
  expense,
  readOnly,
}: {
  weddingId: string;
  expense: Expense;
  readOnly: boolean;
}) {
  const t = useTranslations("budget");
  const locale = useLocale() as Locale;
  const errorText = useErrorText();
  const add = useAddPayment(weddingId, expense.id);
  const del = useDeletePayment(weddingId, expense.id);
  const [amount, setAmount] = useState<number | null>(null);
  const [paidAt, setPaidAt] = useState("");
  const [method, setMethod] = useState<string>("cash");
  const [error, setError] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!amount) {
      setError(true);
      return;
    }
    add.mutate(
      {
        amount,
        paidAt: paidAt || null,
        method: method as (typeof METHODS)[number],
      },
      {
        onSuccess: () => {
          setAmount(null);
          setPaidAt("");
        },
      },
    );
  }

  return (
    <section aria-labelledby="pay-title" className="space-y-3 border-t pt-4">
      <h3 id="pay-title" className="text-xl font-semibold">
        {t("payments")}
      </h3>
      <p className="text-sm text-muted-foreground">
        {t("paid", { amount: formatSom(expense.paidAmount, locale) })} ·{" "}
        {expense.isOverpaid ? (
          <span className="font-semibold text-destructive">
            {t("overpaid")}
          </span>
        ) : (
          t("remaining", { amount: formatSom(expense.remainingAmount, locale) })
        )}
      </p>
      {expense.payments.length === 0 ? (
        <p>{t("paymentsEmpty")}</p>
      ) : (
        <ul className="divide-y rounded-2xl bg-secondary/60">
          {expense.payments.map((p) => (
            <li key={p.id} className="flex items-center gap-2 px-4 py-2">
              <div className="min-w-0 flex-1">
                <p className="font-bold tabular-nums">
                  {formatSom(p.amount, locale)}
                </p>
                <p className="text-sm text-muted-foreground">
                  {formatDate(p.paidAt, locale)}
                  {p.method &&
                    ` · ${t(`methods.${p.method as (typeof METHODS)[number]}`)}`}
                </p>
              </div>
              {!readOnly && (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t("deletePayment")}
                  disabled={del.isPending}
                  onClick={() => del.mutate(p.id)}
                >
                  <Trash2 aria-hidden />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {del.isError && (
        <p role="alert" className="font-semibold text-destructive">
          {errorText(del.error)}
        </p>
      )}
      {!readOnly && (
        <form onSubmit={submit} noValidate>
          <FieldGroup className="gap-3">
            <Field data-invalid={error || undefined}>
              <FieldLabel htmlFor="pay-amount" className="text-base">
                {t("paymentAmount")}
              </FieldLabel>
              <MoneyField
                id="pay-amount"
                value={amount}
                onChange={(v) => {
                  setAmount(v);
                  setError(false);
                }}
              />
              {error && (
                <p className="text-sm font-semibold text-destructive">
                  {t("needAmount")}
                </p>
              )}
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field>
                <FieldLabel htmlFor="pay-date">{t("paymentDate")}</FieldLabel>
                <Input
                  id="pay-date"
                  type="date"
                  value={paidAt}
                  onChange={(e) => setPaidAt(e.target.value)}
                  className="h-12"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="pay-method">
                  {t("paymentMethod")}
                </FieldLabel>
                <Select value={method} onValueChange={setMethod}>
                  <SelectTrigger id="pay-method" className="h-12! rounded-full bg-card px-4 text-base w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {METHODS.map((m) => (
                      <SelectItem key={m} value={m}>
                        {t(`methods.${m}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
            {add.isError && (
              <p role="alert" className="font-semibold text-destructive">
                {errorText(add.error)}
              </p>
            )}
            <Button
              type="submit"
              variant="secondary"
              size="lg"
              className="w-full"
              disabled={add.isPending}
            >
              {t("addPayment")}
            </Button>
          </FieldGroup>
        </form>
      )}
    </section>
  );
}
