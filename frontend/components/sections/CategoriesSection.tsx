"use client";

import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { useAppStore } from "@/lib/store";
import { VENDOR_CATEGORY_ICONS, VENDOR_CATEGORIES, cn } from "@/lib/utils";

// ─── i18n ────────────────────────────────────────────────────────────
const L = {
  uz: {
    eyebrow:  "Xizmatlar",
    title:    "Kerakli mutaxassisni toping",
    subtitle: "13 kategoriyada 1 200+ tasdiqlangan profil",
    seeAll:   "Barchasini ko'rish",
    cats: {
      toastmaster:  "Boshlovchilar",  photographer:  "Fotograflar",
      videographer: "Videograflar",   reelsmaker:    "Reelsmakerlar",
      stylist:      "Stilistlar",     cover_band:    "Kaver-guruhlar",
      confectioner: "Qandolatchilar", show_program:  "Shou-dastur",
      choreographer:"Xoreograflar",   dj:            "DJ & Texnika",
      dress:        "Kelin liboslari",decor:         "Dekor & Bezash",
      invitation:   "Taklifnomalar",
    },
    counts: {
      toastmaster: "240+", photographer: "310+", videographer: "180+",
      reelsmaker: "95+",   stylist: "150+",       cover_band: "60+",
      confectioner:"85+",  show_program: "45+",   choreographer:"70+",
      dj: "55+",           dress: "120+",          decor: "140+",
      invitation: "80+",
    },
  },
  ru: {
    eyebrow:  "Услуги",
    title:    "Найдите нужного специалиста",
    subtitle: "1 200+ проверенных профилей в 13 категориях",
    seeAll:   "Смотреть все",
    cats: {
      toastmaster:  "Ведущие",        photographer:  "Фотографы",
      videographer: "Видеографы",     reelsmaker:    "Рилсмейкеры",
      stylist:      "Стилисты",       cover_band:    "Кавер-группы",
      confectioner: "Кондитеры",      show_program:  "Шоу-программа",
      choreographer:"Хореографы",     dj:            "DJ & Техника",
      dress:        "Свадебные платья",decor:        "Декор & Оформление",
      invitation:   "Приглашения",
    },
    counts: {
      toastmaster: "240+", photographer: "310+", videographer: "180+",
      reelsmaker: "95+",   stylist: "150+",       cover_band: "60+",
      confectioner:"85+",  show_program: "45+",   choreographer:"70+",
      dj: "55+",           dress: "120+",          decor: "140+",
      invitation: "80+",
    },
  },
} as const;

// ─── Animation variants ───────────────────────────────────────────────
const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05 } },
};

const cardVariant = {
  hidden: { opacity: 0, y: 30, scale: 0.98 },
  show: { 
    opacity: 1, 
    y: 0, 
    scale: 1,
    transition: { 
      type: "spring",
      stiffness: 75,
      damping: 18
    } 
  },
};

// ─── Component ───────────────────────────────────────────────────────
export function CategoriesSection() {
  const { locale } = useAppStore();
  const t = L[locale];

  return (
    <section className="py-16 lg:py-24 bg-[#FAF9F6] border-b border-[#EAE6DF]/60 relative overflow-hidden">
      
      {/* Silliq orqa fon nuri */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_center,rgba(34,197,94,0.025),transparent_55%)] pointer-events-none" />
      <div className="absolute top-0 left-1/3 w-80 h-80 bg-green-500/[0.01] rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-5 lg:px-8 relative z-10">

        {/* ── Sarlavha qismi (Header) ── */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          >
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-green-50 border border-green-100 text-xs font-bold text-green-700 tracking-wider uppercase mb-4 select-none">
              <Sparkles className="text-green-600 animate-pulse" size={11} />
              {t.eyebrow}
            </span>
            <h2 className="font-sans font-black text-3xl md:text-5xl font-bold text-neutral-900 tracking-tighter leading-[0.95] mt-1">
              {t.title}
            </h2>
            <p className="font-sans text-sm md:text-base text-neutral-500 mt-4 leading-relaxed">{t.subtitle}</p>
          </motion.div>

          {/* Desktop redirekt tugmasi */}
          <motion.div
            initial={{ opacity: 0, x: 15 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="hidden md:block shrink-0"
          >
            <Link
              href="/catalog"
              className="inline-flex items-center gap-2.5 text-sm font-bold text-neutral-850 hover:text-green-600 transition-colors group"
            >
              <span>{t.seeAll}</span>
              <span className="p-2 rounded-full bg-white border border-green-100 text-green-500 group-hover:bg-green-500 group-hover:text-white transition-all duration-300 shadow-sm">
                <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
              </span>
            </Link>
          </motion.div>
        </div>

        {/* ── Panellar katagi (Bento / Grid Layout) ── */}
        <motion.div
          className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-4"
          variants={container}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-40px" }}
        >
          {VENDOR_CATEGORIES.map((cat) => {
            return (
              <motion.div key={cat} variants={cardVariant}>
                <Link
                  href={`/catalog?category=${cat}`}
                  className={cn(
                    "group flex flex-col items-center justify-center gap-4 p-5 rounded-2xl",
                    "bg-white border border-green-100/30 transition-all duration-500",
                    "hover:-translate-y-2 hover:shadow-[0_20px_50px_rgba(34,197,94,0.06)] hover:border-green-300",
                    "h-[160px] text-center relative overflow-hidden"
                  )}
                >
                  {/* Karta orqa fon yashil neon jilosi */}
                  <div className="absolute -inset-px rounded-2xl bg-gradient-to-tr from-green-500/[0.04] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

                  {/* Ikonka idishi (Och yashildan maysa yashiliga silliq o'tadi) */}
                  <div className="w-12 h-12 rounded-2xl bg-green-500/[0.05] border border-green-100/50 flex items-center justify-center text-green-600 transition-all duration-500 group-hover:scale-110 group-hover:bg-green-600 group-hover:text-white group-hover:shadow-lg group-hover:shadow-green-500/10">
                    <span className="text-xl leading-none flex items-center justify-center select-none">
                      {VENDOR_CATEGORY_ICONS[cat]}
                    </span>
                  </div>

                  {/* Toifa matnlari */}
                  <div className="relative z-10 select-none">
                    <p className="font-sans font-bold text-[11px] xl:text-xs text-neutral-800 leading-tight line-clamp-2">
                      {t.cats[cat as keyof typeof t.cats]}
                    </p>
                    <p className="font-sans text-[10px] font-black text-green-600 mt-1.5 bg-green-50 px-2 py-0.5 rounded-full inline-block leading-none">
                      {t.counts[cat as keyof typeof t.counts]}
                    </p>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </motion.div>

        {/* Mobil uchun moslashuvchan CTA tugma */}
        <motion.div
          className="mt-12 md:hidden"
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <Link
            href="/catalog"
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