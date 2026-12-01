"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Compass, CalendarHeart, Heart, User, X, Sparkles } from "lucide-react";
import { cn, VENDOR_CATEGORY_ICONS, VENDOR_CATEGORIES, VENUE_TYPE_ICONS, VENUE_TYPES } from "@/lib/utils";
import { useAppStore, useFavoritesStore, useAuthStore } from "@/lib/store";

const LABELS = {
  uz: {
    home: "Asosiy", 
    catalog: "Katalog", 
    myWedding: "Mening to'yim",
    favorites: "Sevimlilar", 
    profile: "Profil",
    specialists: "Mutaxassislar", 
    venues: "To'y joylari",
    categories: {
      toastmaster: "Boshlovchilar", photographer: "Fotograflar",
      videographer: "Videograflar", reelsmaker: "Reelsmakerlar",
      stylist: "Stilistlar", cover_band: "Kaver-guruhlar",
      confectioner: "Qandolatchilar", show_program: "Shou-dastur",
      choreographer: "Xoreograflar", dj: "DJ va Texnika",
      dress: "Kelin liboslari", decor: "Dekor", invitation: "Taklifnomalar",
    },
    venueTypes: {
      restaurant: "Restoranlar", tent: "Chodirlar", veranda: "Verandalar",
      hotel: "Otellar", country_club: "Dam olish", loft: "Loftlar",
      yacht_club: "Yacht-klub", mansion: "Osobnyak",
    },
  },
  ru: {
    home: "Главная", 
    catalog: "Каталог", 
    myWedding: "Моя свадьба",
    favorites: "Избранное", 
    profile: "Профиль",
    specialists: "Специалисты", 
    venues: "Площадки",
    categories: {
      toastmaster: "Ведущие", photographer: "Фотографы",
      videographer: "Видеографы", reelsmaker: "Рилсмейкеры",
      stylist: "Стилисты", cover_band: "Кавер-группы",
      confectioner: "Кондитеры", show_program: "Шоу",
      choreographer: "Хореографы", dj: "DJ",
      dress: "Платья", decor: "Декор", invitation: "Приглашения",
    },
    venueTypes: {
      restaurant: "Рестораны", tent: "Шатры", veranda: "Веранды",
      hotel: "Отели", country_club: "Загородные", loft: "Лофты",
      yacht_club: "Яхт-клубы", mansion: "Особняки",
    },
  },
};

