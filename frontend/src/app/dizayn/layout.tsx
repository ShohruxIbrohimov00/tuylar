import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Dizayn namunasi", robots: { index: false } };

export default function DesignLayout({ children }: LayoutProps<"/dizayn">) {
  // Namuna faqat development rejimida ochiladi
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <>
      {/* Ingichka belgi: sahifa oqimida turadi, hech narsani toʻsmaydi */}
      <p className="bg-sky py-0.5 text-center text-xs font-medium text-primary-ink">Namuna: maʼlumotlar haqiqiy emas</p>
      {children}
    </>
  );
}
