import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ProfileView } from "./profile-view";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("profile");
  return { title: t("title"), robots: { index: false } };
}

export default function ProfilePage() {
  return <ProfileView />;
}
