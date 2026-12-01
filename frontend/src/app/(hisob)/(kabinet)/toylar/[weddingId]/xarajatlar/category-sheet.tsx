"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { MoneyField } from "@/components/app/money-field";
import { ResponsiveSheet } from "@/components/app/responsive-sheet";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useDeleteCategory, useSaveCategory } from "@/lib/api/budget";
import type { Schemas } from "@/lib/api/client";
import { useErrorText } from "@/lib/use-error-text";

type Category = Schemas["app__modules__budget__schemas__CategoryOut"];

export function CategorySheet({
  weddingId,
  categories,
  trigger,
}: {
  weddingId: string;
  categories: Category[];
  trigger: React.ReactNode;
}) {
  const t = useTranslations("budget");
  return (
    <ResponsiveSheet
      trigger={trigger}
      title={t("catTitle")}
      description={t("catText")}
    >
      <CategoryManager weddingId={weddingId} categories={categories} />
    </ResponsiveSheet>
  );
}

function CategoryManager({
  weddingId,
  categories,
}: {
  weddingId: string;
  categories: Category[];
}) {
  const t = useTranslations("budget");
  const errorText = useErrorText();
  const save = useSaveCategory(weddingId);
  const remove = useDeleteCategory(weddingId);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState("");
  const [limit, setLimit] = useState<number | null>(null);
  const [nameError, setNameError] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  function reset() {
    setEditing(null);
    setName("");
    setLimit(null);
    setNameError(false);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setNameError(true);
      return;
    }
    save.mutate(
      { id: editing?.id, body: { name: name.trim(), plannedAmount: limit } },
      { onSuccess: reset },
    );
  }

  return (
    <div className="space-y-5">
      {categories.length === 0 ? (
        <p>{t("catEmpty")}</p>
      ) : (
        <ul className="divide-y rounded-2xl bg-secondary/60">
          {categories.map((c) => (
            <li key={c.id} className="px-4 py-2">
              <div className="flex items-center gap-1">
                <p className="min-w-0 flex-1 truncate font-semibold">
                  {c.name}
                </p>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`${t("catEdit")}: ${c.name}`}
                  onClick={() => {
                    setEditing(c);
                    setName(c.name);
                    setLimit(c.plannedAmount);
                    setConfirmId(null);
                  }}
                >
                  <Pencil aria-hidden />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`${t("catDelete")}: ${c.name}`}
                  onClick={() => setConfirmId(confirmId === c.id ? null : c.id)}
                >
                  <Trash2 aria-hidden />
                </Button>
              </div>
              {confirmId === c.id && (
                <div className="space-y-2 pb-2">
                  <p className="text-sm text-muted-foreground">
                    {t("catDeleteWarn")}
                  </p>
                  <Button
                    variant="destructive"
                    className="w-full"
                    disabled={remove.isPending}
                    onClick={() =>
                      remove.mutate(c.id, {
                        onSuccess: () => setConfirmId(null),
                      })
                    }
                  >
                    {t("confirmDelete")}
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {remove.isError && (
        <p role="alert" className="font-semibold text-destructive">
          {errorText(remove.error)}
        </p>
      )}
      <form onSubmit={submit} noValidate>
        <FieldGroup className="gap-4">
          <Field data-invalid={nameError || undefined}>
            <FieldLabel htmlFor="cat-name" className="text-base">
              {t("catName")}
            </FieldLabel>
            <Input
              id="cat-name"
              value={name}
              maxLength={100}
              placeholder={t("catNamePh")}
              aria-invalid={nameError}
              onChange={(e) => {
                setName(e.target.value);
                setNameError(false);
              }}
              className="h-12"
            />
            {nameError && (
              <p className="text-sm font-semibold text-destructive">
                {t("catNeedName")}
              </p>
            )}
          </Field>
          <Field>
            <FieldLabel htmlFor="cat-limit" className="text-base">
              {t("catLimit")}
            </FieldLabel>
            <MoneyField id="cat-limit" value={limit} onChange={setLimit} />
          </Field>
          {save.isError && (
            <p role="alert" className="font-semibold text-destructive">
              {errorText(save.error)}
            </p>
          )}
          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={save.isPending}
          >
            {t(editing ? "catSave" : "catAdd")}
          </Button>
          {editing && (
            <Button
              type="button"
              variant="ghost"
              size="lg"
              className="w-full"
              onClick={reset}
            >
              {t("catCancel")}
            </Button>
          )}
        </FieldGroup>
      </form>
    </div>
  );
}
