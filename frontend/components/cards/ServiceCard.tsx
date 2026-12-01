"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { Heart, MapPin, Star, Check, Home } from "lucide-react";
import { Vendor } from "@/types";
import { cn, formatPrice, VENDOR_CATEGORY_ICONS } from "@/lib/utils";
import { useFavoritesStore, useAppStore } from "@/lib/store";

interface ServiceCardProps {
  vendor: Vendor;
  priority?: boolean;
}

const CATEGORY_LABELS = {
  uz: {
    toastmaster: "Boshlovchi", photographer: "Fotograf", videographer: "Videograf",
    reelsmaker: "Reelsmaker", stylist: "Stilist", cover_band: "Kaver-guruh",
    confectioner: "Qandolatchi", show_program: "Shou-dastur", choreographer: "Xoreograf",
    dj: "DJ", dress: "Kelin libosi", decor: "Dekor", invitation: "Taklifnoma",
  },
  ru: {
    toastmaster: "Ведущий", photographer: "Фотограф", videographer: "Видеограф",
    reelsmaker: "Рилсмейкер", stylist: "Стилист", cover_band: "Кавер-группа",
    confectioner: "Кондитер", show_program: "Шоу-программа", choreographer: "Хореограф",
    dj: "DJ", dress: "Свадебное платье", decor: "Декор", invitation: "Приглашение",
  },
};

