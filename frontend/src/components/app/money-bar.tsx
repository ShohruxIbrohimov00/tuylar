import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

/** Sarflangan qism chizigʻi. Limitdan oshsa qizaradi; holat matn bilan ham aytilishi shart. */
export function MoneyBar({
  value,
  total,
  label,
  className,
}: {
  value: number;
  total: number;
  label: string;
  className?: string;
}) {
  const percent = total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0;
  return (
    <Progress
      value={percent}
      aria-label={label}
      className={cn(
        "h-2.5 bg-secondary",
        value > total && "[&>[data-slot=progress-indicator]]:bg-destructive",
        className,
      )}
    />
  );
}
