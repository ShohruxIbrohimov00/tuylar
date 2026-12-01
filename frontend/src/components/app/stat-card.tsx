import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const TONES = {
  blue: "bg-primary-soft text-primary-ink",
  green: "bg-success-soft text-success",
  amber: "bg-warning-soft text-warning",
  red: "bg-destructive-soft text-destructive",
} as const;

/** Raqamli koʻrsatkich: dumaloq ikonka, izoh va katta son. */
export function StatCard({
  icon: Icon,
  label,
  value,
  tone = "blue",
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  tone?: keyof typeof TONES;
}) {
  return (
    <div className="flex items-center gap-3 rounded-3xl bg-card p-4 shadow-soft">
      <span className={cn("flex size-12 shrink-0 items-center justify-center rounded-full", TONES[tone])}>
        <Icon aria-hidden className="size-6" />
      </span>
      <dl className="min-w-0">
        <dt className="text-sm text-muted-foreground">{label}</dt>
        <dd className="text-xl font-bold tabular-nums">{value}</dd>
      </dl>
    </div>
  );
}
