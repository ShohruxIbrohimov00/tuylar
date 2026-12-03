"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useQuery } from "@tanstack/react-query";
import { LogOut, Send } from "lucide-react";
import { LanguageSwitcher } from "@/components/app/language-switcher";
import { Panel } from "@/components/app/panel";
import { Logo } from "@/components/brand/logo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api, unwrap, type Schemas } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { useMe, useRegions, useUpdateMe } from "@/lib/api/hooks";
import { signOut } from "@/lib/api/session";
import { formatPhoneLocal } from "@/lib/format";
import { useErrorText } from "@/lib/use-error-text";

/** Kirilganligi va maʼlumot yuklanganini `RequireAuth` (kabinet layout) kafolatlaydi. */
export function ProfileView() {
  const me = useMe();
  const t = useTranslations("nav");

  return (
    <div className="flex w-full max-w-2xl flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <Link href="/kabinet">
          <Logo />
        </Link>
        <Button asChild variant="outline" size="sm">
          <Link href="/toylar">{t("weddings")}</Link>
        </Button>
      </div>
      {me.data && <ProfileForm user={me.data} />}
    </div>
  );
}

function ProfileForm({ user }: { user: Schemas["UserOut"] }) {
  const t = useTranslations("profile");
  const common = useTranslations("common");
  const errorText = useErrorText();
  const locale = useLocale();
  const router = useRouter();
  const regions = useRegions();
  const update = useUpdateMe();
  const saveLanguage = useUpdateMe();
  const logout = useMutation({ mutationFn: signOut, onSuccess: () => router.replace("/") });

  const [name, setName] = useState(user.name ?? "");
  const [email, setEmail] = useState(user.email ?? "");
  const [regionId, setRegionId] = useState(user.regionId ? String(user.regionId) : "");
  const [submitted, setSubmitted] = useState(false);

  const invalid = update.error instanceof ApiError ? update.error.fieldNames : [];
  const nameError = submitted && !name.trim();
  const emailError = invalid.includes("email");

  function edit(set: (value: string) => void) {
    return (value: string) => {
      set(value);
      if (!update.isIdle) update.reset();
    };
  }

  return (
    <>
      <div className="flex items-center gap-4">
        <Avatar className="size-16">
          {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt="" />}
          <AvatarFallback className="bg-primary-soft text-2xl font-bold text-primary-ink">
            {(user.name ?? "?").slice(0, 1)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <h1 className="text-3xl font-semibold">{t("title")}</h1>
          <p className="truncate text-muted-foreground">{user.name}</p>
        </div>
      </div>

      <Panel>
        <form
          noValidate
          className="p-5"
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitted(true);
            if (!name.trim() || update.isPending) return;
            update.mutate({
              name: name.trim(),
              email: email.trim() || null,
              regionId: regionId ? Number(regionId) : null,
            });
          }}
        >
          <FieldGroup className="gap-4">
            <Field data-invalid={nameError || undefined}>
              <FieldLabel htmlFor="name" className="text-base">
                {t("name")}
              </FieldLabel>
              <Input
                id="name"
                autoComplete="given-name"
                maxLength={100}
                value={name}
                aria-invalid={nameError}
                onChange={(e) => edit(setName)(e.target.value)}
              />
              {nameError && <FieldError className="text-base">{t("nameRequired")}</FieldError>}
            </Field>
            <Field>
              <FieldLabel htmlFor="phone" className="text-base">
                {t("phone")}
              </FieldLabel>
              <Input id="phone" readOnly value={formatUserPhone(user.phone)} className="bg-secondary" />
              <FieldDescription>{t("phoneHint")}</FieldDescription>
            </Field>
            <Field data-invalid={emailError || undefined}>
              <FieldLabel htmlFor="email" className="text-base">
                {t("email")}
              </FieldLabel>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                aria-invalid={emailError}
                onChange={(e) => edit(setEmail)(e.target.value)}
              />
              {emailError && <FieldError className="text-base">{t("emailInvalid")}</FieldError>}
            </Field>
            <Field>
              <FieldLabel htmlFor="region" className="text-base">
                {t("region")}
              </FieldLabel>
              <Select value={regionId} onValueChange={edit(setRegionId)} disabled={!regions.data}>
                <SelectTrigger id="region" className="h-12! w-full rounded-full bg-card px-4 text-base">
                  <SelectValue placeholder={t("regionPlaceholder")} />
                </SelectTrigger>
                <SelectContent position="popper">
                  {regions.data?.map((region) => (
                    <SelectItem key={region.id} value={String(region.id)} className="min-h-11 text-base">
                      {region.name[locale]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {regions.isError && <FieldError className="text-base">{errorText(regions.error)}</FieldError>}
            </Field>

            {update.isError && !emailError && <FieldError className="text-base">{errorText(update.error)}</FieldError>}
            <Button type="submit" size="lg" className="w-full" disabled={update.isPending}>
              {update.isPending ? common("saving") : common("save")}
            </Button>
            <p role="status" className="text-center font-semibold text-success empty:hidden">
              {update.isSuccess ? common("saved") : ""}
            </p>
          </FieldGroup>
        </form>
      </Panel>

      <TelegramPanel user={user} />

      <Panel className="space-y-3 p-5">
        <p className="font-semibold">
          <LanguageLabel />
        </p>
        <LanguageSwitcher onChange={(next) => saveLanguage.mutate({ locale: next })} />
        {saveLanguage.isError && <FieldError className="text-base">{errorText(saveLanguage.error)}</FieldError>}
      </Panel>

      <Button variant="outline" size="lg" className="text-destructive" disabled={logout.isPending} onClick={() => logout.mutate()}>
        <LogOut aria-hidden />
        {logout.isPending ? t("signingOut") : t("signOut")}
      </Button>
      {logout.isError && (
        <p role="alert" className="text-center text-destructive">
          {errorText(logout.error)}
        </p>
      )}
    </>
  );
}

function LanguageLabel() {
  const t = useTranslations("language");
  return t("label");
}

function formatUserPhone(phone: string | null): string {
  if (!phone) return "—";
  return phone.startsWith("+998") ? `+998 ${formatPhoneLocal(phone.slice(4))}` : phone;
}

/** Telegram: xabarnomalarni yoqish/oʻchirish va botni ochish */
function TelegramPanel({ user }: { user: Schemas["UserOut"] }) {
  const t = useTranslations("profile");
  const errorText = useErrorText();
  const update = useUpdateMe();
  const config = useQuery({
    queryKey: ["telegram-config"],
    queryFn: () => unwrap(api.GET("/api/v1/auth/telegram/config")),
    staleTime: Infinity,
  });
  return (
    <Panel className="space-y-4 p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="font-semibold">
          {t("telegram")}
          {user.telegramUsername && <span className="ml-2 font-normal text-muted-foreground">@{user.telegramUsername}</span>}
        </p>
        {config.data?.botUrl && (
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <a href={config.data.botUrl} target="_blank" rel="noopener noreferrer">
              <Send aria-hidden />
              {t("openBot")}
            </a>
          </Button>
        )}
      </div>
      <label className="flex cursor-pointer items-start gap-3">
        <Checkbox
          className="mt-1 size-5"
          checked={user.telegramNotify ?? true}
          disabled={update.isPending}
          onCheckedChange={(v) => update.mutate({ telegramNotify: v === true })}
        />
        <span>
          <span className="block font-medium">{t("telegramNotify")}</span>
          <span className="block text-sm text-muted-foreground">{t("telegramNotifyHint")}</span>
        </span>
      </label>
      {update.isError && <FieldError className="text-base">{errorText(update.error)}</FieldError>}
    </Panel>
  );
}
