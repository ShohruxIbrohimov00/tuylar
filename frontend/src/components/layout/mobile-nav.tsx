"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { LayoutGrid } from "lucide-react";
import type { NavGroups } from "@/components/layout/nav-items";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { cn } from "@/lib/utils";

const CIRCLE = "flex size-12 shrink-0 items-center justify-center rounded-full bg-white/18 text-white";

/** Telefondagi suzib turuvchi menyu: tanlangan boʻlim oq kapsulada nomi bilan, qolganlari dumaloq ikonka. */
export function MobileNav({ nav, current }: { nav: NavGroups; current: string | null }) {
  const t = useTranslations("shell");
  const [open, setOpen] = useState(false);

  return (
    <nav
      aria-label={t("mainMenu")}
      className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-40 mx-auto flex h-16 max-w-md items-center justify-between rounded-full bg-primary px-2 shadow-nav md:hidden"
    >
      {nav.main.map(({ key, label, icon: Icon, href, badge }) => {
        if (href === null) {
          return (
            <span key={key} role="img" aria-label={`${label}: ${t("soon")}`} className={cn(CIRCLE, "opacity-50")}>
              <Icon aria-hidden className="size-5.5" />
            </span>
          );
        }
        const active = current === href;
        return (
          <Link
            key={key}
            href={href}
            aria-label={label}
            aria-current={active ? "page" : undefined}
            className={cn(
              active
                ? "flex h-12 min-w-0 items-center gap-2 rounded-full bg-white pr-4 pl-3.5 text-[0.95rem] font-bold whitespace-nowrap text-foreground"
                : CIRCLE,
            )}
          >
            <span className="relative">
              <Icon aria-hidden className="size-5.5 shrink-0" />
              {!!badge && !active && <span aria-hidden className="absolute -top-1.5 -right-1.5 size-3 rounded-full border-2 border-primary bg-destructive" />}
            </span>
            {active && <span className="truncate">{label}</span>}
          </Link>
        );
      })}
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerTrigger aria-label={t("more")} className={CIRCLE}>
          <LayoutGrid aria-hidden className="size-5.5" />
        </DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle className="text-xl font-bold">{t("moreSections")}</DrawerTitle>
            <DrawerDescription>{t("moreHint")}</DrawerDescription>
          </DrawerHeader>
          <ul className="grid grid-cols-3 gap-3 px-4 pt-2 pb-8">
            {nav.more.map(({ key, label, icon: Icon, href, badge }) => {
              const content = (
                <>
                  <span
                    className={cn(
                      "flex size-14 items-center justify-center rounded-full",
                      href ? "bg-primary-soft text-primary-ink" : "bg-secondary text-muted-foreground opacity-60",
                    )}
                  >
                    <Icon aria-hidden className="size-6" />
                  </span>
                  <span className={cn("text-sm font-semibold", !href && "text-muted-foreground")}>
                    {label}
                    {!!badge && <span className="ml-1 rounded-full bg-destructive px-1.5 text-xs text-white">{badge}</span>}
                  </span>
                  {!href && <span className="-mt-1.5 text-xs text-muted-foreground">{t("soon")}</span>}
                </>
              );
              return (
                <li key={key}>
                  {href ? (
                    <Link href={href} onClick={() => setOpen(false)} className="flex flex-col items-center gap-2 text-center">
                      {content}
                    </Link>
                  ) : (
                    <span aria-disabled className="flex flex-col items-center gap-2 text-center">
                      {content}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </DrawerContent>
      </Drawer>
    </nav>
  );
}
