"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { PageHeader } from "@/components/app/page-header";
import { Panel } from "@/components/app/panel";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCreateVendor } from "@/lib/api/business";
import { useCategories } from "@/lib/api/market";
import { useErrorText } from "@/lib/use-error-text";

export function Onboarding() {
  const t = useTranslations("biz");
  const locale = useLocale();
  const errorText = useErrorText();
  const categories = useCategories();
  const create = useCreateVendor();
  const [category, setCategory] = useState("");
  const [name, setName] = useState("");
  const [errors, setErrors] = useState<{ category?: boolean; name?: boolean }>({});

  return (
    <>
      <PageHeader title={t("onboardTitle")} hint={t("onboardText")} />
      <Panel className="max-w-xl">
        <form
          noValidate
          className="p-5"
          onSubmit={(e) => {
            e.preventDefault();
            const next = { category: !category, name: name.trim().length < 2 };
            if (next.category || next.name) {
              setErrors(next);
              return;
            }
            create.mutate({ categoryId: Number(category), name: name.trim() });
          }}
        >
          <FieldGroup className="gap-4">
            <Field data-invalid={errors.category || undefined}>
              <FieldLabel htmlFor="ob-category" className="text-base">
                {t("category")}
              </FieldLabel>
              <Select value={category} onValueChange={(v) => { setCategory(v); setErrors((p) => ({ ...p, category: false })); }}>
                <SelectTrigger id="ob-category" aria-invalid={errors.category} className="h-12! w-full rounded-full bg-card px-4 text-base">
                  <SelectValue placeholder={t("categoryPh")} />
                </SelectTrigger>
                <SelectContent>
                  {(categories.data ?? []).map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      {locale === "ru" ? c.name.ru : c.name.uz}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.category && <p className="text-sm font-semibold text-destructive">{t("needCategory")}</p>}
            </Field>
            <Field data-invalid={errors.name || undefined}>
              <FieldLabel htmlFor="ob-name" className="text-base">
                {t("name")}
              </FieldLabel>
              <Input id="ob-name" value={name} maxLength={150} placeholder={t("namePh")} aria-invalid={errors.name} onChange={(e) => { setName(e.target.value); setErrors((p) => ({ ...p, name: false })); }} className="h-12" />
              {errors.name && <p className="text-sm font-semibold text-destructive">{t("needName")}</p>}
            </Field>
            {create.isError && (
              <p role="alert" className="font-semibold text-destructive">
                {errorText(create.error)}
              </p>
            )}
            <Button type="submit" size="lg" disabled={create.isPending}>
              {t(create.isPending ? "creating" : "create")}
            </Button>
          </FieldGroup>
        </form>
      </Panel>
    </>
  );
}
