import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { LoadingScreen } from "@/components/app/status-screen";
import { CompareView } from "./compare-view";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("compare");
  return { title: t("title") };
}

export default function ComparePage() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <CompareView />
    </Suspense>
  );
}
