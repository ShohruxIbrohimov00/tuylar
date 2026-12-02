"use client";

import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { formatNumber } from "@/lib/format";

/** Butun soʻm. Yozish paytida raqamlar xonalarga ajratiladi. `value` — null boʻlsa maydon boʻsh. */
export function MoneyField({
  id,
  value,
  onChange,
  placeholder = "0",
}: {
  id: string;
  value: number | null;
  onChange: (value: number | null) => void;
  placeholder?: string;
}) {
  const t = useTranslations("money");
  return (
    <div className="relative">
      <Input
        id={id}
        inputMode="numeric"
        placeholder={placeholder}
        value={value === null ? "" : formatNumber(value)}
        onChange={(e) => {
          // Backend chegarasi 10^13, shuning uchun 13 ta raqamdan ortigʻi olinmaydi
          const digits = e.target.value.replace(/\D/g, "").slice(0, 13);
          onChange(digits ? Number(digits) : null);
        }}
        className="h-14 pr-16 text-lg font-semibold tabular-nums"
      />
      <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-muted-foreground">
        {t("som")}
      </span>
    </div>
  );
}
