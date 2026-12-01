import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

/** Reyting yulduzlari (faqat koʻrsatish). Oʻqish uchun matn alohida beriladi (`label`). */
export function Stars({ value, label, className }: { value: number; label: string; className?: string }) {
  return (
    <span role="img" aria-label={label} className={cn("inline-flex items-center gap-0.5", className)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          aria-hidden
          className={cn("size-4", value >= n - 0.25 ? "fill-warning text-warning" : "text-muted-foreground/40")}
        />
      ))}
    </span>
  );
}
