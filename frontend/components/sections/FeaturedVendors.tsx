"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Star, MapPin, BadgeCheck, Heart, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { useAppStore, useFavoritesStore } from "@/lib/store";
import { vendorsApi } from "@/lib/api";
import { Vendor } from "@/types";
import { cn } from "@/lib/utils";

// ─── i18n ────────────────────────────────────────────────────────────
const L = {
  uz: {
    eyebrow:  "Tavsiya etiladi",
    title:    "Tanlangan mutaxassislar",
    subtitle: "Mijozlar eng yuqori baho bergan xizmat ko'rsatuvchilar",
    seeAll:   "Barcha mutaxassislar",
    review:   "ta sharh",
    from:     "dan",
    verified: "Tasdiqlangan",
    catLabels: {
      photographer: "Fotograf", toastmaster: "Boshlovchi",
      videographer: "Videograf", stylist: "Stilist",
      confectioner: "Qandolatchi", dj: "DJ",
      decor: "Dekor", cover_band: "Kaver-guruh",
    },
  },
  ru: {
    eyebrow:  "Рекомендуем",
    title:    "Избранные специалисты",
    subtitle: "Специалисты с наивысшими оценками от клиентов",
    seeAll:   "Все специалисты",
    review:   "отзывов",
    from:     "от",
    verified: "Проверен",
    catLabels: {
      photographer: "Фотограф",  toastmaster: "Ведущий",
      videographer: "Видеограф", stylist: "Стилист",
      confectioner: "Кондитер",  dj: "DJ",
      decor: "Декор",            cover_band: "Кавер-группа",
    },
  },
} as const;

// ─── Mock data ────────────────────────────────────────────────────────
const MOCK: Vendor[] = [
  { id:"1", slug:"aziza-karimova-foto", name:"Aziza Karimova", category:"photographer", city:"toshkent",
    avatar:"https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80",
    banner:"https://images.unsplash.com/photo-1606216794074-735e91aa2c92?w=900&q=80",
    rating:4.9, reviewCount:127, priceFrom:1500000, currency:"UZS",
    about:{uz:"Professional fotograf",ru:"Профессиональный фотограф"},
    services:[], gallery:[], socialLinks:{}, phone:"+998901234567",
    isVerified:true, homeVisit:false, status:"active", createdAt:"2023-01-01" },
  { id:"2", slug:"jasur-toshmatov-toastmaster", name:"Jasur Toshmatov", category:"toastmaster", city:"toshkent",
    avatar:"https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80",
    banner:"https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=900&q=80",
    rating:5.0, reviewCount:89, priceFrom:2000000, currency:"UZS",
    about:{uz:"Top boshlovchi",ru:"Топ тамада"},
    services:[], gallery:[], socialLinks:{}, phone:"+998901234568",
    isVerified:true, homeVisit:true, status:"active", createdAt:"2023-01-02" },
  { id:"3", slug:"sitora-nazarova-video", name:"Sitora Nazarova", category:"videographer", city:"samarqand",
    avatar:"https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&q=80",
    banner:"https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?w=900&q=80",
    rating:4.8, reviewCount:64, priceFrom:1800000, currency:"UZS",
    about:{uz:"Kinematografik video",ru:"Кинематографическое видео"},
    services:[], gallery:[], socialLinks:{}, phone:"+998901234569",
    isVerified:true, homeVisit:false, status:"active", createdAt:"2023-01-03" },
  { id:"4", slug:"malika-studio-decor", name:"Malika Studio", category:"decor", city:"toshkent",
    avatar:"https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&q=80",
    banner:"https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=900&q=80",
    rating:4.7, reviewCount:203, priceFrom:3000000, currency:"UZS",
    about:{uz:"Premium dekor",ru:"Премиум декор"},
    services:[], gallery:[], socialLinks:{}, phone:"+998901234570",
    isVerified:true, homeVisit:true, status:"active", createdAt:"2023-01-04" },
  { id:"5", slug:"cake-by-lola", name:"Cake by Lola", category:"confectioner", city:"toshkent",
    avatar:"https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=200&q=80",
    banner:"https://images.unsplash.com/photo-1562777717-dc6984f65a63?w=900&q=80",
    rating:4.9, reviewCount:312, priceFrom:500000, currency:"UZS",
    about:{uz:"To'y tortlari",ru:"Свадебные торты"},
    services:[], gallery:[], socialLinks:{}, phone:"+998901234571",
    isVerified:true, homeVisit:false, status:"active", createdAt:"2023-01-05" },
  { id:"6", slug:"dj-timur-pro", name:"DJ Timur Pro", category:"dj", city:"toshkent",
    avatar:"https://images.unsplash.com/photo-1531427186611-ecfd6d936c79?w=200&q=80",
    banner:"https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=900&q=80",
    rating:4.6, reviewCount:78, priceFrom:800000, currency:"UZS",
    about:{uz:"Professional DJ",ru:"Профессиональный DJ"},
    services:[], gallery:[], socialLinks:{}, phone:"+998901234572",
    isVerified:false, homeVisit:true, status:"active", createdAt:"2023-01-06" },
];

