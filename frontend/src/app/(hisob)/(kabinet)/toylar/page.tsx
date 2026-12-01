import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { WeddingList } from "./wedding-list";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("weddings");
  return { title: t("title") };
}

export default function WeddingsPage() {
  return <WeddingList />;
}
