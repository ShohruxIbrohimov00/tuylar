"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Heart,
  MessageCircle,
  User,
  LogOut,
  ChevronDown,
  MapPin,
  Sparkles,
  ArrowRight,
  Compass,
  LayoutGrid,
  Map,
  CalendarCheck
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn, VENDOR_CATEGORY_ICONS, VENDOR_CATEGORIES, VENUE_TYPE_ICONS, VENUE_TYPES } from "@/lib/utils";
import { useAppStore, useAuthStore, useUIStore, useFavoritesStore } from "@/lib/store";
import type { City } from "@/types";

const CITIES_COORDS = {
  toshkent: { lat: 41.2995, lon: 69.2401 },
  samarqand: { lat: 39.6270, lon: 66.9749 },
  buxoro: { lat: 39.7747, lon: 64.4131 },
  namangan: { lat: 41.0001, lon: 71.6726 },
  andijon: { lat: 40.7821, lon: 72.3442 },
  fargona: { lat: 40.3842, lon: 71.7843 },
  navoiy: { lat: 40.0844, lon: 65.3792 },
};

const LABELS = {
  uz: {
    nav: {
      catalog: "Katalog",
      venues: "To'y joylari",
      planner: "Planner",
      login: "Kirish",
    },
    catalogTitle: "Barcha xizmatlar",
    venuesTitle: "To'y joylari turlari",
    browseCatalog: "Katalogga o'tish",
    browseVenues: "Joylarni ko'rish",
    chooseCity: "Shahar",
    categories: {
      toastmaster: "Boshlovchilar", photographer: "Fotograflar",
      videographer: "Videograflar", reelsmaker: "Reelsmakerlar",
      stylist: "Stilistlar", cover_band: "Kaver-guruhlar",
      confectioner: "Qandolatchilar", show_program: "Shou-dastur",
      choreographer: "Xoreograflar", dj: "DJ va Texnika",
      dress: "Kelin liboslari", decor: "Dekor", invitation: "Taklifnomalar",
    },
    venues: {
      restaurant: "Restoranlar", tent: "Chodirlar", veranda: "Verandalar",
      hotel: "Otellar", country_club: "Dam olish maskanlari",
      loft: "Loftlar", yacht_club: "Yacht-klublar", mansion: "Osobnyaklar",
    },
    cities: {
      toshkent: "Toshkent", samarqand: "Samarqand", buxoro: "Buxoro",
      namangan: "Namangan", andijon: "Andijon", fargona: "Farg'ona",
      navoiy: "Navoiy",
    },
    promo: {
      specialists: "Eng sara mutaxassislar",
      verified: "1000+ tasdiqlangan profil",
      dreamVenue: "Orzuingizning to'y joyi",
      venuesCount: "500+ to'y joylari",
    }
  },
  ru: {
    nav: {
      catalog: "Каталог",
      venues: "Площадки",
      planner: "Планировщик",
      login: "Войти",
    },
    catalogTitle: "Все услуги",
    venuesTitle: "Виды площадок",
    browseCatalog: "В каталог",
    browseVenues: "Смотреть все",
    chooseCity: "Город",
    categories: {
      toastmaster: "Ведущие", photographer: "Фотографы",
      videographer: "Видеографы", reelsmaker: "Рилсмейкеры",
      stylist: "Стилисты", cover_band: "Кавер-группы",
      confectioner: "Кондитеры", show_program: "Шоу-программа",
      choreographer: "Хореографы", dj: "DJ и Техника",
      dress: "Свадебные платья", decor: "Декор", invitation: "Приглашения",
    },
    venues: {
      restaurant: "Рестораны", tent: "Шатры", veranda: "Веранды",
      hotel: "Отели", country_club: "Загородные клубы",
      loft: "Лофты", yacht_club: "Яхт-клубы", mansion: "Особняки",
    },
    cities: {
      toshkent: "Ташкент", samarqand: "Самарканд", buxoro: "Бухара",
      namangan: "Наманган", andijon: "Андижан", fargona: "Фергана",
      navoiy: "Навои",
    },
    promo: {
      specialists: "Лучшие специалисты",
      verified: "1000+ проверенных анкет",
      dreamVenue: "Площадка вашей мечты",
      venuesCount: "500+ залов и веранд",
    }
  },
};

