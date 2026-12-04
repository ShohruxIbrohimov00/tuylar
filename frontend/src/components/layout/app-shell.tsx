"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Bell, LogIn } from "lucide-react";
import { LanguageSwitcher } from "@/components/app/language-switcher";
import { Logo } from "@/components/brand/logo";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { MobileNav } from "@/components/layout/mobile-nav";
import { activeHref, type NavGroups } from "@/components/layout/nav-items";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

/**
 * Yagona qobiq (hamma sahifa uchun):
 * - telefon (<768px): yuqorida ixcham panel (logo, til, profil), pastda suzib turuvchi ko'k menyu;
 * - planshet va kompyuter (768px dan): chapda yig'iladigan menyu va yuqori panel.
 * `immersive` yo'llarda telefonda menyu yashiriladi (to'liq ekranli sahifa).
 */
export function AppShell({
  nav,
  title,
  subtitle,
  user,
  role,
  accountHref = "/profil",
  notifications,
  immersive = [],
  wide = false,
  children,
}: {
  nav: NavGroups;
  title: string;
  subtitle?: string;
  /** Kirmagan foydalanuvchida `null` — "Kirish" tugmasi ko'rinadi */
  user: string | null;
  role?: string;
  accountHref?: string;
  /** Qo'ng'iroqcha: sahifa manzili va o'qilmaganlar soni */
  notifications?: { href: string; unread: number };
  immersive?: string[];
  /** Keng sahifalar (katalog, admin jadvallari) uchun kattaroq maksimal kenglik */
  wide?: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const t = useTranslations("shell");
  const fullScreen = immersive.includes(pathname);
  const current = activeHref([...nav.main, ...nav.more], pathname);
  const section = [...nav.main, ...nav.more].find((item) => item.href === current)?.label;
  const loginHref = `/kirish?next=${encodeURIComponent(pathname)}`;

  const avatar = (size: string) =>
    user ? (
      <Link href={accountHref} aria-label={user} className="shrink-0 rounded-full outline-none focus-visible:ring-4 focus-visible:ring-ring/40">
        <Avatar className={size}>
          <AvatarFallback className="bg-primary-soft font-bold text-primary-ink">{user.slice(0, 1).toUpperCase()}</AvatarFallback>
        </Avatar>
      </Link>
    ) : (
      <Button asChild size="sm">
        <Link href={loginHref}>
          <LogIn aria-hidden />
          {t("login")}
        </Link>
      </Button>
    );

  const bell = notifications ? (
    <Button asChild variant="outline" size="icon" className="relative shrink-0">
      <Link
        href={notifications.href}
        aria-label={notifications.unread > 0 ? t("bellUnread", { count: notifications.unread }) : t("bell")}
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
  ) : null;

  return (
    <TooltipProvider>
      <SidebarProvider style={{ "--sidebar-width": "16.5rem", "--sidebar-width-icon": "4.5rem" } as React.CSSProperties}>
        <AppSidebar nav={nav} user={user} role={role ?? ""} current={current} loginHref={loginHref} />
        {/* SidebarInset o'zi <main> */}
        <SidebarInset className="min-w-0">
          {/* Telefon: ixcham yuqori panel */}
          {!fullScreen && (
            <header className="sticky top-0 z-20 flex h-15 items-center gap-2 border-b bg-card/90 px-4 backdrop-blur md:hidden">
              <Link href="/katalog" aria-label="Tuylar.uz" className="min-w-0 rounded-full">
                <Logo className="text-xl" />
              </Link>
              <div className="ml-auto flex items-center gap-2">
                <LanguageSwitcher compact />
                {bell}
                {avatar("size-10")}
              </div>
            </header>
          )}
          {/* Planshet va kompyuter */}
          <header className="sticky top-0 z-20 hidden h-18 items-center gap-3 border-b bg-card/90 px-5 backdrop-blur md:flex">
            <SidebarTrigger aria-label={t("toggleMenu")} />
            <Separator orientation="vertical" className="h-6!" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-lg font-bold">{section ?? title}</p>
              <p className="truncate text-sm text-muted-foreground">{section ? (subtitle ? `${title}, ${subtitle}` : title) : subtitle}</p>
            </div>
            <LanguageSwitcher compact className="hidden lg:flex" />
            {bell}
            {avatar("size-12")}
          </header>
          <div
            className={cn(
              "mx-auto flex w-full flex-1 flex-col gap-5 px-4 pt-4 md:p-6 lg:p-8",
              wide ? "max-w-7xl" : "max-w-6xl",
              fullScreen ? "pb-6" : "pb-28 md:pb-10",
            )}
          >
            {children}
          </div>
        </SidebarInset>
        {!fullScreen && <MobileNav nav={nav} current={current} />}
      </SidebarProvider>
    </TooltipProvider>
  );
}
