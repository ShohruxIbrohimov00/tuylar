"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Phone, Send, ShieldCheck } from "lucide-react";
import QRCode from "qrcode";
import { LanguageSwitcher } from "@/components/app/language-switcher";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { hasSavedLocale, isLocale, saveLocale } from "@/i18n/config";
import { api, unwrap, type Schemas } from "@/lib/api/client";
import { queryKeys, useMe, useSession, useUpdateMe } from "@/lib/api/hooks";
import {
  pollTelegramLogin,
  restoreSession,
  startTelegramLogin,
  type TelegramLoginRequest,
} from "@/lib/api/session";
import { isMiniApp, openTelegramLink, requestContact } from "@/lib/telegram";
import { useErrorText } from "@/lib/use-error-text";

export function LoginFlow({ next }: { next: string }) {
  const router = useRouter();
  const session = useSession();
  const me = useMe();
  const errorText = useErrorText();
  const t = useTranslations();

  // Kirilgan, raqami va ismi bor — bu sahifada qiladigan ish yoʻq
  const done = session === "authenticated" && Boolean(me.data?.name && me.data?.phone);
  useEffect(() => {
    if (done) router.replace(next);
  }, [done, next, router]);

  if (session === "authenticated") {
    if (me.data && !me.data.phone) return <PhoneStep />;
    if (me.data && !me.data.name) return <NameStep />;
    if (me.isError) return <Retry message={errorText(me.error)} onRetry={() => me.refetch()} />;
    return <Loading label={t("common.loading")} />;
  }
  if (session === "unknown") return <Loading label={t("common.loading")} />;
  if (session === "error") return <Retry message={t("errors.network")} onRetry={restoreSession} />;
  return <TelegramLogin />;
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

function Header() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Link href="/">
        <Logo />
      </Link>
      <LanguageSwitcher />
    </div>
  );
}

/** Kirishdan keyin: tanlangan til hisobdagidan ustun; ekranda tanlanmagan boʻlsa hisob tili qoʻllanadi */
function useApplyLocale() {
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  return useCallback(
    async (user: Schemas["UserOut"], isNewUser: boolean) => {
      if (!isNewUser && !hasSavedLocale() && isLocale(user.locale) && user.locale !== locale) {
        saveLocale(user.locale);
        router.refresh();
      } else if (user.locale !== locale) {
        const updated = await unwrap(api.PATCH("/api/v1/me", { body: { locale } })).catch(() => null);
        if (updated) queryClient.setQueryData(queryKeys.me, updated);
      }
    },
    [locale, queryClient, router],
  );
}

const POLL_MS = 2000;

/**
 * Brauzerdan kirish: sahifa ochilishi bilan bot havolasi tayyorlanadi (bitta bosishda Telegram ochiladi),
 * foydalanuvchi botda "Tasdiqlash"ni bosadi, sayt esa holatni soʻrab turadi.
 */
