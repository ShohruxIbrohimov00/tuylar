"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { CalendarClock, MapPin, Plus, Trash2 } from "lucide-react";
import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { Panel } from "@/components/app/panel";
import { ResponsiveSheet } from "@/components/app/responsive-sheet";
import { ErrorScreen, LoadingScreen } from "@/components/app/status-screen";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { Schemas } from "@/lib/api/client";
import { useDeleteTimelineEvent, useSaveTimelineEvent, useTimeline } from "@/lib/api/plan";
import { canEdit, useDashboard } from "@/lib/api/weddings";
import { formatTime } from "@/lib/format";
import { useErrorText } from "@/lib/use-error-text";

type Event = Schemas["TimelineOut"];

export function TimelineView({ weddingId }: { weddingId: string }) {
  const t = useTranslations("plan");
  const errorText = useErrorText();
  const role = useDashboard(weddingId).data?.wedding.myRole;
  const editable = role ? canEdit(role) : false;
  const timeline = useTimeline(weddingId);
  const [sheet, setSheet] = useState<{ open: boolean; event: Event | null }>({ open: false, event: null });

  if (timeline.isError) return <ErrorScreen message={errorText(timeline.error)} onRetry={() => timeline.refetch()} />;
  if (!timeline.data) return <LoadingScreen />;

  const openNew = () => setSheet({ open: true, event: null });
  const addButton = (
    <Button size="lg" onClick={openNew}>
      <Plus aria-hidden />
      {t("eventAdd")}
    </Button>
  );

  return (
    <>
      <PageHeader title={t("timelineTitle")} hint={t("timelineHint")} action={editable && addButton} />
      <Panel>
        {timeline.data.length === 0 ? (
          <EmptyState
            icon={CalendarClock}
            title={t("timelineEmptyTitle")}
            text={t("timelineEmptyText")}
            action={editable && addButton}
          />
        ) : (
          <ol className="divide-y">
            {timeline.data.map((e) => (
              <li key={e.id}>
                <button
                  type="button"
                  onClick={() => setSheet({ open: true, event: e })}
                  className="flex w-full items-start gap-4 px-5 py-4 text-left outline-none focus-visible:bg-secondary"
                >
                  <span className="w-16 shrink-0 text-lg font-bold text-primary-ink tabular-nums">
                    {formatTime(e.startsAt)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{e.title}</span>
                    {(e.endsAt || e.location) && (
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground">
                        {e.endsAt && <span>→ {formatTime(e.endsAt)}</span>}
                        {e.location && (
                          <span className="flex items-center gap-1">
                            <MapPin aria-hidden className="size-4" />
                            {e.location}
                          </span>
                        )}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        )}
      </Panel>

      <ResponsiveSheet
        open={sheet.open}
        onOpenChange={(open) => setSheet((p) => ({ ...p, open }))}
        title={t(sheet.event ? "eventEdit" : "eventNew")}
        description={t("eventText")}
      >
        {sheet.open && (
          <EventForm
            key={sheet.event?.id ?? "new"}
            weddingId={weddingId}
            event={sheet.event}
            readOnly={!editable}
            close={() => setSheet((p) => ({ ...p, open: false }))}
          />
        )}
      </ResponsiveSheet>
    </>
  );
}

function EventForm({
  weddingId,
  event,
  readOnly,
  close,
}: {
  weddingId: string;
  event: Event | null;
  readOnly: boolean;
  close: () => void;
}) {
  const t = useTranslations("plan");
  const tc = useTranslations("common");
  const errorText = useErrorText();
  const save = useSaveTimelineEvent(weddingId);
  const remove = useDeleteTimelineEvent(weddingId);
  const [title, setTitle] = useState(event?.title ?? "");
  const [startsAt, setStartsAt] = useState(event ? formatTime(event.startsAt) : "");
  const [endsAt, setEndsAt] = useState(event?.endsAt ? formatTime(event.endsAt) : "");
  const [location, setLocation] = useState(event?.location ?? "");
  const [note, setNote] = useState(event?.note ?? "");
  const [errors, setErrors] = useState<{ title?: boolean; time?: boolean }>({});
  const [confirm, setConfirm] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const next = { title: !title.trim(), time: !startsAt };
    if (next.title || next.time) {
      setErrors(next);
      return;
    }
    save.mutate(
      {
        id: event?.id,
        body: {
          title: title.trim(),
          startsAt,
          endsAt: endsAt || null,
          location: location.trim() || null,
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
          <Field data-invalid={errors.title || undefined}>
            <FieldLabel htmlFor="ev-title" className="text-base">
              {t("eventTitle")}
            </FieldLabel>
            <Input
              id="ev-title"
              value={title}
              maxLength={200}
              placeholder={t("eventTitlePh")}
              aria-invalid={errors.title}
              onChange={(e) => {
                setTitle(e.target.value);
                setErrors((p) => ({ ...p, title: false }));
              }}
              className="h-12"
            />
            {errors.title && <p className="text-sm font-semibold text-destructive">{t("needTitle")}</p>}
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field data-invalid={errors.time || undefined}>
              <FieldLabel htmlFor="ev-start" className="text-base">
                {t("eventStart")}
              </FieldLabel>
              <Input
                id="ev-start"
                type="time"
                value={startsAt}
                aria-invalid={errors.time}
                onChange={(e) => {
                  setStartsAt(e.target.value);
                  setErrors((p) => ({ ...p, time: false }));
                }}
                className="h-12"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="ev-end" className="text-base">
                {t("eventEnd")}
              </FieldLabel>
              <Input id="ev-end" type="time" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} className="h-12" />
            </Field>
          </div>
          {errors.time && <p className="-mt-2 text-sm font-semibold text-destructive">{t("needTime")}</p>}
          <Field>
            <FieldLabel htmlFor="ev-place" className="text-base">
              {t("eventPlace")}
            </FieldLabel>
            <Input id="ev-place" value={location} maxLength={200} onChange={(e) => setLocation(e.target.value)} className="h-12" />
          </Field>
          <Field>
            <FieldLabel htmlFor="ev-note" className="text-base">
              {t("eventNote")}
            </FieldLabel>
            <Input id="ev-note" value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} className="h-12" />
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
          {!readOnly && event && (
            <div className="space-y-2 border-t pt-4">
              {confirm ? (
                <Button
                  type="button"
                  variant="destructive"
                  size="lg"
                  className="w-full"
                  disabled={remove.isPending}
                  onClick={() => remove.mutate(event.id, { onSuccess: close })}
                >
                  {t("confirmDelete")}
                </Button>
              ) : (
                <Button type="button" variant="ghost" size="lg" className="w-full text-destructive" onClick={() => setConfirm(true)}>
                  <Trash2 aria-hidden />
                  {t("eventDelete")}
                </Button>
              )}
            </div>
          )}
        </FieldGroup>
      </fieldset>
    </form>
  );
}
