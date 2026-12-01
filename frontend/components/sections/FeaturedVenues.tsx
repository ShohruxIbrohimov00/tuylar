"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { VenueCard, VenueCardSkeleton } from "@/components/cards/VenueCard";
import { venuesApi } from "@/lib/api";
import { useAppStore } from "@/lib/store";
import { Venue } from "@/types";

// Rivojlantirish bosqichi uchun mock ma'lumotlar
const MOCK_VENUES: Venue[] = [
  {
    id: "v1", slug: "grand-mir-hotel", name: "Grand Mir Hotel",
    type: "hotel", city: "toshkent",
    address: { uz: "Toshkent, Mirzo Ulug'bek tumani", ru: "Ташкент, Мирзо-Улугбекский район" },
    coverImage: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=800&q=80",
    gallery: [], capacity: { min: 100, max: 600 },
    pricePerPerson: 150000, currency: "UZS",
    rating: 4.9, reviewCount: 87,
    about: { uz: "5 yulduzli mehmonxona", ru: "5-звёздочный отель" },
    amenities: [], isVerified: true,
  },
  {
    id: "v2", slug: "silk-road-samarqand", name: "Silk Road Samarqand",
    type: "restaurant", city: "samarqand",
    address: { uz: "Samarqand, Registon ko'chasi", ru: "Самарканд, ул. Регистан" },
    coverImage: "https://images.unsplash.com/photo-1537047902294-62a40c20a6ae?w=800&q=80",
    gallery: [], capacity: { min: 50, max: 400 },
    pricePerPerson: 200000, currency: "UZS",
    rating: 4.8, reviewCount: 124,
    about: { uz: "Tarixiy markazda restoran", ru: "Ресторан в историческом центре" },
    amenities: [], isVerified: true,
  },
  {
    id: "v3", slug: "wedding-chodir-toshkent", name: "Royal Chodir",
    type: "tent", city: "toshkent",
    address: { uz: "Toshkent, Yunusobod tumani", ru: "Ташкент, Юнусабадский район" },
    coverImage: "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=800&q=80",
    gallery: [], capacity: { min: 200, max: 1200 },
    pricePerPerson: 80000, currency: "UZS",
    rating: 4.7, reviewCount: 203,
    about: { uz: "Zamonaviy chodirlar", ru: "Современные шатры" },
    amenities: [], isVerified: true,
  },
];

const LABELS = {
  uz: {
    eyebrow: "To'y joylari",
    title: "Mashhur to'y joylari",
    subtitle: "Eng ko'p tanlanadigan muhtasham to'yxonalar, otellar va dam olish maskanlari",
    seeAll: "Barcha to'y joylari",
  },
  ru: {
    eyebrow: "Площадки",
    title: "Популярные площадки",
    subtitle: "Самые популярные рестораны, отели и загородные клубы",
    seeAll: "Все площадки",
  },
};

// Silliq va kaskadli (staggered) yuklanish animatsiyasi variantlari
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.12,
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

export function FeaturedVenues() {
  const { locale } = useAppStore();
  const t = LABELS[locale];

  // Tanstack Query orqali to'y joylarini yuklab olish
  const { data, isLoading } = useQuery({
    queryKey: ["venues", "featured"],
    queryFn: () => venuesApi.getFeatured().then((r) => r.data),
    placeholderData: { items: MOCK_VENUES },
  });

  const venues: Venue[] = data?.items || MOCK_VENUES;

  return (
    <section className="py-16 lg:py-24 bg-[#FAF9F6] border-t border-b border-[#EAE6DF]/60 relative overflow-hidden">
      
      {/* Naqshinkor, nozik va havodor och yashil (green-500) nuri */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(34,197,94,0.025),transparent_40%)] pointer-events-none" />
      <div className="absolute -top-12 -left-12 w-96 h-96 bg-green-500/[0.015] rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-5 lg:px-8 relative z-10">
        
        {/* Sarlavha Qismi */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-120px" }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-xl"
          >
            {/* Silliq va yorqin och yashil nish */}
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-green-500/10 border border-green-200/60 text-xs font-bold text-green-600 tracking-wider uppercase mb-4 select-none">
              <Sparkles className="text-green-500 animate-pulse" size={11} />
              {t.eyebrow}
            </span>
            {/* Geist Black o'ta zich va qalin sarlavha */}
            <h2 className="font-sans font-black text-3xl md:text-5xl font-bold text-neutral-900 tracking-tighter leading-[0.95] mt-1">
              {t.title}
            </h2>
            <p className="font-sans text-sm md:text-base text-neutral-500 mt-4 leading-relaxed">
              {t.subtitle}
            </p>
          </motion.div>
          
          {/* Desktop uchun silliq redirekt tugmasi */}
          <motion.div
            initial={{ opacity: 0, x: 15 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="hidden md:block shrink-0"
          >
            <Link 
              href="/venues" 
              className="inline-flex items-center gap-2.5 text-sm font-bold text-neutral-850 hover:text-green-600 transition-colors group whitespace-nowrap"
            >
              <span>{t.seeAll}</span> 
              <span className="p-2 rounded-full bg-white border border-green-100 text-green-500 group-hover:bg-green-500 group-hover:text-white transition-all duration-300 shadow-sm">
                <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
              </span>
            </Link>
          </motion.div>
        </div>

        {/* Kartalar paneli (Spring 3D yuklanish) */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="animate-pulse">
                <VenueCardSkeleton />
              </div>
            ))}
          </div>
        ) : (
          <motion.div 
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            variants={containerVariants}
          >
            {venues.slice(0, 3).map((v, i) => (
              <motion.div 
                key={v.id} 
                variants={cardVariants}
                whileHover={{ 
                  y: -6,
                }}
                transition={{ type: "spring", stiffness: 350, damping: 25 }}
                className="hover:shadow-[0_20px_50px_rgba(34,197,94,0.05)] rounded-2xl overflow-hidden border border-transparent hover:border-green-200 transition-all duration-500"
              >
                <VenueCard venue={v} priority={i === 0} />
              </motion.div>
            ))}
          </motion.div>
        )}

        {/* Mobil ko'rinish uchun silliq och yashil maysa tugmasi */}
        <motion.div 
          className="mt-12 text-center md:hidden"
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <Link 
            href="/venues" 
            className="flex items-center justify-center gap-2.5 w-full py-4 rounded-xl border border-green-200 bg-white hover:bg-green-50 text-sm font-bold text-green-600 transition-all shadow-sm active:scale-[0.98]"
          >
            <span>{t.seeAll}</span> 
            <ArrowRight size={14} className="text-green-500" />
          </Link>
        </motion.div>

      </div>
    </section>
  );
}