// ─── VendorCard (Premium Och Yashil Hoshiyali va Animatsiyali) ────────
function VendorCard({ vendor, index }: { vendor: Vendor; index: number }) {
  const { locale } = useAppStore();
  const { ids, toggle } = useFavoritesStore();
  const t = L[locale];
  const isFav = ids.has(vendor.id);

  const price = new Intl.NumberFormat("uz-UZ").format(vendor.priceFrom);
  const catLabel = t.catLabels[vendor.category as keyof typeof t.catLabels] ?? vendor.category;

  return (
    <motion.article
      initial={{ opacity: 0, y: 35, scale: 0.98 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.6, delay: index * 0.08, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -6 }}
      className="group"
    >
      <Link href={`/catalog/${vendor.slug}`} className="block h-full">
        <div className="bg-white h-full flex flex-col rounded-2xl border border-green-100/40 overflow-hidden transition-all duration-500 hover:shadow-2xl hover:shadow-green-950/[0.04] hover:border-green-300">

          {/* Banner rasm qismi */}
          <div className="relative h-52 overflow-hidden bg-neutral-50 shrink-0">
            <Image
              src={vendor.banner ?? vendor.avatar}
              alt={vendor.name}
              fill
              className="object-cover transition-transform duration-750 ease-[0.16,1,0.3,1] group-hover:scale-108"
              sizes="(max-width:640px) 100vw, (max-width:1024px) 50vw, 33vw"
              priority={index < 3}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/40 via-transparent to-transparent opacity-80" />

            {/* Tasdiqlangan (Verified) nish */}
            {vendor.isVerified && (
              <div className="absolute top-3 left-3 z-10">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-600/95 backdrop-blur-sm text-[10px] font-bold text-white shadow-xs">
                  <BadgeCheck size={11} className="text-white" />
                  {t.verified}
                </span>
              </div>
            )}

            {/* Saqlanganlar (Favorites) tugmasi */}
            <button
              onClick={(e) => { e.preventDefault(); toggle(vendor.id); }}
              className={cn(
                "absolute top-3 right-3 w-8 h-8 rounded-full backdrop-blur-sm flex items-center justify-center transition-all duration-300 active:scale-90 z-10 shadow-xs",
                isFav
                  ? "bg-rose-500 text-white"
                  : "bg-white/85 text-neutral-500 hover:bg-white hover:text-rose-500"
              )}
              aria-label="Saqlash"
            >
              <Heart size={14} className={isFav ? "fill-current" : ""} />
            </button>

            {/* Toifa nishi */}
            <div className="absolute bottom-3 left-3 z-10">
              <span className="px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-sm text-[10px] font-bold text-neutral-750 shadow-xs uppercase tracking-wider">
                {catLabel}
              </span>
            </div>
          </div>

          {/* Body Ma'lumotlar qismi */}
          <div className="p-5 flex flex-col flex-grow justify-between">
            <div className="flex items-start justify-between gap-2.5 mb-5">
              <div className="flex items-center gap-3 min-w-0">
                {/* Avatar dumaloq shaklda */}
                <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-white shadow-sm ring-1 ring-neutral-100 shrink-0">
                  <Image
                    src={vendor.avatar}
                    alt={vendor.name}
                    width={40}
                    height={40}
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <p className="font-sans font-bold text-sm text-neutral-900 leading-snug truncate group-hover:text-green-700 transition-colors duration-300">
                    {vendor.name}
                  </p>
                  <div className="flex items-center gap-1 mt-1">
                    <MapPin size={11} className="text-neutral-400 shrink-0" />
                    <span className="text-[10px] font-semibold text-neutral-450 capitalize">
                      {vendor.city}
                    </span>
                  </div>
                </div>
              </div>

              {/* Reyting belgisi */}
              <div className="flex items-center gap-1 shrink-0 bg-green-500/[0.04] border border-green-100 rounded-lg px-2 py-1 select-none">
                <Star size={11} className="text-green-600 fill-green-600" />
                <span className="text-xs font-bold text-green-700">{vendor.rating}</span>
              </div>
            </div>

            {/* Narx va sharhlar qatori */}
            <div className="flex items-center justify-between pt-4 border-t border-neutral-100/80">
              <div>
                <span className="text-[10px] font-semibold text-neutral-400">{t.from} </span>
                <span className="font-sans font-black text-sm text-neutral-900 tracking-tight">
                  {price} <span className="text-[10px] font-bold text-neutral-500">{vendor.currency}</span>
                </span>
              </div>
              <span className="text-[10px] font-bold text-neutral-450 bg-neutral-100/60 px-2 py-0.5 rounded">
                {vendor.reviewCount} {t.review}
              </span>
            </div>
          </div>
        </div>
      </Link>
    </motion.article>
  );
}

