import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Cover } from "@/components/art/cover";
import { FloralCorner } from "@/components/art/flowers";
import { HeroLayout } from "@/components/layout/hero-layout";
import { JoinFlow } from "./join-flow";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("join");
  return { title: t("title"), robots: { index: false } };
}

export default async function JoinPage({ params }: PageProps<"/join/[token]">) {
  const { token } = await params;
  return (
    <HeroLayout
      art={
        <>
          <Cover className="absolute inset-0" />
          <FloralCorner className="absolute top-0 left-0 w-32 md:w-52" />
        </>
      }
    >
      <JoinFlow token={token} />
    </HeroLayout>
  );
}
