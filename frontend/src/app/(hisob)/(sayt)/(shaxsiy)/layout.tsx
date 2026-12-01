import type { Metadata } from "next";
import { RequireAuth } from "@/components/app/require-auth";

export const metadata: Metadata = { robots: { index: false } };

export default function PersonalLayout({ children }: { children: React.ReactNode }) {
  return <RequireAuth>{children}</RequireAuth>;
}
