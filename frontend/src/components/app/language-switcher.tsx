"use client";

import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { isLocale, LOCALES, saveLocale, type Locale } from "@/i18n/config";

// Til nomi har doim oʻz tilida yoziladi: tarjima qilinmaydi
const NAMES: Record<Locale, string> = { uz: "Oʻzbekcha", ru: "Русский" };

export function LanguageSwitcher({ onChange, className }: { onChange?: (locale: Locale) => void; className?: string }) {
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
          className="h-10 rounded-full! bg-secondary px-4 text-sm font-semibold data-[state=on]:bg-primary data-[state=on]:text-white"
        >
          {NAMES[code]}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
