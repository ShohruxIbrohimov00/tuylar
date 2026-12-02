"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { CircleUserRound } from "lucide-react";
import { LanguageSwitcher } from "@/components/app/language-switcher";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { useMe, useSession } from "@/lib/api/hooks";
import { cn } from "@/lib/utils";

/** Katalog, biznes va admin sahifalari uchun yuqori panel (toʻy ichidagi menyudan alohida). */
export function SiteHeader() {
  const t = useTranslations("site");
  const pathname = usePathname();
  const session = useSession();
  const me = useMe();
  const role = me.data?.role;
  const authed = session === "authenticated";

  const links = [
    { href: "/katalog", label: t("catalog"), show: true },
    { href: "/sevimlilar", label: t("favorites"), show: authed },
    { href: "/sorovlarim", label: t("inquiries"), show: authed },
    { href: "/toylar", label: t("weddings"), show: authed },
    { href: "/biznes", label: t("business"), show: authed },
    { href: "/admin", label: t("admin"), show: role === "admin" || role === "moderator" },
  ].filter((l) => l.show);

  return (
    <header className="sticky top-0 z-30 border-b bg-card/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-3">
        <Link href="/katalog" aria-label="Tuylar.uz" className="rounded-full outline-none focus-visible:ring-4 focus-visible:ring-ring/40">
          <Logo />
        </Link>
        <div className="ml-auto flex items-center gap-2">
          <LanguageSwitcher className="hidden sm:flex" />
          {authed ? (
            <Button asChild variant="outline" size="icon">
              <Link href="/profil" aria-label={t("profile")}>
                <CircleUserRound aria-hidden />
              </Link>
            </Button>
          ) : (
            session !== "unknown" && (
              <Button asChild>
                <Link href={`/kirish?next=${encodeURIComponent(pathname)}`}>{t("login")}</Link>
              </Button>
            )
          )}
        </div>
      </div>
      <nav aria-label={t("nav")} className="mx-auto flex w-full max-w-6xl gap-2 overflow-x-auto px-4 pb-3">
        {links.map((l) => {
          const active = pathname === l.href || pathname.startsWith(l.href + "/");
          return (
            <Button key={l.href} asChild size="sm" variant={active ? "default" : "secondary"} className={cn("shrink-0")}>
              <Link href={l.href} aria-current={active ? "page" : undefined}>
                {l.label}
              </Link>
            </Button>
          );
        })}
        {/* Telefonda til almashtirgich shu qatorda (yuqori qatorga sigʻmaydi) */}
        <LanguageSwitcher className="ml-auto shrink-0 sm:hidden" />
      </nav>
    </header>
  );
}
