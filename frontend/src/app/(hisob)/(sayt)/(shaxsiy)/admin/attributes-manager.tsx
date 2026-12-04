"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAdminAttributes, useCreateAttribute, useDeleteAttribute, useUpdateAttribute } from "@/lib/api/admin";
import type { Schemas } from "@/lib/api/client";
import { pick } from "@/lib/attributes";
import { useErrorText } from "@/lib/use-error-text";

type Attr = Schemas["CategoryAttributeOut"];
const TYPES: Attr["type"][] = ["select", "multiselect", "number", "bool", "text", "links"];
const AREA = "w-full rounded-3xl border border-input bg-background px-4 py-3 text-base outline-none focus-visible:ring-4 focus-visible:ring-ring/30";

/**
 * Bo'lim xususiyatlari (kodsiz): masalan, "Qo'shiqchilar" uchun "Janrlar" (ko'p tanlov), "Avtopark" uchun har bir
 * mashinaga "O'rindiqlar" (son). Variantlar har qatorda: `kalit | o'zbekcha | ruscha`.
 */
export function AttributesManager({ categoryId }: { categoryId: number }) {
  const t = useTranslations("admin.attr");
  const locale = useLocale();
  const errorText = useErrorText();
  const list = useAdminAttributes(categoryId);
  const update = useUpdateAttribute(categoryId);
  const remove = useDeleteAttribute(categoryId);
  const [adding, setAdding] = useState(false);

  return (
    <div className="space-y-4">
      <p className="text-muted-foreground">{t("hint")}</p>
      <ul className="divide-y rounded-3xl bg-secondary/40">
        {(list.data ?? []).map((a) => (
          <li key={a.id} className="space-y-2 px-4 py-3">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{pick(a.label, locale)}</p>
                <p className="flex flex-wrap gap-1.5 text-sm text-muted-foreground">
                  <span>{a.key}</span>·<span>{t(`type.${a.type}`)}</span>·<span>{t(`scope.${a.scope}`)}</span>
                  {a.options.length > 0 && <span>· {t("optionsCount", { count: a.options.length })}</span>}
                </p>
              </div>
              <Button size="icon" variant="ghost" aria-label={`${t("delete")}: ${pick(a.label, locale)}`} disabled={remove.isPending} onClick={() => remove.mutate(a.id)}>
                <Trash2 aria-hidden />
              </Button>
            </div>
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-sm font-medium">
                <Checkbox checked={a.required} onCheckedChange={(v) => update.mutate({ id: a.id, body: { required: v === true } })} />
                {t("required")}
              </label>
              <label className="flex items-center gap-2 text-sm font-medium">
                <Checkbox checked={a.filterable} onCheckedChange={(v) => update.mutate({ id: a.id, body: { filterable: v === true } })} />
                {t("filterable")}
              </label>
              {a.required && <Badge variant="secondary">*</Badge>}
            </div>
          </li>
        ))}
        {list.data?.length === 0 && <li className="px-4 py-3 text-muted-foreground">{t("empty")}</li>}
      </ul>
      {(update.isError || remove.isError) && <p role="alert" className="font-semibold text-destructive">{errorText(update.error ?? remove.error)}</p>}
      {adding ? (
        <AttributeForm categoryId={categoryId} close={() => setAdding(false)} />
      ) : (
        <Button variant="secondary" onClick={() => setAdding(true)}>
          <Plus aria-hidden />
          {t("add")}
        </Button>
      )}
    </div>
  );
}

