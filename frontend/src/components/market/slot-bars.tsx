import { cn } from "@/lib/utils";
import { SLOTS, type Slot } from "@/lib/slots";

/** Kunning 3 qismi: band — qizil, boʻsh — kulrang (rangdan tashqari, band qism chiziqli ham). */
export function SlotBars({ busy, className }: { busy: ReadonlySet<Slot> | undefined; className?: string }) {
  return (
    <span aria-hidden className={cn("flex w-full max-w-9 gap-0.5", className)}>
      {SLOTS.map((s) => (
        <span key={s} className={cn("h-1.5 flex-1 rounded-full", busy?.has(s) ? "bg-destructive" : "bg-primary/35")} />
      ))}
    </span>
  );
}
