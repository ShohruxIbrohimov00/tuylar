"use client";

import { useTranslations } from "next-intl";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import type { Schemas } from "@/lib/api/client";
import { MultiImageField, SingleImageField, type MediaMap } from "./media-field";

export type EditBlock = { id: string; type: string; enabled: boolean; data: Record<string, unknown> };

export const BLOCK_TYPES = [
  "cover", "countdown", "story", "schedule", "location", "gallery",
  "dress_code", "rsvp", "gifts", "contacts", "video", "custom_text",
] as const;

/** Yangi boʻlim uchun boshlangʻich maʼlumot (backend tekshiruvidan oʻtadigan) */
export function defaultData(type: string): Record<string, unknown> {
  switch (type) {
    case "story": return { items: [] };
    case "schedule": return { items: [] };
    case "gallery": return { mediaIds: [] };
    case "dress_code": return { colors: [] };
    case "rsvp": return { askMessage: true, askDietary: false };
    case "contacts": return { items: [] };
    case "video": return { url: "https://" };
    case "custom_text": return { text: "" };
    default: return {};
  }
}

type Props = {
  block: EditBlock;
  media: MediaMap;
  onChange: (data: Record<string, unknown>) => void;
  onUploaded: (m: Schemas["MediaOut"]) => void;
};

const str = (v: unknown) => (typeof v === "string" ? v : "");
const list = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? (v as Record<string, unknown>[]) : []);

function Text({ id, label, value, onChange, multiline, type = "text", max = 200, placeholder }: {
  id: string; label: string; value: string; onChange: (v: string) => void; multiline?: boolean; type?: string; max?: number; placeholder?: string;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-base font-semibold">{label}</label>
      {multiline ? (
        <textarea
          id={id}
          value={value}
          rows={4}
          maxLength={max}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-3xl border border-input bg-background px-4 py-3 text-base outline-none focus-visible:ring-4 focus-visible:ring-ring/30"
        />
      ) : (
        <Input id={id} type={type} value={value} maxLength={max} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className="h-12" />
      )}
    </div>
  );
}

