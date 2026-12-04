"use client";

import { useLocale, useTranslations } from "next-intl";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { pick, type AttrDef, type AttrValues } from "@/lib/attributes";
import { cn } from "@/lib/utils";

const NONE = "__none__";
const AREA = "w-full rounded-3xl border border-input bg-background px-4 py-3 text-base outline-none focus-visible:ring-4 focus-visible:ring-ring/30";

/**
 * Bo'limga xos xususiyatlar formasi (dinamik): tanlov, ko'p tanlov (chiplar), son, ha/yo'q, matn, havolalar.
 * `errors` — backend 422 `details[].field` ("attributes.genres" yoki "attr:genres") bo'yicha kalitlar.
 */
export function AttributeFields({
  defs,
  values,
  onChange,
  idPrefix,
  missing = [],
}: {
  defs: AttrDef[];
  values: AttrValues;
  onChange: (values: AttrValues) => void;
  idPrefix: string;
  missing?: string[];
}) {
  const locale = useLocale();
  const t = useTranslations("attrs");
  const set = (key: string, v: unknown) => {
    const next = { ...values };
    if (v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0)) delete next[key];
    else next[key] = v;
    onChange(next);
  };

  return (
    <div className="grid gap-5 md:grid-cols-2">
      {defs.map((d) => {
        const id = `${idPrefix}-${d.key}`;
        const value = values[d.key];
        const invalid = missing.includes(d.key);
        const label = (
          <FieldLabel htmlFor={id} className="text-base">
            {pick(d.label, locale)}
            {d.required && <span className="text-destructive"> *</span>}
          </FieldLabel>
        );
        const hint = d.hint ? <p className="text-sm text-muted-foreground">{pick(d.hint, locale)}</p> : null;
        const wide = d.type === "multiselect" || d.type === "text" || d.type === "links";

        if (d.type === "multiselect") {
          const selected = Array.isArray(value) ? (value as string[]) : [];
          return (
            <fieldset key={d.key} className={cn("space-y-2", wide && "md:col-span-2")} aria-invalid={invalid || undefined}>
              <legend className="text-base font-medium">
                {pick(d.label, locale)}
                {d.required && <span className="text-destructive"> *</span>}
              </legend>
              <div className="flex flex-wrap gap-2">
                {d.options.map((o) => {
                  const on = selected.includes(o.value);
                  return (
                    <Button
                      key={o.value}
                      type="button"
                      size="sm"
                      variant={on ? "default" : "secondary"}
                      aria-pressed={on}
                      onClick={() => set(d.key, on ? selected.filter((v) => v !== o.value) : [...selected, o.value])}
                    >
                      {pick(o.label, locale)}
                    </Button>
                  );
                })}
              </div>
              {hint}
              {invalid && <p className="text-sm font-semibold text-destructive">{t("required")}</p>}
            </fieldset>
          );
        }
        if (d.type === "bool") {
          return (
            <label key={d.key} className="flex min-h-12 items-center gap-3 self-end text-base font-medium">
              <Checkbox id={id} checked={value === true} onCheckedChange={(v) => set(d.key, v === true ? true : undefined)} className="size-6" />
              {pick(d.label, locale)}
            </label>
          );
        }
        if (d.type === "select") {
          return (
            <Field key={d.key} data-invalid={invalid || undefined}>
              {label}
              <Select value={typeof value === "string" ? value : NONE} onValueChange={(v) => set(d.key, v === NONE ? undefined : v)}>
                <SelectTrigger id={id} className="h-12! w-full rounded-full bg-background px-4 text-base">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>{t("notSet")}</SelectItem>
                  {d.options.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {pick(o.label, locale)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {hint}
              {invalid && <p className="text-sm font-semibold text-destructive">{t("required")}</p>}
            </Field>
          );
        }
        if (d.type === "number") {
          return (
            <Field key={d.key} data-invalid={invalid || undefined}>
              {label}
              <div className="relative">
                <Input
                  id={id}
                  inputMode="numeric"
                  value={typeof value === "number" ? String(value) : ""}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/[^\d]/g, "").slice(0, 9);
                    set(d.key, digits ? Number(digits) : undefined);
                  }}
                  className={cn("h-12 bg-background", d.unit && "pr-16")}
                />
                {d.unit && (
                  <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-muted-foreground">
                    {pick(d.unit, locale)}
                  </span>
                )}
              </div>
              {hint}
            </Field>
          );
        }
        if (d.type === "text") {
          return (
            <Field key={d.key} className="md:col-span-2" data-invalid={invalid || undefined}>
              {label}
              <textarea id={id} rows={3} maxLength={1000} value={typeof value === "string" ? value : ""} onChange={(e) => set(d.key, e.target.value)} className={AREA} />
              {hint}
            </Field>
          );
        }
        // links: https havolalar ro'yxati
        const links = Array.isArray(value) ? (value as string[]) : [];
        const bad = links.some((l) => l && !l.startsWith("https://"));
        return (
          <fieldset key={d.key} className="space-y-2 md:col-span-2">
            <legend className="text-base font-medium">{pick(d.label, locale)}</legend>
            {links.map((l, i) => (
              <div key={i} className="flex items-center gap-2">
                <Input
                  aria-label={`${pick(d.label, locale)} ${i + 1}`}
                  value={l}
                  placeholder="https://"
                  inputMode="url"
                  onChange={(e) => set(d.key, links.map((x, j) => (j === i ? e.target.value.trim() : x)))}
                  className="h-12 bg-background"
                />
                <Button type="button" size="icon" variant="ghost" aria-label={t("removeLink")} onClick={() => set(d.key, links.filter((_, j) => j !== i))}>
                  <Trash2 aria-hidden />
                </Button>
              </div>
            ))}
            {links.length < 10 && (
              <Button type="button" variant="secondary" size="sm" onClick={() => onChange({ ...values, [d.key]: [...links, ""] })}>
                <Plus aria-hidden />
                {t("addLink")}
              </Button>
            )}
            {hint}
            {bad && <p className="text-sm font-semibold text-destructive">{t("httpsOnly")}</p>}
          </fieldset>
        );
      })}
    </div>
  );
}

/** Saqlashdan oldin bo'sh havolalarni olib tashlash */
export function cleanValues(values: AttrValues): AttrValues {
  const out: AttrValues = {};
  for (const [k, v] of Object.entries(values)) {
    if (Array.isArray(v)) {
      const arr = v.filter((x) => x !== "" && x !== null);
      if (arr.length) out[k] = arr;
    } else if (v !== "" && v !== null && v !== undefined) out[k] = v;
  }
  return out;
}
