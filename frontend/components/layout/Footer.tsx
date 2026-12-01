"use client";

import Link from "next/link";
import { Phone, Mail, Send, Instagram, Youtube, Sparkles, ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";
import { useAppStore, useUIStore } from "@/lib/store";
import { cn } from "@/lib/utils";

// ─── Component ───────────────────────────────────────────────────────
export function Footer() {
  const { locale } = useAppStore();
  const { setAuthModalOpen } = useUIStore();

  const L = locale === "uz"
    ? {
        tagline: "O'zbekistondagi to'y mutaxassislari va joylari portali",
        registerBtn: "Ro'yxatdan o'tish",
        isVendor: "Siz mutaxassismisiz?",
        getOrders: "Tuylar.uz orqali buyurtmalar oling",
        contacts: "Aloqa",
        phoneDesc: "Savollar bo'yicha",
        supportDesc: "Reklama va texnik yordam",
        platform: "Platforma",
        venues: "To'yxonalar",
        vendors: "Mutaxassislar",
        rights: "Barcha huquqlar himoyalangan",
        privacy: "Maxfiylik siyosati",
        terms: "Foydalanish shartlari",
        links: {
          planner: "Planner (Rejalashtiruvchi)",
          invitations: "Taklifnomalar",
          blog: "Maqolalar va Blog",
          agency: "Agentlik",
          about: "Biz haqimizda",
          contact: "Kontaktlar",
          logos: "Logotiplar",
          reklama: "Reklama bo'limi",
        },
        venueTypes: {
          restaurant: "Restoranlar", tent: "Chodirlar", veranda: "Verandalar",
          hotel: "Otellar", country: "Dam olish maskanlari", loft: "Loftlar",
          yacht: "Yacht-klublar", mansion: "Osobnyaklar",
        },
        vendorCats: {
          toastmaster: "Boshlovchilar", photographer: "Fotograflar", videographer: "Videograflar",
          reels: "Reelsmakerlar", stylist: "Stilistlar", band: "Kaver-guruhlar",
          cake: "Qandolatchilar", show: "Shou-dasturlar", dance: "Xoreograflar",
          dj: "DJ va Texnika", dress: "Kelin liboslari", decor: "Dekor va Bezash",
        }
      }
    : {
        tagline: "Портал свадебных специалистов и площадок в Узбекистане",
        registerBtn: "Зарегистрироваться",
        isVendor: "Вы подрядчик?",
        getOrders: "Получайте заказы на Tuylar.uz",
        contacts: "Контакты",
        phoneDesc: "По общим вопросам",
        supportDesc: "По рекламе и поддержке",
        platform: "Платформа",
        venues: "Площадки",
        vendors: "Специалисты",
        rights: "Все права защищены",
        privacy: "Политика конфиденциальности",
        terms: "Условия использования",
        links: {
          planner: "Планировщик свадьбы",
          invitations: "Сайты-приглашения",
          blog: "Статьи и Блог",
          agency: "Агентство",
          about: "О нас",
          contact: "Контакты",
          logos: "Логотипы",
          reklama: "По вопросам рекламы",
        },
        venueTypes: {
          restaurant: "Рестораны", tent: "Шатры", veranda: "Веранды",
          hotel: "Отели", country: "Загородные клубы", loft: "Лофты",
          yacht: "Яхт-клубы", mansion: "Особняки",
        },
        vendorCats: {
          toastmaster: "Ведущие", photographer: "Фотографы", videographer: "Видеографы",
          reels: "Рилсмейкеры", stylist: "Стилисты", band: "Кавер-группы",
          cake: "Кондитеры", show: "Шоу-программы", dance: "Хореографы",
          dj: "DJ и Оборудование", dress: "Свадебные платья", decor: "Оформление и декор",
        }
      };

  return (
    <footer className="bg-[#050705] border-t border-green-950/20 text-neutral-400 relative overflow-hidden select-none">
      {/* Silliq maysa yashil fondagi ambient nurlanish (Orqa fon nuri) */}
      <div className="absolute inset-x-0 bottom-0 h-44 bg-[radial-gradient(circle_at_bottom,rgba(34,197,94,0.035),transparent_60%)] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-5 lg:px-8 py-16 relative z-10">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 lg:gap-12 mb-16">
          
          {/* 1-USTUN: Logotip, Ro'yxatdan o'tish va CTA */}
          <div className="col-span-2 md:col-span-1 space-y-6">
            <Link href="/" className="flex items-center gap-2.5 group inline-flex focus:outline-none">
              <div className="w-10 h-10 rounded-xl bg-green-600 flex items-center justify-center shadow-lg shadow-green-500/10 transition-transform duration-300 group-hover:scale-105">
                <span className="text-white font-serif font-black text-base">T</span>
              </div>
              <span className="font-serif font-bold text-xl text-white group-hover:text-green-500 transition-colors duration-300">
                Tuylar.uz
              </span>
            </Link>
            <p className="text-sm text-neutral-500 leading-relaxed max-w-xs">
              {L.tagline}
            </p>
            
            <div className="space-y-4 pt-2">
              <motion.button 
                onClick={() => setAuthModalOpen(true)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                className="w-full sm:w-auto px-6 py-3 border border-green-500/25 hover:border-green-500 text-green-500 hover:text-white hover:bg-green-600 font-bold text-sm rounded-xl transition-all duration-300 text-center shadow-sm"
              >
                {L.registerBtn}
              </motion.button>
              
              <div className="pt-2">
                <p className="text-xs font-bold text-white mb-1.5">{L.isVendor}</p>
                <Link href="/vendor/register" className="inline-flex items-center gap-1 text-[11px] font-bold text-neutral-400 hover:text-white border-b border-neutral-800 hover:border-white transition-all pb-0.5">
                  <span>{L.getOrders}</span>
                  <ArrowUpRight size={12} className="text-green-500" />
                </Link>
              </div>
            </div>
          </div>

          {/* 2-USTUN: Kontaktlar va Ijtimoiy Tarmoqlar */}
          <div className="space-y-5">
            <h4 className="font-sans font-black text-xs lg:text-sm text-white uppercase tracking-wider select-none flex items-center gap-1.5 pb-2 border-b border-neutral-900">
              <Sparkles className="text-green-600 animate-pulse" size={10} />
              {L.contacts}
            </h4>
            <ul className="space-y-4">
              <li className="flex items-start gap-2.5 min-w-0">
                <Phone size={14} className="text-neutral-500 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <a href="tel:+998901234567" className="font-sans font-bold text-sm text-neutral-300 hover:text-white transition-colors block shrink-0">+998 (90) 123-45-67</a>
                  <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider">{L.phoneDesc}</span>
                </div>
              </li>
              <li className="flex items-start gap-2.5 min-w-0">
                <Mail size={14} className="text-neutral-500 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <a href="mailto:info@tuylar.uz" className="font-sans font-bold text-sm text-neutral-300 hover:text-white transition-colors block truncate">info@tuylar.uz</a>
                  <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider">Mijozlar qo'llab-quvvatlash</span>
                </div>
              </li>
              <li className="flex items-start gap-2.5 min-w-0">
                <Mail size={14} className="text-neutral-500 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <a href="mailto:support@tuylar.uz" className="font-sans font-bold text-sm text-neutral-300 hover:text-white transition-colors block truncate">support@tuylar.uz</a>
                  <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider">{L.supportDesc}</span>
                </div>
              </li>
            </ul>

            {/* Rasmda ko'rsatilganidek o'ta nafis, ichi bo'sh, aylana kontur ijtimoiy tugmalar */}
            <div className="flex gap-2.5 pt-3">
              {[
                { icon: Send, href: "https://t.me/tuylar_uz", label: "Telegram", color: "hover:text-green-500 hover:border-green-500/60 hover:bg-green-550/5" },
                { icon: Instagram, href: "https://instagram.com/tuylar.uz", label: "Instagram", color: "hover:text-green-500 hover:border-green-500/60 hover:bg-green-550/5" },
                { icon: Youtube, href: "https://youtube.com/@tuylar", label: "YouTube", color: "hover:text-green-500 hover:border-green-500/60 hover:bg-green-550/5" },
              ].map((s) => (
                <motion.a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  whileHover={{ y: -3, scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className={cn(
                    "w-10 h-10 rounded-full border border-neutral-700/60 flex items-center justify-center text-neutral-400 transition-all duration-300",
                    s.color
                  )}
                >
                  <s.icon size={15} className="stroke-[1.5]" />
                </motion.a>
              ))}
            </div>
          </div>

          {/* 3-USTUN: Platforma havolalari (Maysa yashili silliq siljish bilan) */}
          <div className="space-y-5">
            <h4 className="font-sans font-black text-xs lg:text-sm text-white uppercase tracking-wider select-none pb-2 border-b border-neutral-900">{L.platform}</h4>
            <ul className="space-y-3.5">
              {[
                { label: L.links.planner, href: "/planner" },
                { label: L.links.invitations, href: "/invitations" },
                { label: L.links.blog, href: "/blog" },
                { label: L.links.about, href: "/about" },
                { label: L.links.logos, href: "/logos" },
                { label: L.links.reklama, href: "/reklama" },
              ].map((link) => (
                <li key={link.label}>
                  <motion.div whileHover={{ x: 6 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}>
                    <Link href={link.href} className="font-sans text-[13.5px] font-semibold text-neutral-450 hover:text-green-500 transition-colors">
                      {link.label}
                    </Link>
                  </motion.div>
                </li>
              ))}
            </ul>
          </div>

          {/* 4-USTUN: To'yxonalar (Silliq siljish) */}
          <div className="space-y-5">
            <h4 className="font-sans font-black text-xs lg:text-sm text-white uppercase tracking-wider select-none pb-2 border-b border-neutral-900">{L.venues}</h4>
            <ul className="space-y-3.5">
              {[
                { label: L.venueTypes.restaurant, type: "restaurant" },
                { label: L.venueTypes.tent, type: "tent" },
                { label: L.venueTypes.veranda, type: "veranda" },
                { label: L.venueTypes.hotel, type: "hotel" },
                { label: L.venueTypes.country, type: "country_club" },
                { label: L.venueTypes.loft, type: "loft" },
              ].map((item) => (
                <li key={item.label}>
                  <motion.div whileHover={{ x: 6 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}>
                    <Link href={`/venues?type=${item.type}`} className="font-sans text-[13.5px] font-semibold text-neutral-450 hover:text-green-500 transition-colors">
                      {item.label}
                    </Link>
                  </motion.div>
                </li>
              ))}
            </ul>
          </div>

          {/* 5-USTUN: Mutaxassislar (Silliq siljish) */}
          <div className="space-y-5">
            <h4 className="font-sans font-black text-xs lg:text-sm text-white uppercase tracking-wider select-none pb-2 border-b border-neutral-900">{L.vendors}</h4>
            <ul className="space-y-3.5">
              {[
                { label: L.vendorCats.toastmaster, cat: "toastmaster" },
                { label: L.vendorCats.photographer, cat: "photographer" },
                { label: L.vendorCats.videographer, cat: "videographer" },
                { label: L.vendorCats.stylist, cat: "stylist" },
                { label: L.vendorCats.band, cat: "cover_band" },
                { label: L.vendorCats.cake, cat: "confectioner" },
                { label: L.vendorCats.decor, cat: "decor" },
              ].map((item) => (
                <li key={item.label}>
                  <motion.div whileHover={{ x: 6 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}>
                    <Link href={`/catalog?category=${item.cat}`} className="font-sans text-[13.5px] font-semibold text-neutral-450 hover:text-green-500 transition-colors">
                      {item.label}
                    </Link>
                  </motion.div>
                </li>
              ))}
            </ul>
          </div>

        </div>

        {/* Pastki bar qismi */}
        <div className="border-t border-neutral-900/60 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="font-sans text-[13px] text-neutral-500 font-medium">
            © {new Date().getFullYear()} Tuylar.uz. {L.rights}
          </p>
          <div className="flex gap-6">
            <Link href="/privacy" className="font-sans text-[13px] text-neutral-500 hover:text-neutral-300 transition-colors font-medium">
              {L.privacy}
            </Link>
            <Link href="/terms" className="font-sans text-[13px] text-neutral-500 hover:text-neutral-300 transition-colors font-medium">
              {L.terms}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}