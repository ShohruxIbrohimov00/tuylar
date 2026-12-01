"use client";

import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Sparkles, MapPin, Building, Users, Star, BadgeCheck, Heart, Car } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import Image from "next/image";
import { venuesApi } from "@/lib/api";
import { useAppStore, useFavoritesStore } from "@/lib/store";
import { VenueCatalogFilters, VenueType, Venue, PaginatedResponse } from "@/types";
import { cn, VENUE_TYPE_ICONS, VENUE_TYPES } from "@/lib/utils";

const VENUE_TYPE_LABELS = {
  uz: {
    restaurant: "Restoranlar", tent: "Chodirlar", veranda: "Verandalar",
    hotel: "Otellar", country_club: "Dam olish maskanlari", loft: "Loftlar",
    yacht_club: "Yacht-klublar", mansion: "Osobnyaklar",
  },
  ru: {
    restaurant: "Рестораны", tent: "Шатры", veranda: "Веранды",
    hotel: "Отели", country_club: "Загородные клубы", loft: "Лофты",
    yacht_club: "Яхт-клубы", mansion: "Особняки",
  },
};

const CITIES_LABELS = {
  uz: { toshkent: "Toshkent", samarqand: "Samarqand", buxoro: "Buxoro", namangan: "Namangan", andijon: "Andijon" },
  ru: { toshkent: "Ташкент", samarqand: "Самарканд", buxoro: "Бухара", наманган: "Наманган", андижан: "Андижан" },
};

const VL = {
  uz: { from: "dan", person: "kishi" },
  ru: { from: "от", person: "чел." }
};

