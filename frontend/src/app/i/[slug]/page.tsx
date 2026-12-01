import type { Metadata } from "next";
import { PublicInvitationPage } from "./public-invitation";

// Mehmon tokeni (?g=) shaxsiy: qidiruv tizimlariga berilmaydi, messenjer koʻrinishi esa umumiy matn bilan
export const metadata: Metadata = { title: "Taklifnoma", robots: { index: false, follow: false } };

export default async function InvitationPage({ params }: PageProps<"/i/[slug]">) {
  const { slug } = await params;
  return <PublicInvitationPage slug={slug} />;
}
