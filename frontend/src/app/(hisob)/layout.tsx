import { TelegramMiniApp } from "@/components/app/telegram-mini-app";
import { Providers } from "./providers";

/** Kirish va shaxsiy sahifalar. Ommaviy taklifnoma bu guruhga kirmaydi: u sessiyani tiklamaydi. */
export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <Providers>
      <TelegramMiniApp />
      {children}
    </Providers>
  );
}