// Rivojlantirish bosqichi uchun mock ma'lumotlar
const MOCK_VENUES: Venue[] = [
  { id: "v1", slug: "grand-mir-hotel", name: "Grand Mir Hotel", type: "hotel" as VenueType, city: "toshkent" as any, address: { uz: "Toshkent, Yunusobod tumani", ru: "Ташкент, Юнусабадский район" }, coverImage: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=800&q=80", gallery: [], capacity: { min: 100, max: 600 }, pricePerPerson: 150000, currency: "UZS" as const, rating: 4.9, reviewCount: 87, about: { uz: "5 yulduzli otel", ru: "5-звёздочный отель" }, amenities: [], isVerified: true },
  { id: "v2", slug: "silk-road", name: "Silk Road Restaurant", type: "restaurant" as VenueType, city: "samarqand" as any, address: { uz: "Samarqand, Registon ko'chasi", ru: "Самарканд, ул. Регистан" }, coverImage: "https://images.unsplash.com/photo-1537047902294-62a40c20a6ae?w=800&q=80", gallery: [], capacity: { min: 50, max: 400 }, pricePerPerson: 200000, currency: "UZS" as const, rating: 4.8, reviewCount: 124, about: { uz: "Markaziy restoran", ru: "Центральный ресторан" }, amenities: [], isVerified: true },
  { id: "v3", slug: "royal-chodir", name: "Royal Chodir", type: "tent" as VenueType, city: "toshkent" as any, address: { uz: "Toshkent, Chilonzor", ru: "Ташкент, Чиланзар" }, coverImage: "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=800&q=80", gallery: [], capacity: { min: 200, max: 1200 }, pricePerPerson: 80000, currency: "UZS" as const, rating: 4.7, reviewCount: 203, about: { uz: "Zamonaviy chodirlar", ru: "Современные шатры" }, amenities: [], isVerified: true },
  { id: "v4", slug: "garden-veranda", name: "Garden Veranda", type: "veranda" as VenueType, city: "toshkent" as any, address: { uz: "Toshkent, Mirzo Ulug'bek", ru: "Ташкент, Мирзо-Улугбек" }, coverImage: "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?w=800&q=80", gallery: [], capacity: { min: 80, max: 300 }, pricePerPerson: 120000, currency: "UZS" as const, rating: 4.6, reviewCount: 56, about: { uz: "Bog'dagi veranda", ru: "Веранда в sa'du" }, amenities: [], isVerified: false },
  { id: "v5", slug: "country-paradise", name: "Country Paradise", type: "country_club" as VenueType, city: "toshkent" as any, address: { uz: "Toshkent viloyati, Zangiota", ru: "Ташкентская область, Зангиата" }, coverImage: "https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=800&q=80", gallery: [], capacity: { min: 100, max: 500 }, pricePerPerson: 180000, currency: "UZS" as const, rating: 4.9, reviewCount: 45, about: { uz: "Dam olish maskani", ru: "Загородный клуб" }, amenities: [], isVerified: true },
  { id: "v6", slug: "loft-space", name: "Loft Space Tashkent", type: "loft" as VenueType, city: "toshkent" as any, address: { uz: "Toshkent, Shayxontohur", ru: "Ташкент, Шайхантахур" }, coverImage: "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=800&q=80", gallery: [], capacity: { min: 30, max: 150 }, priceFlat: 5000000, currency: "UZS" as const, rating: 4.5, reviewCount: 23, about: { uz: "Zamonaviy loft", ru: "Современный лофт" }, amenities: [], isVerified: true },
];

// ─── LOCAL HIGH-END VENDOR CARD (YO'NALISH KOORDINATASI TO'Y TURI BILAN BIRGA TUZATILDI) ───
function LocalVenueCard({ venue }: { venue: Venue }) {
  const { locale } = useAppStore();
  const { toggle, has } = useFavoritesStore();
  const t = VL[locale];
  const isFav = has(venue.id);

  const price = new Intl.NumberFormat("uz-UZ").format(venue.pricePerPerson || 0);

  return (
    /* Yo'nalish xatosi (404) papka tuzilishingizga moslab /venues/[type]/[slug] ko'rinishida to'liq tuzatildi */
    <Link href={`/venues/${venue.type}/${venue.slug}`} className="group block h-full">
      <div className="bg-white h-full flex flex-col rounded-[2rem] border border-green-100/40 overflow-hidden transition-all duration-500 hover:-translate-y-2 hover:shadow-[0_20px_50px_rgba(34,197,94,0.06)] hover:border-green-300">

        {/* Image Frame */}
        <div className="relative h-56 overflow-hidden bg-neutral-50 shrink-0 p-1">
          <div className="relative w-full h-full rounded-[1.8rem] overflow-hidden">
            <Image src={venue.coverImage} alt={venue.name} fill
              className="object-cover transition-transform duration-750 ease-[0.16,1,0.3,1] group-hover:scale-105"
              sizes="(max-width:640px) 100vw, (max-width:1024px) 50vw, 33vw"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/40 via-transparent to-transparent opacity-85" />
          </div>

          {/* Verified Badge */}
          {venue.isVerified && (
            <div className="absolute top-4 left-4 z-10">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-600/95 backdrop-blur-sm text-[10px] font-bold text-white shadow-xs">
                <BadgeCheck size={11} className="text-white" /> Tasdiqlangan
              </span>
            </div>
          )}

          {/* Favorite heart */}
          <button
            onClick={(e) => { e.preventDefault(); toggle(venue.id); }}
            className={cn(
              "absolute top-4 right-4 w-8.5 h-8.5 rounded-full backdrop-blur-sm flex items-center justify-center transition-all duration-300 active:scale-90 z-10 shadow-xs",
              isFav ? "bg-white text-rose-500" : "bg-black/20 text-white border border-white/10"
            )}
            aria-label="Saqlash"
          >
            <Heart size={14} className={isFav ? "fill-current" : ""} />
          </button>

          {/* Type Badge & Rating */}
          <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between z-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 backdrop-blur-md text-[10px] font-bold text-neutral-850 shadow-sm uppercase tracking-wider">
              <span className="scale-90 opacity-80">{VENUE_TYPE_ICONS[venue.type]}</span>
              <span>{venue.type}</span>
            </span>
            <div className="flex items-center gap-0.5 px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-md shadow-sm">
              <Star size={11} className="text-green-500 fill-green-500" />
              <span className="text-[10px] font-bold text-neutral-850">{venue.rating}</span>
            </div>
          </div>
        </div>

        {/* Card Body */}
        <div className="p-6 flex flex-col flex-grow justify-between">
          <div>
            <h3 className="font-sans font-bold text-neutral-900 text-base mb-1.5 group-hover:text-green-700 transition-colors duration-300">
              {venue.name}
            </h3>
            <div className="flex items-center gap-1 mb-5">
              <MapPin size={12} className="text-neutral-400 shrink-0" />
              <span className="text-xs font-semibold text-neutral-450 capitalize">{venue.city}</span>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-green-100/40">
            <div className="flex items-center gap-1.5 text-xs font-bold text-neutral-555">
              <Users size={13} className="text-neutral-400" />
              {venue.capacity.min}–{venue.capacity.max} {t.person}
            </div>
            <div className="text-right">
              <p className="text-[10px] text-neutral-400 font-bold">{t.from}</p>
              <p className="font-sans font-black text-base text-neutral-955 tracking-tight leading-none">
                {price} <span className="text-xs font-bold text-green-600">UZS</span>
              </p>
            </div>
          </div>
        </div>

      </div>
    </Link>
  );
}

// ─── LOCAL CARD SKELETON ─────────────────────────────────────────────
function LocalVenueCardSkeleton() {
  return (
    <div className="bg-white rounded-[2rem] border border-green-100/40 overflow-hidden animate-pulse">
      <div className="h-56 bg-neutral-100 m-1 rounded-[1.8rem]" />
      <div className="p-6 space-y-4">
        <div className="h-4 bg-neutral-100 rounded w-3/5" />
        <div className="h-3 bg-neutral-100 rounded w-2/5" />
        <div className="h-px bg-neutral-50 mt-2" />
        <div className="flex justify-between items-center">
          <div className="h-3 bg-neutral-100 rounded w-1/4" />
          <div className="h-5 bg-neutral-100 rounded w-1/3" />
        </div>
      </div>
    </div>
  );
}

// Slayd yuklanish animatsiyasi variantlari
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.05,
    },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 35, scale: 0.98 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: "spring",
      stiffness: 80,
      damping: 18,
    },
  },
};

