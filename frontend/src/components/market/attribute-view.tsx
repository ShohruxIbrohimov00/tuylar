"use client";

import { useLocale, useTranslations } from "next-intl";
import { ExternalLink, PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatAttr, pick, type AttrDef, type AttrValues } from "@/lib/attributes";
import { cn } from "@/lib/utils";

function linkName(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    if (host.includes("youtu")) return "YouTube";
    if (host.includes("instagram")) return "Instagram";
    if (host === "t.me" || host.includes("telegram")) return "Telegram";
    if (host.includes("tiktok")) return "TikTok";
    return host;
  } catch {
    return url;
  }
}

/** Havolalar (video, portfolio) — tugmalar ko'rinishida */
export function AttributeLinks({ urls }: { urls: string[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {urls.map((u) => (
        <Button key={u} asChild variant="outline" size="sm">
          <a href={u} target="_blank" rel="noopener noreferrer nofollow">
            {/youtu|tiktok|instagram/.test(u) ? <PlayCircle aria-hidden /> : <ExternalLink aria-hidden />}
            {linkName(u)}
          </a>
        </Button>
      ))}
    </div>
  );
}

/**
 * Bo'limga xos xususiyatlar: "Janrlar: Pop, Xalq", "O'rindiqlar: 7 ta". Ko'p tanlov — chiplar,
 * matn — qatorlarga bo'lingan ro'yxat (repertuar), havolalar — alohida (`links=false` bo'lsa ko'rsatilmaydi).
 */
export function AttributeView({
  defs,
  values,
  links = true,
  compact = false,
  className,
}: {
  defs: AttrDef[];
  values: AttrValues | undefined;
  links?: boolean;
  compact?: boolean;
  className?: string;
}) {
  const locale = useLocale();
  const t = useTranslations("attrs");
  const rows = defs
    .map((d) => ({ d, f: formatAttr(d, values?.[d.key], locale, t("yes"), t("no")) }))
    .filter((r) => r.f !== null && (links || r.d.type !== "links"));
  if (rows.length === 0) return null;

  return (
    <dl className={cn("grid gap-x-6 gap-y-4", compact ? "grid-cols-2" : "sm:grid-cols-2", className)}>
      {rows.map(({ d, f }) => (
        <div key={d.key} className={cn("min-w-0 space-y-1.5", (d.type === "text" || d.type === "links" || (Array.isArray(f) && f.length > 3)) && !compact && "sm:col-span-2")}>
          <dt className="text-sm text-muted-foreground">{pick(d.label, locale)}</dt>
          <dd className="font-semibold">
            {d.type === "links" && Array.isArray(f) ? (
              <AttributeLinks urls={f} />
            ) : d.type === "text" && typeof f === "string" ? (
              f.includes("\n") ? (
                <ul className="list-inside list-disc space-y-0.5 font-normal">
                  {f.split("\n").filter(Boolean).map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
              ) : (
                <span className="font-normal">{f}</span>
              )
            ) : Array.isArray(f) ? (
              <span className="flex flex-wrap gap-1.5">
                {f.map((x, i) => (
                  <span key={`${x}-${i}`} className="rounded-full bg-primary-soft px-3 py-1 text-sm font-semibold text-primary-ink">
                    {x}
                  </span>
                ))}
              </span>
            ) : (
              f
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
