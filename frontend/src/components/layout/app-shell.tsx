"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Bell } from "lucide-react";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { MobileNav } from "@/components/layout/mobile-nav";
import type { NavGroups } from "@/components/layout/nav-items";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

/**
 * Telefon: yuqori panelsiz, pastda suzib turuvchi menyu.
 * Planshet va kompyuter (768px dan): chapda yigʻiladigan menyu va yuqori panel.
 * `immersive` yoʻllarda telefonda menyu ham yashiriladi (toʻliq ekranli sahifa).
 */
export function AppShell({
  nav,
  title,
  subtitle,
  user,
  role,
  accountHref,
  notifications,
  immersive = [],
  children,
}: {
  nav: NavGroups;
  title: string;
  subtitle: string;
  user: string;
  role: string;
  /** Yuqori paneldagi avatar bosilganda ochiladigan sahifa */
  accountHref?: string;
  /** Qoʻngʻiroqcha: sahifa manzili va oʻqilmaganlar soni */
  notifications?: { href: string; unread: number };
  immersive?: string[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const t = useTranslations("shell");
  const fullScreen = immersive.includes(pathname);
  const section = [...nav.main, ...nav.more].find((item) => item.href === pathname)?.label;

  const avatar = (
    <Avatar className="size-12">
      <AvatarFallback className="bg-primary-soft font-bold text-primary-ink">{user.slice(0, 1)}</AvatarFallback>
    </Avatar>
  );

  return (
    <TooltipProvider>
      <SidebarProvider style={{ "--sidebar-width": "16.5rem", "--sidebar-width-icon": "4.5rem" } as React.CSSProperties}>
        <AppSidebar nav={nav} user={user} role={role} />
        {/* SidebarInset oʻzi <main> */}
        <SidebarInset className="min-w-0">
          <header className="sticky top-0 z-20 hidden h-18 items-center gap-3 border-b bg-card/90 px-5 backdrop-blur md:flex">
            <SidebarTrigger aria-label={t("toggleMenu")} />
            <Separator orientation="vertical" className="h-6!" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-lg font-bold">{section ?? title}</p>
              <p className="truncate text-sm text-muted-foreground">
                {title}, {subtitle}
              </p>
            </div>
            {notifications ? (
              <Button asChild variant="outline" size="icon" className="relative">
                <Link
                  href={notifications.href}
                  aria-label={
                    notifications.unread > 0
                      ? t("bellUnread", { count: notifications.unread })
                      : t("bell")
                  }
                >
                  <Bell aria-hidden />
                  {notifications.unread > 0 && (
                    <span
                      aria-hidden
                      className="absolute -top-1 -right-1 flex min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-xs font-bold text-white"
                    >
                      {notifications.unread > 99 ? "99+" : notifications.unread}
                    </span>
                  )}
                </Link>
              </Button>
            ) : (
              <Button variant="outline" size="icon" aria-label={t("notificationsSoon")} disabled>
                <Bell aria-hidden />
              </Button>
            )}
            {accountHref ? (
              <Link href={accountHref} aria-label={user} className="rounded-full">
                {avatar}
              </Link>
            ) : (
              avatar
            )}
          </header>
          <div
            className={cn(
              "mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 pt-4 md:p-6 lg:p-8",
              fullScreen ? "pb-6" : "pb-28",
            )}
          >
            {children}
          </div>
        </SidebarInset>
        {!fullScreen && <MobileNav nav={nav} />}
      </SidebarProvider>
    </TooltipProvider>
  );
}
