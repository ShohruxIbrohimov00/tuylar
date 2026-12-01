import { Check, CircleHelp, Clock, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type RsvpState = "attending" | "declined" | "maybe" | "none";

// Holat faqat rang bilan emas: har doim ikonka va soʻz ham bor
const STATES = {
  attending: { label: "Keladi", icon: Check, tone: "bg-success-soft text-success" },
  declined: { label: "Kelmaydi", icon: X, tone: "bg-destructive-soft text-destructive" },
  maybe: { label: "Aniq emas", icon: CircleHelp, tone: "bg-warning-soft text-warning" },
  none: { label: "Javob yoʻq", icon: Clock, tone: "bg-secondary text-muted-foreground" },
} as const;

export function RsvpBadge({ state, people }: { state: RsvpState; people?: number }) {
  const { label, icon: Icon, tone } = STATES[state];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold whitespace-nowrap",
        tone,
      )}
    >
      <Icon aria-hidden className="size-4" />
      {label}
      {state === "attending" && people ? `: ${people} kishi` : null}
    </span>
  );
}
