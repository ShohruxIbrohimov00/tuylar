"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { CircleCheckBig, Plus, Trash2 } from "lucide-react";
import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { Panel } from "@/components/app/panel";
import { ResponsiveSheet } from "@/components/app/responsive-sheet";
import { ErrorScreen, LoadingScreen } from "@/components/app/status-screen";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { Schemas } from "@/lib/api/client";
import { useDeleteTask, useSaveTask, useTasks } from "@/lib/api/plan";
import { canEdit, useDashboard } from "@/lib/api/weddings";
import { formatDate } from "@/lib/format";
import { useErrorText } from "@/lib/use-error-text";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/config";

type Task = Schemas["TaskOut"];
type Filter = "all" | "open" | "done";

/** Mutaxassisga bog'liq ish bosqichi: topilmagan → tanlanmoqda → so'rov → taklif → band qilindi */
function TaskProgressLine({ task, weddingId }: { task: Task; weddingId: string }) {
  const tp = useTranslations("plan.vstage");
  const p = task.progress;
  if (!p) return null;
  const stage = p.stage as "none" | "considering" | "inquiry" | "offer" | "booked";
  const tone = {
    none: "bg-secondary text-muted-foreground",
    considering: "bg-primary-soft text-primary-ink",
    inquiry: "bg-primary-soft text-primary-ink",
    offer: "bg-warning-soft text-foreground",
    booked: "bg-success-soft text-foreground",
  }[stage];
  const href =
    stage === "none" ? `/katalog?category=${task.vendorCategories[0]}` : stage === "considering" ? `/toylar/${weddingId}/mutaxassislar` : stage === "booked" ? `/toylar/${weddingId}/mutaxassislar` : "/sorovlarim";
  return (
    <span className="mt-1.5 flex flex-wrap items-center gap-2 text-sm">
      <span className={cn("rounded-full px-2.5 py-0.5 font-semibold", tone)}>
        {tp(`stage.${stage}`)}
        {p.vendorName && stage !== "none" ? `: ${p.vendorName}` : ""}
      </span>
      {stage !== "booked" && (
        <Link href={href} onClick={(e) => e.stopPropagation()} className="font-semibold text-primary-ink underline-offset-4 hover:underline">
          {tp(`next.${stage}`)} →
        </Link>
      )}
      {task.doneByBooking && <span className="text-muted-foreground">{tp("auto")}</span>}
    </span>
  );
}

