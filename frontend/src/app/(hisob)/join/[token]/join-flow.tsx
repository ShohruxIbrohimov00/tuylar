"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/api/hooks";
import { useAcceptInvite, useInvitePreview } from "@/lib/api/team";
import { formatDate } from "@/lib/format";
import { useErrorText } from "@/lib/use-error-text";
import type { Locale } from "@/i18n/config";

export function JoinFlow({ token }: { token: string }) {
  const t = useTranslations("join");
  const tr = useTranslations("roles");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const errorText = useErrorText();
  const session = useSession();
  const preview = useInvitePreview(token);
  const accept = useAcceptInvite(token);

  if (preview.isLoading || session === "unknown") {
    return (
      <p role="status" className="py-10 text-center text-muted-foreground">
        …
      </p>
    );
  }

  if (preview.isError || !preview.data) {
    return (
      <div className="space-y-5 text-center">
        <Logo />
        <p role="alert" className="text-lg">
          {t("invalid")}
        </p>
        {session === "authenticated" && (
          <Button asChild size="lg" className="w-full">
            <Link href="/toylar">{t("toList")}</Link>
          </Button>
        )}
      </div>
    );
  }

  const { weddingTitle, role, expiresAt } = preview.data;
  const next = encodeURIComponent(`/join/${token}`);

  return (
    <div className="space-y-5">
      <Logo />
      <h1 className="text-3xl font-semibold">{t("title")}</h1>
      <p className="text-lg">{t("invited", { title: weddingTitle })}</p>
      <p className="font-semibold">{t("asRole", { role: tr(role) })}</p>
      <p className="text-sm text-muted-foreground">{t("expiresAt", { date: formatDate(expiresAt.slice(0, 10), locale) })}</p>

      {session === "authenticated" ? (
        <>
          {accept.isError && (
            <p role="alert" className="font-semibold text-destructive">
              {errorText(accept.error)}
            </p>
          )}
          <Button
            size="lg"
            className="w-full"
            disabled={accept.isPending}
            onClick={() => accept.mutate(undefined, { onSuccess: (w) => router.replace(`/toylar/${w.id}`) })}
          >
            {t(accept.isPending ? "accepting" : "accept")}
          </Button>
        </>
      ) : (
        <>
          <p className="text-muted-foreground">{t("loginText")}</p>
          <Button asChild size="lg" className="w-full">
            <Link href={`/kirish?next=${next}`}>{t("login")}</Link>
          </Button>
        </>
      )}
    </div>
  );
}
