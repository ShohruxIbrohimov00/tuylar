import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { BusinessView } from "./business-view";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("biz");
  return { title: t("title") };
}

export default function BusinessPage() {
  return <BusinessView />;
}