export function MobileBottomNav() {
  const pathname = usePathname();
  const { locale } = useAppStore();
  const { ids: favIds } = useFavoritesStore();
  const { isAuthenticated, user } = useAuthStore();
  
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const [mounted, setMounted] = useState(false); // Hydration xatoligining oldini olish uchun
  const t = LABELS[locale];

  // Komponent brauzerga o'rnatilgandan so'ng ishlaydi
  useEffect(() => {
    setMounted(true);
  }, []);

  // Profil rasmini server va brauzer mosligini saqlab render qilish
  const renderProfileTabIcon = (isActive: boolean) => {
    if (mounted && isAuthenticated && user?.avatar) {
      return (
        <div className={cn(
          "w-5.5 h-5.5 rounded-full overflow-hidden border transition-all duration-300",
          isActive ? "border-green-500 scale-105" : "border-neutral-300"
        )}>
          <img src={user.avatar} alt={user.name || "User"} className="w-full h-full object-cover" />
        </div>
      );
    }
    return <User size={19} strokeWidth={isActive ? 2.5 : 1.75} />;
  };

  // Faqat brauzerda yuklanganidan keyingina badgelar sonini aniqlash
  const activeFavoritesBadge = mounted ? favIds.size : 0;

  const tabs = [
    { id: "home", href: "/", icon: () => <Home size={19} strokeWidth={pathname === "/" ? 2.5 : 1.75} />, label: t.home },
    { id: "catalog", href: null, icon: () => isCatalogOpen ? <X size={19} strokeWidth={2.2} /> : <Compass size={19} strokeWidth={isCatalogOpen ? 2.5 : 1.75} />, label: t.catalog },
    { id: "planner", href: "/planner", icon: () => <CalendarHeart size={19} strokeWidth={pathname === "/planner" ? 2.5 : 1.75} />, label: t.myWedding },
    { id: "favorites", href: "/favorites", icon: () => <Heart size={19} strokeWidth={pathname === "/favorites" ? 2.5 : 1.75} />, label: t.favorites, badge: activeFavoritesBadge },
    { id: "profile", href: "/profile", icon: () => renderProfileTabIcon(pathname === "/profile"), label: t.profile },
  ];

  return (
    <>
      {/* ─── BOTTOM NAVIGATION BAR (Shisha effekti va silliq och yashil nish) ─── */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-white/95 backdrop-blur-md border-t border-neutral-150/70 shadow-[0_-4px_24px_rgba(34,197,94,0.03)]"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="flex items-stretch h-16">
          {tabs.map((tab) => {
            const isActive = tab.href ? pathname === tab.href : isCatalogOpen;

            if (tab.href) {
              return (
                <Link
                  key={tab.id}
                  href={tab.href}
                  onClick={() => setIsCatalogOpen(false)}
                  className={cn(
                    "flex-1 flex flex-col items-center justify-center gap-1 relative transition-all duration-300 active:scale-95",
                    isActive ? "text-green-600" : "text-neutral-400 hover:text-neutral-600"
                  )}
                >
                  <div className="relative flex items-center justify-center">
                    {tab.icon()}
                    {tab.badge && tab.badge > 0 ? (
                      <span className="absolute -top-1.5 -right-2 min-w-[14px] h-3.5 px-1 bg-green-500 rounded-full text-[8px] text-white flex items-center justify-center font-bold shadow-sm">
                        {tab.badge > 9 ? "9+" : tab.badge}
                      </span>
                    ) : null}
                  </div>
                  <span className="text-[9px] font-sans font-bold leading-none select-none tracking-wide">{tab.label}</span>
                </Link>
              );
            }

            return (
              <button
                key={tab.id}
                onClick={() => setIsCatalogOpen((p) => !p)}
                className={cn(
                  "flex-1 flex flex-col items-center justify-center gap-1 transition-all duration-300 active:scale-95",
                  isCatalogOpen ? "text-green-600" : "text-neutral-400"
                )}
              >
                <div className="relative flex items-center justify-center">
                  {tab.icon()}
                </div>
                <span className="text-[9px] font-sans font-bold leading-none select-none tracking-wide">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ─── CATALOG DRAWER PANEL ─── */}
      <div
        className={cn(
          "fixed inset-0 z-40 md:hidden transition-all duration-300",
          isCatalogOpen ? "visible" : "invisible"
        )}
      >
        <div
          className={cn(
            "absolute inset-0 bg-neutral-950/20 backdrop-blur-3xs transition-opacity duration-300",
            isCatalogOpen ? "opacity-100" : "opacity-0"
          )}
          onClick={() => setIsCatalogOpen(false)}
        />

        <div
          className={cn(
            "absolute bottom-0 left-0 right-0 bg-white rounded-t-[32px] border-t border-neutral-100 transition-transform duration-300 ease-out max-h-[82vh] overflow-y-auto shadow-2xl",
            isCatalogOpen ? "translate-y-0" : "translate-y-full"
          )}
          style={{ paddingBottom: "calc(4.5rem + env(safe-area-inset-bottom))" }}
        >
          <div className="flex justify-center pt-3.5 pb-2.5">
            <div className="w-11 h-1 bg-neutral-200 rounded-full" />
          </div>

          <div className="px-5 pb-4">
            {/* Mutaxassislar sarlavhasi o'rniga yashil miltillovchi nish */}
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-50 border border-green-100 text-[10px] font-bold text-green-700 uppercase tracking-wider mb-4 select-none">
              <Sparkles className="text-green-600 animate-pulse" size={10} />
              {t.specialists}
            </span>
            <div className="grid grid-cols-3 gap-2 mb-8">
              {VENDOR_CATEGORIES.map((cat) => (
                <Link
                  key={cat}
                  href={`/catalog?category=${cat}`}
                  onClick={() => setIsCatalogOpen(false)}
                  className="flex flex-col items-center gap-2.5 p-3.5 rounded-2xl bg-neutral-50/50 hover:bg-green-50 border border-transparent hover:border-green-200/50 active:scale-95 transition-all duration-300 text-center"
                >
                  <span className="text-neutral-500 scale-90 shrink-0">
                    {VENDOR_CATEGORY_ICONS[cat]}
                  </span>
                  <span className="text-[10px] font-sans font-bold text-neutral-600 leading-tight line-clamp-2">
                    {t.categories[cat as keyof typeof t.categories]}
                  </span>
                </Link>
              ))}
            </div>

            {/* To'y joylari sarlavhasi o'rniga yashil miltillovchi nish */}
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-50 border border-green-100 text-[10px] font-bold text-green-700 uppercase tracking-wider mb-4 select-none">
              <Sparkles className="text-green-600 animate-pulse" size={10} />
              {t.venues}
            </span>
            <div className="grid grid-cols-3 gap-2">
              {VENUE_TYPES.map((type) => (
                <Link
                  key={type}
                  href={`/venues?type=${type}`}
                  onClick={() => setIsCatalogOpen(false)}
                  className="flex flex-col items-center gap-2.5 p-3.5 rounded-2xl bg-neutral-50/50 hover:bg-green-50 border border-transparent hover:border-green-200/50 active:scale-95 transition-all duration-300 text-center"
                >
                  <span className="text-neutral-500 scale-90 shrink-0">
                    {VENUE_TYPE_ICONS[type]}
                  </span>
                  <span className="text-[10px] font-sans font-bold text-neutral-600 leading-tight line-clamp-2">
                    {t.venueTypes[type as keyof typeof t.venueTypes]}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}