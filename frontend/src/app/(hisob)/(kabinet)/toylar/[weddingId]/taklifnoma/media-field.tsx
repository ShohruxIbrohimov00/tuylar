"use client";

import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Schemas } from "@/lib/api/client";
import { uploadImage, uploadMedia } from "@/lib/api/invitation";

export type MediaMap = Record<string, Schemas["MediaOut"]>;

/** Bitta yoki bir nechta rasm tanlash. Yuklangan fayl `onUploaded` orqali umumiy lugʻatga qoʻshiladi. */
export function useImageUpload(onUploaded: (m: Schemas["MediaOut"]) => void) {
  const t = useTranslations("invitation.f");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function upload(files: File[]): Promise<string[]> {
    setPending(true);
    setError("");
    const ids: string[] = [];
    for (const file of files) {
      try {
        const media = await uploadImage(file);
        if (media.status === "ready") {
          onUploaded(media);
          ids.push(media.id);
        } else {
          setError(t("uploadFailed"));
        }
      } catch {
        setError(t("uploadFailed"));
      }
    }
    setPending(false);
    return ids;
  }
  return { upload, pending, error };
}

function Thumb({ media, label, onRemove, removeLabel }: { media?: Schemas["MediaOut"]; label: string; onRemove: () => void; removeLabel: string }) {
  return (
    <li className="relative size-24 overflow-hidden rounded-2xl bg-secondary">
      {media && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={media.thumbUrl ?? media.url} alt={label} className="size-full object-cover" />
      )}
      <Button type="button" size="icon" variant="secondary" aria-label={removeLabel} onClick={onRemove} className="absolute top-1 right-1 size-8">
        <Trash2 aria-hidden />
      </Button>
    </li>
  );
}

export function SingleImageField({
  value,
  media,
  onChange,
  onUploaded,
}: {
  value: string | null | undefined;
  media: MediaMap;
  onChange: (id: string | null) => void;
  onUploaded: (m: Schemas["MediaOut"]) => void;
}) {
  const t = useTranslations("invitation.f");
  const input = useRef<HTMLInputElement>(null);
  const { upload, pending, error } = useImageUpload(onUploaded);
  return (
    <div className="space-y-2">
      <p className="text-base font-semibold">{t("image")}</p>
      {value && (
        <ul>
          <Thumb media={media[value]} label={t("image")} removeLabel={t("imageRemove")} onRemove={() => onChange(null)} />
        </ul>
      )}
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        aria-label={t("image")}
        onChange={async (e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          const [id] = await upload(files.slice(0, 1));
          if (id) onChange(id);
        }}
      />
      <Button type="button" variant="secondary" disabled={pending} onClick={() => input.current?.click()}>
        <ImagePlus aria-hidden />
        {pending ? t("uploading") : value ? t("imageChange") : t("imageAdd")}
      </Button>
      {error && <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>}
    </div>
  );
}

export function MultiImageField({
  value,
  media,
  onChange,
  onUploaded,
  max = 30,
}: {
  value: string[];
  media: MediaMap;
  onChange: (ids: string[]) => void;
  onUploaded: (m: Schemas["MediaOut"]) => void;
  max?: number;
}) {
  const t = useTranslations("invitation.f");
  const input = useRef<HTMLInputElement>(null);
  const { upload, pending, error } = useImageUpload(onUploaded);
  return (
    <div className="space-y-2">
      <p className="text-base font-semibold">{t("photos")}</p>
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {value.map((id) => (
            <Thumb key={id} media={media[id]} label={t("photos")} removeLabel={t("photoRemove")} onRemove={() => onChange(value.filter((x) => x !== id))} />
          ))}
        </ul>
      )}
      <input
        ref={input}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        aria-label={t("photos")}
        onChange={async (e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          const ids = await upload(files.slice(0, Math.max(0, max - value.length)));
          if (ids.length) onChange([...value, ...ids]);
        }}
      />
      <Button type="button" variant="secondary" disabled={pending || value.length >= max} onClick={() => input.current?.click()}>
        <ImagePlus aria-hidden />
        {pending ? t("uploading") : t("imageAdd")}
      </Button>
      {error && <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>}
    </div>
  );
}

/** Fon musiqasi (mp3, m4a, aac, ogg; 15 MB gacha) */
export function MusicField({
  media,
  onChange,
  disabled,
}: {
  media: Schemas["MediaOut"] | null;
  onChange: (m: Schemas["MediaOut"] | null) => void;
  disabled?: boolean;
}) {
  const t = useTranslations("invitation.music");
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="space-y-3">
      <p className="text-muted-foreground">{t("hint")}</p>
      {media && <audio controls src={media.url} className="w-full" />}
      <input
        ref={input}
        type="file"
        accept="audio/mpeg,audio/mp4,audio/aac,audio/ogg,.mp3,.m4a,.aac,.ogg"
        className="sr-only"
        aria-label={t("title")}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          setPending(true);
          setError("");
          try {
            const m = await uploadMedia(file, "audio");
            if (m.status === "ready") onChange(m);
            else setError(t("failed"));
          } catch {
            setError(t("failed"));
          }
          setPending(false);
        }}
      />
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" disabled={pending || disabled} onClick={() => input.current?.click()}>
          {pending ? t("uploading") : media ? t("change") : t("add")}
        </Button>
        {media && !disabled && (
          <Button type="button" variant="ghost" className="text-destructive" onClick={() => onChange(null)}>
            <Trash2 aria-hidden />
            {t("remove")}
          </Button>
        )}
      </div>
      {error && <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>}
    </div>
  );
}