type MegaMenuType = "catalog" | "venues" | null;

export function MainNavbar() {
  const pathname = usePathname();
  const { locale, setLocale, city, setCity } = useAppStore();
  const { isAuthenticated, user, logout } = useAuthStore();
  const { ids: favIds } = useFavoritesStore();
  const { setAuthModalOpen, setCityPickerOpen } = useUIStore();

  const [activeMega, setActiveMega] = useState<MegaMenuType>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const t = LABELS[locale];

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 15);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const savedCity = localStorage.getItem("user_selected_city");
    if (savedCity) {
      setCity(savedCity as City);
      return;
    }

    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          let closestCity: City = "toshkent";
          let minDistance = Infinity;

          Object.entries(CITIES_COORDS).forEach(([cityName, coords]) => {
            const distance = Math.sqrt(
              Math.pow(latitude - coords.lat, 2) + Math.pow(longitude - coords.lon, 2)
            );
            if (distance < minDistance) {
              minDistance = distance;
              closestCity = cityName as City;
            }
          });

          setCity(closestCity);
          localStorage.setItem("user_selected_city", closestCity);
        },
        () => {
          if (!city) setCity("toshkent");
        }
      );
    }
  }, [setCity, city]);

  const openMega = (type: MegaMenuType) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setActiveMega(type);
  };

  const closeMega = () => {
    closeTimer.current = setTimeout(() => setActiveMega(null), 120);
  };

  const keepOpen = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  };

  // Dinamik yo'nalish tekshiruvlari (Layout shift hamda yo'l o'zgarganda barqarorlikni ta'minlaydi)
  const isCatalogActive = pathname.startsWith("/catalog") || activeMega === "catalog";
  const isVenuesActive  = pathname.startsWith("/venues")  || activeMega === "venues";
  const isPlannerActive = pathname.startsWith("/planner");

  return (
    <>
      <header
        className={cn(
          "fixed top-0 left-0 right-0 z-50 border-b transition-all duration-300",
          isScrolled
            ? "bg-white/95 backdrop-blur-md shadow-md border-neutral-100 py-2.5"
            : "bg-white/90 backdrop-blur-sm border-transparent py-4"
        )}
      >
        <nav className="max-w-7xl mx-auto px-4 lg:px-6 xl:px-8 flex items-center justify-between gap-4">
          
          {/* LOGOTIP VA GEOLOKATSIYA */}
          <div className="flex items-center gap-4 shrink-0">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="w-9 h-9 rounded-xl bg-green-600 flex items-center justify-center shadow-md shadow-green-500/10 transition-transform duration-300 group-hover:scale-105">
                <span className="text-white font-serif font-black text-base">T</span>
              </div>
              <span className="font-serif font-bold text-lg xl:text-xl text-neutral-800 tracking-tight group-hover:text-green-600 transition-colors duration-300 whitespace-nowrap">
                Tuylar.uz
              </span>
            </Link>

            {/* Shahar tanlagich */}
            <button
              onClick={() => setCityPickerOpen(true)}
              className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-neutral-50 hover:bg-green-50/50 text-xs xl:text-sm text-neutral-600 hover:text-green-700 transition-all duration-200 border border-neutral-200/40 shrink-0"
            >
              <MapPin size={13} className="text-green-655 shrink-0" />
              <span className="font-semibold truncate max-w-[80px] whitespace-nowrap">
                {t.cities[city as keyof typeof t.cities] || city}
              </span>
              <ChevronDown size={11} className="text-neutral-455 shrink-0" />
            </button>
          </div>

          {/* NAVIGATSIYA MENU (Dinamik oq fon aktiv holati o'rnatildi) */}
          <div className="hidden lg:flex items-center lg:gap-1 bg-neutral-100/60 p-1 rounded-xl border border-neutral-200/30">
            
            {/* Catalog Trigger */}
            <div
              className="relative shrink-0"
              onMouseEnter={() => openMega("catalog")}
              onMouseLeave={closeMega}
            >
              <button
                className={cn(
                  "flex items-center justify-center gap-1 py-2 rounded-lg text-[13px] xl:text-sm font-bold transition-all duration-300 whitespace-nowrap",
                  "min-w-[100px] xl:min-w-[115px]",
                  isCatalogActive
                    ? "text-green-700 bg-white shadow-sm"
                    : "text-neutral-600 hover:text-green-650 hover:bg-white/40"
                )}
              >
                <LayoutGrid size={14} className="text-green-600 shrink-0" />
                <span>{t.nav.catalog}</span>
                <ChevronDown
                  size={11}
                  className={cn("transition-transform duration-300 shrink-0 ml-0.5", activeMega === "catalog" && "rotate-180")}
                />
              </button>
            </div>

            {/* Venues Trigger */}
            <div
              className="relative shrink-0"
              onMouseEnter={() => openMega("venues")}
              onMouseLeave={closeMega}
            >
              <button
                className={cn(
                  "flex items-center justify-center gap-1 py-2 rounded-lg text-[13px] xl:text-sm font-bold transition-all duration-300 whitespace-nowrap",
                  "min-w-[110px] xl:min-w-[125px]",
                  isVenuesActive
                    ? "text-green-700 bg-white shadow-sm"
                    : "text-neutral-600 hover:text-green-650 hover:bg-white/40"
                )}
              >
                <Map size={14} className="text-green-600 shrink-0" />
                <span>{t.nav.venues}</span>
                <ChevronDown
                  size={11}
                  className={cn("transition-transform duration-300 shrink-0 ml-0.5", activeMega === "venues" && "rotate-180")}
                />
              </button>
            </div>

            {/* Planner */}
            <Link
              href="/planner"
              className={cn(
                "flex items-center justify-center gap-1.5 py-2 rounded-lg text-[13px] xl:text-sm font-bold transition-all duration-300 whitespace-nowrap",
                "min-w-[95px] xl:min-w-[110px]",
                isPlannerActive
                  ? "text-green-700 bg-white shadow-sm"
                  : "text-neutral-600 hover:text-green-655 hover:bg-white/40"
              )}
            >
              <CalendarCheck size={13} className="text-green-600 shrink-0" />
              <span>{t.nav.planner}</span>
            </Link>
          </div>

          {/* O'NG TARAFI: TIL, SEVIMLILAR VA PROFIL */}
          <div className="flex items-center lg:gap-1 shrink-0">
            
            {/* TIL SWITCHER */}
            <div className="flex items-center bg-neutral-100 p-0.5 rounded-xl border border-neutral-200/50 w-[72px] h-[32px] shrink-0 select-none">
              {(["uz", "ru"] as const).map((l) => (
                <button
                  key={l}
                  onClick={() => setLocale(l)}
                  className={cn(
                    "w-[33px] h-[26px] text-[11px] font-bold rounded-lg transition-all duration-300 flex items-center justify-center whitespace-nowrap",
                    locale === l
                      ? "bg-white text-green-700 shadow-sm"
                      : "text-neutral-500 hover:text-neutral-800"
                  )}
                >
                  {l.toUpperCase()}
                </button>
              ))}
            </div>

            {/* SEVIMLILAR */}
            <Link
              href="/favorites"
              className="p-2 rounded-xl text-neutral-655 hover:text-green-700 hover:bg-green-50/50 border border-transparent hover:border-green-100 transition-all duration-200 relative shrink-0"
              aria-label="Favorites"
            >
              <Heart size={17} className="transition-transform duration-200 active:scale-95" />
              {favIds.size > 0 && (
                <span className="absolute top-0.5 right-0.5 min-w-[14px] h-3.5 px-1 bg-green-500 rounded-full text-[8px] text-white flex items-center justify-center font-bold shadow-sm">
                  {favIds.size > 9 ? "9+" : favIds.size}
                </span>
              )}
            </Link>

            {/* XABARLAR */}
            <Link
              href="/messages"
              className="p-2 rounded-xl text-neutral-650 hover:text-neutral-900 hover:bg-neutral-50 border border-transparent hover:border-neutral-200/50 transition-all duration-200 hidden md:flex shrink-0"
              aria-label="Messages"
            >
              <MessageCircle size={17} />
            </Link>

            {/* AVTORIZATSIYA (Barqaror en o'lchamli login tugmasi) */}
            <div className="flex items-center shrink-0">
              {isAuthenticated ? (
                <div className="flex items-center gap-1">
                  <Link
                    href="/profile"
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-neutral-50 border border-neutral-100 hover:bg-green-50 transition-colors duration-200 shrink-0"
                  >
                    <div className="w-5.5 h-5.5 rounded-full bg-green-50 border border-green-100 flex items-center justify-center overflow-hidden shrink-0">
                      {user?.avatar ? (
                        <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                      ) : (
                        <User size={12} className="text-green-600" />
                      )}
                    </div>
                    <span className="hidden xl:block text-xs font-semibold text-neutral-700 max-w-[65px] truncate">
                      {user?.name}
                    </span>
                  </Link>
                  <button
                    onClick={logout}
                    className="p-2 rounded-xl text-neutral-400 hover:text-red-500 hover:bg-red-50/50 transition-all duration-200 hidden md:flex shrink-0"
                  >
                    <LogOut size={15} />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setAuthModalOpen(true)}
                  className="bg-green-600 hover:bg-green-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-md shadow-green-500/10 active:scale-[0.98] transition-all duration-200 flex items-center justify-center gap-1.5 shrink-0 min-w-[90px] xl:min-w-[105px]"
                >
                  <User size={13} className="shrink-0" />
                  <span className="tracking-wide select-none">{t.nav.login}</span>
                </button>
              )}
            </div>

          </div>
        </nav>

        {/* ─── MEGA MENULARDA O'TA SILLIQ VA SAKRASHLARSIZ ANIMATSIYA ─── */}
        <AnimatePresence>
          {activeMega === "catalog" && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="absolute left-0 right-0 bg-white border-b border-neutral-100 shadow-xl overflow-hidden z-45"
              onMouseEnter={keepOpen}
              onMouseLeave={closeMega}
            >
              <div className="max-w-7xl mx-auto px-6 xl:px-8 py-8 grid grid-cols-4 gap-8">
                <div className="col-span-3">
                  <p className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest mb-5 flex items-center gap-1.5 select-none">
                    <Compass size={12} className="text-green-600 animate-pulse" />
                    {t.catalogTitle}
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {VENDOR_CATEGORIES.map((cat) => (
                      <Link
                        key={cat}
                        href={`/catalog?category=${cat}`}
                        className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl hover:bg-green-50 border border-transparent hover:border-green-100/45 group transition-all duration-200"
                        onClick={() => setActiveMega(null)}
                      >
                        <span className="text-xl w-8 text-center bg-white p-1 rounded-lg shadow-xs group-hover:scale-110 transition-transform duration-200">
                          {VENDOR_CATEGORY_ICONS[cat]}
                        </span>
                        <span className="font-bold text-sm text-neutral-600 group-hover:text-green-700 transition-colors duration-200 whitespace-nowrap">
                          {t.categories[cat as keyof typeof t.categories]}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>

                {/* Promo banner */}
                <div className="col-span-1">
                  <div className="h-full rounded-2xl bg-gradient-to-br from-green-50 to-green-100/30 border border-green-100/40 p-6 flex flex-col justify-between relative overflow-hidden">
                    <div className="absolute -top-10 -right-10 w-32 h-32 bg-green-500/5 rounded-full" />
                    <div>
                      <div className="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center mb-4">
                        <Sparkles size={17} className="text-green-600" />
                      </div>
                      <h4 className="font-sans font-black text-lg text-neutral-850 leading-snug">
                        {t.promo.specialists}
                      </h4>
                      <p className="text-xs text-neutral-500 mt-2 font-medium">
                        {t.promo.verified}
                      </p>
                    </div>
                    <Link
                      href="/catalog"
                      className="bg-green-600 hover:bg-green-700 text-white font-bold text-xs py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 group shadow-md shadow-green-500/10 transition-all duration-300 mt-6 active:scale-[0.98]"
                      onClick={() => setActiveMega(null)}
                    >
                      <span className="whitespace-nowrap">{t.browseCatalog}</span>
                      <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform shrink-0" />
                    </Link>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ─── MEGA MENU: VENUES ─────────────────── */}
        <AnimatePresence>
          {activeMega === "venues" && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="absolute left-0 right-0 bg-white border-b border-neutral-100 shadow-xl overflow-hidden z-45"
              onMouseEnter={keepOpen}
              onMouseLeave={closeMega}
            >
              <div className="max-w-7xl mx-auto px-6 xl:px-8 py-8 grid grid-cols-4 gap-8">
                <div className="col-span-3">
                  <p className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest mb-5 flex items-center gap-1.5 select-none">
                    <Compass size={12} className="text-green-600 animate-pulse" />
                    {t.venuesTitle}
                  </p>
                  <div className="grid grid-cols-4 gap-2">
                    {VENUE_TYPES.map((type) => (
                      <Link
                        key={type}
                        href={`/venues?type=${type}`}
                        className="flex flex-col items-center gap-2.5 p-4 rounded-xl bg-neutral-50/50 hover:bg-green-50/30 hover:shadow-md hover:shadow-green-950/[0.02] border border-transparent hover:border-green-100/50 group transition-all duration-200 text-center"
                        onClick={() => setActiveMega(null)}
                      >
                        <span className="text-3xl group-hover:scale-110 transition-transform duration-200">{VENUE_TYPE_ICONS[type]}</span>
                        <span className="font-bold text-xs text-neutral-700 group-hover:text-green-700 transition-colors duration-200 leading-tight whitespace-nowrap">
                          {t.venues[type as keyof typeof t.venues]}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>

                {/* Promo banner */}
                <div className="col-span-1">
                  <div className="h-full rounded-2xl bg-gradient-to-br from-green-50 to-green-100/30 border border-green-100/40 p-6 flex flex-col justify-between relative overflow-hidden">
                    <div>
                      <div className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center text-green-600 mb-4 shrink-0 border border-green-100">
                        <Sparkles size={17} className="animate-pulse" />
                      </div>
                      
                      <h4 className="font-sans font-black text-lg text-neutral-850 leading-snug">
                        {t.promo.dreamVenue}
                      </h4>
                      <p className="text-xs text-neutral-500 mt-2 font-medium">
                        {t.promo.venuesCount}
                      </p>
                    </div>
                    
                    <Link
                      href="/venues"
                      className="bg-green-600 hover:bg-green-700 text-white font-bold text-xs py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 group shadow-md shadow-green-500/10 transition-all duration-300 mt-6 active:scale-[0.98]"
                      onClick={() => setActiveMega(null)}
                    >
                      <span className="whitespace-nowrap">{t.browseVenues}</span>
                      <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform shrink-0" />
                    </Link>
                  </div>
                </div>
                
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Orqa fon pardasi */}
      {activeMega && (
        <div
          className="fixed inset-0 bg-neutral-900/5 backdrop-blur-[0.5px] z-40 top-[72px] transition-all duration-300"
          onMouseEnter={() => setActiveMega(null)}
        />
      )}
    </>
  );
}