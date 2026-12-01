"use client";

import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { ImagePlus, Star, Trash2 } from "lucide-react";
import { Panel } from "@/components/app/panel";
import { Button } from "@/components/ui/button";
import { useAddPortfolio, useDeletePortfolio, useUpdateVendor } from "@/lib/api/business";
import type { Schemas } from "@/lib/api/client";
import { uploadImage } from "@/lib/api/invitation";
import { useErrorText } from "@/lib/use-error-text";

const MAX = 40;

export function PhotosTab({ vendor }: { vendor: Schemas["VendorOwnerOut"] }) {
  const t = useTranslations("biz.ph");
  const errorText = useErrorText();
  const add = useAddPortfolio();
  const remove = useDeletePortfolio();
  const update = useUpdateVendor();
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const photos = vendor.portfolio;

  async function onFiles(files: File[]) {
    setPending(true);
    setError("");
    for (const file of files.slice(0, Math.max(0, MAX - photos.length))) {
      try {
        const media = await uploadImage(file);
        if (media.status !== "ready") {
          setError(t("failed"));
          continue;
        }
        await add.mutateAsync({ mediaId: media.id });
      } catch {
        setError(t("failed"));
      }
    }
    setPending(false);
  }

  return (
    <div className="mt-3">
      <Panel title={t("title")}>
        <div className="space-y-4 px-5 pb-5">
          <p className="text-muted-foreground">{t("hint")}</p>
          {photos.length === 0 ? (
            <p>{t("empty")}</p>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {photos.map((p, i) => {
                const isCover = vendor.cover ? vendor.cover.id === p.media.id : i === 0;
                return (
                  <li key={p.id} className="space-y-1.5">
                    <div className="relative aspect-4/3 overflow-hidden rounded-2xl bg-secondary">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.media.thumbUrl ?? p.media.url} alt="" className="size-full object-cover" />
                      {isCover && <span className="absolute top-2 left-2 rounded-full bg-primary px-3 py-1 text-xs font-bold text-white">{t("isCover")}</span>}
                      <Button type="button" size="icon" variant="secondary" aria-label={t("remove")} disabled={remove.isPending} onClick={() => remove.mutate(p.id)} className="absolute top-2 right-2 size-9">
                        <Trash2 aria-hidden />
                      </Button>
                    </div>
                    {!isCover && (
                      <Button type="button" size="sm" variant="ghost" disabled={update.isPending} onClick={() => update.mutate({ coverMediaId: p.media.id })}>
                        <Star aria-hidden />
                        {t("cover")}
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <input
            ref={input}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            aria-label={t("add")}
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              e.target.value = "";
              void onFiles(files);
            }}
          />
          <Button type="button" size="lg" disabled={pending || photos.length >= MAX} onClick={() => input.current?.click()}>
            <ImagePlus aria-hidden />
            {pending ? t("uploading") : t("add")}
          </Button>
          {photos.length >= MAX && <p className="text-sm text-muted-foreground">{t("max")}</p>}
          {(error || remove.isError || update.isError) && (
            <p role="alert" className="font-semibold text-destructive">{error || errorText(remove.error ?? update.error)}</p>
          )}
        </div>
      </Panel>
    </div>
  );
}
