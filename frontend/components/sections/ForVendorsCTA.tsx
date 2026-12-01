"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import { 
  ArrowRight, 
  CheckCircle2, 
  Instagram, 
  Send, 
  Youtube, 
  UserCheck, 
  Heart, 
  Star, 
  Map,
  Sparkles,
  ArrowUpRight
} from "lucide-react";
import { motion } from "framer-motion";
import { useAppStore } from "@/lib/store";

// ══════════════════════════════════════════════════════════════════════
// ANIMATION CONFIGURATIONS
// ══════════════════════════════════════════════════════════════════════

const faderContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.1,
    },
  },
};

const faderItemUp = {
  hidden: { opacity: 0, y: 25 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      type: "spring",
      stiffness: 80,
      damping: 18,
    },
  },
};

// ══════════════════════════════════════════════════════════════════════
// ForVendorsCTA Komponenti
// ══════════════════════════════════════════════════════════════════════

export function ForVendorsCTA() {
  const { locale } = useAppStore();

  const L = locale === "uz"
    ? {
        eyebrow: "Mutaxassislar uchun",
        title: "Siz mutaxassismisiz?",
        subtitle: "1000+ kelin-kuyov bilan bog'laning. Ro'yxatdan o'tish va asosiy profil — to'liq bepul.",
        features: [
          "Bepul profil yaratish",
          "Tasdiqlangan ko'rinish (Verified)",
          "Bevosita mijozlar bilan aloqa",
          "Portfolio va galereya",
          "Sharh va reyting tizimi",
          "Telegram va Instagram integratsiya",
        ],
        cta: "Hoziroq ro'yxatdan o'ting",
        ctaSub: "Ro'yxatdan o'tish 2 daqiqa vaqt oladi",
      }
    : {
        eyebrow: "Для специалистов",
        title: "Вы специалист?",
        subtitle: "Связывайтесь с 1000+ парами. Регистрация и базовый профиль — полностью бесплатно.",
        features: [
          "Бесплатное создание профиля",
          "Статус Verified (проверен)",
          "Прямой контакт с клиентами",
          "Портфолио и галерея",
          "Система отзывов и рейтингов",
          "Интеграция Telegram и Instagram",
        ],
        cta: "Зарегистрироваться сейчас",
        ctaSub: "Регистрация займёт 2 минуты",
      };

  const stats = [
    { 
      num: "1200+", 
      label: locale === "uz" ? "Aktiv mutaxassis" : "Активных специалистов", 
      icon: UserCheck,
      color: "text-amber-400 bg-amber-500/10 group-hover:bg-amber-500/20 group-hover:text-amber-300",
      border: "hover:border-amber-500/30 shadow-amber-500/5"
    },
    { 
      num: "8400+", 
      label: locale === "uz" ? "Bajarilgan to'ylar" : "Проведённых свадеб", 
      icon: Heart,
      color: "text-rose-400 bg-rose-500/10 group-hover:bg-rose-500/20 group-hover:text-rose-300",
      border: "hover:border-rose-500/30 shadow-rose-500/5"
    },
    { 
      num: "4.8", 
      label: locale === "uz" ? "O'rtacha reyting" : "Средний рейтинг", 
      icon: Star,
      color: "text-yellow-400 bg-yellow-500/10 group-hover:bg-yellow-500/20 group-hover:text-yellow-300",
      border: "hover:border-yellow-500/30 shadow-yellow-500/5"
    },
    { 
      num: "13", 
      label: locale === "uz" ? "Shahar bo'ylab" : "Городов охвата", 
      icon: Map,
      color: "text-blue-400 bg-blue-500/10 group-hover:bg-blue-500/20 group-hover:text-blue-300",
      border: "hover:border-blue-500/30 shadow-blue-500/5"
    },
  ];

  return (
    <section className="py-24 bg-zinc-950 relative overflow-hidden border-t border-zinc-900">
      
      {/* Sekin harakatlanuvchi premium orqa fon nurlari */}
      <motion.div 
        className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(245,158,11,0.04),transparent_50%)] pointer-events-none"
        animate={{
          opacity: [0.8, 1.1, 0.8],
        }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div 
        className="absolute top-0 right-0 w-96 h-96 bg-amber-500/5 rounded-full translate-x-1/3 -translate-y-1/3 blur-3xl pointer-events-none"
        animate={{
          x: [20, 0, 20],
          y: [-20, 0, -20],
        }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
      />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-rose-550/3 rounded-full -translate-x-1/3 translate-y-1/3 blur-3xl pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          
          {/* Chap taraf: Ma'lumot va Matnlar (Sahifaga kelganda paydo bo'ladi) */}
          <motion.div 
            className="lg:col-span-6"
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          >
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-xs font-bold text-amber-500 tracking-wider uppercase mb-6 select-none">
              <Sparkles size={12} className="animate-pulse" />
              {L.eyebrow}
            </span>
            <h2 className="font-serif text-4xl md:text-5xl font-bold text-white tracking-tight leading-tight mb-6">
              {L.title}
            </h2>
            <p className="font-sans text-base md:text-lg text-zinc-400 mb-8 leading-relaxed">
              {L.subtitle}
            </p>

            {/* Belgilar ro'yxati */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-10">
              {L.features.map((f, idx) => (
                <motion.div 
                  key={f} 
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.05, duration: 0.4 }}
                  className="flex items-center gap-3 group/item cursor-default"
                >
                  <div className="w-5.5 h-5.5 rounded-md bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0 group-hover/item:border-amber-500/40 transition-colors">
                    <CheckCircle2 size={12} className="text-amber-500" />
                  </div>
                  <span className="font-sans text-sm font-medium text-zinc-350 group-hover/item:text-zinc-200 transition-colors">{f}</span>
                </motion.div>
              ))}
            </div>

            {/* Tugma */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div>
                <Link 
                  href="/vendor/register" 
                  className="inline-flex items-center gap-2.5 px-7 py-4 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-755 text-white font-bold text-sm rounded-xl transition-all duration-300 shadow-lg shadow-amber-550/10 hover:shadow-amber-500/25 active:scale-[0.98] group"
                >
                  <span>{L.cta}</span>
                  <ArrowRight size={15} className="group-hover:translate-x-1 transition-transform duration-350" />
                </Link>
                <p className="text-xs text-zinc-500 font-medium mt-3.5 ml-1">{L.ctaSub}</p>
              </div>
            </div>
          </motion.div>

          {/* O'ng taraf: Statistika kartalari (Ketma-ket chiqish animatsiyasi) */}
          <motion.div 
            className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-40px" }}
            variants={faderContainer}
          >
            {stats.map((s) => {
              const Icon = s.icon;
              return (
                <motion.div 
                  key={s.num}
                  variants={faderItemUp}
                  className={cn(
                    "bg-zinc-900/30 backdrop-blur-md border border-zinc-800/80 rounded-2xl p-6",
                    "hover:bg-zinc-900/70 hover:shadow-xl transition-all duration-500 group hover:-translate-y-2",
                    s.border
                  )}
                >
                  <div className={cn(
                    "w-11 h-11 rounded-xl flex items-center justify-center mb-5 transition-transform duration-500 group-hover:scale-110",
                    s.color
                  )}>
                    <Icon size={20} />
                  </div>
                  <p className="font-sans text-3xl font-extrabold text-white tracking-tight mb-1.5">
                    {s.num}
                  </p>
                  <p className="font-sans text-xs font-semibold text-zinc-400 group-hover:text-zinc-300 transition-colors">
                    {s.label}
                  </p>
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
// Footer Komponenti
// ══════════════════════════════════════════════════════════════════════

export function Footer() {
  const { locale } = useAppStore();

  const L = locale === "uz"
    ? {
        tagline: "O'zbekistondagi to'y mutaxassislari va joylari platformasi",
        catalog: "Katalog", vendors: "Mutaxassislar", venues: "To'y joylari",
        invitations: "Taklifnomalar", planner: "Planner",
        forVendors: "Mutaxassislar uchun", register: "Ro'yxatdan o'tish",
        blog: "Blog", about: "Biz haqimizda", contact: "Aloqa",
        rights: "Barcha huquqlar himoyalangan",
        privacy: "Maxfiylik siyosati", terms: "Foydalanish shartlari",
      }
    : {
        tagline: "Платформа свадебных специалистов и площадок в Узбекистане",
        catalog: "Каталог", vendors: "Специалисты", venues: "Площадки",
        invitations: "Приглашения", planner: "Планировщик",
        forVendors: "Для специалистов", register: "Регистрация",
        blog: "Блог", about: "О нас", contact: "Контакты",
        rights: "Все права защищены",
        privacy: "Политика конфиденциальности", terms: "Условия использования",
      };

  return (
    <footer className="bg-zinc-950 border-t border-zinc-900 relative overflow-hidden">
      <div className="absolute inset-x-0 bottom-0 h-40 bg-[radial-gradient(circle_at_bottom,rgba(245,158,11,0.02),transparent_60%)] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 lg:px-8 py-16 relative z-10">
        
        {/* Menyular paneli */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 lg:gap-12 mb-16">
          
          {/* Brand & Socials */}
          <div className="col-span-2">
            <Link href="/" className="flex items-center gap-2.5 mb-5 group inline-flex focus:outline-none">
              <motion.div 
                whileHover={{ scale: 1.05, rotate: [0, -5, 5, 0] }}
                transition={{ type: "spring", stiffness: 300, damping: 15 }}
                className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/20"
              >
                <span className="text-white font-serif font-black text-sm">T</span>
              </motion.div>
              <span className="font-serif font-bold text-xl text-white group-hover:text-amber-500 transition-colors duration-300">
                Tuylar.uz
              </span>
            </Link>
            <p className="font-sans text-sm text-zinc-400 leading-relaxed mb-6 max-w-xs">
              {L.tagline}
            </p>
            
            {/* Ijtimoiy tarmoqlar havolalari */}
            <div className="flex gap-3">
              {[
                { icon: Instagram, href: "https://instagram.com/tuylar.uz", label: "Instagram", color: "hover:text-pink-500 hover:bg-pink-500/10 hover:border-pink-500/20" },
                { icon: Send, href: "https://t.me/tuylar_uz", label: "Telegram", color: "hover:text-sky-400 hover:bg-sky-500/10 hover:border-sky-500/20" },
                { icon: Youtube, href: "https://youtube.com/@tuylar", label: "YouTube", color: "hover:text-red-500 hover:bg-red-500/10 hover:border-red-500/20" },
              ].map((s) => (
                <motion.a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  whileHover={{ y: -3, scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className={`w-10 h-10 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-500 transition-colors duration-300 ${s.color}`}
                >
                  <s.icon size={16} />
                </motion.a>
              ))}
            </div>
          </div>

          {/* Havolalar ustunlari */}
          {[
            {
              title: L.catalog,
              links: [
                { label: L.vendors, href: "/catalog" },
                { label: L.venues, href: "/venues" },
                { label: L.invitations, href: "/invitations" },
                { label: L.planner, href: "/planner" },
              ],
            },
            {
              title: L.forVendors,
              links: [
                { label: L.register, href: "/vendor/register" },
                { label: "Dashboard", href: "/dashboard" },
                { label: "FAQ", href: "/faq" },
              ],
            },
            {
              title: L.about,
              links: [
                { label: L.blog, href: "/blog" },
                { label: L.about, href: "/about" },
                { label: L.contact, href: "/contact" },
              ],
            },
          ].map((col) => (
            <div key={col.title}>
              <h4 className="font-sans font-bold text-xs text-white uppercase tracking-wider mb-5 select-none opacity-90">
                {col.title}
              </h4>
              <ul className="space-y-3">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="group inline-flex items-center font-sans text-sm text-zinc-400 hover:text-white transition-colors duration-250"
                    >
                      <span className="transition-transform duration-250 group-hover:translate-x-0.5">{link.label}</span>
                      <ArrowUpRight size={13} className="opacity-0 -translate-x-1.5 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all duration-250 text-amber-500 ml-0.5" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Pastki qism bar */}
        <div className="border-t border-zinc-900 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="font-sans text-xs text-zinc-550 font-medium">
            © {new Date().getFullYear()} Tuylar.uz. {L.rights}
          </p>
          <div className="flex gap-6">
            <Link href="/privacy" className="font-sans text-xs text-zinc-550 hover:text-zinc-300 transition-colors font-medium">
              {L.privacy}
            </Link>
            <Link href="/terms" className="font-sans text-xs text-zinc-550 hover:text-zinc-300 transition-colors font-medium">
              {L.terms}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}