export function ServiceCard({ vendor, priority = false }: ServiceCardProps) {
  const { toggle, has } = useFavoritesStore();
  const { locale } = useAppStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isFav = mounted ? has(vendor.id) : false;
  const catLabel = CATEGORY_LABELS[locale][vendor.category];

  // Banner rasm xatoligini oldini olish
  const bannerSrc = vendor.banner && vendor.banner.trim() !== ""
    ? vendor.banner
    : (vendor.avatar && vendor.avatar.trim() !== "" 
        ? vendor.avatar 
        : "https://images.unsplash.com/photo-1606216794074-735e91aa2c92?w=800&q=80");

  // Avatar rasm xatoligini oldini olish
  const avatarSrc = vendor.avatar && vendor.avatar.trim() !== ""
    ? vendor.avatar
    : "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&q=80";

  return (
    <article className="bg-white border border-neutral-200/50 rounded-3xl overflow-hidden flex flex-col hover:shadow-xl hover:shadow-neutral-100/60 transition-all duration-300 group h-full">
      
      {/* Rasm qismi (Banner) */}
      <div className="relative h-52 overflow-hidden select-none">
        <Image
          src={bannerSrc}
          alt={vendor.name || "Vendor Image"}
          fill
          priority={priority}
          className="object-cover transition-transform duration-500 group-hover:scale-103"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        />

        {/* Qoraytirish soyasi */}
        <div className="absolute inset-0 bg-gradient-to-t from-neutral-900/40 via-transparent to-transparent pointer-events-none" />

        {/* Kategoriya nishoni */}
        <div className="absolute top-3.5 left-3.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/95 backdrop-blur-sm rounded-full text-neutral-800 text-[10px] font-bold shadow-sm">
            <span className="text-amber-600 scale-90 flex items-center shrink-0">
              {VENDOR_CATEGORY_ICONS[vendor.category]}
            </span>
            <span className="tracking-wide">{catLabel}</span>
          </span>
        </div>

        {/* Sevimlilarga qo'shish */}
        <button
          onClick={(e) => {
            e.preventDefault();
            toggle(vendor.id);
          }}
          className={cn(
            "absolute top-3.5 right-3.5 w-8.5 h-8.5 rounded-full flex items-center justify-center",
            "transition-all duration-300 active:scale-90 shadow-sm border",
            isFav
              ? "bg-white border-white text-rose-500"
              : "bg-black/20 backdrop-blur-xs border-white/10 text-white hover:bg-white hover:border-white hover:text-neutral-800"
          )}
          aria-label={isFav ? "Sevimlilardan olib tashlash" : "Sevimlilarga qo'shish"}
        >
          <Heart size={14} fill={isFav ? "currentColor" : "none"} className="transition-transform active:scale-90" />
        </button>

        {/* Tasdiqlangan mutaxassis belgisi */}
        {vendor.isVerified && (
          <div className="absolute bottom-3.5 left-3.5 flex items-center gap-1.2 bg-emerald-500/90 backdrop-blur-sm rounded-full px-2.5 py-0.5 text-white shadow-sm">
            <Check size={11} className="text-white shrink-0" />
            <span className="text-[10px] font-sans font-bold tracking-wide">
              {locale === "uz" ? "Tasdiqlangan" : "Проверен"}
            </span>
          </div>
        )}
      </div>

      {/* Kontent qismi */}
      <Link href={`/vendor/${vendor.slug}`} className="flex-1 flex flex-col p-5">
        
        {/* Mutaxassis profili ma'lumotlari */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <Image
              src={avatarSrc}
              alt={vendor.name || "Vendor Avatar"}
              width={34}
              height={34}
              className="rounded-full object-cover border-2 border-white shadow-md shrink-0"
            />
            <div className="min-w-0">
              <h3 className="font-sans font-bold text-sm md:text-base text-neutral-800 leading-tight truncate group-hover:text-amber-600 transition-colors duration-200">
                {vendor.name}
              </h3>
              <div className="flex items-center gap-1 mt-1">
                <MapPin size={10} className="text-neutral-400 shrink-0" />
                <span className="text-[11px] font-sans font-semibold text-neutral-400 capitalize truncate">{vendor.city}</span>
              </div>
            </div>
          </div>

          {/* Reyting va Sharhlar soni */}
          <div className="flex items-center gap-1 shrink-0 pt-0.5">
            <Star size={13} className="text-amber-500 fill-amber-500 shrink-0" />
            <span className="text-xs font-sans font-bold text-neutral-800">{vendor.rating.toFixed(1)}</span>
            <span className="text-[10px] font-sans font-semibold text-neutral-400">({vendor.reviewCount})</span>
          </div>
        </div>

        {/* Uyga / Manzilga borish nishoni */}
        {vendor.homeVisit && (
          <div className="flex items-center gap-1.5 mb-2 px-1">
            <Home size={11} className="text-emerald-600 shrink-0" />
            <span className="text-[11px] font-sans font-semibold text-neutral-500">
              {locale === "uz" ? "Manzilga boradi" : "Выезд на дом"}
            </span>
          </div>
        )}

        <div className="flex-1" />

        {/* Narxi */}
        <div className="flex items-end justify-between mt-4 pt-4 border-t border-neutral-100">
          <div>
            <p className="text-[10px] font-sans font-bold text-neutral-400 uppercase tracking-wider mb-0.5">
              {locale === "uz" ? "Boshlang'ich narx:" : "Начальная цена:"}
            </p>
            <p className="font-sans font-black text-base xl:text-lg text-neutral-800 leading-none">
              {formatPrice(vendor.priceFrom, vendor.currency, locale)}
            </p>
          </div>
          
          <span className="inline-flex items-center gap-1 text-[11px] font-sans font-bold text-amber-600 group-hover:text-amber-700 select-none pb-0.5 transition-colors">
            <span>{locale === "uz" ? "Ko'rish" : "Смотреть"}</span>
            <span className="group-hover:translate-x-1 transition-transform">→</span>
          </span>
        </div>

      </Link>
    </article>
  );
}

export function ServiceCardSkeleton() {
  return (
    <div className="bg-white border border-neutral-200/50 rounded-3xl overflow-hidden shadow-xs">
      <div className="h-52 bg-neutral-100 animate-pulse" />
      <div className="p-5 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-9.5 h-9.5 rounded-full bg-neutral-100 animate-pulse shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-32 bg-neutral-100 animate-pulse rounded-md" />
            <div className="h-3 w-20 bg-neutral-100 animate-pulse rounded-md" />
          </div>
        </div>
        <div className="h-px bg-neutral-100" />
        <div className="flex justify-between items-center">
          <div>
            <div className="h-2.5 w-16 bg-neutral-100 animate-pulse rounded mb-1.5" />
            <div className="h-4.5 w-28 bg-neutral-100 animate-pulse rounded" />
          </div>
          <div className="h-3.5 w-14 bg-neutral-100 animate-pulse rounded-md" />
        </div>
      </div>
    </div>
  );
}