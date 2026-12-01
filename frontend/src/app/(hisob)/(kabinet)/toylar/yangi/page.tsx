import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { CreateWedding } from "./create-wedding";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("form");
  return { title: t("createTitle") };
}

export default function NewWeddingPage() {
  return <CreateWedding />;
}
