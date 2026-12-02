"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { CalendarDays, ChevronRight, Wallet } from "lucide-react";
import type { Schemas } from "@/lib/api/client";
import { formatDate, formatSom } from "@/lib/format";
import type { Locale } from "@/i18n/config";
import { DealStatus } from "./deal-status";

/** Kelishuvlar ro'yxatidagi qator: kim bilan, holat, sana, amaldagi taklif, o'qilmaganlar. */
export function DealRow({ item, side }: { item: Schemas["InquiryOut"]; side: "client" | "vendor" }) {
  const t = useTranslations("deal");
  const ts = useTranslations("slots");
  const locale = useLocale() as Locale;
  const who = side === "client" ? item.vendor?.name ?? "—" : item.name;
  const sub = side === "client" ? item.vendor?.categoryName : item.phone;
  const date = item.offer?.eventDate ?? item.eventDate;

  return (
    <li>
      <Link
        href={`/kelishuv/${item.id}`}
        className="flex items-center gap-3 px-4 py-4 outline-none hover:bg-secondary/50 focus-visible:bg-secondary md:px-5"
      >
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-soft text-lg font-bold text-primary-ink">
          {who.slice(0, 1).toUpperCase()}
        </span>
        <span className="min-w-0 flex-1 space-y-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="truncate text-lg font-semibold">{who}</span>
            <DealStatus status={item.status} />
            {item.unread > 0 && (
              <span className="rounded-full bg-destructive px-2 text-sm font-bold text-white" aria-label={t("unread", { count: item.unread })}>
                {item.unread}
              </span>
            )}
          </span>
          {sub && <span className="block truncate text-sm text-muted-foreground">{sub}</span>}
          <span className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            {date && (
              <span className="flex items-center gap-1">
                <CalendarDays aria-hidden className="size-4" />
                {formatDate(date, locale)}
                {item.slot ? ` · ${ts(item.slot)}` : ""}
              </span>
            )}
            {item.offer && (
              <span className="flex items-center gap-1 font-semibold text-foreground">
                <Wallet aria-hidden className="size-4" />
                {formatSom(item.offer.priceTotal, locale)}
                <span className="font-normal text-muted-foreground">
                  · {t(item.offer.status === "accepted" ? "offerAccepted" : item.offer.author === side ? "offerMine" : "offerTheirs")}
                </span>
              </span>
            )}
          </span>
        </span>
        <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
      </Link>
    </li>
  );
}
