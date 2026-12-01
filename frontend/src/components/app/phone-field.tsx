"use client";

import { Input } from "@/components/ui/input";
import { formatPhoneLocal } from "@/lib/format";

/** +998 oldindan yozilgan: foydalanuvchi faqat 9 ta raqam kiritadi. `value` — faqat raqamlar. */
export function PhoneField({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (digits: string) => void;
}) {
  return (
    <div className="flex items-stretch">
      <span className="flex items-center rounded-l-full border border-r-0 border-input bg-secondary pr-3.5 pl-5 text-lg font-semibold">
        +998
      </span>
      <Input
        id={id}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        placeholder="90 123 45 67"
        value={formatPhoneLocal(value)}
        onChange={(e) => {
          let digits = e.target.value.replace(/\D/g, "");
          // Toʻliq raqam qoʻyilsa (+998 90 ...), mamlakat kodi olib tashlanadi
          if (digits.length > 9 && digits.startsWith("998")) digits = digits.slice(3);
          onChange(digits.slice(0, 9));
        }}
        className="h-14 rounded-l-none text-lg tracking-wide"
      />
    </div>
  );
}
