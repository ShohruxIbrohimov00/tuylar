"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Users, Star, MapPin, BadgeCheck, Heart,
         Search, SlidersHorizontal, PhoneCall, Quote,
         ChevronLeft, ChevronRight, CheckCircle2,
         UserCheck, HeartHandshake, Map, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAppStore } from "@/lib/store";
import { venuesApi } from "@/lib/api";
import { Venue } from "@/types";
import { cn } from "@/lib/utils";

// ══════════════════════════════════════════════════════════════════════
// ANIMATION VARIANTS (Premium Spring & Ease Easing)
// ══════════════════════════════════════════════════════════════════════

const faderContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.05,
    },
  },
};

const faderItemUp = {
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

const slowFadeIn = {
  hidden: { opacity: 0, y: 25 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.8,
      ease: [0.16, 1, 0.3, 1],
    },
  },
};

const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 60 : -60,
    opacity: 0,
    scale: 0.98,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
    transition: {
      x: { type: "spring", stiffness: 240, damping: 26 },
      opacity: { duration: 0.4 },
      scale: { duration: 0.4 }
    }
  },
  exit: (direction: number) => ({
    x: direction < 0 ? 60 : -60,
    opacity: 0,
    scale: 0.98,
    transition: {
      x: { duration: 0.35 },
      opacity: { duration: 0.25 }
    }
  })
};


// ══════════════════════════════════════════════════════════════════════
// 1.  FeaturedVenues (Yagona nafis och yashil nish)
// ══════════════════════════════════════════════════════════════════════

const VL = {
  uz: {
    eyebrow: "To'y joylari", title: "Mashhur to'y joylari",
    subtitle: "Eng ko'p tanlanadigan muhtasham to'yxonalar va dam olish maskanlari",
    seeAll: "Barcha to'y joylari", from: "kishidan", person: "kishi",
    types: { hotel:"Otel", restaurant:"Restoran", tent:"Chodir", loft:"Loft",
              country_club:"Dam olish", veranda:"Veranda", yacht_club:"Yacht" },
  },
  ru: {
    eyebrow: "Площадки", title: "Популярные площадки",
    subtitle: "Самые популярные рестораны, отели и загородные клубы",
    seeAll: "Все площадки", from: "от", person: "чел.",
    types: { hotel:"Отель", restaurant:"Ресторан", tent:"Шатёр", loft:"Лофт",
              country_club:"Загородный", veranda:"Веранда", yacht_club:"Яхт-клуб" },
  },
} as const;

const MOCK_VENUES: Venue[] = [
  { id:"v1", slug:"grand-mir-hotel", name:"Grand Mir Hotel", type:"hotel", city:"toshkent",
    address:{uz:"Mirzo Ulug'bek tumani",ru:"Мирзо-Улугбекский р-н"},
    coverImage:"https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=900&q=80",
    gallery:[], capacity:{min:100,max:600}, pricePerPerson:150000, currency:"UZS",
    rating:4.9, reviewCount:87, about:{uz:"5 yulduzli mehmonxona",ru:"5-звёздочный отель"},
    amenities:[], isVerified:true },
  { id:"v2", slug:"silk-road-samarqand", name:"Silk Road Samarqand", type:"restaurant", city:"samarqand",
    address:{uz:"Registon ko'chasi",ru:"ул. Registon"},
    coverImage:"https://images.unsplash.com/photo-1537047902294-62a40c20a6ae?w=900&q=80",
    gallery:[], capacity:{min:50,max:400}, pricePerPerson:200000, currency:"UZS",
    rating:4.8, reviewCount:124, about:{uz:"Tarixiy markazda restoran",ru:"Ресторан в историческом центре"},
    amenities:[], isVerified:true },
  { id:"v3", slug:"royal-chodir", name:"Royal Chodir", type:"tent", city:"toshkent",
    address:{uz:"Yunusobod tumani",ru:"Юnuсабадский район"},
    coverImage:"https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=900&q=80",
    gallery:[], capacity:{min:200,max:1200}, pricePerPerson:80000, currency:"UZS",
    rating:4.7, reviewCount:203, about:{uz:"Zamonaviy chodirlar",ru:"Современные шатры"},
    amenities:[], isVerified:true },
];

