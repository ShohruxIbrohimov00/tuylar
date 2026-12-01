"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { Heart, MapPin, Star, Users } from "lucide-react";
import { Venue } from "@/types";
import { cn, formatPrice, VENUE_TYPE_ICONS } from "@/lib/utils";
import { useFavoritesStore, useAppStore } from "@/lib/store";

interface VenueCardProps {
  venue: Venue;
  priority?: boolean;
}

const VENUE_TYPE_LABELS = {
  uz: {
    restaurant: "Restoran", tent: "Chodir", veranda: "Veranda",
    hotel: "Otel", country_club: "Dam olish maskani", loft: "Loft",
    yacht_club: "Yacht-klub", mansion: "Osobnyak",
  },
  ru: {
    restaurant: "Ресторан", tent: "Шатёр", veranda: "Веранда",
    hotel: "Отель", country_club: "Загородный клуб", loft: "Лофт",
    yacht_club: "Яхт-клуб", mansion: "Особняк",
  },
};

export function VenueCard({ venue, priority = false }: VenueCardProps) {
  const { toggle, has } = useFavoritesStore();
  const { locale } = useAppStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isFav = mounted ? has(venue.id) : false;
  const typeLabel = VENUE_TYPE_LABELS[locale][venue.type];

  // Rasm bo'sh bo'lishi yoki xato bo'lishi xavfidan himoyalash
  const coverImageSrc = venue.coverImage && venue.coverImage.trim() !== "" 
    ? venue.coverImage 
    : "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=800&q=80";

  return (
    <article className="bg-white border border-neutral-200/50 rounded-3xl overflow-hidden flex flex-col hover:shadow-xl hover:shadow-neutral-100/60 transition-all duration-300 group h-full">
      
      {/* Rasm qismi */}
      <div className="relative h-56 overflow-hidden select-none">
        <Image
          src={coverImageSrc}
          alt={venue.name || "Venue Image"}
          fill
          priority={priority}
          className="object-cover transition-transform duration-500 group-hover:scale-103"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-neutral-900/40 via-transparent to-transparent pointer-events-none" />

        {/* Xizmat turi nishoni */}
        <div className="absolute top-3.5 left-3.5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white/95 backdrop-blur-sm rounded-full text-neutral-800 text-[10px] font-bold shadow-sm">
            <span className="text-amber-500 scale-90 flex items-center shrink-0">
              {VENUE_TYPE_ICONS[venue.type]}
            </span>
            <span className="tracking-wide">{typeLabel}</span>
          </span>
        </div>

        {/* Sevimlilarga qo'shish */}
        <button
          onClick={(e) => {
            e.preventDefault();
            toggle(venue.id);
          }}
          className={cn(
            "absolute top-3.5 right-3.5 w-8.5 h-8.5 rounded-full flex items-center justify-center",
            "transition-all duration-300 active:scale-90 shadow-sm border",
            isFav
              ? "bg-white border-white text-rose-500"
              : "bg-black/20 backdrop-blur-xs border-white/10 text-white hover:bg-white hover:border-white hover:text-neutral-800"
          )}
          aria-label="Add to favorites"
        >
          <Heart size={14} fill={isFav ? "currentColor" : "none"} className="transition-transform active:scale-90" />
        </button>

        {/* Sig'imi */}
        <div className="absolute bottom-3.5 left-3.5 flex items-center gap-1.5 bg-neutral-950/60 backdrop-blur-xs rounded-full px-3 py-1">
          <Users size={11} className="text-white shrink-0" />
          <span className="text-[10px] font-sans font-bold text-white tracking-wide">
            {venue.capacity.min}–{venue.capacity.max} {locale === "uz" ? "mehmon" : "гостей"}
          </span>
        </div>
      </div>

      {/* Kontent qismi */}
      <Link href={`/venues/${venue.type}/${venue.slug}`} className="flex-1 flex flex-col p-5">
        
        {/* Nomi va Reytingi */}
        <div className="flex items-start justify-between gap-3 mb-1.5">
          <h3 className="font-sans font-bold text-sm md:text-base text-neutral-800 leading-tight line-clamp-2 flex-1 group-hover:text-amber-600 transition-colors duration-200">
            {venue.name}
          </h3>
          <div className="flex items-center gap-1 shrink-0 pt-0.5">
            <Star size={13} className="text-amber-500 fill-amber-500" />
            <span className="text-xs font-sans font-bold text-neutral-700">{venue.rating.toFixed(1)}</span>
          </div>
        </div>

        {/* Manzil */}
        <div className="flex items-center gap-1.5 mb-5">
          <MapPin size={11} className="text-neutral-400 shrink-0" />
          <span className="text-[11px] font-sans font-semibold text-neutral-400 line-clamp-1">
            {typeof venue.address === "object" ? venue.address[locale] : venue.address}
          </span>
        </div>

        <div className="flex-1" />

        {/* Narxi */}
        <div className="flex items-end justify-between pt-4 border-t border-neutral-100">
          <div>
            <p className="text-[10px] font-sans font-bold text-neutral-400 uppercase tracking-wider mb-0.5">
              {venue.pricePerPerson
                ? (locale === "uz" ? "kishi boshiga" : "на человека")
                : (locale === "uz" ? "umumiy narx" : "общая цена")}
            </p>
            <p className="font-sans font-black text-base xl:text-lg text-neutral-800 leading-none">
              {formatPrice(
                venue.pricePerPerson || venue.priceFlat || 0,
                venue.currency,
                locale
              )}
            </p>
          </div>
          
          <span className="inline-flex items-center gap-1 text-[11px] font-sans font-bold text-amber-600 group-hover:text-amber-700 select-none pb-0.5 transition-colors">
            <span>{locale === "uz" ? "Batafsil" : "Подробнее"}</span>
            <span className="group-hover:translate-x-1 transition-transform">→</span>
          </span>
        </div>

      </Link>
    </article>
  );
}

export function VenueCardSkeleton() {
  return (
    <div className="bg-white border border-neutral-200/50 rounded-3xl overflow-hidden shadow-xs">
      <div className="h-56 bg-neutral-100 animate-pulse" />
      <div className="p-5 space-y-4">
        <div>
          <div className="h-4.5 w-3/4 bg-neutral-100 animate-pulse rounded-md mb-2" />
          <div className="h-3 w-1/2 bg-neutral-100 animate-pulse rounded-md" />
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