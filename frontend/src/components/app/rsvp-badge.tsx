"use client";

import { useTranslations } from "next-intl";
import { Check, CircleHelp, Clock, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type RsvpState = "attending" | "declined" | "maybe" | "none";

// Holat faqat rang bilan emas: har doim ikonka va soʻz ham bor
const STATES = {
  attending: { icon: Check, tone: "bg-success-soft text-success" },
  declined: { icon: X, tone: "bg-destructive-soft text-destructive" },
  maybe: { icon: CircleHelp, tone: "bg-warning-soft text-warning" },
  none: { icon: Clock, tone: "bg-secondary text-muted-foreground" },
} as const;

export function RsvpBadge({ state, people }: { state: RsvpState; people?: number }) {
  const t = useTranslations("rsvp");
  const { icon: Icon, tone } = STATES[state];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold whitespace-nowrap",
        tone,
      )}
    >
      <Icon aria-hidden className="size-4" />
      {t(state)}
      {state === "attending" && people ? `: ${t("people", { count: people })}` : null}
    </span>
  );
}
