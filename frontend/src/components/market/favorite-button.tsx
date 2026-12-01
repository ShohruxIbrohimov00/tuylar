"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/api/hooks";
import { useFavoriteIds, useToggleFavorite } from "@/lib/api/market";
import { cn } from "@/lib/utils";

/** Yurakcha: kirmagan foydalanuvchi kirish sahifasiga yoʻnaltiriladi. */
export function FavoriteButton({ vendorId, name, className }: { vendorId: string; name: string; className?: string }) {
  const t = useTranslations("catalog");
  const pathname = usePathname();
  const session = useSession();
  const ids = useFavoriteIds();
  const toggle = useToggleFavorite();
  const on = ids.data?.includes(vendorId) ?? false;
  const base = cn("size-10 rounded-full bg-card/90 shadow-soft", className);

  if (session !== "authenticated") {
    return (
      <Button asChild variant="secondary" size="icon" className={base}>
        <Link href={`/kirish?next=${encodeURIComponent(pathname)}`} aria-label={t("favLogin", { name })}>
          <Heart aria-hidden />
        </Link>
      </Button>
    );
  }
  return (
    <Button
      type="button"
      variant="secondary"
      size="icon"
      aria-pressed={on}
      aria-label={t(on ? "favRemove" : "favAdd", { name })}
      disabled={toggle.isPending}
      onClick={() => toggle.mutate({ id: vendorId, on: !on })}
      className={base}
    >
      <Heart aria-hidden className={cn(on && "fill-destructive text-destructive")} />
    </Button>
  );
}
