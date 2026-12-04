"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, CircleCheck, CircleDashed } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import type { Schemas } from "@/lib/api/client";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

type Task = Schemas["TaskOut"];
type Stage = "none" | "considering" | "inquiry" | "offer" | "booked";
const ACTIONS = ["date", "budget", "guests", "vendor", "invitation", "send_invites", "rsvp", "timeline", "confirm_vendors"] as const;
type Action = (typeof ACTIONS)[number];
const isAction = (a: string | null | undefined): a is Action => !!a && (ACTIONS as readonly string[]).includes(a);

/** Mutaxassisga bogʻliq ish bosqichi: tanlanmagan → tanlanmoqda → soʻrov → taklif → band qilindi */
function VendorStage({ task }: { task: Task }) {
  const tp = useTranslations("plan.vstage");
  const p = task.progress;
  if (!p) return null;
  const stage = p.stage as Stage;
  const tone = {
    none: "bg-secondary text-muted-foreground",
    considering: "bg-primary-soft text-primary-ink",
    inquiry: "bg-primary-soft text-primary-ink",
    offer: "bg-warning-soft text-foreground",
    booked: "bg-success-soft text-foreground",
  }[stage];
  return (
    <span className={cn("mt-1.5 inline-flex rounded-full px-2.5 py-0.5 text-sm font-semibold", tone)}>
      {tp(`stage.${stage}`)}
      {p.vendorName && stage !== "none" ? `: ${p.vendorName}` : ""}
    </span>
  );
}

/** Ishni bajarish uchun keyingi sahifa: mutaxassis ishlarida bosqichga qarab */
function nextStep(task: Task, weddingId: string): { href: string; stage?: Exclude<Stage, "booked"> } | null {
  if (!task.auto || task.isDone || !task.actionPath) return null;
  if (task.action === "vendor") {
    const stage = (task.progress?.stage ?? "none") as Stage;
    if (stage === "booked") return null;

    if (stage === "considering") return { href: `/toylar/${weddingId}/mutaxassislar`, stage };
    if (stage === "inquiry" || stage === "offer") return { href: "/sorovlarim", stage };
    return { href: task.actionPath, stage };
  }
  return { href: task.actionPath };
}

export function TaskRow({
  task,
  weddingId,
  editable,
  busy,
  onToggle,
  onOpen,
  compact,
}: {
  task: Task;
  weddingId: string;
  editable: boolean;
  busy?: boolean;
  /** Faqat oʻzi qoʻshgan (qoʻlda belgilanadigan) ishlar uchun */
  onToggle: (done: boolean) => void;
  onOpen?: () => void;
  compact?: boolean;
}) {
  const t = useTranslations("plan");
  const ta = useTranslations("plan.auto");
  const tv = useTranslations("plan.vstage");
  const locale = useLocale();
  const action = isAction(task.action) ? task.action : null;
  const due = !task.dueDate
    ? t("noDue")
    : t(task.isOverdue ? "overdue" : "due", { date: formatDate(task.dueDate, locale) });
  const step = nextStep(task, weddingId);
  const goal = task.goal && !task.isDone ? task.goal : null;

  const Title = onOpen ? "button" : "div";
  return (
    <li className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        {task.auto ? (
          task.isDone ? (
            <CircleCheck aria-label={ta("done")} className="mt-0.5 size-6 shrink-0 text-success" />
          ) : (
            <CircleDashed aria-label={ta("autoBadge")} className="mt-0.5 size-6 shrink-0 text-primary" />
          )
        ) : (
          <Checkbox
            checked={task.isDone}
            disabled={!editable || busy}
            aria-label={t(task.isDone ? "markUndone" : "markDone", { title: task.title })}
            onCheckedChange={(v) => onToggle(v === true)}
            className="mt-0.5 size-6"
          />
        )}
        <Title
          {...(onOpen ? { type: "button" as const, onClick: onOpen } : {})}
          className="min-w-0 flex-1 text-left outline-none focus-visible:underline"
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
            {!compact && task.category ? `${task.category} · ` : ""}
            {due}
          </span>
          {!task.isDone && action && action !== "vendor" && !compact && (
            <span className="mt-1 block text-sm text-foreground/80">{ta(`hint.${action}`)}</span>
          )}
          {action === "vendor" && <VendorStage task={task} />}
          {goal && action && action !== "vendor" && action !== "date" && action !== "budget" && action !== "invitation" && (
            <span className="mt-2 flex items-center gap-2">
              <span className="h-2 w-full max-w-48 overflow-hidden rounded-full bg-secondary">
                <span
                  className="block h-full rounded-full bg-primary"
                  style={{ width: `${Math.min(100, Math.round((goal.current / Math.max(goal.target, 1)) * 100))}%` }}
                />
              </span>
              <span className="shrink-0 text-sm font-semibold text-primary-ink">
                {ta(`goal.${action}`, { current: goal.current, target: goal.target })}
              </span>
            </span>
          )}
          {task.auto && task.isDone && !compact && (
            <span className="mt-1 block text-sm text-success">{ta("doneAuto")}</span>
          )}
        </Title>
      </div>
      {step && editable && (
        <Button asChild size="sm" variant={task.isOverdue ? "default" : "secondary"} className="ml-9 self-start sm:ml-0 sm:self-center">
          <Link href={step.href}>
            {step.stage ? tv(`next.${step.stage}`) : ta("do")}
            <ArrowRight aria-hidden />
          </Link>
        </Button>
      )}
    </li>
  );
}
