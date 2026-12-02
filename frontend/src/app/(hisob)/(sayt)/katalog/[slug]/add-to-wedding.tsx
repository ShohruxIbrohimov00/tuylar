"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { BriefcaseBusiness, Check } from "lucide-react";
import { ResponsiveSheet } from "@/components/app/responsive-sheet";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/errors";
import { useSession } from "@/lib/api/hooks";
import { useAddCatalogVendor } from "@/lib/api/wedding-vendors";
import { coupleName, useWeddings } from "@/lib/api/weddings";
import { readLastWedding } from "@/lib/last-wedding";
import { useErrorText } from "@/lib/use-error-text";

/** "Toʻyimga qoʻshish": bitta toʻy boʻlsa darhol, bir nechta boʻlsa tanlab. */
export function AddToWedding({ vendorId }: { vendorId: string }) {
  const t = useTranslations("addToWedding");
  const pathname = usePathname();
  const errorText = useErrorText();
  const session = useSession();
  const weddings = useWeddings();
  const add = useAddCatalogVendor();
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState<{ weddingId: string; already: boolean } | null>(null);

  if (session !== "authenticated") {
    return (
      <Button asChild variant="secondary" size="lg" className="w-full">
        <Link href={`/kirish?next=${encodeURIComponent(pathname)}`}>
          <BriefcaseBusiness aria-hidden />
          {t("login")}
        </Link>
      </Button>
    );
  }
  if (!weddings.data) return null;
  if (weddings.data.length === 0) {
    return (
      <div className="space-y-2 text-center">
        <p className="text-sm text-muted-foreground">{t("noWedding")}</p>
        <Button asChild variant="secondary" size="lg" className="w-full">
          <Link href="/toylar/yangi">{t("createWedding")}</Link>
        </Button>
      </div>
    );
  }

  function run(weddingId: string) {
    add.mutate(
      { weddingId, vendorId },
      {
        onSuccess: () => setDone({ weddingId, already: false }),
        onError: (e) => {
          if (e instanceof ApiError && e.code === "VENDOR_ALREADY_ADDED") setDone({ weddingId, already: true });
        },
      },
    );
  }

  if (done) {
    return (
      <div role="status" className="space-y-2 rounded-2xl bg-success-soft p-3 text-center">
        <p className="flex items-center justify-center gap-2 font-semibold text-success">
          <Check aria-hidden className="size-5" />
          {t(done.already ? "already" : "added")}
        </p>
        <Button asChild variant="secondary" size="sm">
          <Link href={`/toylar/${done.weddingId}/mutaxassislar`}>{t("view")}</Link>
        </Button>
      </div>
    );
  }

  const list = weddings.data;
  const last = readLastWedding();
  const preferred = list.find((w) => w.id === last) ?? list[0];
  const single = list.length === 1;

  return (
    <>
      <Button
        variant="secondary"
        size="lg"
        className="w-full"
        disabled={add.isPending}
        onClick={() => (single ? run(preferred.id) : setOpen(true))}
      >
        <BriefcaseBusiness aria-hidden />
        {t("button")}
      </Button>
      {add.isError && !(add.error instanceof ApiError && add.error.code === "VENDOR_ALREADY_ADDED") && (
        <p role="alert" className="text-sm font-semibold text-destructive">
          {errorText(add.error)}
        </p>
      )}
      <ResponsiveSheet open={open} onOpenChange={setOpen} title={t("chooseTitle")} description={t("chooseText")}>
        <ul className="space-y-2">
          {list.map((w) => (
            <li key={w.id}>
              <Button
                variant={w.id === preferred.id ? "default" : "secondary"}
                size="lg"
                className="w-full"
                disabled={add.isPending}
                onClick={() => {
                  setOpen(false);
                  run(w.id);
                }}
              >
                {coupleName(w)}
              </Button>
            </li>
          ))}
        </ul>
      </ResponsiveSheet>
    </>
  );
}