function VenueCard({ venue }: { venue: Venue }) {
  const { locale } = useAppStore();
  const t = VL[locale];
  const price = new Intl.NumberFormat("uz-UZ").format(venue.pricePerPerson ?? venue.priceFlat ?? 0);
  const typeLabel = t.types[venue.type as keyof typeof t.types] ?? venue.type;

  return (
    <motion.article variants={faderItemUp} className="h-full">
      <Link href={`/venues/${venue.slug}`} className="group block h-full">
        <div className="bg-white h-full flex flex-col rounded-2xl border border-green-100/40 overflow-hidden transition-all duration-500 hover:-translate-y-2 hover:shadow-[0_20px_50px_rgba(34,197,94,0.06)] hover:border-green-300">

          {/* Image container */}
          <div className="relative h-56 overflow-hidden bg-neutral-50 shrink-0">
            <Image src={venue.coverImage} alt={venue.name} fill
              className="object-cover transition-transform duration-700 ease-[0.16,1,0.3,1] group-hover:scale-108"
              sizes="(max-width:640px) 100vw, (max-width:1024px) 50vw, 33vw"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-neutral-900/40 via-transparent to-transparent opacity-80" />

            {venue.isVerified && (
              <div className="absolute top-3 left-3 z-10">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-green-600/95 backdrop-blur-sm text-[10px] font-bold text-white shadow-sm">
                  <BadgeCheck size={11} className="text-white" /> Tasdiqlangan
                </span>
              </div>
            )}

            <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between z-10">
              <span className="px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-sm text-[10px] font-bold text-neutral-850 shadow-xs uppercase tracking-wider">
                {typeLabel}
              </span>
              <div className="flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-white/95 backdrop-blur-sm shadow-xs">
                <Star size={11} className="text-green-500 fill-green-500" />
                <span className="text-[11px] font-bold text-neutral-850">{venue.rating}</span>
              </div>
            </div>
          </div>

          {/* Body */}
          <div className="p-6 flex flex-col flex-grow justify-between">
            <div>
              <h3 className="font-sans font-bold text-neutral-900 text-base mb-1.5 group-hover:text-green-700 transition-colors duration-300">
                {venue.name}
              </h3>
              <div className="flex items-center gap-1 mb-5">
                <MapPin size={12} className="text-neutral-400 shrink-0" />
                <span className="text-xs font-medium text-neutral-500 capitalize">{venue.city}</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-green-100/40">
              <div className="flex items-center gap-2 text-xs font-medium text-neutral-555">
                <Users size={13} className="text-neutral-400" />
                {venue.capacity.min}–{venue.capacity.max} {t.person}
              </div>
              <div className="text-right">
                <p className="text-[10px] text-neutral-400 font-medium">{t.from}</p>
                <p className="font-sans font-black text-base text-neutral-900 tracking-tight">
                  {price} <span className="text-xs font-bold text-green-600">UZS</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </Link>
    </motion.article>
  );
}