function AttributeForm({ categoryId, close }: { categoryId: number; close: () => void }) {
  const t = useTranslations("admin.attr");
  const tc = useTranslations("common");
  const errorText = useErrorText();
  const create = useCreateAttribute(categoryId);
  const [key, setKey] = useState("");
  const [type, setType] = useState<Attr["type"]>("select");
  const [scope, setScope] = useState<Attr["scope"]>("vendor");
  const [labelUz, setLabelUz] = useState("");
  const [labelRu, setLabelRu] = useState("");
  const [unitUz, setUnitUz] = useState("");
  const [unitRu, setUnitRu] = useState("");
  const [options, setOptions] = useState("");
  const [required, setRequired] = useState(false);
  const [filterable, setFilterable] = useState(true);
  const [invalid, setInvalid] = useState(false);
  const withOptions = type === "select" || type === "multiselect";

  function parseOptions() {
    return options
      .split("\n")
      .map((l) => l.split("|").map((x) => x.trim()))
      .filter((p) => p[0])
      .map(([value, uz, ru]) => ({ value: value.toLowerCase().replace(/[^a-z0-9_]/g, "_"), uz: uz || value, ru: ru || uz || value }));
  }

  return (
    <form
      noValidate
      className="rounded-3xl border p-4"
      onSubmit={(e) => {
        e.preventDefault();
        const opts = withOptions ? parseOptions() : [];
        if (!/^[a-z][a-z0-9_]{1,39}$/.test(key) || !labelUz.trim() || !labelRu.trim() || (withOptions && opts.length === 0)) {
          setInvalid(true);
          return;
        }
        create.mutate(
          {
            key, type, scope, labelUz: labelUz.trim(), labelRu: labelRu.trim(),
            unitUz: unitUz.trim() || null, unitRu: unitRu.trim() || null,
            options: opts, required, filterable, sort: 100,
          },
          { onSuccess: close },
        );
      }}
    >
      <FieldGroup className="gap-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="at-key">{t("key")}</FieldLabel>
            <Input id="at-key" value={key} maxLength={40} onChange={(e) => setKey(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))} className="h-11" />
          </Field>
          <Field>
            <FieldLabel htmlFor="at-type">{t("typeLabel")}</FieldLabel>
            <Select value={type} onValueChange={(v) => setType(v as Attr["type"])}>
              <SelectTrigger id="at-type" className="h-11! w-full rounded-full px-4"><SelectValue /></SelectTrigger>
              <SelectContent>{TYPES.map((x) => (<SelectItem key={x} value={x}>{t(`type.${x}`)}</SelectItem>))}</SelectContent>
            </Select>
          </Field>
          <Field>
            <FieldLabel htmlFor="at-luz">{t("labelUz")}</FieldLabel>
            <Input id="at-luz" value={labelUz} maxLength={100} onChange={(e) => setLabelUz(e.target.value)} className="h-11" />
          </Field>
          <Field>
            <FieldLabel htmlFor="at-lru">{t("labelRu")}</FieldLabel>
            <Input id="at-lru" value={labelRu} maxLength={100} onChange={(e) => setLabelRu(e.target.value)} className="h-11" />
          </Field>
          {type === "number" && (
            <>
              <Field>
                <FieldLabel htmlFor="at-uuz">{t("unitUz")}</FieldLabel>
                <Input id="at-uuz" value={unitUz} maxLength={20} onChange={(e) => setUnitUz(e.target.value)} className="h-11" />
              </Field>
              <Field>
                <FieldLabel htmlFor="at-uru">{t("unitRu")}</FieldLabel>
                <Input id="at-uru" value={unitRu} maxLength={20} onChange={(e) => setUnitRu(e.target.value)} className="h-11" />
              </Field>
            </>
          )}
        </div>
        <fieldset className="flex flex-wrap gap-2">
          <legend className="mb-1 text-sm font-medium">{t("scopeLabel")}</legend>
          {(["vendor", "service"] as const).map((s) => (
            <Button key={s} type="button" size="sm" variant={scope === s ? "default" : "secondary"} aria-pressed={scope === s} onClick={() => setScope(s)}>
              {t(`scope.${s}`)}
            </Button>
          ))}
        </fieldset>
        {withOptions && (
          <Field>
            <FieldLabel htmlFor="at-opts">{t("options")}</FieldLabel>
            <textarea id="at-opts" rows={4} value={options} placeholder={"pop | Pop | Поп\nfolk | Xalq | Народные"} onChange={(e) => setOptions(e.target.value)} className={AREA} />
            <p className="text-sm text-muted-foreground">{t("optionsHint")}</p>
          </Field>
        )}
        <div className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2 font-medium">
            <Checkbox checked={required} onCheckedChange={(v) => setRequired(v === true)} />
            {t("required")}
          </label>
          <label className="flex items-center gap-2 font-medium">
            <Checkbox checked={filterable} onCheckedChange={(v) => setFilterable(v === true)} />
            {t("filterable")}
          </label>
        </div>
        {invalid && <p role="alert" className="font-semibold text-destructive">{t("invalid")}</p>}
        {create.isError && <p role="alert" className="font-semibold text-destructive">{errorText(create.error)}</p>}
        <div className="flex gap-2">
          <Button type="submit" disabled={create.isPending}>{create.isPending ? tc("saving") : tc("save")}</Button>
          <Button type="button" variant="ghost" onClick={close}>{tc("cancel")}</Button>
        </div>
      </FieldGroup>
    </form>
  );
}
