"use client";

import { useTranslations } from "next-intl";
import { ApiError } from "@/lib/api/errors";
import { formatDuration } from "@/lib/format";

/** Istalgan xatoni foydalanuvchiga koʻrsatiladigan matnga aylantiradi. */
export function useErrorText() {
  const t = useTranslations("errors");
  return (error: unknown): string => {
    if (!(error instanceof ApiError)) return t("unknown");
    if (error.code === "NETWORK") return t("network");
    const message = error.message || t("unknown");
    return error.retryAfter ? `${message}. ${t("wait", { time: formatDuration(error.retryAfter) })}` : message;
  };
}
