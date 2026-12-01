"use client";

import { AppShell } from "@/components/layout/app-shell";
import { useNavItems } from "@/components/layout/nav-items";
import { user, wedding } from "../namuna";

export default function SampleAppLayout({ children }: { children: React.ReactNode }) {
  const nav = useNavItems("/dizayn", ["", "xarajatlar", "mehmonlar", "toy"]);
  return (
    <AppShell
      nav={nav}
      title={wedding.couple}
      subtitle={`toʻygacha ${wedding.daysLeft} kun`}
      user={user.name}
      role={user.role}
      immersive={["/dizayn/toy"]}
    >
      {children}
    </AppShell>
  );
}
