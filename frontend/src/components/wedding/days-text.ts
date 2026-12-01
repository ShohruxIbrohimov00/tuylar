"use client";

import { useTranslations } from "next-intl";

/** Qolgan kunlar matni: sana yoʻq, bugun yoki oʻtib ketgan holatlari bilan */
export function useDaysText() {
  const t = useTranslations("dashboard");
  return (daysLeft: number | null, key: "daysLeft" | "daysLeftShort" | "statDaysValue" = "daysLeft") => {
    if (daysLeft === null) return t("noDate");
    if (daysLeft === 0) return t("today");
    if (daysLeft < 0) return t("passed");
    return t(key, { count: daysLeft });
  };
}
