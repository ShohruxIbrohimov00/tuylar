"use client";

import { useTranslations } from "next-intl";
import type { Schemas } from "@/lib/api/client";
import { cn } from "@/lib/utils";

type Status = Schemas["InquiryStatus"];

const TONE: Record<Status, string> = {
  new: "bg-primary text-white",
  viewed: "bg-secondary text-foreground",
  replied: "bg-primary-soft text-primary-ink",
  offered: "bg-warning-soft text-foreground",
  booked: "bg-success-soft text-foreground",
  won: "bg-success-soft text-foreground",
  lost: "bg-secondary text-muted-foreground",
  cancelled: "bg-destructive-soft text-destructive",
};

/** Kelishuv holati: rang + matn (faqat rangga tayanilmaydi). */
export function DealStatus({ status, className }: { status: Status; className?: string }) {
  const t = useTranslations("deal.status");
  return (
    <span className={cn("inline-flex shrink-0 items-center rounded-full px-3 py-1 text-sm font-semibold", TONE[status], className)}>
      {t(status)}
    </span>
  );
}
