"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  Star, MapPin, Users, ChevronLeft, Heart, Share2,
  Check, Phone, Send, Clock, Car, Wifi, Music,
  Utensils, Camera, BadgeCheck, ExternalLink,
  Snowflake, Video, Sparkles, Trees, Crown, GlassWater, Quote, X, ArrowRight,
  type LucideIcon,
} from "lucide-react";
import { motion, AnimatePresence, useScroll, useSpring, useTransform } from "framer-motion";
import { useAppStore, useFavoritesStore } from "@/lib/store";
import { cn, formatPrice, VENUE_TYPE_ICONS } from "@/lib/utils";

// Qulayliklar uchun Lucide ikonkalar xaritasi
const AMENITIES_ICONS: Record<string, LucideIcon> = {
  parking: Car,
  wifi: Wifi,
  sound: Music,
  kitchen: Utensils,
  ac: Snowflake,
  screen: Video,
  room: Sparkles,
  garden: Trees,
};

// To'y kuni rejasi uchun Lucide ikonkalar xaritasi
const EVENT_FLOW_ICONS: Record<string, LucideIcon> = {
  dress: Crown,
  marriage: Heart,
  photos: Camera,
  banquet: GlassWater,
  end: Sparkles,
};

const MOCK_VENUE = {
  id: "v1", slug: "grand-mir-hotel", name: "Grand Mir Hotel & Conference",
  type: "hotel" as const, city: "toshkent",
  address: { uz: "Toshkent sh., Yunusobod tumani, Amir Temur ko'chasi, 107B", ru: "г.Ташкент, Юнусабадский р-н, ул.Амира Темура, 107Б" },
  coordinates: { lat: 41.2995, lng: 69.2401 },
  coverImage: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=1200&q=80",
  gallery: [
    "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=1200&q=80",
    "https://images.unsplash.com/photo-1537047902294-62a40c20a6ae?w=1200&q=80",
    "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=1200&q=80",
    "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?w=1200&q=80",
    "https://images.unsplash.com/photo-1606216794074-735e91aa2c92?w=1200&q=80",
    "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=1200&q=80",
  ],
  capacity: { min: 100, max: 600 },
  pricePerPerson: 150000,
  currency: "UZS" as const,
  rating: 4.9, reviewCount: 87,
  about: {
    uz: "Grand Mir Hotel — Toshkentning eng nufuzli to'y va anjuman markazlaridan biri. Zamonaviy dizayn, professional xizmat va qulay joylashuvi bilan sizning to'yingizni unutilmas qiladi. Mehmonxonamizda 600 nafargacha mehmon qabul qilish imkoniyati mavjud.",
    ru: "Grand Mir Hotel — один из самых престижных свадебных и конференц-центров Ташкента. Современный дизайн, профессиональный сервис и удобное расположение сделают вашу свадьбу незабываемой.",
  },
  amenities: [
    { id: "a1", iconKey: "parking", label: { uz: "Bepul avtoturargoh (200 joy)", ru: "Бесплатная парковка (200 мест)" } },
    { id: "a2", iconKey: "wifi", label: { uz: "Tezkor Wi-Fi", ru: "Быстрый Wi-Fi" } },
    { id: "a3", iconKey: "sound", label: { uz: "Professional ovoz tizimi", ru: "Профессиональная звукотехника" } },
    { id: "a4", iconKey: "kitchen", label: { uz: "O'z oshpazlar guruhi", ru: "Собственная поварская команда" } },
    { id: "a5", iconKey: "ac", label: { uz: "Konditsioner", ru: "Кондиционирование" } },
    { id: "a6", iconKey: "screen", label: { uz: "Proyektor va ekran", ru: "Проектор и экран" } },
    { id: "a7", iconKey: "room", label: { uz: "Kelin xonasi", ru: "Комната невесты" } },
    { id: "a8", iconKey: "garden", label: { uz: "Bog' va veranda", ru: "Сад и веранда" } },
  ],
  eventFlow: [
    { time: "14:00", title: { uz: "Kelinni kutib olish", ru: "Встреча невесты" }, location: { uz: "Asosiy darvoza", ru: "Главный вход" }, iconKey: "dress" },
    { time: "15:00", title: { uz: "Nikoh marosimi", ru: "Церемония бракосочетания" }, location: { uz: "Bog' maydoni", ru: "Садовая площадка" }, iconKey: "marriage" },
    { time: "17:00", title: { uz: "Foto-sessiya", ru: "Фотосессия" }, location: { uz: "Bog' va lobby", ru: "Сад и лобби" }, iconKey: "photos" },
    { time: "18:30", title: { uz: "Ziyofat boshlanishi", ru: "Начало банкета" }, location: { uz: "Grand Zal", ru: "Гранд-Зал" }, iconKey: "banquet" },
    { time: "23:00", title: { uz: "Ziyofat yakunlanishi", ru: "Окончание банкета" }, location: { uz: "Grand Zal", ru: "Гранд-Зал" }, iconKey: "end" },
  ],
  parkingSlots: 200,
  isVerified: true,
};