export function FeaturedVenues() {
  const { locale } = useAppStore();
  const t = VL[locale];

  const { data, isLoading } = useQuery({
    queryKey: ["venues", "featured"],
    queryFn: () => venuesApi.getFeatured().then((r) => r.data),
    placeholderData: { items: MOCK_VENUES },
  });
  const venues: Venue[] = data?.items ?? MOCK_VENUES;

  return (
    <section className="py-24 bg-[#FAF9F6] border-t border-b border-[#EAE6DF]/60 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(34,197,94,0.03),transparent_45%)] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 lg:px-8 relative z-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-16">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            variants={slowFadeIn}
            className="max-w-xl"
          >
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-green-50 border border-green-100 text-xs font-bold text-green-700 tracking-wider uppercase mb-4 select-none">
              <Sparkles size={11} className="text-green-600 animate-pulse" />
              {t.eyebrow}
            </span>
            <h2 className="font-serif text-3xl md:text-5xl font-bold text-neutral-900 tracking-tight leading-tight">{t.title}</h2>
            <p className="font-sans text-sm md:text-base text-neutral-500 mt-3 leading-relaxed">{t.subtitle}</p>
          </motion.div>
          
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="hidden md:block shrink-0"
          >
            <Link href="/venues" className="inline-flex items-center gap-2.5 text-sm font-bold text-neutral-800 hover:text-green-700 transition-colors group">
              <span>{t.seeAll}</span>
              <span className="p-2 rounded-full bg-white border border-green-100/50 text-green-650 group-hover:bg-green-600 group-hover:text-white transition-all duration-300 shadow-sm">
                <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
              </span>
            </Link>
          </motion.div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl border border-neutral-100 overflow-hidden animate-pulse">
                <div className="h-56 bg-neutral-100" />
                <div className="p-6 space-y-4">
                  <div className="h-4 bg-neutral-100 rounded w-3/5" />
                  <div className="h-3 bg-neutral-100 rounded w-2/5" />
                  <div className="h-10 bg-neutral-50 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <motion.div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            variants={faderContainer}
          >
            {venues.slice(0, 3).map((v) => (
              <VenueCard key={v.id} venue={v} />
            ))}
          </motion.div>
        )}

        <motion.div 
          className="mt-12 md:hidden" 
          initial={{ opacity: 0, y: 15 }} 
          whileInView={{ opacity: 1, y: 0 }} 
          viewport={{ once: true }}
        >
          <Link href="/venues" className="flex items-center justify-center gap-2 w-full py-4 rounded-xl border border-green-100/60 bg-white text-sm font-bold text-green-700 hover:bg-green-50 hover:border-green-200 transition-all active:scale-[0.98]">
            <span>{t.seeAll}</span>
            <ArrowRight size={15} className="text-green-500" />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}


// ══════════════════════════════════════════════════════════════════════
// 2.  HowItWorks (Nafis och yashil nish bilan jihozlandi)
// ══════════════════════════════════════════════════════════════════════

const STEPS = {
  uz: [
    { icon: Search,            num:"01", color:"bg-green-50/60 text-green-600 border-green-100/60 hover:bg-green-100/30",
      title:"Kategoriyani tanlang",
      desc:"13 ta kategoriyadan kerakli mutaxassisni toping — fotograf, boshlovchi, videograf va boshqalar." },
    { icon: SlidersHorizontal, num:"02", color:"bg-green-50/60 text-green-600 border-green-100/60 hover:bg-green-100/30",
      title:"Profillarni solishtiring",
      desc:"Narx, reyting, portfolio va sharhlar asosida eng yaxshisini tanlang. Filterlar yordam beradi." },
    { icon: PhoneCall,         num:"03", color:"bg-green-50/60 text-green-600 border-green-100/60 hover:bg-green-100/30",
      title:"To'g'ridan-to'g'ri bog'laning",
      desc:"Telefon yoki Telegram orqali bevosita muloqot qiling. Hech qanday vositachi yo'q." },
    { icon: Star,              num:"04", color:"bg-green-50/60 text-green-600 border-green-100/60 hover:bg-green-100/30",
      title:"Sharh qoldiring",
      desc:"To'ydan keyin sharh yozing. Bu boshqa juftliklarning to'g'ri tanlov qilishiga yordam beradi." },
  ],
  ru: [
    { icon: Search,            num:"01", color:"bg-green-50/60 text-green-600 border-green-100/60 hover:bg-green-100/30",
      title:"Выберите категорию",
      desc:"Найдите специалиста из 13 категорий — фотограф, тамада, видеограф и другие." },
    { icon: SlidersHorizontal, num:"02", color:"bg-green-50/60 text-green-600 border-green-100/60 hover:bg-green-100/30",
      title:"Сравните профили",
      desc:"Выберите лучшего по цене, рейтингу, портфолио и отзывам. Фильтры помогут сузить выбор." },
    { icon: PhoneCall,         num:"03", color:"bg-green-50/60 text-green-600 border-green-100/60 hover:bg-green-100/30",
      title:"Свяжитесь напрямую",
      desc:"Общайтесь с исполнителем напрямую по телефону или в Telegram. Без посредников." },
    { icon: Star,              num:"04", color:"bg-green-50/60 text-green-600 border-green-100/60 hover:bg-green-100/30",
      title:"Оставьте отзыв",
      desc:"После свадьбы напишите отзыв — это поможет другим парам сделать правильный выбор." },
  ],
};

