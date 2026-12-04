"use client";

import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { AppShell } from "@/components/layout/app-shell";
import { useSiteNav } from "@/components/layout/nav-items";
import { useDealsUnread } from "@/lib/api/deals";
import { useMe, useSession } from "@/lib/api/hooks";
import { useUnreadCount } from "@/lib/api/team";

/** Katalog, kelishuvlar, to'ylarim, biznes, admin, profil — to'y ichidan tashqaridagi hamma sahifalar qobig'i. */
export function SiteShell({ children }: { children: React.ReactNode }) {
  const t = useTranslations();
  const pathname = usePathname();
  const session = useSession();
  const me = useMe();
  const authed = session === "authenticated";
  const deals = useDealsUnread();
  const unread = useUnreadCount();
  const dealsUnread = (deals.data?.client ?? 0) + (deals.data?.vendor ?? 0);
  const nav = useSiteNav({ authed, role: me.data?.role, dealsUnread });
  // Katalog va admin jadvallari kengroq joy talab qiladi
  const wide = pathname.startsWith("/katalog") || pathname.startsWith("/admin") || pathname.startsWith("/solishtirish");

  return (
    <AppShell
      nav={nav}
      title="Tuylar.uz"
      subtitle={t("site.tagline")}
      user={authed ? (me.data?.name || me.data?.phone || "") : null}
      role={me.data ? t(`platformRoles.${me.data.role}`) : undefined}
      notifications={authed ? { href: "/xabarlarim", unread: unread.data?.count ?? 0 } : undefined}
      wide={wide}
    >
      {children}
    </AppShell>
  );
}
