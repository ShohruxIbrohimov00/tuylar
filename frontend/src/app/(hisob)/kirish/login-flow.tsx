"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft } from "lucide-react";
import { LanguageSwitcher } from "@/components/app/language-switcher";
import { PhoneField } from "@/components/app/phone-field";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { hasSavedLocale, isLocale, saveLocale } from "@/i18n/config";
import { api, unwrap, type Schemas } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { queryKeys, useMe, useSession, useUpdateMe } from "@/lib/api/hooks";
import { restoreSession, signIn } from "@/lib/api/session";
import { formatDuration, formatPhoneLocal } from "@/lib/format";
import { useCountdown } from "@/lib/use-countdown";
import { useErrorText } from "@/lib/use-error-text";

export function LoginFlow({ next }: { next: string }) {
  const router = useRouter();
  const session = useSession();
  const me = useMe();
  const errorText = useErrorText();
  const t = useTranslations();

  // Kirilgan va ismi bor — bu sahifada qiladigan ish yoʻq
  const done = session === "authenticated" && Boolean(me.data?.name);
  useEffect(() => {
    if (done) router.replace(next);
  }, [done, next, router]);

  if (session === "authenticated") {
    if (me.data && !me.data.name) return <NameStep />;
    if (me.isError) {
      return (
        <Retry message={errorText(me.error)} onRetry={() => me.refetch()} />
      );
    }
    return <Loading label={t("common.loading")} />;
  }
  if (session === "unknown") return <Loading label={t("common.loading")} />;
  if (session === "error") return <Retry message={t("errors.network")} onRetry={restoreSession} />;
  return <PhoneAndCode />;
}

function Loading({ label }: { label: string }) {
  return (
    <div role="status" className="flex flex-col items-center gap-4 py-10">
      <Logo />
      <p className="text-muted-foreground">{label}...</p>
    </div>
  );
}

function Retry({ message, onRetry }: { message: string; onRetry: () => void }) {
  const t = useTranslations("common");
  return (
    <div className="space-y-5">
      <Logo />
      <p role="alert" className="text-lg">
        {message}
      </p>
      <Button size="lg" className="w-full" onClick={onRetry}>
        {t("retry")}
      </Button>
    </div>
  );
}