// ─── Main Component (VenuesPage) ─────────────────────────────────────
export default function VenuesPage() {
  const { locale } = useAppStore();
  const [filters, setFilters] = useState<VenueCatalogFilters>({ page: 1, limit: 12 });

  const typeLabels = VENUE_TYPE_LABELS[locale];
  const cityLabels = CITIES_LABELS[locale];

  const { data, isLoading } = useQuery({
    queryKey: ["venues", filters],
    queryFn: () => venuesApi.list(filters as any).then((r) => r.data as Pick<PaginatedResponse<Venue>, "items" | "total">),
    placeholderData: { items: MOCK_VENUES, total: MOCK_VENUES.length },
  });

  const venues = data?.items || MOCK_VENUES;
  const total = data?.total || MOCK_VENUES.length;

  const L = locale === "uz"
    ? {
        eyebrow: "To'yxonalar",
        title: "Toshkent va viloyatlardagi to'y joylari",
        subtitle: `${total} ta to'y o'tkazish joyi topildi`,
        allTypes: "Barcha turlar",
        filters: "Filtrlar",
        capacity: "Sig'im",
        price: "Narx",
        guest: "mehmon",
        loadMore: "Ko'proq",
      }
    : {
        eyebrow: "Площадки",
        title: "Свадебные площадки в Узбекистане",
        subtitle: `Найдено ${total} мест для проведения свадьбы`,
        allTypes: "Все типы",
        filters: "Фильтры",
        capacity: "Вместимость",
        price: "Цена",
        guest: "гостей",
        loadMore: "Ещё",
      };

  return (
    /* pt-0 qilib o'rnatildi - tepadagi oq bo'shliq butunlay yo'qoldi */
    <div className="min-h-screen bg-[#FAF9F6] pt-0">
      
      {/* ─── HERO BANNER ─── */}
      <div className="relative h-64 md:h-80 bg-zinc-950 overflow-hidden select-none">
        <div 
          className="absolute inset-0 bg-cover bg-center opacity-45 transition-transform duration-1000" 
          style={{ backgroundImage: "url('https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=1400&q=60')" }} 
        />
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/25 to-transparent" />
        
        <div className="relative h-full flex items-end max-w-7xl mx-auto px-5 lg:px-8 pb-8 pt-20 z-10">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-green-500/10 border border-green-500/20 text-xs font-bold text-green-400 tracking-wider uppercase mb-3.5 select-none">
              <Sparkles className="text-green-500 animate-pulse" size={11} />
              {L.eyebrow}
            </span>
            {/* Geist Black o'ta zich, qalin sarlavha */}
            <h1 className="font-sans font-black text-3xl md:text-5xl lg:text-6xl text-white tracking-tighter leading-[0.95] mb-3">{L.title}</h1>
            <p className="font-sans text-xs md:text-sm font-semibold text-zinc-450">{L.subtitle}</p>
          </div>
        </div>
      </div>

      {/* Rasm va filtrlar orasidagi chekinish silliq zichlashtirildi */}
      <div className="max-w-7xl mx-auto px-5 lg:px-8 pt-8 pb-12 relative z-10">
        
        {/* To'yxona turlari tablari (Dynamic Island bento capsule, rounded-2xl) */}
        <div className="flex items-center p-1.5 rounded-2xl shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_8px_30px_rgba(0,0,0,0.04)] backdrop-blur-xl bg-white/75 border border-neutral-100 max-w-full overflow-x-auto scrollbar-none whitespace-nowrap gap-1.5 mb-6">
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => setFilters((p) => ({ ...p, type: undefined }))}
            className={cn(
              "flex-shrink-0 px-4 py-2 rounded-xl text-xs font-bold transition-all duration-300",
              !filters.type 
                ? "bg-green-600 text-white shadow-lg shadow-green-500/10" 
                : "text-neutral-500 hover:text-green-655 hover:bg-green-50/70"
            )}
          >
            {L.allTypes}
          </motion.button>
          
          {VENUE_TYPES.map((type, i) => (
            <div key={type} className="flex items-center shrink-0">
              {i >= 0 && <div className="w-[1px] h-3.5 bg-neutral-200/80 mx-1" />}
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => setFilters((p) => ({ ...p, type: p.type === type ? undefined : type }))}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all duration-300 group",
                  filters.type === type 
                    ? "bg-green-600 text-white shadow-lg shadow-green-500/10" 
                    : "text-neutral-550 hover:text-green-700 hover:bg-green-50/70"
                )}
              >
                <span className={cn(
                  "scale-90 transition-transform duration-200 group-hover:scale-105 shrink-0",
                  filters.type === type ? "text-white" : "text-neutral-450 group-hover:text-green-600"
                )}>
                  {VENUE_TYPE_ICONS[type]}
                </span>
                <span>{typeLabels[type]}</span>
              </motion.button>
            </div>
          ))}
        </div>

        {/* Shaharlar bo'yicha tezkor och yashil chiplar */}
        <div className="flex gap-1.5 flex-wrap mb-10 px-1 select-none">
          {Object.entries(cityLabels).map(([key, label]) => (
            <motion.button
              key={key}
              whileTap={{ scale: 0.97 }}
              onClick={() => setFilters((p) => ({ ...p, city: p.city === key as any ? undefined : key as any }))}
              className={cn(
                "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-bold transition-all duration-300 shadow-sm",
                filters.city === key 
                  ? "bg-[#1c241e] border-[#1c241e] text-white shadow-md shadow-green-950/10" 
                  : "border-neutral-200 text-neutral-555 bg-white hover:border-green-200/50 hover:text-green-650"
              )}
            >
              <MapPin size={11} className={cn("shrink-0", filters.city === key ? "text-green-500" : "text-neutral-400")} />
              <span>{label}</span>
            </motion.button>
          ))}
        </div>

        {/* To'yxonalar ro'yxati */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {Array.from({ length: 6 }).map((_, i) => <LocalVenueCardSkeleton key={i} />)}
          </div>
        ) : (
          <>
            <motion.div 
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-40px" }}
              variants={containerVariants}
            >
              {venues.map((v) => (
                <motion.div key={v.id} variants={cardVariants}>
                  <LocalVenueCard venue={v} />
                </motion.div>
              ))}
            </motion.div>
            
            {/* Natija topilmagan holat */}
            {venues.length === 0 && (
              <div className="text-center py-20 bg-white border border-green-100/40 rounded-3xl p-8 shadow-xl shadow-green-950/[0.01]">
                <div className="w-14 h-14 rounded-2xl bg-green-500/5 border border-green-100/50 flex items-center justify-center text-green-600 mx-auto mb-4 select-none shadow-xs">
                  <Building size={20} />
                </div>
                {/* Geist Black qalin sarlavha */}
                <h3 className="font-sans font-black text-xl text-neutral-850 tracking-tight mb-2 uppercase select-none">
                  {locale === "uz" ? "To'y joyi topilmadi" : "Ничего не найдено"}
                </h3>
                <p className="font-sans text-xs sm:text-sm text-neutral-500 max-w-xs mx-auto leading-normal">
                  {locale === "uz" ? "Qidiruv parametrlarini yoki joy turini o'zgartirib qayta urinib ko'ring" : "Попробуйте изменить параметры поиска или тип площадки"}
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}