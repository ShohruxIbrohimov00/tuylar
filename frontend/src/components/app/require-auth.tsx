"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { ErrorScreen, LoadingScreen } from "@/components/app/status-screen";
import { useMe, useSession } from "@/lib/api/hooks";
import { restoreSession } from "@/lib/api/session";
import { useErrorText } from "@/lib/use-error-text";

/**
 * Shaxsiy sahifalar uchun. Haqiqiy himoya backendda (token va aʼzolik tekshiruvi);
 * bu komponent faqat foydalanuvchini kirish sahifasiga yoʻnaltiradi.
 */
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const session = useSession();
  const me = useMe();
  const errorText = useErrorText();
  const t = useTranslations("errors");

  // Kirilmagan, raqam ulashilmagan yoki ismi yozilmagan: kirish sahifasi, keyin shu yerga qaytadi
  const mustLogin = session === "anonymous" || Boolean(me.data && (!me.data.name || !me.data.phone));
  useEffect(() => {
    if (mustLogin) router.replace(`/kirish?next=${encodeURIComponent(pathname)}`);
  }, [mustLogin, pathname, router]);

  if (session === "error") return <ErrorScreen message={t("network")} onRetry={restoreSession} />;
  if (me.isError) return <ErrorScreen message={errorText(me.error)} onRetry={() => me.refetch()} />;
  if (session !== "authenticated" || !me.data?.name || !me.data.phone) return <LoadingScreen />;
  return children;
}