export function BlockForm({ block, media, onChange, onUploaded }: Props) {
  const t = useTranslations("invitation.f");
  const d = block.data;
  const set = (key: string, value: unknown) => onChange({ ...d, [key]: value });
  const p = `blk-${block.id}`;
  const title = <Text id={`${p}-title`} label={t("title")} value={str(d.title)} onChange={(v) => set("title", v || null)} />;

  /** Roʻyxat qatorlari bilan ishlash */
  const items = list(d.items);
  const setItem = (i: number, patch: Record<string, unknown>) => set("items", items.map((x, idx) => (idx === i ? { ...x, ...patch } : x)));
  const addItem = (empty: Record<string, unknown>) => set("items", [...items, empty]);
  const removeItem = (i: number) => set("items", items.filter((_, idx) => idx !== i));
  const row = (i: number, children: React.ReactNode) => (
    <li key={i} className="space-y-3 rounded-3xl bg-secondary/60 p-4">
      {children}
      <Button type="button" variant="ghost" size="sm" className="text-destructive" onClick={() => removeItem(i)}>
        <Trash2 aria-hidden />
        {t("itemRemove")}
      </Button>
    </li>
  );
  const addButton = (empty: Record<string, unknown>) => (
    <Button type="button" variant="secondary" onClick={() => addItem(empty)}>
      <Plus aria-hidden />
      {t("itemAdd")}
    </Button>
  );

  switch (block.type) {
    case "cover":
      return (
        <div className="space-y-4">
          {title}
          <Text id={`${p}-sub`} label={t("subtitle")} value={str(d.subtitle)} max={300} onChange={(v) => set("subtitle", v || null)} />
          <SingleImageField value={str(d.mediaId) || null} media={media} onUploaded={onUploaded} onChange={(id) => set("mediaId", id)} />
        </div>
      );
    case "countdown":
    case "gifts":
      return (
        <div className="space-y-4">
          {title}
          {block.type === "gifts" && <Text id={`${p}-text`} label={t("text")} multiline max={5000} value={str(d.text)} onChange={(v) => set("text", v || null)} />}
        </div>
      );
    case "story":
      return (
        <div className="space-y-4">
          {title}
          <Text id={`${p}-text`} label={t("text")} multiline max={5000} value={str(d.text)} onChange={(v) => set("text", v || null)} />
          <ul className="space-y-3">
            {items.map((it, i) =>
              row(i, (
                <>
                <Text id={`${p}-y${i}`} label={t("year")} max={20} value={str(it.year)} onChange={(v) => setItem(i, { year: v || null })} />
                <Text id={`${p}-t${i}`} label={t("title")} value={str(it.title)} onChange={(v) => setItem(i, { title: v })} />
                <Text id={`${p}-x${i}`} label={t("text")} multiline max={5000} value={str(it.text)} onChange={(v) => setItem(i, { text: v || null })} />
                <SingleImageField value={str(it.mediaId) || null} media={media} onUploaded={onUploaded} onChange={(id) => setItem(i, { mediaId: id })} />
                </>
              )),
            )}
          </ul>
          {addButton({ title: "" })}
        </div>
      );
    case "schedule":
      return (
        <div className="space-y-4">
          {title}
          <ul className="space-y-3">
            {items.map((it, i) =>
              row(i, (
                <>
                <Text id={`${p}-tm${i}`} type="time" label={t("time")} value={str(it.time)} onChange={(v) => setItem(i, { time: v })} />
                <Text id={`${p}-t${i}`} label={t("title")} value={str(it.title)} onChange={(v) => setItem(i, { title: v })} />
                <Text id={`${p}-l${i}`} label={t("place")} value={str(it.location)} onChange={(v) => setItem(i, { location: v || null })} />
                </>
              )),
            )}
          </ul>
          {addButton({ time: "18:00", title: "" })}
        </div>
      );
    case "location":
      return (
        <div className="space-y-4">
          {title}
          <Text id={`${p}-v`} label={t("venueName")} value={str(d.venueName)} onChange={(v) => set("venueName", v || null)} />
          <Text id={`${p}-a`} label={t("address")} max={300} value={str(d.address)} onChange={(v) => set("address", v || null)} />
          <Text id={`${p}-m`} label={t("mapUrl")} max={500} type="url" value={str(d.mapUrl)} onChange={(v) => set("mapUrl", v || null)} />
          <p className="text-sm text-muted-foreground">{t("mapHint")}</p>
        </div>
      );
    case "gallery":
      return (
        <div className="space-y-4">
          {title}
          <MultiImageField
            value={(Array.isArray(d.mediaIds) ? d.mediaIds : []) as string[]}
            media={media}
            onUploaded={onUploaded}
            onChange={(ids) => set("mediaIds", ids)}
          />
        </div>
      );
    case "dress_code": {
      const colors = (Array.isArray(d.colors) ? d.colors : []) as string[];
      return (
        <div className="space-y-4">
          {title}
          <Text id={`${p}-text`} label={t("text")} multiline max={5000} value={str(d.text)} onChange={(v) => set("text", v || null)} />
          <div className="space-y-2">
            <p className="text-base font-semibold">{t("colors")}</p>
            <ul className="flex flex-wrap gap-2">
              {colors.map((c, i) => (
                <li key={i} className="flex items-center gap-1 rounded-full bg-secondary/60 p-1">
                  <input
                    type="color"
                    value={c}
                    aria-label={`${t("colors")} ${i + 1}`}
                    onChange={(e) => set("colors", colors.map((x, idx) => (idx === i ? e.target.value : x)))}
                    className="size-9 cursor-pointer rounded-full border-0 bg-transparent p-0"
                  />
                  <Button type="button" size="icon" variant="ghost" className="size-8" aria-label={t("colorRemove")} onClick={() => set("colors", colors.filter((_, idx) => idx !== i))}>
                    <Trash2 aria-hidden />
                  </Button>
                </li>
              ))}
            </ul>
            {colors.length < 8 && (
              <Button type="button" variant="secondary" onClick={() => set("colors", [...colors, "#B8860B"])}>
                <Plus aria-hidden />
                {t("colorAdd")}
              </Button>
            )}
          </div>
        </div>
      );
    }
    case "rsvp":
      return (
        <div className="space-y-4">
          {title}
          <Text id={`${p}-text`} label={t("text")} multiline max={5000} value={str(d.text)} onChange={(v) => set("text", v || null)} />
          {([["askDietary", t("askDietary")], ["askMessage", t("askMessage")]] as const).map(([key, label]) => (
            <label key={key} className="flex items-center gap-3 text-base font-semibold">
              <Checkbox checked={d[key] === true} onCheckedChange={(v) => set(key, v === true)} className="size-6" />
              {label}
            </label>
          ))}
        </div>
      );
    case "contacts":
      return (
        <div className="space-y-4">
          {title}
          <ul className="space-y-3">
            {items.map((it, i) =>
              row(i, (
                <>
                <Text id={`${p}-n${i}`} label={t("name")} value={str(it.name)} onChange={(v) => setItem(i, { name: v })} />
                <Text id={`${p}-p${i}`} label={t("phone")} type="tel" max={20} placeholder="+998 90 123 45 67" value={str(it.phone)} onChange={(v) => setItem(i, { phone: v })} />
                <Text id={`${p}-r${i}`} label={t("role")} value={str(it.role)} onChange={(v) => setItem(i, { role: v || null })} />
                </>
              )),
            )}
          </ul>
          {addButton({ name: "", phone: "" })}
        </div>
      );
    case "video":
      return (
        <div className="space-y-4">
          {title}
          <Text id={`${p}-url`} label={t("videoUrl")} type="url" max={500} value={str(d.url)} onChange={(v) => set("url", v)} />
        </div>
      );
    case "custom_text":
      return (
        <div className="space-y-4">
          {title}
          <Text id={`${p}-text`} label={t("text")} multiline max={5000} value={str(d.text)} onChange={(v) => set("text", v)} />
        </div>
      );
    default:
      return null;
  }
}
