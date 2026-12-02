"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Copy, Trash2, UserPlus } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { Panel } from "@/components/app/panel";
import { PhoneField } from "@/components/app/phone-field";
import { ResponsiveSheet } from "@/components/app/responsive-sheet";
import { ErrorScreen, LoadingScreen } from "@/components/app/status-screen";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Schemas } from "@/lib/api/client";
import { useMe } from "@/lib/api/hooks";
import { useChangeRole, useCreateInvite, useInvites, useRemoveMember, useRevokeInvite } from "@/lib/api/team";
import { canManage, useDashboard, useMembers } from "@/lib/api/weddings";
import { formatDate } from "@/lib/format";
import { useErrorText } from "@/lib/use-error-text";
import type { Locale } from "@/i18n/config";

type Role = Schemas["WeddingRole"];
type Member = Schemas["MemberOut"];
const INVITE_ROLES = ["partner", "organizer", "viewer"] as const;
const ROLE_HINT = { owner: "roleOwner", partner: "rolePartner", organizer: "roleOrganizer", viewer: "roleViewer" } as const;
const dateOnly = (iso: string) => iso.slice(0, 10);

export function TeamView({ weddingId }: { weddingId: string }) {
  const t = useTranslations("team");
  const tr = useTranslations("roles");
  const locale = useLocale() as Locale;
  const errorText = useErrorText();
  const me = useMe();
  const myRole = useDashboard(weddingId).data?.wedding.myRole;
  const manage = myRole ? canManage(myRole) : false;
  const members = useMembers(weddingId);
  const invites = useInvites(weddingId, manage);
  const changeRole = useChangeRole(weddingId);
  const remove = useRemoveMember(weddingId);
  const revoke = useRevokeInvite(weddingId);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  if (members.isError) return <ErrorScreen message={errorText(members.error)} onRetry={() => members.refetch()} />;
  if (!members.data) return <LoadingScreen />;

  const pending = (invites.data ?? []).filter((i) => !i.acceptedAt);
  const ownerCount = members.data.filter((m) => m.role === "owner").length;

  return (
    <>
      <PageHeader
        title={t("title")}
        hint={t("hint")}
        action={
          manage && (
            <InviteSheet
              weddingId={weddingId}
              trigger={
                <Button size="lg">
                  <UserPlus aria-hidden />
                  {t("inviteTitle")}
                </Button>
              }
            />
          )
        }
      />

      <Panel title={t("members")}>
        <ul className="divide-y">
          {members.data.map((m: Member) => {
            const mine = m.userId === me.data?.id;
            const name = m.name || t("unnamed");
            // Oxirgi egasini backend ham olib tashlatmaydi (409); tugmani koʻrsatmaymiz
            const lastOwner = m.role === "owner" && ownerCount <= 1;
            const canRemove = !lastOwner && (manage || mine);
            return (
              <li key={m.userId} className="space-y-2 px-5 py-4">
                <div className="flex items-center gap-3">
                  <Avatar className="size-12">
                    <AvatarFallback className="bg-primary-soft text-lg font-bold text-primary-ink">
                      {name.slice(0, 1)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">
                      {name}
                      {mine && <span className="font-normal text-muted-foreground"> ({t("you")})</span>}
                    </p>
                    <p className="truncate text-sm text-muted-foreground">
                      {m.phone} · {t("joined", { date: formatDate(dateOnly(m.joinedAt), locale) })}
                    </p>
                  </div>
                  {canRemove && (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={mine ? t("leave") : t("removeName", { name })}
                      onClick={() => setConfirmId(confirmId === m.userId ? null : m.userId)}
                    >
                      <Trash2 aria-hidden />
                    </Button>
                  )}
                </div>
                {manage && !lastOwner ? (
                  <Select
                    value={m.role}
                    onValueChange={(role) => changeRole.mutate({ userId: m.userId, role: role as Role })}
                    disabled={changeRole.isPending}
                  >
                    <SelectTrigger aria-label={t("changeRole", { name })} className="h-12! rounded-full bg-card px-4 text-base w-full sm:w-64">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(["owner", ...INVITE_ROLES] as const).map((r) => (
                        <SelectItem key={r} value={r}>
                          {tr(r)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <p className="text-sm font-semibold">{tr(m.role)}</p>
                )}
                <p className="text-sm text-muted-foreground">{t(ROLE_HINT[m.role])}</p>
                {confirmId === m.userId && (
                  <div className="space-y-2 rounded-2xl bg-secondary/60 p-3">
                    <p className="text-sm">{mine ? t("leaveWarn") : t("removeWarn", { name })}</p>
                    <Button
                      variant="destructive"
                      className="w-full"
                      disabled={remove.isPending}
                      onClick={() => remove.mutate(m.userId, { onSuccess: () => setConfirmId(null) })}
                    >
                      {mine ? t("confirmLeave") : t("confirmRemove")}
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {(changeRole.isError || remove.isError) && (
          <p role="alert" className="px-5 pb-4 font-semibold text-destructive">
            {errorText(changeRole.error ?? remove.error)}
          </p>
        )}
      </Panel>

      {manage && (
        <Panel title={t("pending")}>
          {pending.length === 0 ? (
            <p className="px-5 pb-5">{t("pendingEmpty")}</p>
          ) : (
            <ul className="divide-y">
              {pending.map((i) => (
                <li key={i.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{tr(i.role)}</p>
                    <p className="truncate text-sm text-muted-foreground">
                      {i.phone ?? t("anyPhone")} · {t("expires", { date: formatDate(dateOnly(i.expiresAt), locale) })}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={t("revokeName", { role: tr(i.role) })}
                    disabled={revoke.isPending}
                    onClick={() => revoke.mutate(i.id)}
                  >
                    {t("revoke")}
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {revoke.isError && (
            <p role="alert" className="px-5 pb-4 font-semibold text-destructive">
              {errorText(revoke.error)}
            </p>
          )}
        </Panel>
      )}
    </>
  );
}

function InviteSheet({ weddingId, trigger }: { weddingId: string; trigger: React.ReactNode }) {
  const t = useTranslations("team");
  return (
    <ResponsiveSheet trigger={trigger} title={t("inviteTitle")} description={t("inviteText")}>
      <InviteForm weddingId={weddingId} />
    </ResponsiveSheet>
  );
}

function InviteForm({ weddingId }: { weddingId: string }) {
  const t = useTranslations("team");
  const tr = useTranslations("roles");
  const errorText = useErrorText();
  const create = useCreateInvite(weddingId);
  const [role, setRole] = useState<(typeof INVITE_ROLES)[number]>("partner");
  const [phone, setPhone] = useState("");
  const [phoneError, setPhoneError] = useState(false);
  const [copied, setCopied] = useState(false);
  const url = create.data?.url;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (phone.length > 0 && phone.length !== 9) {
      setPhoneError(true);
      return;
    }
    create.mutate({ role, phone: phone ? `+998${phone}` : null });
  }

  async function copy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ruxsat berilmasa, havola maydonda koʻrinib turadi
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <FieldGroup className="gap-4">
        <Field>
          <FieldLabel htmlFor="inv-role" className="text-base">
            {t("inviteRole")}
          </FieldLabel>
          <Select value={role} onValueChange={(v) => setRole(v as (typeof INVITE_ROLES)[number])}>
            <SelectTrigger id="inv-role" className="h-12! rounded-full bg-card px-4 text-base w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {INVITE_ROLES.map((r) => (
                <SelectItem key={r} value={r}>
                  {tr(r)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-sm text-muted-foreground">{t(ROLE_HINT[role])}</p>
        </Field>
        <Field data-invalid={phoneError || undefined}>
          <FieldLabel htmlFor="inv-phone" className="text-base">
            {t("phone")}
          </FieldLabel>
          <PhoneField
            id="inv-phone"
            value={phone}
            onChange={(v) => {
              setPhone(v);
              setPhoneError(false);
            }}
          />
          <p className="text-sm text-muted-foreground">{t("phoneHint")}</p>
          {phoneError && <p className="text-sm font-semibold text-destructive">{t("phoneInvalid")}</p>}
        </Field>
        {create.isError && (
          <p role="alert" className="font-semibold text-destructive">
            {errorText(create.error)}
          </p>
        )}
        <Button type="submit" size="lg" className="w-full" disabled={create.isPending}>
          {t("create")}
        </Button>
        {url && (
          <div role="status" className="space-y-2 rounded-2xl bg-success-soft p-4">
            <p className="font-semibold text-success">{t("created")}</p>
            <input
              readOnly
              value={url}
              aria-label={t("created")}
              onFocus={(e) => e.currentTarget.select()}
              className="h-12 w-full rounded-full border bg-background px-4"
            />
            <Button type="button" variant="secondary" onClick={copy}>
              <Copy aria-hidden />
              {copied ? t("copied") : t("copy")}
            </Button>
          </div>
        )}
      </FieldGroup>
    </form>
  );
}
