export function PageHeader({ title, hint, action }: { title: string; hint?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-3xl font-semibold">{title}</h1>
        {hint && <p className="mt-1 text-muted-foreground">{hint}</p>}
      </div>
      {action}
    </div>
  );
}