const MOCK_REVIEWS = [
  { id: "r1", author: "Dilnoza & Sardor", rating: 5, date: "2024-06-15", text: { uz: "Grand Mir'da o'tkazilgan to'yimiz hayotimizning eng yaxshi kuyi bo'ldi. Xizmat yuqori darajada!", ru: "Свадьба в Grand Mir стала лучшим днём нашей жизни. Сервис на высшем уровне!" }, avatar: "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=80&q=80" },
  { id: "r2", author: "Mohira & Firdavs", rating: 5, date: "2024-05-20", text: { uz: "Ovqatlar juda mazali, xodimlar juda yaxshi munosabatda bo'lishdi.", ru: "Еда очень вкусная, персонал был очень внимательным." }, avatar: "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=80&q=80" },
];

type VenueTab = "about" | "gallery" | "flow" | "reviews";

// Local Card Components for robust compilation
const LocalCard = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={cn("rounded-3xl border border-green-100/40 bg-white shadow-xl shadow-green-950/[0.015]", className)}>{children}</div>
);
const LocalCardContent = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={cn("p-6 md:p-8", className)}>{children}</div>
);

export default function VenueDetailPage() {
  const params = useParams();
  const { locale } = useAppStore();
  const { toggle, has } = useFavoritesStore();
  
  const [activeTab, setActiveTab] = useState<VenueTab>("about");
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [dragConstraints, setDragConstraints] = useState({ left: 0, right: 0 });
  
  const tabsContainerRef = useRef<HTMLDivElement>(null);
  const tabsTrackRef = useRef<HTMLDivElement>(null);
  const venue = MOCK_VENUE;

  useEffect(() => {
    setMounted(true);
  }, []);

  // Drag cheklovlarini (Constraints) hisoblash
  useEffect(() => {
    if (tabsContainerRef.current && tabsTrackRef.current) {
      const containerWidth = tabsContainerRef.current.offsetWidth;
      const trackWidth = tabsTrackRef.current.scrollWidth;
      const minLeft = trackWidth > containerWidth ? containerWidth - trackWidth : 0;
      setDragConstraints({ left: minLeft, right: 0 });
    }
  }, [mounted, locale]);

  const isFav = mounted ? has(venue.id) : false;

  const L = locale === "uz"
    ? {
        back: "Orqaga", about: "Haqida", gallery: "Galereya",
        flow: "To'y kuni rejasi", reviews: "Sharhlar",
        capacity: "Sig'im", perPerson: "kishi boshiga", parking: "Avtoturargoh",
        amenities: "Mavjud qulayliklar", bookNow: "Band qilish",
        showPhone: "Telefon ko'rsatish", sendInquiry: "So'rov yuborish",
        verified: "Tasdiqlangan",
        locationMap: "Joylashuv xaritasi",
        minCap: "Minimal sig'im", maxCap: "Maksimal sig'im",
        guestLabel: "mehmon", slotLabel: "joy"
      }
    : {
        back: "Назад", about: "О месте", gallery: "Галерея",
        flow: "День свадьбы", reviews: "Отзывы",
        capacity: "Вместимость", perPerson: "на человека", parking: "Парковка",
        amenities: "Удобства площадки", bookNow: "Забронировать",
        showPhone: "Показать телефон", sendInquiry: "Отправить заявку",
        verified: "Проверено",
        locationMap: "Карта местоположения",
        minCap: "Мин. вместимость", maxCap: "Макс. вместимость",
        guestLabel: "гостей", slotLabel: "мест"
      };

  const TABS: { id: VenueTab; label: string }[] = [
    { id: "about", label: L.about },
    { id: "gallery", label: L.gallery },
    { id: "flow", label: L.flow },
    { id: "reviews", label: `${L.reviews} (${venue.reviewCount})` },
  ];

  return (
    <>
      <div className="min-h-screen bg-[#FAF9F6] pt-0 pb-16"> 
        
        {/* MOBIL EKRANLAR UCHUN: Rasm (Mobile Only) */}
        <div className="relative h-72 md:hidden">
          <Image src={venue.coverImage} alt={venue.name} fill priority className="object-cover select-none" />
          <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/70 via-transparent to-transparent opacity-95" />

          {/* Orqaga qaytish */}
          <Link href="/venues" className="absolute top-5 left-5 inline-flex items-center gap-1.5 bg-white/95 backdrop-blur-sm rounded-full px-3 py-1.5 text-xs font-bold text-neutral-800 shadow-sm active:scale-95 transition-transform">
            <ChevronLeft size={13} />
            <span>{L.back}</span>
          </Link>
          
          {/* Saqlash */}
          <div className="absolute top-5 right-5 flex gap-2">
            <button 
              onClick={() => toggle(venue.id)} 
              className={cn(
                "w-8.5 h-8.5 rounded-full flex items-center justify-center backdrop-blur-sm border transition-all duration-300 shadow-md active:scale-90", 
                isFav ? "bg-white text-rose-500 border-white" : "bg-black/25 border-white/15 text-white"
              )}
            >
              <Heart size={14} fill={isFav ? "currentColor" : "none"} />
            </button>
          </div>
        </div>

        {/* KOMPYUTER EKRANLARI UCHUN: Sarlavha paneli (Kenglik max-w-7xl ga o'tkazildi) */}
        <div className="hidden md:block bg-[#FAF9F6] border-b border-[#EAE6DF]/60 py-10">
          <div className="max-w-7xl mx-auto px-5 lg:px-8">
            {/* Orqaga linki */}
            <Link href="/venues" className="inline-flex items-center gap-1 text-xs font-bold text-neutral-455 hover:text-green-600 transition-colors mb-6 group">
              <ChevronLeft size={14} className="group-hover:-translate-x-0.5 transition-transform" />
              <span>{L.back}</span>
            </Link>

            <div className="flex items-start justify-between gap-6">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-green-600 flex shrink-0 bg-green-500/10 border border-green-500/20 rounded-lg p-1.5 shadow-xs">
                    {VENUE_TYPE_ICONS[venue.type]}
                  </span>
                  {venue.isVerified && <BadgeCheck size={18} className="text-green-655" />}
                </div>
                <h1 className="font-sans font-black text-3xl xl:text-4xl text-neutral-900 tracking-tighter leading-none">{venue.name}</h1>
                
                <div className="flex items-center gap-3.5 mt-4">
                  <div className="flex items-center gap-1">
                    <Star size={13} className="fill-green-500 text-green-500" />
                    <span className="font-sans font-bold text-neutral-800 text-sm">{venue.rating}</span>
                    <span className="text-neutral-400 text-xs font-semibold">({venue.reviewCount})</span>
                  </div>
                  <span className="text-neutral-200 text-xs">•</span>
                  <div className="flex items-center gap-1 text-neutral-500 text-xs font-semibold">
                    <MapPin size={12} className="text-green-600" />
                    <span>{venue.address[locale]}</span>
                  </div>
                </div>
              </div>

              {/* Saqlash va ulashish */}
              <div className="flex gap-2">
                <button 
                  onClick={() => toggle(venue.id)} 
                  className={cn(
                    "w-11 h-11 rounded-full flex items-center justify-center border transition-all duration-300 shadow-sm active:scale-95",
                    isFav 
                      ? "bg-white text-rose-500 border-green-200" 
                      : "bg-white border-neutral-200 text-neutral-555 hover:text-green-600 hover:border-green-300"
                  )}
                >
                  <Heart size={16} fill={isFav ? "currentColor" : "none"} />
                </button>
                <button className="w-11 h-11 rounded-full bg-white border border-neutral-200 text-neutral-555 hover:text-green-600 hover:border-green-300 transition-all duration-300 shadow-sm flex items-center justify-center active:scale-95">
                  <Share2 size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ─── MAIN INFO LAYOUT (Kenglik max-w-7xl ga o'tkazildi) ─── */}
        <div className="max-w-7xl mx-auto px-5 lg:px-8 py-8 relative z-10">
          
          {/* Mobil sarlavha */}
          <div className="md:hidden mb-6">
            <h1 className="font-sans font-black text-2xl text-neutral-900 tracking-tighter leading-tight mb-2">{venue.name}</h1>
            <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-400 font-bold">
              <div className="flex items-center gap-1">
                <Star size={13} className="fill-green-500 text-green-500" />
                <span className="text-neutral-700">{venue.rating} ({venue.reviewCount})</span>
              </div>
              <span>•</span>
              <div className="flex items-center gap-1 truncate max-w-[200px]">
                <MapPin size={12} className="text-green-500" />
                <span>{venue.address[locale]}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Chap tomon: Tab menyulari va ma'lumotlar (lg:col-span-8) */}
            <div className="lg:col-span-8 space-y-6">
              
              {/* Tezkor qulayliklar nishonlari */}
              <div className="flex gap-2 mb-4 flex-wrap select-none">
                <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-green-50/50 border border-green-100/30 text-xs font-bold text-green-700">
                  <Users size={13} className="text-green-600" />
                  <span>{venue.capacity.min}–{venue.capacity.max} {locale === "uz" ? "mehmon" : "гостей"}</span>
                </div>
                {venue.parkingSlots && (
                  <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-green-50/50 border border-green-100/30 text-xs font-bold text-green-700">
                    <Car size={13} className="text-green-600" />
                    <span>{locale === "uz" ? `${venue.parkingSlots} avtoturargoh` : `Парковка ${venue.parkingSlots} мест`}</span>
                  </div>
                )}
                {venue.isVerified && (
                  <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-green-500/10 border border-green-500/20 text-[10px] font-black text-green-600 uppercase tracking-wide">
                    <Check size={11} /> 
                    <span>{L.verified}</span>
                  </div>
                )}
              </div>

              {/* TABS PANEL (TUGMALAR BOSILADIGAN QILINDI) */}
              <div className="bg-white border border-green-100/40 rounded-3xl overflow-hidden shadow-xl shadow-green-950/[0.01]">
                <div 
                  ref={tabsContainerRef} 
                  className="relative overflow-hidden bg-neutral-50/10 border-b border-neutral-100 cursor-grab active:cursor-grabbing select-none"
                >
                  <motion.div
                    ref={tabsTrackRef}
                    drag="x"
                    dragConstraints={dragConstraints}
                    dragElastic={0.1}
                    className="flex flex-nowrap whitespace-nowrap"
                  >
                    {TABS.map(tab => (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={cn(
                          "flex-shrink-0 px-6 py-4 text-[13px] font-black transition-all border-b-2 -mb-px tracking-wider uppercase shrink-0 select-none cursor-pointer",
                          activeTab === tab.id 
                            ? "border-green-655 text-green-700 bg-white" 
                            : "border-transparent text-neutral-455 hover:text-neutral-750"
                        )}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </motion.div>
                </div>

                <div className="p-6">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeTab}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -15 }}
                      transition={{ duration: 0.3, ease: "easeOut" }}
                    >
                      {/* HAQIDA TABI */}
                      {activeTab === "about" && (
                        <div className="space-y-6">
                          <p className="font-sans text-neutral-600 text-sm xl:text-base leading-relaxed">
                            {venue.about[locale]}
                          </p>
                          
                          <div className="pt-6 border-t border-neutral-100">
                            <h3 className="font-sans font-black text-neutral-455 text-[10px] uppercase tracking-widest mb-4">{L.amenities}</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                              {venue.amenities.map(a => {
                                const AmenityIcon = AMENITIES_ICONS[a.iconKey] || Sparkles;
                                return (
                                  <div key={a.id} className="flex items-center gap-3 p-3.5 bg-[#FAF9F6] border border-green-100/30 rounded-2xl hover:border-green-300 transition-colors">
                                    <span className="text-green-600 shrink-0 scale-95"><AmenityIcon size={16} /></span>
                                    <span className="font-sans text-xs font-bold text-neutral-800 leading-tight">{a.label[locale]}</span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* GALEREYA TABI */}
                      {activeTab === "gallery" && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                          {venue.gallery.map((img, i) => (
                            <button key={i} onClick={() => setLightbox(img)} className="aspect-square rounded-2xl overflow-hidden group relative border border-neutral-100 active:scale-95 transition-all">
                              <Image src={img} alt="" fill className="object-cover transition-transform duration-300 group-hover:scale-105" />
                            </button>
                          ))}
                        </div>
                      )}

                      {/* TO'Y KUNI REJASI TABI */}
                      {activeTab === "flow" && (
                        <div className="relative">
                          {/* Liniya */}
                          <div className="absolute left-[21px] top-6 bottom-6 w-0.5 bg-neutral-100" />
                          
                          <div className="space-y-6">
                            {venue.eventFlow?.map((step, i) => {
                              const FlowIcon = EVENT_FLOW_ICONS[step.iconKey] || Sparkles;
                              return (
                                <div key={i} className="flex gap-4 relative z-10">
                                  <div className="w-11 h-11 rounded-2xl bg-white border border-neutral-200/60 shadow-sm flex items-center justify-center text-green-600 shrink-0">
                                    <FlowIcon size={16} />
                                  </div>
                                  <div className="flex-1 pb-1">
                                    <div className="flex items-center gap-2 mb-1">
                                      <span className="font-sans font-black text-green-700 text-xs bg-green-500/10 px-2.5 py-0.5 rounded-lg border border-green-500/20 leading-none">{step.time}</span>
                                      <h4 className="font-sans font-bold text-sm text-neutral-800">{step.title[locale]}</h4>
                                    </div>
                                    <div className="flex items-center gap-1 text-[10px] font-sans font-bold text-neutral-400">
                                      <MapPin size={10} />
                                      <span>{step.location[locale]}</span>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* MIJOZLAR SHARHLARI TABI */}
                      {activeTab === "reviews" && (
                        <div className="space-y-4">
                          {MOCK_REVIEWS.map((rev) => (
                            <div key={rev.id} className="p-4 bg-[#FAF9F6] border border-green-100/30 rounded-2xl">
                              <div className="flex items-center gap-3 mb-3.5">
                                <Image src={rev.avatar} alt={rev.author} width={34} height={34} className="rounded-full object-cover shrink-0" />
                                <div>
                                  <p className="font-sans font-bold text-neutral-855 text-xs">{rev.author}</p>
                                  <div className="flex gap-0.5 mt-0.5">
                                    {Array.from({ length: 5 }).map((_, i) => (
                                      <Star key={i} size={11} className={i < rev.rating ? "fill-green-500 text-green-500" : "text-neutral-200 fill-neutral-200"} />
                                    ))}
                                  </div>
                                </div>
                              </div>
                              <p className="font-sans text-xs xl:text-sm text-neutral-500 leading-normal px-1 italic">
                                <Quote size={12} className="inline mr-1 text-neutral-300 transform -translate-y-0.5" />
                                {rev.text[locale]}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>

              {/* JONLI GOOGLE MAPS XARITASI */}
              <div className="bg-white border border-green-100/40 rounded-3xl p-6 shadow-xl shadow-green-950/[0.01]">
                <h3 className="font-sans font-black text-neutral-455 text-[10px] uppercase tracking-widest mb-4">
                  {L.locationMap}
                </h3>
                <div className="relative w-full h-[320px] rounded-2xl overflow-hidden border border-neutral-100 shadow-inner">
                  <iframe
                    src={`https://maps.google.com/maps?q=${venue.coordinates.lat},${venue.coordinates.lng}&z=15&output=embed`}
                    className="absolute inset-0 w-full h-full border-0"
                    allowFullScreen
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
                <div className="flex items-center gap-2 mt-3.5 text-xs text-neutral-555 font-medium select-none">
                  <MapPin size={13} className="text-green-600 shrink-0" />
                  <span>{venue.address[locale]}</span>
                </div>
              </div>
            </div>

            {/* O'ng tomon: Buyurtma va Band qilish paneli (Sidebar) (lg:col-span-4) */}
            <div className="lg:col-span-4">
              <div className="bg-white border border-green-100/40 rounded-[2rem] p-6 sticky top-[100px] shadow-xl shadow-green-950/[0.015]">
                
                {/* Narx qutisi */}
                <div className="mb-5 pb-5 border-b border-neutral-100 select-none">
                  <p className="text-[10px] font-sans font-black text-neutral-455 uppercase tracking-widest mb-1.5">{L.perPerson}</p>
                  <p className="font-sans font-black text-2xl xl:text-3xl text-neutral-900 leading-none">
                    {formatPrice(venue.pricePerPerson || 0, venue.currency, locale)}
                  </p>
                  <p className="text-[10px] font-sans font-bold text-neutral-400 uppercase tracking-wide mt-2.5">
                    {venue.capacity.min}–{venue.capacity.max} {locale === "uz" ? "mehmon" : "гостей"}
                  </p>
                </div>

                {/* SIG'IM VA AVTOTURARGOH BENТO VIDJETLARI */}
                <div className="space-y-2.5 mb-6">
                  {[
                    { icon: Users, label: L.minCap, val: `${venue.capacity.min}`, desc: L.guestLabel },
                    { icon: Users, label: L.maxCap, val: `${venue.capacity.max}`, desc: L.guestLabel },
                    { icon: Car, label: L.parking, val: `${venue.parkingSlots}`, desc: L.slotLabel },
                  ].map((row) => {
                    const RowIcon = row.icon;
                    return (
                      <div 
                        key={row.label} 
                        className="flex items-center justify-between p-3.5 bg-[#FAF9F6] border border-green-100/20 hover:border-green-300 rounded-2xl transition-all duration-300 group/row"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8.5 h-8.5 rounded-xl bg-green-500/5 border border-green-100/50 flex items-center justify-center shrink-0 group-hover/row:bg-green-500/10 transition-colors">
                            <RowIcon size={14} className="text-green-600" />
                          </div>
                          <span className="text-xs font-bold text-neutral-500 select-none">{row.label}</span>
                        </div>
                        <div className="text-right select-none">
                          <span className="text-sm font-black text-neutral-855 block leading-none">{row.val}</span>
                          <span className="text-[9px] font-bold text-neutral-400 uppercase tracking-wide mt-1 block leading-none">{row.desc}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Aloqa tugmalari */}
                <div className="space-y-3">
                  <motion.button 
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    className="w-full py-4 bg-green-600 hover:bg-green-700 text-white font-bold text-sm rounded-xl shadow-lg shadow-green-500/10 transition-colors duration-300"
                  >
                    {L.bookNow}
                  </motion.button>
                  <motion.button 
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    className="w-full py-3.5 bg-transparent border-2 border-green-600 hover:bg-green-50/40 text-green-700 font-bold text-sm rounded-xl transition-colors"
                  >
                    {L.sendInquiry}
                  </motion.button>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* Rasm yorug'lik qutisi (Lightbox Overlay) */}
      {lightbox && (
        <div className="fixed inset-0 bg-neutral-950/95 z-[250] flex items-center justify-center p-4 animate-fade-in" onClick={() => setLightbox(null)}>
          <button className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-white/20 transition-colors">
            <X size={20} />
          </button>
          <img src={lightbox} alt="" className="max-w-full max-h-full rounded-2xl object-contain shadow-2xl" />
        </div>
      )}
    </>
  );
}