import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ThreadView } from "@/components/deals/thread-view";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("deal");
  return { title: t("title") };
}

export default async function DealPage({ params }: PageProps<"/kelishuv/[id]">) {
  const { id } = await params;
  return <ThreadView id={id} />;
}
