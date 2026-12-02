"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Panel } from "@/components/app/panel";
import { ResponsiveSheet } from "@/components/app/responsive-sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAdminCategories, useCreateCategory, useDeleteCategory, useUpdateCategory } from "@/lib/api/admin";
import type { Schemas } from "@/lib/api/client";
import { useErrorText } from "@/lib/use-error-text";
import { AttributesManager } from "./attributes-manager";

type Cat = Schemas["AdminCategory"];
type Kind = Cat["kind"];
const KINDS: Kind[] = ["vendor", "product", "venue"];
type Layout = Cat["profileLayout"];
const LAYOUTS: Layout[] = ["service", "performer", "visual", "product", "fleet", "venue"];

/** Katalog boʻlimlari: xizmat (fotograf...), mahsulot (tort, salat...) va joy (toʻyxona). Kodsiz qoʻshiladi. */
export function CategoriesTab() {
  const t = useTranslations("admin.cat");
  const errorText = useErrorText();
  const list = useAdminCategories(true);
  const remove = useDeleteCategory();
  const [sheet, setSheet] = useState<{ open: boolean; cat: Cat | null }>({ open: false, cat: null });

  return (
    <div className="mt-3">
      <Panel title={t("title")} action={<Button onClick={() => setSheet({ open: true, cat: null })}><Plus aria-hidden />{t("add")}</Button>}>
        <p className="px-5 pb-2 text-muted-foreground">{t("hint")}</p>
        {list.isError && <p role="alert" className="px-5 pb-4 font-semibold text-destructive">{errorText(list.error)}</p>}
        <ul className="divide-y">
          {(list.data ?? []).map((c) => (
            <li key={c.id} className="flex items-center gap-2 px-5 py-3">
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 font-semibold">
                  {c.nameUz}
                  <Badge variant="secondary">{t(`kind.${c.kind}`)}</Badge>
                  <Badge variant="outline">{t(`layout.${c.profileLayout}`)}</Badge>
                  {!c.isActive && <Badge variant="outline">{t("hidden")}</Badge>}
                </p>
                <p className="text-sm text-muted-foreground">{c.nameRu} · {c.slug} · {t("vendors", { count: c.vendorsCount })}</p>
              </div>
              <Button size="icon" variant="ghost" aria-label={`${t("edit")}: ${c.nameUz}`} onClick={() => setSheet({ open: true, cat: c })}><Pencil aria-hidden /></Button>
              <Button size="icon" variant="ghost" aria-label={`${t("delete")}: ${c.nameUz}`} disabled={remove.isPending || c.vendorsCount > 0} title={c.vendorsCount > 0 ? t("inUse") : undefined} onClick={() => remove.mutate(c.id)}><Trash2 aria-hidden /></Button>
            </li>
          ))}
        </ul>
        {remove.isError && <p role="alert" className="px-5 pb-4 font-semibold text-destructive">{errorText(remove.error)}</p>}
      </Panel>
      <ResponsiveSheet open={sheet.open} onOpenChange={(open) => setSheet((p) => ({ ...p, open }))} title={t(sheet.cat ? "edit" : "add")} description={t("hint")}>
        {sheet.open && <CategoryForm key={sheet.cat?.id ?? "new"} cat={sheet.cat} close={() => setSheet((p) => ({ ...p, open: false }))} />}
        {sheet.open && sheet.cat && (
          <section className="mt-8 space-y-3 border-t pt-6" aria-labelledby="attrs-title">
            <h3 id="attrs-title" className="text-xl font-bold">{t("attrsTitle")}</h3>
            <AttributesManager categoryId={sheet.cat.id} />
          </section>
        )}
      </ResponsiveSheet>
    </div>
  );
}

