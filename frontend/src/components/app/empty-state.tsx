import type { LucideIcon } from "lucide-react";

/** Boʻsh roʻyxat: nima qilish kerakligini aytadi va bitta tugma beradi. */
export function EmptyState({
  icon: Icon,
  title,
  text,
  action,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary">
        <Icon aria-hidden className="size-7" />
      </span>
      <p className="text-lg font-bold">{title}</p>
      <p className="max-w-sm text-muted-foreground">{text}</p>
      {action}
    </div>
  );
}
