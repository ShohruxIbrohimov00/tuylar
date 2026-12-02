"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { ResponsiveSheet } from "@/components/app/responsive-sheet";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { Schemas } from "@/lib/api/client";
import { useDeleteGroup, useSaveGroup } from "@/lib/api/guests";
import { useErrorText } from "@/lib/use-error-text";

type Group = Schemas["GroupOut"];

export function GroupSheet({
  weddingId,
  groups,
  editable,
  trigger,
}: {
  weddingId: string;
  groups: Group[];
  editable: boolean;
  trigger: React.ReactNode;
}) {
  const t = useTranslations("guests");
  return (
    <ResponsiveSheet trigger={trigger} title={t("groupsTitle")} description={t("groupsText")}>
      <GroupManager weddingId={weddingId} groups={groups} editable={editable} />
    </ResponsiveSheet>
  );
}

function GroupManager({ weddingId, groups, editable }: { weddingId: string; groups: Group[]; editable: boolean }) {
  const t = useTranslations("guests");
  const errorText = useErrorText();
  const save = useSaveGroup(weddingId);
  const remove = useDeleteGroup(weddingId);
  const [editing, setEditing] = useState<Group | null>(null);
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  function reset() {
    setEditing(null);
    setName("");
    setNameError(false);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setNameError(true);
      return;
    }
    save.mutate({ id: editing?.id, body: { name: name.trim() } }, { onSuccess: reset });
  }

  return (
    <div className="space-y-5">
      {groups.length === 0 ? (
        <p>{t("groupEmpty")}</p>
      ) : (
        <ul className="divide-y rounded-2xl bg-secondary/60">
          {groups.map((g) => (
            <li key={g.id} className="px-4 py-2">
              <div className="flex items-center gap-1">
                <p className="min-w-0 flex-1 truncate font-semibold">
                  {g.name} <span className="font-normal text-muted-foreground">· {t("groupCount", { count: g.guestCount })}</span>
                </p>
                {editable && (
                  <>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`${t("groupEdit")}: ${g.name}`}
                      onClick={() => {
                        setEditing(g);
                        setName(g.name);
                        setConfirmId(null);
                      }}
                    >
                      <Pencil aria-hidden />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`${t("groupDelete")}: ${g.name}`}
                      onClick={() => setConfirmId(confirmId === g.id ? null : g.id)}
                    >
                      <Trash2 aria-hidden />
                    </Button>
                  </>
                )}
              </div>
              {confirmId === g.id && (
                <div className="space-y-2 pb-2">
                  <p className="text-sm text-muted-foreground">{t("groupDeleteWarn")}</p>
                  <Button
                    variant="destructive"
                    className="w-full"
                    disabled={remove.isPending}
                    onClick={() => remove.mutate(g.id, { onSuccess: () => setConfirmId(null) })}
                  >
                    {t("confirmDelete")}
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {remove.isError && (
        <p role="alert" className="font-semibold text-destructive">
          {errorText(remove.error)}
        </p>
      )}
      {editable && (
        <form onSubmit={submit} noValidate>
          <FieldGroup className="gap-4">
            <Field data-invalid={nameError || undefined}>
              <FieldLabel htmlFor="group-name" className="text-base">
                {t("groupName")}
              </FieldLabel>
              <Input
                id="group-name"
                value={name}
                maxLength={100}
                placeholder={t("groupNamePh")}
                aria-invalid={nameError}
                onChange={(e) => {
                  setName(e.target.value);
                  setNameError(false);
                }}
                className="h-12"
              />
              {nameError && <p className="text-sm font-semibold text-destructive">{t("needGroupName")}</p>}
            </Field>
            {save.isError && (
              <p role="alert" className="font-semibold text-destructive">
                {errorText(save.error)}
              </p>
            )}
            <Button type="submit" size="lg" className="w-full" disabled={save.isPending}>
              {t(editing ? "groupSave" : "groupAdd")}
            </Button>
            {editing && (
              <Button type="button" variant="ghost" size="lg" className="w-full" onClick={reset}>
                {t("groupCancel")}
              </Button>
            )}
          </FieldGroup>
        </form>
      )}
    </div>
  );
}