function CategoryForm({ cat, close }: { cat: Cat | null; close: () => void }) {
  const t = useTranslations("admin.cat");
  const tc = useTranslations("common");
  const errorText = useErrorText();
  const create = useCreateCategory();
  const update = useUpdateCategory();
  const [slug, setSlug] = useState(cat?.slug ?? "");
  const [kind, setKind] = useState<Kind>(cat?.kind ?? "vendor");
  const [layout, setLayout] = useState<Layout>(cat?.profileLayout ?? "service");
  const [nameUz, setNameUz] = useState(cat?.nameUz ?? "");
  const [nameRu, setNameRu] = useState(cat?.nameRu ?? "");
  const [active, setActive] = useState(cat?.isActive ?? true);
  const [invalid, setInvalid] = useState(false);
  const mut = cat ? update : create;
  const locked = !!cat && cat.vendorsCount > 0; // mutaxassisi bor boʻlimning turini oʻzgartirib boʻlmaydi

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (nameUz.trim().length < 2 || nameRu.trim().length < 2 || (!cat && !/^[a-z0-9][a-z0-9_-]{1,48}[a-z0-9]$/.test(slug))) {
          setInvalid(true);
          return;
        }
        if (cat) update.mutate({ id: cat.id, body: { kind, profileLayout: layout, nameUz: nameUz.trim(), nameRu: nameRu.trim(), isActive: active } }, { onSuccess: close });
        else create.mutate({ slug, kind, profileLayout: layout, nameUz: nameUz.trim(), nameRu: nameRu.trim(), isActive: active }, { onSuccess: close });
      }}
    >
      <FieldGroup className="gap-4">
        {!cat && (
          <Field data-invalid={invalid && !/^[a-z0-9][a-z0-9_-]{1,48}[a-z0-9]$/.test(slug) ? true : undefined}>
            <FieldLabel htmlFor="ct-slug" className="text-base">{t("slug")}</FieldLabel>
            <Input id="ct-slug" value={slug} maxLength={50} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""))} className="h-12" />
            <p className="text-sm text-muted-foreground">{t("slugHint")}</p>
          </Field>
        )}
        <Field>
          <FieldLabel htmlFor="ct-kind" className="text-base">{t("kindLabel")}</FieldLabel>
          <Select value={kind} onValueChange={(v) => setKind(v as Kind)} disabled={locked}>
            <SelectTrigger id="ct-kind" className="h-12! w-full rounded-full bg-card px-4 text-base"><SelectValue /></SelectTrigger>
            <SelectContent>{KINDS.map((k) => (<SelectItem key={k} value={k}>{t(`kind.${k}`)} — {t(`kindHint.${k}`)}</SelectItem>))}</SelectContent>
          </Select>
          {locked && <p className="text-sm text-muted-foreground">{t("inUse")}</p>}
        </Field>
        <Field>
          <FieldLabel htmlFor="ct-layout" className="text-base">{t("layoutLabel")}</FieldLabel>
          <Select value={layout} onValueChange={(v) => setLayout(v as Layout)}>
            <SelectTrigger id="ct-layout" className="h-12! w-full rounded-full bg-card px-4 text-base"><SelectValue /></SelectTrigger>
            <SelectContent>{LAYOUTS.map((l) => (<SelectItem key={l} value={l}>{t(`layout.${l}`)}</SelectItem>))}</SelectContent>
          </Select>
          <p className="text-sm text-muted-foreground">{t("layoutHint")}</p>
        </Field>
        <Field data-invalid={invalid && nameUz.trim().length < 2 ? true : undefined}>
          <FieldLabel htmlFor="ct-uz" className="text-base">{t("nameUz")}</FieldLabel>
          <Input id="ct-uz" value={nameUz} maxLength={100} onChange={(e) => setNameUz(e.target.value)} className="h-12" />
        </Field>
        <Field data-invalid={invalid && nameRu.trim().length < 2 ? true : undefined}>
          <FieldLabel htmlFor="ct-ru" className="text-base">{t("nameRu")}</FieldLabel>
          <Input id="ct-ru" value={nameRu} maxLength={100} onChange={(e) => setNameRu(e.target.value)} className="h-12" />
        </Field>
        <label className="flex items-center gap-3 text-base font-semibold">
          <Checkbox checked={active} onCheckedChange={(v) => setActive(v === true)} className="size-6" />
          {t("active")}
        </label>
        {invalid && <p role="alert" className="font-semibold text-destructive">{t("invalid")}</p>}
        {mut.isError && <p role="alert" className="font-semibold text-destructive">{errorText(mut.error)}</p>}
        <Button type="submit" size="lg" disabled={mut.isPending}>{tc(mut.isPending ? "saving" : "save")}</Button>
      </FieldGroup>
    </form>
  );
}
