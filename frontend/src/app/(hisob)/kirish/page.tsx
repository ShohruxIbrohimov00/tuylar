import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Cover } from "@/components/art/cover";
import { FloralCorner } from "@/components/art/flowers";
import { HeroLayout } from "@/components/layout/hero-layout";
import { safeNext } from "@/lib/safe-next";
import { LoginFlow } from "./login-flow";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth");
  return { title: t("signIn") };
}

export default async function LoginPage({ searchParams }: PageProps<"/kirish">) {
  const { next } = await searchParams;
  return (
    <HeroLayout
      art={
        <>
          <Cover className="absolute inset-0" />
          <FloralCorner className="absolute top-0 left-0 w-32 md:w-52" />
        </>
      }
    >
      <LoginFlow next={safeNext(next)} />
    </HeroLayout>
  );
}
