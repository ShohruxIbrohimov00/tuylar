"use client";

import { useLocale, useTranslations } from "next-intl";
import { CircleAlert } from "lucide-react";
import { Panel } from "@/components/app/panel";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import type { Schemas } from "@/lib/api/client";
import { useSetTaskDone } from "@/lib/api/weddings";
import { formatDate } from "@/lib/format";
import { useErrorText } from "@/lib/use-error-text";
import { cn } from "@/lib/utils";

export function UpcomingTasks({
  weddingId,
  tasks,
  editable,
}: {
  weddingId: string;
  tasks: Schemas["TasksSummary"];
  editable: boolean;
}) {
  const t = useTranslations("dashboard");
  const locale = useLocale();
  const errorText = useErrorText();
  const setDone = useSetTaskDone(weddingId);
  const last = setDone.variables;

  return (
    <Panel title={t("tasks")}>
      <p className="px-5 pb-2 text-muted-foreground">
        {t("tasksProgress", { done: tasks.done, total: tasks.total })}
      </p>

      {/* Bajarilgan ish roʻyxatdan chiqadi: adashib bosilgan boʻlsa qaytarish mumkin */}
      {setDone.isSuccess && last?.isDone && (
        <div role="status" className="mx-5 mb-2 flex items-center gap-3 rounded-2xl bg-success-soft py-1 pr-2 pl-4">
          <p className="min-w-0 flex-1 text-sm font-semibold text-success">
            {t("doneNotice", { title: last.title })}
          </p>
          <Button variant="ghost" size="sm" onClick={() => setDone.mutate({ ...last, isDone: false })}>
            {t("undo")}
          </Button>
        </div>
      )}
      {setDone.isError && (
        <p role="alert" className="px-5 pb-2 font-semibold text-destructive">
          {errorText(setDone.error)}
        </p>
      )}

      {tasks.upcoming.length === 0 ? (
        <p className="px-5 pb-5">{t("tasksEmpty")}</p>
      ) : (
        <ul className="divide-y">
          {tasks.upcoming.map((task) => {
            const busy = setDone.isPending && last?.taskId === task.id;
            const due = !task.dueDate
              ? t("noDue")
              : t(task.isOverdue ? "overdue" : "due", { date: formatDate(task.dueDate, locale) });
            return (
              <li key={task.id} className="flex min-h-16 items-center gap-4 px-5 py-3">
                {editable && (
                  <Checkbox
                    id={`task-${task.id}`}
                    aria-label={t("markDone", { title: task.title })}
                    checked={busy}
                    disabled={setDone.isPending}
                    onCheckedChange={() => setDone.mutate({ taskId: task.id, isDone: true, title: task.title })}
                    className="size-7 rounded-full"
                  />
                )}
                <label htmlFor={editable ? `task-${task.id}` : undefined} className="min-w-0 flex-1">
                  <span className="block text-[1.05rem] font-semibold">{task.title}</span>
                  <span
                    className={cn(
                      "flex items-center gap-1.5 text-sm",
                      task.isOverdue ? "font-semibold text-destructive" : "text-muted-foreground",
                    )}
                  >
                    {task.isOverdue && <CircleAlert aria-hidden className="size-4 shrink-0" />}
                    {due}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
