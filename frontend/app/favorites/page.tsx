"use client";

import { useState, useEffect } from "react";
import { Sparkles, Heart, Search, MapPin } from "lucide-react";
import { useFavoritesStore, useAppStore } from "@/lib/store";
import { ServiceCard } from "@/components/cards/ServiceCard";
import { VenueCard } from "@/components/cards/VenueCard";
import { cn } from "@/lib/utils";

// Ma'lumotlarni sirtqi ro'yxatdan qidirish uchun mock bazalarni qo'shamiz
const MOCK_VENDORS = [
  { id: "1", slug: "aziza-karimova-foto", name: "Aziza Karimova", category: "photographer", city: "toshkent", avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&q=80", banner: "https://images.unsplash.com/photo-1606216794074-735e91aa2c92?w=800&q=80", rating: 4.9, reviewCount: 127, priceFrom: 1500000, currency: "UZS" as const, isVerified: true, homeVisit: false },
  { id: "2", slug: "jasur-toshmatov-toastmaster", name: "Jasur Toshmatov", category: "toastmaster", city: "toshkent", avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&q=80", banner: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&q=80", rating: 5.0, reviewCount: 89, priceFrom: 2000000, currency: "UZS" as const, isVerified: true, homeVisit: true },
  { id: "3", slug: "sitora-nazarova-video", name: "Sitora Nazarova", category: "videographer", city: "samarqand", avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&q=80", banner: "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?w=800&q=80", rating: 4.8, reviewCount: 64, priceFrom: 1800000, currency: "UZS" as const, isVerified: true, homeVisit: false }
];

const MOCK_VENUES = [
  { id: "v1", slug: "grand-mir-hotel", name: "Grand Mir Hotel", type: "hotel", city: "toshkent", address: { uz: "Toshkent, Yunusobod tumani", ru: "Ташкент, Юнусабадский район" }, coverImage: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=800&q=80", gallery: [], capacity: { min: 100, max: 600 }, pricePerPerson: 150000, currency: "UZS" as const, rating: 4.9, reviewCount: 87, about: { uz: "5 yulduzli otel", ru: "5-звёздочный отель" }, amenities: [], isVerified: true },
  { id: "v2", slug: "silk-road-samarqand", name: "Silk Road Samarqand", type: "restaurant", city: "samarqand", address: { uz: "Samarqand, Registon ko'chasi", ru: "Самарканд, ул. Регистан" }, coverImage: "https://images.unsplash.com/photo-1537047902294-62a40c20a6ae?w=800&q=80", gallery: [], capacity: { min: 50, max: 400 }, pricePerPerson: 200000, currency: "UZS" as const, rating: 4.8, reviewCount: 124, about: { uz: "Tarixiy markazda restoran", ru: "Ресторан в историческом центре" }, amenities: [], isVerified: true }
];

export default function FavoritesPage() {
  const { locale } = useAppStore();
  const { ids } = useFavoritesStore();
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<"vendors" | "venues">("vendors");

  useEffect(() => {
    setMounted(true);
  }, []);

  const L = locale === "uz"
    ? {
        title: "Tanlanganlar",
        subtitle: "Sizga yoqqan mutaxassislar va to'y joylari",
        tabVendors: "Mutaxassislar",
        tabVenues: "To'y joylari",
        emptyTitle: "Sevimlilar bo'sh",
        emptyDesc: "Sizga yoqqan xizmatlarni sevimlilarga qo'shish uchun yurakcha belgisini bosing.",
      }
    : {
        title: "Избранное",
        subtitle: "Понравившиеся специалисты и свадебные площадки",
        tabVendors: "Специалисты",
        tabVenues: "Площадки",
        emptyTitle: "Список пуст",
        emptyDesc: "Нажимайте на иконку сердечка, чтобы добавить понравившиеся услуги в этот список.",
      };

  const favoriteVendors = mounted ? MOCK_VENDORS.filter(v => ids.has(v.id)) : [];
  const favoriteVenues = mounted ? MOCK_VENUES.filter(v => ids.has(v.id)) : [];

  if (!mounted) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-10 animate-fade-in">
      
      {/* Header */}
      <div className="mb-10">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/5 border border-amber-500/10 text-xs font-bold text-amber-600 tracking-wider uppercase mb-3.5 select-none">
          <Sparkles size={11} />
          {locale === "uz" ? "SEVIMLILAR" : "ИЗБРАННОЕ"}
        </span>
        <h1 className="font-serif text-3xl md:text-4xl font-bold text-neutral-800 tracking-tight leading-tight mb-2">
          {L.title}
        </h1>
        <p className="font-sans text-sm font-semibold text-neutral-400">{L.subtitle}</p>
      </div>

      {/* Tab bar switch */}
      <div className="flex border-b border-neutral-150 mb-8 overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveTab("vendors")}
          className={cn(
            "px-6 py-3 text-xs font-bold uppercase tracking-wider transition-all border-b-2 -mb-px shrink-0",
            activeTab === "vendors" 
              ? "border-amber-500 text-amber-600 font-black" 
              : "border-transparent text-neutral-400 hover:text-neutral-600"
          )}
        >
          {L.tabVendors} ({favoriteVendors.length})
        </button>
        <button
          onClick={() => setActiveTab("venues")}
          className={cn(
            "px-6 py-3 text-xs font-bold uppercase tracking-wider transition-all border-b-2 -mb-px shrink-0",
            activeTab === "venues" 
              ? "border-amber-500 text-amber-600 font-black" 
              : "border-transparent text-neutral-400 hover:text-neutral-600"
          )}
        >
          {L.tabVenues} ({favoriteVenues.length})
        </button>
      </div>

      {/* Render Lists */}
      {activeTab === "vendors" && (
        favoriteVendors.length === 0 ? (
          <EmptyState L={L} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 animate-fade-in">
            {favoriteVendors.map(v => (
              <ServiceCard key={v.id} vendor={v as any} />
            ))}
          </div>
        )
      )}

      {activeTab === "venues" && (
        favoriteVenues.length === 0 ? (
          <EmptyState L={L} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 animate-fade-in">
            {favoriteVenues.map(v => (
              <VenueCard key={v.id} venue={v as any} />
            ))}
          </div>
        )
      )}

    </div>
  );
}

// ─── MINI EMPTY STATE ───
function EmptyState({ L }: { L: Record<string, string> }) {
  return (
    <div className="text-center py-24 bg-white border border-neutral-200/50 rounded-3xl p-8 shadow-xs animate-fade-in">
      <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500 flex items-center justify-center mx-auto mb-4 select-none">
        <Heart size={22} className="animate-pulse" />
      </div>
      <h3 className="font-serif font-bold text-xl text-neutral-800 mb-2">{L.emptyTitle}</h3>
      <p className="font-sans text-sm text-neutral-400 max-w-xs mx-auto leading-normal">{L.emptyDesc}</p>
    </div>
  );
}