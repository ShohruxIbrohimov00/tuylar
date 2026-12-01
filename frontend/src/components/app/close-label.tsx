"use client";

import { useTranslations } from "next-intl";

/** Oynalardagi "X" tugmasining ekran oʻqigich uchun nomi */
export function CloseLabel() {
  const t = useTranslations("common");
  return <span className="sr-only">{t("close")}</span>;
}
