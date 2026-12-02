"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { LogIn } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import type { NavGroups, NavItem } from "@/components/layout/nav-items";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

// Yigʻilgan holatda ham tugma 48px boʻlib qoladi
const BUTTON =
  "h-12 gap-3 rounded-full px-4 text-base font-semibold group-data-[collapsible=icon]:size-12! group-data-[collapsible=icon]:p-3.5! [&_svg]:size-5 data-active:bg-primary data-active:text-white data-active:shadow-nav data-active:hover:bg-primary data-active:hover:text-white";

function Menu({ items, current }: { items: NavItem[]; current: string | null }) {
  const t = useTranslations("shell");
  return (
    <SidebarMenu className="gap-1.5">
      {items.map(({ key, label, icon: Icon, href, badge }) => {
        if (href === null) {
          return (
            <SidebarMenuItem key={key}>
              <SidebarMenuButton aria-disabled tooltip={`${label}: ${t("soon")}`} className={BUTTON}>
                <Icon aria-hidden />
                <span>{label}</span>
              </SidebarMenuButton>
              <SidebarMenuBadge className="top-3.5! right-3 text-xs font-medium text-muted-foreground">
                {t("soon")}
              </SidebarMenuBadge>
            </SidebarMenuItem>
          );
        }
        const active = current === href;
        return (
          <SidebarMenuItem key={key}>
            <SidebarMenuButton asChild isActive={active} tooltip={label} className={BUTTON}>
              <Link href={href} aria-current={active ? "page" : undefined}>
                <Icon aria-hidden />
                <span>{label}</span>
              </Link>
            </SidebarMenuButton>
            {!!badge && (
              <SidebarMenuBadge className="top-3! right-3 min-w-6 rounded-full bg-destructive px-1.5 text-xs font-bold text-white">
                {badge > 99 ? "99+" : badge}
              </SidebarMenuBadge>
            )}
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}

/** Planshet va kompyuterdagi chap menyu */
export function AppSidebar({
  nav,
  user,
  role,
  current,
  loginHref,
}: {
  nav: NavGroups;
  user: string | null;
  role: string;
  current: string | null;
  loginHref: string;
}) {
  const t = useTranslations("shell");
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="p-3 group-data-[collapsible=icon]:px-3">
        <div className="flex items-center gap-2.5">
          <LogoMark className="size-12" />
          <span className="text-2xl font-bold group-data-[collapsible=icon]:hidden">
            Tuylar<span className="text-primary">.uz</span>
          </span>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup className="px-3">
          <SidebarGroupContent>
            <Menu items={nav.main} current={current} />
          </SidebarGroupContent>
        </SidebarGroup>
        {nav.more.length > 0 && (
          <SidebarGroup className="px-3">
            <SidebarGroupLabel className="px-4 text-sm">{t("moreSections")}</SidebarGroupLabel>
            <SidebarGroupContent>
              <Menu items={nav.more} current={current} />
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>
      <SidebarFooter className="p-3">
        {user ? (
          <div className="flex items-center gap-3 rounded-full bg-primary-soft p-1 group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:p-0">
            <Avatar className="size-11 group-data-[collapsible=icon]:size-12">
              <AvatarFallback className="bg-white font-bold text-primary-ink">{user.slice(0, 1).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 group-data-[collapsible=icon]:hidden">
              <p className="truncate font-bold">{user}</p>
              {role && <p className="truncate text-sm text-muted-foreground">{role}</p>}
            </div>
          </div>
        ) : (
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip={t("login")} className={`${BUTTON} bg-primary text-white hover:bg-primary/90 hover:text-white`}>
                <Link href={loginHref}>
                  <LogIn aria-hidden />
                  <span>{t("login")}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
