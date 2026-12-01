"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ChevronLeft } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { WeddingForm } from "@/components/wedding/wedding-form";
import { EMPTY_WEDDING, toBody } from "@/components/wedding/wedding-schema";
import { useCreateWedding } from "@/lib/api/weddings";
import { saveLastWedding } from "@/lib/last-wedding";

export function CreateWedding() {
  const t = useTranslations();
  const router = useRouter();
  const create = useCreateWedding();

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-6">
      <div className="flex items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm" className="-ml-3">
          <Link href="/toylar">
            <ChevronLeft aria-hidden />
            {t("weddings.title")}
          </Link>
        </Button>
        <Logo className="text-xl" />
      </div>
      <div className="space-y-1">
        <h1 className="text-3xl font-semibold">{t("form.createTitle")}</h1>
        <p className="text-muted-foreground">{t("form.createText")}</p>
      </div>
      <WeddingForm
        defaultValues={EMPTY_WEDDING}
        submitLabel={t("form.create")}
        pendingLabel={t("form.creating")}
        onSubmit={async (values) => {
          const wedding = await create.mutateAsync(toBody(values));
          saveLastWedding(wedding.id);
          router.replace(`/toylar/${wedding.id}`);
        }}
      />
    </main>
  );
}
