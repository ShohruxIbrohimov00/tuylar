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
  Store,
  Mail,
  Settings,
  UserPlus,
  UsersRound,
  Wallet,
  type LucideIcon,
} from "lucide-react";

/** `href: null` — boʻlim hali yoʻq, "tez orada" boʻlib koʻrinadi. */
export type NavItem = { key: string; label: string; icon: LucideIcon; href: string | null };
export type NavGroups = { main: NavItem[]; more: NavItem[] };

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

/**
 * Menyu bandlari. `base` — toʻy sahifalari yoʻli, `ready` — tayyor boʻlimlar yoʻllari.
 * `account` — toʻyga bogʻliq boʻlmagan havolalar (mening toʻylarim, profil).
 */
export function useNavItems(base: string, ready: readonly string[], account = false): NavGroups {
  const t = useTranslations("nav");
  const build = (items: typeof MAIN | typeof MORE): NavItem[] =>
    items.map(({ key, path, icon }) => ({
      key,
      icon,
      label: t(key),
      href: ready.includes(path) ? (path ? `${base}/${path}` : base) : null,
    }));
  const more = build(MORE);
  if (account) {
    more.push(
      { key: "catalog", label: t("catalog"), icon: Store, href: "/katalog" },
      { key: "weddings", label: t("weddings"), icon: Layers, href: "/toylar" },
      { key: "profile", label: t("profile"), icon: CircleUserRound, href: "/profil" },
    );
  }
  return { main: build(MAIN), more };
}
