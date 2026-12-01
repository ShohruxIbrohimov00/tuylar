import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { WeddingShell } from "./wedding-shell";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("nav");
  return { title: t("wedding") };
}

export default function WeddingLayout({ children }: LayoutProps<"/toylar/[weddingId]">) {
  return <WeddingShell>{children}</WeddingShell>;
}