export function TasksView({ weddingId }: { weddingId: string }) {
  const tp = useTranslations("plan.vstage");
  const [confirmTask, setConfirmTask] = useState<Task | null>(null);
  const t = useTranslations("plan");
  const locale = useLocale() as Locale;
  const errorText = useErrorText();
  const role = useDashboard(weddingId).data?.wedding.myRole;
  const editable = role ? canEdit(role) : false;
  const tasks = useTasks(weddingId);
  const save = useSaveTask(weddingId);
  const [filter, setFilter] = useState<Filter>("all");
  const [sheet, setSheet] = useState<{ open: boolean; task: Task | null }>({ open: false, task: null });

  if (tasks.isError) return <ErrorScreen message={errorText(tasks.error)} onRetry={() => tasks.refetch()} />;
  if (!tasks.data) return <LoadingScreen />;

  const all = tasks.data;
  const done = all.filter((x) => x.isDone).length;
  const visible = all.filter((x) => (filter === "all" ? true : filter === "done" ? x.isDone : !x.isDone));
  const busyId = save.isPending ? save.variables?.id : undefined;
  const openNew = () => setSheet({ open: true, task: null });

  return (
    <>
      <PageHeader
        title={t("tasksTitle")}
        hint={t("tasksHint")}
        action={
          editable && (
            <Button size="lg" onClick={openNew}>
              <Plus aria-hidden />
              {t("taskAdd")}
            </Button>
          )
        }
      />

      {all.length === 0 ? (
        <Panel>
          <EmptyState
            icon={CircleCheckBig}
            title={t("tasksEmptyTitle")}
            text={t("tasksEmptyText")}
            action={
              editable && (
                <Button size="lg" onClick={openNew}>
                  <Plus aria-hidden />
                  {t("taskAdd")}
                </Button>
              )
            }
          />
        </Panel>
      ) : (
        <Panel>
          <p className="px-5 pt-5 text-muted-foreground">{t("progress", { done, total: all.length })}</p>
          <div className="flex gap-2 overflow-x-auto px-5 py-3" role="group">
            {(["all", "open", "done"] as const).map((f) => (
              <Button
                key={f}
                size="sm"
                variant={filter === f ? "default" : "secondary"}
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
                className="shrink-0"
              >
                {t(f === "all" ? "filterAll" : f === "open" ? "filterOpen" : "filterDone")}
              </Button>
            ))}
          </div>
          {save.isError && (
            <p role="alert" className="px-5 pb-2 font-semibold text-destructive">
              {errorText(save.error)}
            </p>
          )}
          {visible.length === 0 ? (
            <p className="px-5 pb-5">{t("tasksNone")}</p>
          ) : (
            <ul className="divide-y">
              {visible.map((task) => {
                const due = !task.dueDate
                  ? t("noDue")
                  : t(task.isOverdue ? "overdue" : "due", { date: formatDate(task.dueDate, locale) });
                return (
                  <li key={task.id} className="flex items-center gap-3 px-5 py-3">
                    <Checkbox
                      checked={task.isDone}
                      disabled={!editable || busyId === task.id}
                      aria-label={t(task.isDone ? "markUndone" : "markDone", { title: task.title })}
                      onCheckedChange={(v) => {
                        // Mutaxassisga bog'liq ish sayt orqali bron bo'lganda o'zi bajariladi — qo'lda belgilashda so'raymiz
                        if (v === true && task.vendorCategories.length > 0) setConfirmTask(task);
                        else save.mutate({ id: task.id, body: { isDone: v === true } });
                      }}
                      className="size-6"
                    />
                    <button
                      type="button"
                      onClick={() => setSheet({ open: true, task })}
                      className="min-w-0 flex-1 py-1 text-left outline-none focus-visible:underline"
                    >
                      <span className={cn("block font-semibold", task.isDone && "text-muted-foreground line-through")}>
                        {task.title}
                      </span>
                      <span
                        className={cn(
                          "block text-sm",
                          task.isOverdue && !task.isDone ? "font-semibold text-destructive" : "text-muted-foreground",
                        )}
                      >
                        {task.category ? `${task.category} · ` : ""}
                        {due}
                      </span>
                      {task.progress && <TaskProgressLine task={task} weddingId={weddingId} />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      )}

      <Dialog open={!!confirmTask} onOpenChange={(o) => !o && setConfirmTask(null)}>
        <DialogContent className="rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-xl">{tp("manualTitle")}</DialogTitle>
            <DialogDescription className="text-base">{tp("manualText")}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            {confirmTask && (
              <Button asChild variant="secondary">
                <Link href={`/katalog?category=${confirmTask.vendorCategories[0]}`}>{tp("findInCatalog")}</Link>
              </Button>
            )}
            <Button
              onClick={() => {
                if (confirmTask) save.mutate({ id: confirmTask.id, body: { isDone: true } });
                setConfirmTask(null);
              }}
            >
              {tp("manualConfirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ResponsiveSheet
        open={sheet.open}
        onOpenChange={(open) => setSheet((p) => ({ ...p, open }))}
        title={t(sheet.task ? "taskEdit" : "taskNew")}
        description={t("taskText")}
      >
        {sheet.open && (
          <TaskForm
            key={sheet.task?.id ?? "new"}
            weddingId={weddingId}
            task={sheet.task}
            readOnly={!editable}
            close={() => setSheet((p) => ({ ...p, open: false }))}
          />
        )}
      </ResponsiveSheet>
    </>
  );
}

function TaskForm({
  weddingId,
  task,
  readOnly,
  close,
}: {
  weddingId: string;
  task: Task | null;
  readOnly: boolean;
  close: () => void;
}) {
  const t = useTranslations("plan");
  const tc = useTranslations("common");
  const errorText = useErrorText();
  const save = useSaveTask(weddingId);
  const remove = useDeleteTask(weddingId);
  const [title, setTitle] = useState(task?.title ?? "");
  const [category, setCategory] = useState(task?.category ?? "");
  const [dueDate, setDueDate] = useState(task?.dueDate ?? "");
  const [note, setNote] = useState(task?.note ?? "");
  const [titleError, setTitleError] = useState(false);
  const [confirm, setConfirm] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setTitleError(true);
      return;
    }
    save.mutate(
      {
        id: task?.id,
        body: {
          title: title.trim(),
          category: category.trim() || null,
          dueDate: dueDate || null,
          note: note.trim() || null,
        },
      },
      { onSuccess: close },
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <fieldset disabled={readOnly} className="contents">
        <FieldGroup className="gap-4">
          <Field data-invalid={titleError || undefined}>
            <FieldLabel htmlFor="task-title" className="text-base">
              {t("taskTitle")}
            </FieldLabel>
            <Input
              id="task-title"
              value={title}
              maxLength={200}
              placeholder={t("taskTitlePh")}
              aria-invalid={titleError}
              onChange={(e) => {
                setTitle(e.target.value);
                setTitleError(false);
              }}
              className="h-12"
            />
            {titleError && <p className="text-sm font-semibold text-destructive">{t("needTitle")}</p>}
          </Field>
          <Field>
            <FieldLabel htmlFor="task-category" className="text-base">
              {t("taskCategory")}
            </FieldLabel>
            <Input
              id="task-category"
              value={category}
              maxLength={100}
              placeholder={t("taskCategoryPh")}
              onChange={(e) => setCategory(e.target.value)}
              className="h-12"
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="task-due" className="text-base">
              {t("taskDue")}
            </FieldLabel>
            <Input id="task-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="h-12" />
          </Field>
          <Field>
            <FieldLabel htmlFor="task-note" className="text-base">
              {t("taskNote")}
            </FieldLabel>
            <Input id="task-note" value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} className="h-12" />
          </Field>
          {(save.isError || remove.isError) && (
            <p role="alert" className="font-semibold text-destructive">
              {errorText(save.error ?? remove.error)}
            </p>
          )}
          {!readOnly && (
            <Button type="submit" size="lg" className="w-full" disabled={save.isPending}>
              {tc(save.isPending ? "saving" : "save")}
            </Button>
          )}
          {!readOnly && task && (
            <div className="space-y-2 border-t pt-4">
              {confirm ? (
                <>
                  <p className="text-sm text-muted-foreground">{t("deleteWarn")}</p>
                  <Button
                    type="button"
                    variant="destructive"
                    size="lg"
                    className="w-full"
                    disabled={remove.isPending}
                    onClick={() => remove.mutate(task.id, { onSuccess: close })}
                  >
                    {t("confirmDelete")}
                  </Button>
                </>
              ) : (
                <Button type="button" variant="ghost" size="lg" className="w-full text-destructive" onClick={() => setConfirm(true)}>
                  <Trash2 aria-hidden />
                  {t("taskDelete")}
                </Button>
              )}
            </div>
          )}
        </FieldGroup>
      </fieldset>
    </form>
  );
}
