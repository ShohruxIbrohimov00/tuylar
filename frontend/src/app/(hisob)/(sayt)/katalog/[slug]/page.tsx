import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { API_ORIGIN } from "@/lib/api/config";
import { VendorPage } from "./vendor-page";

type Vendor = {
  name: string;
  category: { name: { uz: string; ru: string } };
  description: { uz: string; ru: string } | null;
  cover: { mediumUrl?: string | null; url: string } | null;
};

/**
 * Sahifa sarlavhasi va ulashish (Telegram/Instagram) uchun maʼlumot. `countView=false` — server soʻrovi
 * mutaxassisning koʻrishlar sonini oshirmasligi uchun. Topilmasa umumiy sarlavha qoladi.
 */
export async function generateMetadata({ params }: PageProps<"/katalog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  try {
    const res = await fetch(`${API_ORIGIN}/api/v1/vendors/${encodeURIComponent(slug)}?countView=false`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return { title: { absolute: "Tuylar.uz" } };
    const v = (await res.json()) as Vendor;
    const ru = (await getLocale()) === "ru";
    const category = ru ? v.category.name.ru : v.category.name.uz;
    const text = v.description ? (ru ? v.description.ru : v.description.uz) : "";
    const description = (text || category).replace(/\s+/g, " ").trim().slice(0, 160);
    const image = v.cover?.mediumUrl || v.cover?.url;
    return {
      title: `${v.name} — ${category}`,
      description,
      openGraph: { title: v.name, description, type: "website", ...(image ? { images: [image] } : {}) },
    };
  } catch {
    return { title: { absolute: "Tuylar.uz" } };
  }
}

export default async function VendorRoute({ params }: PageProps<"/katalog/[slug]">) {
  const { slug } = await params;
  return <VendorPage slug={slug} />;
}
