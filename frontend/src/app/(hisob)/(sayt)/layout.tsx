import { SiteShell } from "@/components/layout/site-shell";

/** Katalog, kelishuvlar, to'ylarim, biznes, admin, profil: kompyuter/planshetda chap menyu, telefonda pastki menyu. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <SiteShell>{children}</SiteShell>;
}