function TelegramLogin() {
  const t = useTranslations("auth");
  const errorText = useErrorText();
  const applyLocale = useApplyLocale();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<"idle" | "waiting" | "expired" | "rejected">("idle");
  // Sahifa ochilishi bilan bot havolasi tayyorlanadi — tugma bitta bosishda Telegram'ni ochadi
  const login = useQuery({
    queryKey: ["telegram-login", attempt],
    queryFn: async () => {
      const req = await startTelegramLogin();
      const qr = await QRCode.toDataURL(req.botUrl, { margin: 1, width: 220, color: { dark: "#0b2540" } });
      return { ...req, qr, expiresAt: Date.now() + req.expiresIn * 1000 };
    },
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const request: (TelegramLoginRequest & { expiresAt: number }) | null = login.data ?? null;
  const qr = login.data?.qr ?? null;
  const error = login.error;
  const retry = () => {
    setState("idle");
    setAttempt((n) => n + 1);
  };

  // Botda tasdiqlanganini kutish. Sahifa ochiq turgan paytda — tugma bosilmagan boʻlsa ham (QR orqali)
  useEffect(() => {
    if (!request || state === "expired" || state === "rejected") return;
    let stopped = false;
    const tick = async () => {
      if (stopped || document.visibilityState === "hidden") return;
      if (Date.now() > request.expiresAt) {
        setState("expired");
        return;
      }
      try {
        const result = await pollTelegramLogin<Schemas["LoginOut"]>(request);
        if (stopped) return;
        if (result.status === "confirmed" && result.login) {
          await applyLocale(result.login.user, result.login.isNewUser);
        } else if (result.status === "rejected") {
          setState("rejected");
        } else if (result.status === "expired") {
          setState("expired");
        }
      } catch {
        // Tarmoq uzilishi — keyingi urinishda davom etadi
      }
    };
    const id = window.setInterval(tick, state === "waiting" ? POLL_MS : POLL_MS * 2);
    document.addEventListener("visibilitychange", tick);
    return () => {
      stopped = true;
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [request, state, applyLocale]);

  const finished = state === "expired" || state === "rejected";

  return (
    <div className="space-y-6">
      <Header />
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold">{t("title")}</h1>
        <p className="text-muted-foreground">{t("text")}</p>
      </div>

      {error ? (
        <div className="space-y-3">
          <p role="alert" className="font-semibold text-destructive">
            {errorText(error)}
          </p>
          <Button size="lg" className="w-full" onClick={retry}>
            {t("retry")}
          </Button>
        </div>
      ) : finished ? (
        <div className="space-y-3">
          <p role="alert" className="font-semibold">
            {t(state === "rejected" ? "rejected" : "expired")}
          </p>
          <Button size="lg" className="w-full" onClick={retry}>
            {t("again")}
          </Button>
        </div>
      ) : (
        <>
          <Button asChild size="lg" className="w-full gap-2 bg-[#229ED9] hover:bg-[#1c8fc4]" disabled={!request}>
            <a
              href={request?.botUrl ?? "#"}
              target="_blank"
              rel="noopener noreferrer"
              aria-disabled={!request}
              onClick={(e) => {
                if (!request) {
                  e.preventDefault();
                  return;
                }
                setState("waiting");
                if (isMiniApp()) {
                  e.preventDefault();
                  openTelegramLink(request.botUrl);
                }
              }}
            >
              {request ? <Send aria-hidden /> : <Loader2 aria-hidden className="animate-spin" />}
              {t("withTelegram")}
            </a>
          </Button>

          {state === "waiting" && (
            <div role="status" className="flex items-start gap-3 rounded-3xl bg-primary-soft p-4">
              <Loader2 aria-hidden className="mt-0.5 size-5 shrink-0 animate-spin text-primary-ink" />
              <p>{t("waiting")}</p>
            </div>
          )}

          <ol className="space-y-2 text-muted-foreground">
            <li>1. {t("step1")}</li>
            <li>2. {t("step2")}</li>
            <li>3. {t("step3")}</li>
          </ol>

          {qr && (
            <div className="hidden items-center gap-4 rounded-3xl bg-card p-4 shadow-soft md:flex">
              {/* eslint-disable-next-line @next/next/no-img-element -- data URL */}
              <img src={qr} alt="" width={120} height={120} className="rounded-xl" />
              <p className="text-sm text-muted-foreground">{t("qr")}</p>
            </div>
          )}

          <p className="flex items-start gap-2 text-sm text-muted-foreground">
            <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0" />
            {t("noSms")}
          </p>
        </>
      )}
    </div>
  );
}

/** Raqam Telegram orqali ulashiladi (Telegram tasdiqlaydi): Mini App'da oyna, brauzerda bot. */
function PhoneStep() {
  const t = useTranslations("auth");
  const me = useMe();
  const [asked, setAsked] = useState(false);
  const config = useQuery({
    queryKey: ["telegram-config"],
    queryFn: () => unwrap(api.GET("/api/v1/auth/telegram/config")),
    staleTime: Infinity,
  });
  const inApp = isMiniApp();
  const botLink = config.data?.botUrl ? `${config.data.botUrl}?start=phone` : null;

  // Raqam botga keladi va backend saqlaydi — profilni soʻrab turamiz
  const { refetch } = me;
  useEffect(() => {
    const id = window.setInterval(() => void refetch(), asked ? 2000 : 4000);
    return () => window.clearInterval(id);
  }, [asked, refetch]);

  return (
    <div className="space-y-6">
      <Header />
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold">{t("phoneTitle")}</h1>
        <p className="text-muted-foreground">{t("phoneText")}</p>
      </div>
      {inApp ? (
        <Button
          size="lg"
          className="w-full gap-2"
          onClick={async () => {
            setAsked(true);
            await requestContact();
            void refetch();
          }}
        >
          <Phone aria-hidden />
          {t("sharePhone")}
        </Button>
      ) : (
        <Button asChild size="lg" className="w-full gap-2 bg-[#229ED9] hover:bg-[#1c8fc4]" disabled={!botLink}>
          <a href={botLink ?? "#"} target="_blank" rel="noopener noreferrer" onClick={() => setAsked(true)}>
            <Send aria-hidden />
            {t("sharePhoneBot")}
          </a>
        </Button>
      )}
      {asked && (
        <div role="status" className="flex items-start gap-3 rounded-3xl bg-primary-soft p-4">
          <Loader2 aria-hidden className="mt-0.5 size-5 shrink-0 animate-spin text-primary-ink" />
          <p>{t(inApp ? "phoneWaitingApp" : "phoneWaiting")}</p>
        </div>
      )}
      <p className="text-sm text-muted-foreground">{t("phoneWhy")}</p>
    </div>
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
