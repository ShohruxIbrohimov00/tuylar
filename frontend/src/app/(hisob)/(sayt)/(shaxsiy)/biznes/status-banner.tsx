"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { CircleAlert, CircleCheckBig, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Schemas } from "@/lib/api/client";
import { useSubmitVendor } from "@/lib/api/business";
import { useCategories } from "@/lib/api/market";
import { pick } from "@/lib/attributes";
import { useErrorText } from "@/lib/use-error-text";
import { cn } from "@/lib/utils";

const TONE = {
  draft: "bg-secondary",
  pending: "bg-warning-soft",
  active: "bg-success-soft",
  rejected: "bg-destructive-soft",
  suspended: "bg-destructive-soft",
} as const;

export function StatusBanner({ vendor }: { vendor: Schemas["VendorOwnerOut"] }) {
  const t = useTranslations("biz");
  const locale = useLocale();
  const category = useCategories().data?.find((c) => c.slug === vendor.category.slug);
  const errorText = useErrorText();
  const submit = useSubmitVendor();
  const canSubmit = vendor.status === "draft" || vendor.status === "rejected";
  const Icon = vendor.status === "active" ? CircleCheckBig : vendor.status === "pending" ? Clock : CircleAlert;

  return (
    <section aria-label={t(`status.${vendor.status}`)} className={cn("space-y-3 rounded-3xl p-5", TONE[vendor.status])}>
      <div className="flex items-start gap-3">
        <Icon aria-hidden className="mt-0.5 size-6 shrink-0" />
        <div className="space-y-1">
          <p className="text-lg font-semibold">{t(`status.${vendor.status}`)}</p>
          <p>{t(`statusText.${vendor.status}`)}</p>
          {vendor.rejectReason && <p className="font-semibold">{t("reason", { text: vendor.rejectReason })}</p>}
        </div>
      </div>
      {canSubmit && vendor.missing.length > 0 && (
        <div>
          <p className="font-semibold">{t("missingTitle")}</p>
          <ul className="list-disc pl-6">
            {vendor.missing.map((m) => (
              <li key={m}>
                {m.startsWith("attr:")
                  ? pick(category?.attributes.find((a) => a.key === m.slice(5) && a.scope === "vendor")?.label, locale) || m.slice(5)
                  : t(`missing.${m as "description"}`)}
              </li>
            ))}
          </ul>
        </div>
      )}
      {submit.isError && (
        <p role="alert" className="font-semibold text-destructive">
          {errorText(submit.error)}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {canSubmit && (
          <Button size="lg" disabled={submit.isPending || vendor.missing.length > 0} onClick={() => submit.mutate(undefined)}>
            {t(submit.isPending ? "submitting" : "submit")}
          </Button>
        )}
        {vendor.status === "active" && (
          <Button asChild variant="secondary">
            <Link href={`/katalog/${vendor.slug}`}>{t("viewPublic")}</Link>
          </Button>
        )}
      </div>
    </section>
  );
}
