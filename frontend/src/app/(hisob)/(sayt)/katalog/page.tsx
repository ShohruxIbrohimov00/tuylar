import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { LoadingScreen } from "@/components/app/status-screen";
import { CatalogView } from "./catalog-view";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("catalog");
  return { title: t("title") };
}

export default function CatalogPage() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <CatalogView />
    </Suspense>
  );
}
