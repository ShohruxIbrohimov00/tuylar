import { cn } from "@/lib/utils";

/** Oq, yumaloq yuza (shadcn Card oʻrnida bir xil sarlavha va boʻshliqlar bilan). */
export function Panel({
  title,
  action,
  className,
  children,
}: {
  title?: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("overflow-hidden rounded-3xl bg-card shadow-soft", className)}>
      {title && (
        <div className="flex min-h-14 items-center justify-between gap-3 px-5 pt-2">
          <h2 className="text-xl font-semibold">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
