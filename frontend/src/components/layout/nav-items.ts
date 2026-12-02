"use client";

import { useTranslations } from "next-intl";
import {
  Bell,
  BriefcaseBusiness,
  CalendarClock,
  CircleCheckBig,
  CircleUserRound,
  Heart,
  House,
  Layers,
  LogIn,
  Mail,
  MessagesSquare,
  Scale,
  Settings,
  ShieldCheck,
  Star,
  Store,
  UserPlus,
  UsersRound,
  Wallet,
  type LucideIcon,
} from "lucide-react";

/** `href: null` — bo'lim hali yo'q, "tez orada" bo'lib ko'rinadi. `badge` — o'qilmaganlar soni. */
export type NavItem = { key: string; label: string; icon: LucideIcon; href: string | null; badge?: number };
export type NavGroups = { main: NavItem[]; more: NavItem[] };

/** Joriy sahifaga eng uzun mos keladigan menyu manzili (ichki sahifalarda ham bo'lim faol ko'rinadi). */
const ALIASES: Record<string, string> = { "/kelishuv": "/sorovlarim" };

export function activeHref(items: NavItem[], pathname: string): string | null {
  for (const [prefix, target] of Object.entries(ALIASES)) {
    if (pathname.startsWith(prefix + "/") && items.some((i) => i.href === target)) return target;
  }
  let best: string | null = null;
  for (const { href } of items) {
    if (!href) continue;
    const path = href.split("?")[0];
    if ((pathname === path || pathname.startsWith(path + "/")) && (!best || path.length > best.length)) best = path;
  }
  return best;
}

const MAIN = [
  { key: "home", path: "", icon: House },
  { key: "expenses", path: "xarajatlar", icon: Wallet },
  { key: "guests", path: "mehmonlar", icon: UsersRound },
  { key: "wedding", path: "toy", icon: Heart },
] as const;

const MORE = [
  { key: "vendors", path: "mutaxassislar", icon: BriefcaseBusiness },
  { key: "tasks", path: "ishlar", icon: CircleCheckBig },
  { key: "invitation", path: "taklifnoma", icon: Mail },
  { key: "timeline", path: "reja", icon: CalendarClock },
  { key: "members", path: "yordamchilar", icon: UserPlus },
  { key: "notifications", path: "xabarlar", icon: Bell },
  { key: "settings", path: "sozlamalar", icon: Settings },
] as const;

/** Umumiy (to'yga bog'liq bo'lmagan) bo'limlar: katalog, kelishuvlar, to'ylarim, biznes... */
export function useAccountItems(opts: { authed: boolean; role?: string; dealsUnread?: number }): NavItem[] {
  const t = useTranslations("nav");
  const { authed, role, dealsUnread } = opts;
  const items: (NavItem & { show: boolean })[] = [
    { key: "catalog", label: t("catalog"), icon: Store, href: "/katalog", show: true },
    { key: "deals", label: t("deals"), icon: MessagesSquare, href: "/sorovlarim", show: authed, badge: dealsUnread },
    { key: "weddings", label: t("weddings"), icon: Layers, href: "/toylar", show: authed },
    { key: "favorites", label: t("favorites"), icon: Star, href: "/sevimlilar", show: authed },
    { key: "compare", label: t("compare"), icon: Scale, href: "/solishtirish", show: true },
    { key: "business", label: t("business"), icon: BriefcaseBusiness, href: "/biznes", show: authed },
    { key: "admin", label: t("admin"), icon: ShieldCheck, href: "/admin", show: role === "admin" || role === "moderator" },
    { key: "profile", label: t("profile"), icon: CircleUserRound, href: "/profil", show: authed },
    { key: "login", label: t("login"), icon: LogIn, href: "/kirish", show: !authed },
  ];
  return items.filter((i) => i.show).map((i) => ({ key: i.key, label: i.label, icon: i.icon, href: i.href, badge: i.badge }));
}

/** Sayt (katalog, biznes, admin, to'ylarim) menyusi: telefonda pastdagi 4 ta asosiy bo'lim + "Yana". */
export function useSiteNav(opts: { authed: boolean; role?: string; dealsUnread?: number }): NavGroups {
  const items = useAccountItems(opts);
  const mainKeys = opts.authed ? ["catalog", "deals", "weddings", "business"] : ["catalog", "compare", "login"];
  return {
    main: mainKeys.map((k) => items.find((i) => i.key === k)).filter((i): i is NavItem => !!i),
    more: items.filter((i) => !mainKeys.includes(i.key)),
  };
}

/**
 * To'y ichidagi menyu. `base` — to'y sahifalari yo'li, `ready` — tayyor bo'limlar yo'llari.
 * `account` — umumiy bo'limlar (katalog, kelishuvlar, to'ylarim...) ham "Yana" qismiga qo'shiladi.
 */
export function useNavItems(
  base: string,
  ready: readonly string[],
  account?: { authed: boolean; role?: string; dealsUnread?: number },
): NavGroups {
  const t = useTranslations("nav");
  const accountItems = useAccountItems(account ?? { authed: true });
  const build = (items: typeof MAIN | typeof MORE): NavItem[] =>
    items.map(({ key, path, icon }) => ({
      key,
      icon,
      label: t(key),
      href: ready.includes(path) ? (path ? `${base}/${path}` : base) : null,
    }));
  const more = build(MORE);
  if (account) more.push(...accountItems.filter((i) => i.key !== "login"));
  return { main: build(MAIN), more };
}