// ─── Skeleton yuklanish andozasi ──────────────────────────────────────
function VendorSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-neutral-100 overflow-hidden animate-pulse">
      <div className="h-52 bg-neutral-100" />
      <div className="p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-full bg-neutral-100" />
          <div className="flex-1 space-y-1.5">
            <div className="h-3.5 bg-neutral-100 rounded w-3/5" />
            <div className="h-2.5 bg-neutral-100 rounded w-2/5" />
          </div>
        </div>
        <div className="h-px bg-neutral-100 mt-3" />
        <div className="flex justify-between">
          <div className="h-3 bg-neutral-100 rounded w-2/5" />
          <div className="h-3 bg-neutral-100 rounded w-1/4" />
        </div>
      </div>
    </div>
  );
}

// ─── Section (FeaturedVendors) ────────────────────────────────────────
export function FeaturedVendors() {
  const { locale } = useAppStore();
  const t = L[locale];

  const { data, isLoading } = useQuery({
    queryKey: ["vendors", "featured"],
    queryFn: () => vendorsApi.getFeatured().then((r) => r.data),
    placeholderData: { items: MOCK },
  });

  const vendors: Vendor[] = data?.items ?? MOCK;

  return (
    <section className="py-16 lg:py-24 bg-[#FAF9F6] border-b border-[#EAE6DF]/60 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,rgba(34,197,94,0.025),transparent_55%)] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-5 lg:px-8 relative z-10">

        {/* Sarlavha qismi (Header) */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          >
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-green-50 border border-green-100 text-xs font-bold text-green-700 tracking-wider uppercase mb-4 select-none">
              <Sparkles className="text-green-600 animate-pulse" size={11} />
              {t.eyebrow}
            </span>
            <h2 className="font-sans font-black text-3xl md:text-5xl font-bold text-neutral-900 tracking-tighter leading-[0.95] mt-1">
              {t.title}
            </h2>
            <p className="font-sans text-sm md:text-base text-neutral-500 mt-4 leading-relaxed max-w-lg">{t.subtitle}</p>
          </motion.div>

          {/* Desktop redirect button */}
          <motion.div
            initial={{ opacity: 0, x: 15 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="hidden md:block shrink-0"
          >
            <Link href="/catalog" className="inline-flex items-center gap-2.5 text-sm font-bold text-neutral-850 hover:text-green-700 transition-colors group">
              <span>{t.seeAll}</span>
              <span className="p-2 rounded-full bg-white border border-green-100 text-green-600 group-hover:bg-green-600 group-hover:text-white transition-all duration-300 shadow-sm">
                <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
              </span>
            </Link>
          </motion.div>
        </div>

        {/* Grid paneli */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {isLoading
            ? Array.from({ length: 6 }).map((_, i) => <VendorSkeleton key={i} />)
            : vendors.slice(0, 6).map((v, i) => <VendorCard key={v.id} vendor={v} index={i} />)
          }
        </div>

        {/* Mobile uchun moslashuvchan CTA tugma */}
        <motion.div
          className="mt-12 md:hidden"
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <Link
            href="/catalog"
            className="flex items-center justify-center gap-2.5 w-full py-4 rounded-xl border border-green-200/60 bg-white hover:bg-green-50/50 text-sm font-bold text-green-700 transition-all shadow-sm active:scale-[0.98]"
          >
            <span>{t.seeAll}</span>
            <ArrowRight size={14} className="text-green-550" />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}