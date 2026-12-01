import { MainNavbar } from "@/components/layout/MainNavbar";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-ivory">
      <MainNavbar />
      <main className="pt-[72px] pb-safe md:pb-0">
        {children}
      </main>
      <MobileBottomNav />
    </div>
  );
}
