import type { Metadata } from "next";
import { VendorPage } from "./vendor-page";

export const metadata: Metadata = { title: "Tuylar.uz" };

export default async function VendorRoute({ params }: PageProps<"/katalog/[slug]">) {
  const { slug } = await params;
  return <VendorPage slug={slug} />;
}