function PhoneAndCode() {
  const t = useTranslations("auth");
  const errorText = useErrorText();
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [recentlySent, setRecentlySent] = useState(false);
  const [resendLeft, startResend] = useCountdown();
  const fullPhone = `+998${phone}`;

  const send = useMutation({
    mutationFn: () => unwrap(api.POST("/api/v1/auth/otp/send", { body: { phone: fullPhone } })),
    onSuccess: (result) => {
      setStep("code");
      setCode("");
      setRecentlySent(false);
      startResend(result.resendIn);
      verify.reset();
    },
    onError: (error) => {
      // Kod bir daqiqa ichida yuborilgan (masalan, sahifa qayta ochilgan): kod kiritishga oʻtamiz
      if (error instanceof ApiError && error.status === 429 && error.retryAfter && error.retryAfter <= 60) {
        setStep("code");
        setRecentlySent(true);
        startResend(error.retryAfter);
        send.reset();
      }
    },
  });

  const verify = useMutation({
    mutationFn: (value: string) => signIn<Schemas["LoginOut"]>(fullPhone, value),
    onSuccess: async ({ user, isNewUser }) => {
      // Til: ekranda tanlangani ustun; tanlanmagan boʻlsa hisobdagi til qoʻllanadi
      if (!isNewUser && !hasSavedLocale() && isLocale(user.locale) && user.locale !== locale) {
        saveLocale(user.locale);
        router.refresh();
      } else if (user.locale !== locale) {
        const updated = await unwrap(api.PATCH("/api/v1/me", { body: { locale } })).catch(() => null);
        if (updated) queryClient.setQueryData(queryKeys.me, updated);
      }
    },
    onError: () => setCode(""),
  });

  const attemptsLeft = verify.error instanceof ApiError ? verify.error.attemptsLeft : undefined;

  if (step === "phone") {
    return (
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (phone.length === 9 && !send.isPending) send.mutate();
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/">
            <Logo />
          </Link>
          <LanguageSwitcher />
        </div>
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold">{t("phoneTitle")}</h1>
          <p className="text-muted-foreground">{t("phoneText")}</p>
        </div>
        <Field data-invalid={send.isError || undefined}>
          <FieldLabel htmlFor="phone" className="text-base">
            {t("phoneLabel")}
          </FieldLabel>
          <PhoneField id="phone" value={phone} onChange={setPhone} />
          {send.isError && <FieldError className="text-base">{errorText(send.error)}</FieldError>}
        </Field>
        <Button type="submit" size="lg" className="w-full" disabled={phone.length < 9 || send.isPending}>
          {send.isPending ? t("sending") : t("getCode")}
        </Button>
      </form>
    );
  }

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (code.length === 6 && !verify.isPending) verify.mutate(code);
      }}
    >
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="-ml-3"
        onClick={() => {
          setStep("phone");
          send.reset();
          verify.reset();
        }}
      >
        <ChevronLeft aria-hidden />
        {t("changePhone")}
      </Button>
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold">{t("codeTitle")}</h1>
        <p className="text-muted-foreground">
          {t(recentlySent ? "codeRecent" : "codeText", { phone: `+998 ${formatPhoneLocal(phone)}` })}
        </p>
      </div>
      <InputOTP
        autoFocus
        maxLength={6}
        value={code}
        onChange={(value) => {
          setCode(value);
          if (value && verify.isError) verify.reset();
        }}
        // 6-raqam yozilishi bilan oʻzi tekshiriladi
        onComplete={(value: string) => !verify.isPending && verify.mutate(value)}
        // Tekshiruv paytida oʻchirilmaydi: aks holda kursor yoʻqoladi. Ikki marta yuborishdan yuqoridagi shartlar saqlaydi
        inputMode="numeric"
        autoComplete="one-time-code"
        aria-label={t("codeLabel")}
        aria-invalid={verify.isError}
        containerClassName="w-full"
      >
        <InputOTPGroup className="w-full gap-2">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <InputOTPSlot key={i} index={i} className="h-14 flex-1 rounded-2xl! border bg-card text-2xl font-bold" />
          ))}
        </InputOTPGroup>
      </InputOTP>

      <div role="alert" className="space-y-1 text-destructive empty:hidden">
        {verify.isError && <p className="font-semibold">{errorText(verify.error)}</p>}
        {attemptsLeft !== undefined && attemptsLeft > 0 && <p>{t("attemptsLeft", { count: attemptsLeft })}</p>}
        {send.isError && <p className="font-semibold">{errorText(send.error)}</p>}
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={code.length < 6 || verify.isPending}>
        {verify.isPending ? t("checking") : t("signIn")}
      </Button>
      <Button
        type="button"
        variant="link"
        className="w-full text-primary-ink"
        disabled={resendLeft > 0 || send.isPending}
        onClick={() => send.mutate()}
      >
        {resendLeft > 0 ? t("resendIn", { time: formatDuration(resendLeft) }) : t("resend")}
      </Button>
    </form>
  );
}

function NameStep() {
  const t = useTranslations("auth");
  const errorText = useErrorText();
  const update = useUpdateMe();
  const [name, setName] = useState("");

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim() && !update.isPending) update.mutate({ name: name.trim() });
      }}
    >
      <Logo />
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold">{t("nameTitle")}</h1>
        <p className="text-muted-foreground">{t("nameText")}</p>
      </div>
      <Field data-invalid={update.isError || undefined}>
        <FieldLabel htmlFor="name" className="text-base">
          {t("nameLabel")}
        </FieldLabel>
        <Input
          id="name"
          autoFocus
          autoComplete="given-name"
          maxLength={100}
          placeholder={t("namePlaceholder")}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="h-14 text-lg"
        />
        {update.isError && <FieldError className="text-base">{errorText(update.error)}</FieldError>}
      </Field>
      <Button type="submit" size="lg" className="w-full" disabled={!name.trim() || update.isPending}>
        {t("continue")}
      </Button>
    </form>
  );
}
