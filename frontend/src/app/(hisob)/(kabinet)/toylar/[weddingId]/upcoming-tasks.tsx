"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import { Panel } from "@/components/app/panel";
import { Button } from "@/components/ui/button";
import type { Schemas } from "@/lib/api/client";
import { useSetTaskDone } from "@/lib/api/weddings";
import { useErrorText } from "@/lib/use-error-text";
import { TaskRow } from "./ishlar/task-row";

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
  const errorText = useErrorText();
  const setDone = useSetTaskDone(weddingId);
  const last = setDone.variables;

  return (
    <Panel title={t("tasks")}>
      <p className="px-5 pb-2 text-muted-foreground">
        {t("tasksProgress", { done: tasks.done, total: tasks.total })}
      </p>

      {/* Oʻzi qoʻshgan ish belgilansa roʻyxatdan chiqadi: adashib bosilgan boʻlsa qaytarish mumkin */}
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
          {tasks.upcoming.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              weddingId={weddingId}
              editable={editable}
              busy={setDone.isPending && last?.taskId === task.id}
              onToggle={(isDone) => setDone.mutate({ taskId: task.id, isDone, title: task.title })}
              compact
            />
          ))}
        </ul>
      )}
      <div className="px-5 pt-1 pb-4">
        <Button asChild variant="ghost" size="sm" className="text-primary-ink">
          <Link href={`/toylar/${weddingId}/ishlar`}>
            {t("allTasks")}
            <ArrowRight aria-hidden />
          </Link>
        </Button>
      </div>
    </Panel>
  );
}
