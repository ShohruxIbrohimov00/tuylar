"use client";

import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { isLocale, LOCALES, saveLocale, type Locale } from "@/i18n/config";

// Til nomi har doim oʻz tilida yoziladi: tarjima qilinmaydi
const NAMES: Record<Locale, string> = { uz: "Oʻzbekcha", ru: "Русский" };

/** `compact` — "UZ / RU" ko'rinishida (tor yuqori panellar uchun); to'liq nomi ekran o'qigichga aytiladi. */
export function LanguageSwitcher({
  onChange,
  className,
  compact = false,
}: {
  onChange?: (locale: Locale) => void;
  className?: string;
  compact?: boolean;
}) {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations("language");

  return (
    <ToggleGroup
      type="single"
      value={locale}
      onValueChange={(next) => {
        if (!isLocale(next)) return;
        saveLocale(next);
        onChange?.(next);
        router.refresh();
      }}
      aria-label={t("label")}
      spacing={1}
      className={className}
    >
      {LOCALES.map((code) => (
        <ToggleGroupItem
          key={code}
          value={code}
          lang={code}
          aria-label={NAMES[code]}
          className={
            compact
              ? "h-9 min-w-10 rounded-full! bg-secondary px-2.5 text-xs font-bold uppercase data-[state=on]:bg-primary data-[state=on]:text-white"
              : "h-10 rounded-full! bg-secondary px-4 text-sm font-semibold data-[state=on]:bg-primary data-[state=on]:text-white"
          }
        >
          {compact ? code : NAMES[code]}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