const HIW_L = {
  uz:{ eyebrow:"Jarayon", title:"Qanday ishlaydi?", subtitle:"4 oddiy qadam bilan orzu to'yingizni rejalashtiring" },
  ru:{ eyebrow:"Как работает", title:"Всего 4 шага", subtitle:"Запланируйте свадьбу мечты за четыре простых шага" },
};

export function HowItWorks() {
  const { locale } = useAppStore();
  const steps = STEPS[locale];
  const t = HIW_L[locale];

  return (
    <section className="py-24 bg-[#FAFBF9] border-b border-[#E1E6E1]/70 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(34,197,94,0.025),transparent_65%)] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 lg:px-8 relative z-10">
        <motion.div className="text-center mb-20"
          initial="hidden" whileInView="visible" viewport={{ once:true, margin:"-100px" }}
          variants={slowFadeIn}>
          
          {/* Sarlavha nishi (Och yashil nish ko'rinishiga o'tkazildi) */}
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-green-50 border border-green-100 text-xs font-bold text-green-700 tracking-wider uppercase mb-4 select-none">
            <Sparkles size={11} className="text-green-600 animate-pulse" />
            {t.eyebrow}
          </span>
          
          <h2 className="font-serif text-3xl md:text-5xl font-bold text-neutral-900 tracking-tight mb-4">{t.title}</h2>
          <p className="font-sans text-sm md:text-base text-neutral-500 max-w-lg mx-auto leading-relaxed">{t.subtitle}</p>
        </motion.div>

        <div className="relative">
          {/* Ulanish chizig'ining yashil progress animatsiyasi */}
          <div className="absolute top-10 left-[12%] right-[12%] h-[2px] hidden lg:block z-0 bg-neutral-100 overflow-hidden">
            <motion.div 
              className="h-full bg-green-500/25"
              initial={{ width: "0%" }}
              whileInView={{ width: "100%" }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 1.5, ease: "easeInOut" }}
            />
          </div>

          <motion.div 
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            variants={faderContainer}
          >
            {steps.map((s, i) => {
              const Icon = s.icon;
              return (
                <motion.div 
                  key={i} 
                  variants={faderItemUp}
                  className="relative flex flex-col items-center text-center z-10 group"
                >
                  {/* Step icon */}
                  <div className="relative mb-7">
                    <div className={cn(
                      "w-20 h-20 rounded-2xl border flex items-center justify-center",
                      "bg-white shadow-md shadow-neutral-200/20 transition-all duration-500",
                      "group-hover:-translate-y-2 group-hover:shadow-lg group-hover:shadow-green-500/10",
                      s.color,
                    )}>
                      <Icon size={26} className="transition-transform duration-500 group-hover:scale-105" />
                    </div>
                    <span className="absolute -top-2.5 -right-2.5 w-7 h-7 rounded-full bg-green-600 text-white text-[10px] font-black flex items-center justify-center shadow-md shadow-green-600/20">
                      {s.num}
                    </span>
                  </div>

                  <h3 className="font-sans font-bold text-neutral-855 text-base mb-3 group-hover:text-green-700 transition-colors duration-300">
                    {s.title}
                  </h3>
                  <p className="font-sans text-sm text-neutral-500 leading-relaxed max-w-[240px]">{s.desc}</p>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </div>
    </section>
  );
}


// ══════════════════════════════════════════════════════════════════════
// 3.  Testimonials (Sut rang fon, silliq slayd va nafis yashil nish)
// ══════════════════════════════════════════════════════════════════════

const REVIEWS = {
  uz: [
    { id:1, couple:"Zulfiya & Bobur", date:"2024 mart", city:"Toshkent",
      avatar:"https://images.unsplash.com/photo-1474978528675-4a50a4508dc6?w=120&q=80",
      text:"Tuylar.uz orqali fotograf va toastmasterni topdik. Ikkalasi ham juda professional edi. To'yimiz orzularimizdan ham chiroyli bo'ldi!",
      rating:5, tags:["Aziza Karimova (Foto)","Jasur Toshmatov (Boshlovchi)"] },
    { id:2, couple:"Dilnoza & Sardor", date:"2024 may", city:"Samarqand",
      avatar:"https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=120&q=80",
      text:"Samarqandda yaxshi mutaxassis topish qiyin edi. Tuylar.uz da topilgan videograf ishimizni ancha osonlashtirdi!",
      rating:5, tags:["Sitora Nazarova (Video)"] },
    { id:3, couple:"Nargiza & Ulugbek", date:"2024 iyun", city:"Toshkent",
      avatar:"https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=120&q=80",
      text:"Planner funksiyasi juda qulay — barcha xarajatlarni kuzatdik va checklist bilan hech narsani unutmadik!",
      rating:5, tags:["Malika Studio (Dekor)","Cake by Lola (Tort)"] },
    { id:4, couple:"Mohira & Firdavs", date:"2024 sentabr", city:"Namangan",
      avatar:"https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=120&q=80",
      text:"Namanganda ham tanlov keng ekan! Hamma xizmatlarni bir joydan topdik va narxlar ham qulay edi.",
      rating:4, tags:["3 ta mutaxassis"] },
  ],
  ru: [
    { id:1, couple:"Зульфия & Бобур", date:"март 2024", city:"Ташкент",
      avatar:"https://images.unsplash.com/photo-1474978528675-4a50a4508dc6?w=120&q=80",
      text:"Нашли фотографа и тамаду через Tuylar.uz. Оба были очень профессиональны. Свадьба получилась лучше, чем мечтали!",
      rating:5, tags:["Азиза Каримова (Фото)","Жасур Тошматов (Тамада)"] },
    { id:2, couple:"Дильноза & Сардор", date:"май 2024", city:"Самарканд",
      avatar:"https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=120&q=80",
      text:"В Самарканде сложно найти хорошего специалиста. Видеограф с Tuylar.uz сильно облегчил задачу!",
      rating:5, tags:["Ситора Назарова (Видео)"] },
    { id:3, couple:"Наргиза & Улугбек", date:"июнь 2024", city:"Ташкент",
      avatar:"https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=120&q=80",
      text:"Функция планировщика очень удобна — отслеживали все расходы, с чеклистом ничего не забыли!",
      rating:5, tags:["Malika Studio (Декор)","Cake by Lola (Торт)"] },
    { id:4, couple:"Мохира & Фирдавс", date:"сентябрь 2024", city:"Наманган",
      avatar:"https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=120&q=80",
      text:"В Намангане тоже большой выбор! Нашли все услуги в одном месте, цены были приятными.",
      rating:4, tags:["3 специалиста"] },
  ],
};

const TL = {
  uz:{ eyebrow:"Sharhlar", title:"Juftliklar nima deydi?", subtitle:"Haqiqiy to'ylardan olingan tajribalar" },
  ru:{ eyebrow:"Отзывы",  title:"Что говорят пары",        subtitle:"Настоящий опыт реальных свадеб" },
};

export function Testimonials() {
  const { locale } = useAppStore();
  const items = REVIEWS[locale];
  const t = TL[locale];

  const [active, setActive] = useState(0);
  const [[page, direction], setPage] = useState([0, 0]);

  const navigate = (nextIndex: number, newDirection: number) => {
    setActive(nextIndex);
    setPage([nextIndex, newDirection]);
  };

  const prev = () => {
    const nextIndex = (active - 1 + items.length) % items.length;
    navigate(nextIndex, -1);
  };

  const next = () => {
    const nextIndex = (active + 1) % items.length;
    navigate(nextIndex, 1);
  };

  const cur = items[active];

  return (
    <section className="py-24 bg-[#FAFBF9] border-b border-[#E1E6E1]/70 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,rgba(34,197,94,0.02),transparent_60%)] pointer-events-none" />

      <div className="max-w-5xl mx-auto px-4 lg:px-8 relative z-10">
        <motion.div className="text-center mb-16"
          initial="hidden" whileInView="visible" viewport={{ once:true }}
          variants={slowFadeIn}>
          
          {/* Sarlavha nishi (Och yashil nish ko'rinishiga o'tkazildi) */}
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-green-50 border border-green-100 text-xs font-bold text-green-700 tracking-wider uppercase mb-4 select-none">
            <Sparkles size={11} className="text-green-600 animate-pulse" />
            {t.eyebrow}
          </span>
          
          <h2 className="font-serif text-3xl md:text-5xl font-bold text-neutral-900 tracking-tight mb-3">{t.title}</h2>
          <p className="font-sans text-sm md:text-base text-neutral-500">{t.subtitle}</p>
        </motion.div>

        {/* Card slider with AnimatePresence */}
        <div className="relative min-h-[360px] md:min-h-[300px] flex flex-col justify-center mb-10">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div 
              key={active}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="bg-white border border-green-100/40 rounded-3xl p-8 md:p-12 shadow-[0_20px_50px_rgba(34,197,94,0.04)] relative overflow-hidden w-full"
            >
              {/* Big quote watermark */}
              <div className="absolute top-6 right-8 opacity-[0.03] text-green-950 pointer-events-none">
                <Quote size={110} className="stroke-[1.5]" />
              </div>

              {/* Stars */}
              <div className="flex gap-1.5 mb-6">
                {Array.from({length:5}).map((_,i) => (
                  <Star key={i} size={15} className={i < cur.rating ? "fill-green-500 text-green-500" : "text-neutral-200 fill-neutral-200"} />
                ))}
              </div>

              <p className="font-serif text-lg md:text-xl font-medium text-neutral-700 leading-relaxed italic mb-8">
                "{cur.text}"
              </p>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 pt-6 border-t border-neutral-100">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-green-100 shrink-0">
                    <Image src={cur.avatar} alt="" width={48} height={48} className="object-cover w-full h-full" />
                  </div>
                  <div>
                    <p className="font-sans font-bold text-neutral-900 text-sm">{cur.couple}</p>
                    <p className="text-[11px] font-semibold text-neutral-400">{cur.date} · {cur.city}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {cur.tags.map((tag) => (
                    <span key={tag} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-green-50 border border-green-100 text-[10px] font-bold text-green-700 select-none">
                      ✓ {tag}
                    </span>
                  ))}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-5">
          <motion.button 
            onClick={prev}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="w-11 h-11 rounded-full border border-neutral-200 bg-white flex items-center justify-center text-neutral-550 hover:border-green-400 hover:text-green-650 transition-colors active:scale-90 shadow-xs"
          >
            <ChevronLeft size={18} />
          </motion.button>

          {/* Avatar dots */}
          <div className="flex items-center gap-2.5">
            {items.map((item, i) => (
              <button key={i} onClick={() => navigate(i, i > active ? 1 : -1)}
                className={cn("w-10 h-10 rounded-full overflow-hidden border-2 transition-all duration-300 relative",
                  i===active ? "border-green-500 scale-110 shadow-md shadow-green-500/20" : "border-neutral-200/50 opacity-40 hover:opacity-80"
                )}>
                <Image src={item.avatar} alt="" width={40} height={40} className="object-cover w-full h-full" />
              </button>
            ))}
          </div>

          <motion.button 
            onClick={next}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="w-11 h-11 rounded-full border border-neutral-200 bg-white flex items-center justify-center text-neutral-550 hover:border-green-400 hover:text-green-650 transition-colors active:scale-90 shadow-xs"
          >
            <ChevronRight size={18} />
          </motion.button>
        </div>
      </div>
    </section>
  );
}


// ══════════════════════════════════════════════════════════════════════
// 4.  ForVendorsCTA (To'q baxmal yashil / Och yashil porlash)
// ══════════════════════════════════════════════════════════════════════

const CL = {
  uz: {
    eyebrow:"Mutaxassislar uchun", title:"Siz mutaxassismisiz?",
    subtitle:"1000+ kelin-kuyov bilan bog'laning. Ro'yxatdan o'tish va asosiy profil — to'liq bepul.",
    features:["Bepul profil yaratish","Tasdiqlangan ko'rinish (Verified)","Bevosita mijozlar bilan aloqa","Portfolio va galereya","Sharh va reyting tizimi","Telegram integratsiya"],
    cta:"Hoziroq ro'yxatdan o'ting", ctaSub:"Ro'yxatdan o'tish 2 daqiqa vaqt oladi",
    stats:[
      { val:"1200+", label:"Aktiv mutaxassis", icon:UserCheck, color: "text-green-450 bg-green-900/40 group-hover:bg-green-900/60 group-hover:text-green-300", border: "hover:border-green-500/30 shadow-green-500/5" },
      { val:"8400+", label:"Bajarilgan to'ylar", icon:HeartHandshake, color: "text-green-450 bg-green-900/40 group-hover:bg-green-900/60 group-hover:text-green-300", border: "hover:border-green-500/30 shadow-green-500/5" },
      { val:"4.8★",  label:"O'rtacha reyting",  icon:Star, color: "text-green-450 bg-green-900/40 group-hover:bg-green-900/60 group-hover:text-green-300", border: "hover:border-green-500/30 shadow-green-500/5" },
      { val:"13",    label:"Shahar bo'ylab",     icon:Map, color: "text-green-450 bg-green-900/40 group-hover:bg-green-900/60 group-hover:text-green-300", border: "hover:border-green-500/30 shadow-green-500/5" },
    ],
  },
  ru: {
    eyebrow:"Для специалистов", title:"Вы специалист?",
    subtitle:"Связывайтесь с 1000+ парами. Регистрация и базовый профиль — полностью бесплатно.",
    features:["Бесплатное создание профиля","Статус Verified (проверен)","Прямой контакт с клиентами","Портфолио и галерея","Система отзывов и рейтингов","Интеграция Telegram"],
    cta:"Зарегистрироваться сейчас", ctaSub:"Регистрация займёт 2 минуты",
    stats:[
      { val:"1200+", label:"Активных специалистов", icon:UserCheck, color: "text-green-450 bg-green-900/40 group-hover:bg-green-900/60 group-hover:text-green-300", border: "hover:border-green-500/30 shadow-green-500/5" },
      { val:"8400+", label:"Проведённых свадеб",    icon:HeartHandshake, color: "text-green-450 bg-green-900/40 group-hover:bg-green-900/60 group-hover:text-green-300", border: "hover:border-green-500/30 shadow-green-500/5" },
      { val:"4.8★",  label:"Средний рейтинг",       icon:Star, color: "text-green-450 bg-green-900/40 group-hover:bg-green-900/60 group-hover:text-green-300", border: "hover:border-green-500/30 shadow-green-500/5" },
      { val:"13",    label:"Городов охвата",         icon:Map, color: "text-green-450 bg-green-900/40 group-hover:bg-green-900/60 group-hover:text-green-300", border: "hover:border-green-500/30 shadow-green-500/5" },
    ],
  },
} as const;

export function ForVendorsCTA() {
  const { locale } = useAppStore();
  const t = CL[locale];

  return (
    <section className="py-24 bg-green-950 relative overflow-hidden">
      {/* Orqa fon och yashil ambient nurlari */}
      <motion.div 
        className="absolute inset-0 bg-[radial-gradient(circle_at_30%_40%,rgba(34,197,94,0.06),transparent_55%)] pointer-events-none"
        animate={{
          opacity: [0.8, 1.1, 0.8]
        }}
        transition={{
          duration: 8,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      />
      <div className="absolute top-0 right-0 w-[600px] h-[600px] rounded-full bg-green-900/20 translate-x-1/3 -translate-y-1/3 blur-3xl pointer-events-none" />
      <div
        className="absolute inset-0 opacity-[0.02] pointer-events-none"
        style={{ backgroundImage:"radial-gradient(circle, #22c55e 1px, transparent 1px)", backgroundSize:"28px 28px" }}
      />

      <div className="relative max-w-7xl mx-auto px-4 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">

          {/* Left panel */}
          <motion.div className="lg:col-span-6"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            variants={slowFadeIn}
          >
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-green-900/80 border border-green-800 text-xs font-bold text-green-300 tracking-wider uppercase mb-6 select-none shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
              {t.eyebrow}
            </span>
            <h2 className="font-serif text-4xl md:text-5xl font-bold text-white tracking-tight leading-tight mb-5">{t.title}</h2>
            <p className="font-sans text-base text-green-100/80 mb-8 leading-relaxed max-w-xl">{t.subtitle}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-10">
              {t.features.map((f, i) => (
                <motion.div 
                  key={f} 
                  initial={{ opacity: 0, x: -10 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.05, duration: 0.4 }}
                  className="flex items-center gap-3 group/item cursor-default"
                >
                  <div className="w-5.5 h-5.5 rounded-md bg-green-900 border border-green-800 flex items-center justify-center shrink-0 group-hover/item:border-green-550/60 transition-colors">
                    <CheckCircle2 size={12} className="text-green-400" />
                  </div>
                  <span className="font-sans text-sm font-medium text-green-100/85 group-hover/item:text-white transition-colors">{f}</span>
                </motion.div>
              ))}
            </div>

            <div>
              <Link href="/vendor/register"
                className="inline-flex items-center gap-2.5 px-7 py-4 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-bold text-sm rounded-xl transition-all duration-300 shadow-lg shadow-green-900/50 hover:shadow-green-500/25 active:scale-[0.98] group">
                {t.cta}
                <ArrowRight size={15} className="group-hover:translate-x-1.5 transition-transform duration-300" />
              </Link>
              <p className="text-[11px] text-green-400/60 font-medium mt-3.5 ml-1">{t.ctaSub}</p>
            </div>
          </motion.div>

          {/* Right — stats grid */}
          <motion.div 
            className="lg:col-span-6 grid grid-cols-2 gap-4"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-40px" }}
            variants={faderContainer}
          >
            {t.stats.map((s) => {
              const Icon = s.icon;
              return (
                <motion.div key={s.val}
                  variants={faderItemUp}
                  className={cn(
                    "bg-green-900/20 border border-green-800/40 rounded-2xl p-6",
                    "hover:bg-green-900/45 hover:shadow-xl transition-all duration-500 group hover:-translate-y-2",
                    s.border
                  )}
                >
                  <div className={cn(
                    "w-11 h-11 rounded-xl flex items-center justify-center mb-5 transition-transform duration-500 group-hover:scale-110",
                    s.color
                  )}>
                    <Icon size={20} />
                  </div>
                  <p className="font-sans text-3xl font-black text-white tracking-tight mb-1.5">{s.val}</p>
                  <p className="font-sans text-xs font-semibold text-green-300/70 group-hover:text-green-250 transition-colors">{s.label}</p>
                </motion.div>
              );
            })}
          </motion.div>

        </div>
      </div>
    </section>
  );
}