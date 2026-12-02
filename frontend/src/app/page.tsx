import Link from "next/link";
import { useTranslations } from "next-intl";
import { LanguageSwitcher } from "@/components/app/language-switcher";
import { Bouquet } from "@/components/art/bouquet";
import { FloralCorner } from "@/components/art/flowers";
import { Logo } from "@/components/brand/logo";
import { HeroLayout } from "@/components/layout/hero-layout";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  const t = useTranslations("home");
  return (
    <HeroLayout
      art={
        <>
          <FloralCorner className="absolute top-0 left-0 w-40 md:w-64" />
          <FloralCorner className="absolute right-0 bottom-0 w-32 rotate-180 md:w-56" />
          <Bouquet className="absolute inset-0 m-auto size-[88%] max-h-136" />
        </>
      }
    >
      <div className="space-y-5 text-center md:text-left">
        <Logo className="justify-center md:justify-start" />
        <h1 className="text-4xl leading-tight font-semibold text-balance md:text-5xl">
          {t("titleStart")} <span className="text-primary">{t("titleAccent")}</span>
        </h1>
        <p className="text-lg text-muted-foreground">{t("subtitle")}</p>
        <Button asChild size="lg" className="w-full">
          <Link href="/kirish">{t("start")}</Link>
        </Button>
        <Button asChild size="lg" variant="outline" className="w-full">
          <Link href="/katalog">{t("catalog")}</Link>
        </Button>
        <LanguageSwitcher className="mx-auto md:mx-0" />
      </div>
    </HeroLayout>
  );
}
