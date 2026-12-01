"use client";

import { useState } from "react";
import {
  LayoutDashboard, User, Image as ImageIcon, Star,
  TrendingUp, Eye, MessageSquare, Settings, LogOut,
  Plus, Edit3, Trash2, Upload, Check, X, Phone,
  Instagram, Send, ChevronRight, BarChart3, Calendar,
  Bell, Package, DollarSign, Users, Heart, Sparkles, ArrowUpRight,
  type LucideIcon,
} from "lucide-react";
import { useAppStore, useAuthStore } from "@/lib/store";
import { cn, formatPrice, VENDOR_CATEGORY_ICONS } from "@/lib/utils";
import Image from "next/image";
import Link from "next/link";

type DashTab = "overview" | "profile" | "gallery" | "services" | "reviews" | "analytics" | "settings";

// Mock dashboard ma'lumotlar ro'yxati
const MOCK_STATS = {
  views: 1247, viewsChange: +18,
  favorites: 89, favoritesChange: +12,
  requests: 34, requestsChange: +5,
  revenue: 12500000, revenueChange: +22,
};

const MOCK_REVIEWS = [
  { id: "r1", author: "Dilnoza & Sardor", rating: 5, date: "2024-06-15", text: "Juda professional va ijodiy!", avatar: "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=80&q=80" },
  { id: "r2", author: "Mohira & Firdavs", rating: 5, date: "2024-05-20", text: "Albom judayam chiroyli chiqdi!", avatar: "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=80&q=80" },
  { id: "r3", author: "Zulfiya & Bobur", rating: 4, date: "2024-04-10", text: "Tavsiya qilaman!", avatar: "https://images.unsplash.com/photo-1474978528675-4a50a4508dc6?w=80&q=80" },
];

const MOCK_GALLERY = [
  "https://images.unsplash.com/photo-1606216794074-735e91aa2c92?w=400&q=80",
  "https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=400&q=80",
  "https://images.unsplash.com/photo-1537047902294-62a40c20a6ae?w=400&q=80",
  "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=400&q=80",
  "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?w=400&q=80",
  "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=400&q=80",
];

const MOCK_SERVICES = [
  { id: "s1", name: "Standart paket", price: 1500000, unit: "per_event", active: true },
  { id: "s2", name: "Premium paket", price: 2500000, unit: "per_event", active: true },
  { id: "s3", name: "Art-wedding", price: 5000000, unit: "per_event", active: true },
  { id: "s4", name: "Love-story", price: 800000, unit: "per_event", active: false },
];

const MOCK_REQUESTS = [
  { id: "q1", name: "Barno Yusupova", date: "2024-09-14", status: "new", phone: "+998901234567", msg: "Sentyabrga fotograf kerak" },
  { id: "q2", name: "Kamola Raximova", date: "2024-10-05", status: "confirmed", phone: "+998907654321", msg: "Oktabr uchun" },
  { id: "q3", name: "Lola Tosheva", date: "2024-11-20", status: "new", phone: "+998991234567", msg: "Noyabrda to'y bor" },
];

const STATUS_LABELS = {
  uz: { new: "Yangi", confirmed: "Tasdiqlangan", cancelled: "Bekor qilindi" },
  ru: { new: "Новая", confirmed: "Подтверждена", cancelled: "Отменена" },
};
const STATUS_COLORS = {
  new: "bg-blue-500/10 text-blue-600",
  confirmed: "bg-emerald-500/10 text-emerald-600",
  cancelled: "bg-rose-500/10 text-rose-600",
};

export default function DashboardPage() {
  const { locale } = useAppStore();
  const { user, logout } = useAuthStore();
  const [activeTab, setActiveTab] = useState<DashTab>("overview");
  const [profileForm, setProfileForm] = useState({
    name: "Aziza Karimova Photography",
    about: "Professional to'y fotografiman. 5 yildan ortiq tajriba.",
    phone: "+998901234567",
    city: "toshkent",
    instagram: "aziza.photo",
    telegram: "azizaphoto",
    homeVisit: false,
    priceFrom: "1500000",
  });
  const [editingService, setEditingService] = useState<string | null>(null);

  const L = locale === "uz"
    ? {
        dashboard: "Dashboard", overview: "Umumiy ko'rinish", profile: "Profil",
        gallery: "Galereya", services: "Xizmatlar", reviews: "Sharhlar",
        analytics: "Statistika", settings: "Sozlamalar",
        views: "Ko'rishlar", favorites: "Sevimlilarga saqlangan",
        requests: "So'rovlar", revenue: "Daromad (taxminiy)",
        thisMonth: "bu oy", vs: "o'tgan oyga nisbatan",
        recentRequests: "So'nggi so'rovlar", allRequests: "Barchasi",
        recentReviews: "So'nggi sharhlar",
        saveProfile: "Profilni saqlash", name: "Ism / Brend nomi",
        about: "O'zingiz haqida", phone: "Telefon",
        city: "Shahar", instagram: "Instagram username",
        telegram: "Telegram username", homeVisit: "Manzilga boraman",
        priceFrom: "Narx (dan, UZS)",
        addPhoto: "Rasm qo'shish", deletePhoto: "O'chirish",
        addService: "Xizmat qo'shish", editService: "Tahrirlash",
        serviceName: "Xizmat nomi", servicePrice: "Narx (UZS)",
        active: "Faol", inactive: "Nofaol",
        reply: "Javob berish", delete: "O'chirish",
        profileLink: "Profilni ko'rish",
        logout: "Chiqish",
        verified: "Tasdiqlangan",
        notVerified: "Tasdiqlanmagan",
        requestVerify: "Tasdiqlashni so'rash",
        weeklyViews: "Haftalik ko'rishlar",
        topKeywords: "Top qidiruv so'zlari",
      }
    : {
        dashboard: "Дашборд", overview: "Обзор", profile: "Профиль",
        gallery: "Галерея", services: "Услуги", reviews: "Отзывы",
        analytics: "Аналитика", settings: "Настройки",
        views: "Просмотры", favorites: "Добавлено в избранное",
        requests: "Заявки", revenue: "Доход (примерный)",
        thisMonth: "в этом месяце", vs: "по сравнению с прошлым",
        recentRequests: "Последние заявки", allRequests: "Все заявки",
        recentReviews: "Последние отзывы",
        saveProfile: "Сохранить профиль", name: "Имя / Название бренда",
        about: "О себе", phone: "Телефон",
        city: "Город", instagram: "Instagram username",
        telegram: "Telegram username", homeVisit: "Выезд на дом",
        priceFrom: "Цена от (UZS)",
        addPhoto: "Добавить фото", deletePhoto: "Удалить",
        addService: "Добавить услугу", editService: "Редактировать",
        serviceName: "Название услуги", servicePrice: "Цена (UZS)",
        active: "Активна", inactive: "Неактивна",
        reply: "Ответить", delete: "Удалить",
        profileLink: "Смотреть профиль",
        logout: "Выйти",
        verified: "Подтверждён", notVerified: "Не подтверждён",
        requestVerify: "Запросить верификацию",
        weeklyViews: "Просмотры за неделю",
        topKeywords: "Топ запросов",
      };

  const SIDEBAR_ITEMS: { id: DashTab; label: string; icon: LucideIcon }[] = [
    { id: "overview", label: L.overview, icon: LayoutDashboard },
    { id: "profile", label: L.profile, icon: User },
    { id: "gallery", label: L.gallery, icon: ImageIcon },
    { id: "services", label: L.services, icon: Package },
    { id: "reviews", label: L.reviews, icon: Star },
    { id: "analytics", label: L.analytics, icon: BarChart3 },
    { id: "settings", label: L.settings, icon: Settings },
  ];

  const statusLabels = STATUS_LABELS[locale];
  const weeklyData = [45, 62, 38, 89, 73, 95, 81];
  const weekDays = locale === "uz"
    ? ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"]
    : ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
  const maxViews = Math.max(...weeklyData);

  return (
    <div className="min-h-screen bg-neutral-50/50 flex pt-16">
      
      {/* ─── DESKTOP SIDEBAR ─── */}
      <aside className="hidden lg:flex flex-col w-64 bg-white border-r border-neutral-200/80 flex-shrink-0">
        
        {/* Brend/Mutaxassis haqida qisqacha */}
        <div className="p-5 border-b border-neutral-100">
          <div className="flex items-center gap-3 mb-3">
            <div className="relative">
              <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
                <ImageIcon size={20} />
              </div>
              <div className="absolute -bottom-1 -right-1 w-4.5 h-4.5 bg-emerald-500 rounded-full border-2 border-white shadow-sm" />
            </div>
            <div className="min-w-0">
              <p className="font-sans font-bold text-sm text-neutral-800 truncate">{profileForm.name}</p>
              <p className="text-[10px] font-sans font-extrabold text-neutral-400 uppercase tracking-widest mt-1">
                Fotograf
              </p>
            </div>
          </div>
          <Link
            href="/vendor/aziza-karimova-foto"
            className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 hover:text-amber-700 transition-colors group"
          >
            <Eye size={12} />
            <span>{L.profileLink}</span>
            <ArrowUpRight size={12} className="opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all duration-200" />
          </Link>
        </div>

        {/* Yon menyular (Nav) */}
        <nav className="flex-1 p-4 space-y-1">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const isTabActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={cn(
                  "w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-xs font-bold text-left transition-all duration-200 border",
                  isTabActive
                    ? "bg-amber-500/5 border-amber-500/20 text-amber-600"
                    : "bg-transparent border-transparent text-neutral-500 hover:bg-neutral-50 hover:text-neutral-950"
                )}
              >
                <Icon size={16} className={isTabActive ? "text-amber-600 shrink-0" : "text-neutral-400 shrink-0"} />
                <span className="flex-1 truncate">{item.label}</span>
                {item.id === "reviews" && (
                  <span className="text-[10px] font-black bg-amber-500 text-white rounded-full min-w-[20px] h-5 px-1 flex items-center justify-center shadow-sm">
                    {MOCK_REVIEWS.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Chiqish (Logout) */}
        <div className="p-4 border-t border-neutral-100">
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-50 border border-transparent hover:border-rose-100 transition-colors duration-200"
          >
            <LogOut size={16} className="shrink-0" />
            <span>{L.logout}</span>
          </button>
        </div>
      </aside>

      {/* ─── MAIN CONTENT ─── */}
      <div className="flex-1 min-w-0 overflow-auto">
        {/* Ustki qism (Top bar) */}
        <header className="bg-white border-b border-neutral-100 px-6 py-4 flex items-center justify-between">
          <h1 className="font-serif font-bold text-lg md:text-xl text-neutral-800 tracking-tight">
            {SIDEBAR_ITEMS.find(i => i.id === activeTab)?.label || L.dashboard}
          </h1>
          <div className="flex items-center gap-3">
            <button className="relative p-2 rounded-xl hover:bg-neutral-50 border border-transparent hover:border-neutral-200/50 transition-all duration-200">
              <Bell size={16} className="text-neutral-500" />
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-amber-500 rounded-full" />
            </button>

            {/* Mobil menyular (Mobile Nav tabs scroll) */}
            <div className="flex lg:hidden gap-1 overflow-x-auto max-w-[150px] sm:max-w-xs">
              {SIDEBAR_ITEMS.slice(0, 4).map(item => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={cn(
                      "p-2 rounded-xl transition-all duration-200",
                      activeTab === item.id ? "bg-amber-500 text-white shadow-md shadow-amber-500/10" : "text-neutral-400 hover:bg-neutral-50"
                    )}
                  >
                    <Icon size={15} />
                  </button>
                );
              })}
            </div>
          </div>
        </header>

        <div className="p-4 lg:p-8">
          {/* ── OVERVIEW TAB ─────────────────────────── */}
          {activeTab === "overview" && (
            <div className="space-y-8">
              {/* Stats grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: L.views, value: MOCK_STATS.views, change: MOCK_STATS.viewsChange, icon: Eye, color: "text-blue-500 bg-blue-500/10 border-blue-500/10" },
                  { label: L.favorites, value: MOCK_STATS.favorites, change: MOCK_STATS.favoritesChange, icon: Heart, color: "text-rose-500 bg-rose-500/10 border-rose-500/10" },
                  { label: L.requests, value: MOCK_STATS.requests, change: MOCK_STATS.requestsChange, icon: MessageSquare, color: "text-amber-500 bg-amber-500/10 border-amber-500/10" },
                  { label: L.revenue, value: formatPrice(MOCK_STATS.revenue, "UZS", locale), change: MOCK_STATS.revenueChange, icon: DollarSign, color: "text-emerald-500 bg-emerald-500/10 border-emerald-500/10" },
                ].map((stat) => {
                  const Icon = stat.icon;
                  return (
                    <div key={stat.label} className="bg-white border border-neutral-200/50 rounded-2xl p-5 shadow-xs">
                      <div className="flex items-start justify-between mb-4">
                        <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center border", stat.color)}>
                          <Icon size={16} />
                        </div>
                        <span className={cn("text-xs font-bold font-sans", stat.change >= 0 ? "text-emerald-600" : "text-rose-500")}>
                          {stat.change >= 0 ? "+" : ""}{stat.change}%
                        </span>
                      </div>
                      <p className="font-sans font-black text-lg md:text-xl text-neutral-800">
                        {typeof stat.value === "number" ? stat.value.toLocaleString() : stat.value}
                      </p>
                      <p className="text-[10px] font-sans font-bold text-neutral-400 uppercase tracking-wider mt-1">{stat.label}</p>
                    </div>
                  );
                })}
              </div>

              {/* Weekly chart + requests */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Weekly bar chart */}
                <div className="bg-white border border-neutral-200/50 rounded-3xl p-6 shadow-xs">
                  <h3 className="font-sans font-bold text-neutral-800 text-sm xl:text-base tracking-tight mb-5">{L.weeklyViews}</h3>
                  <div className="flex items-end gap-3 h-32 pt-2">
                    {weeklyData.map((val, i) => (
                      <div key={i} className="flex-1 flex flex-col items-center gap-2">
                        <div
                          className="w-full bg-amber-500 rounded-t-lg transition-all duration-300 hover:bg-amber-600"
                          style={{ height: `${(val / maxViews) * 100}%` }}
                        />
                        <span className="text-[10px] font-sans font-semibold text-neutral-400">{weekDays[i]}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recent requests */}
                <div className="bg-white border border-neutral-200/50 rounded-3xl p-6 shadow-xs">
                  <div className="flex items-center justify-between mb-5">
                    <h3 className="font-sans font-bold text-neutral-800 text-sm xl:text-base tracking-tight">{L.recentRequests}</h3>
                    <button className="text-xs font-bold text-amber-600 hover:underline">{L.allRequests}</button>
                  </div>
                  <div className="space-y-3">
                    {MOCK_REQUESTS.map((req) => (
                      <div key={req.id} className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-neutral-50 border border-neutral-100/50 hover:border-neutral-200/80 transition-all duration-200">
                        <div className="w-8.5 h-8.5 rounded-full bg-amber-500/10 text-amber-600 flex items-center justify-center text-xs font-bold flex-shrink-0">
                          {req.name[0]}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 mb-0.5">
                            <p className="font-sans font-bold text-xs text-neutral-800 truncate">{req.name}</p>
                            <span className={cn("inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold shrink-0", STATUS_COLORS[req.status as keyof typeof STATUS_COLORS])}>
                              {statusLabels[req.status as keyof typeof statusLabels]}
                            </span>
                          </div>
                          <p className="text-xs text-neutral-500 truncate mb-1">{req.msg}</p>
                          <p className="text-[10px] text-neutral-400 font-semibold">{req.date}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Recent reviews */}
              <div className="bg-white border border-neutral-200/50 rounded-3xl p-6 shadow-xs">
                <div className="flex items-center justify-between mb-5">
                  <h3 className="font-sans font-bold text-neutral-800 text-sm xl:text-base tracking-tight">{L.recentReviews}</h3>
                  <button onClick={() => setActiveTab("reviews")} className="text-xs font-bold text-amber-600 hover:underline flex items-center gap-0.5 group">
                    <span>{locale === "uz" ? "Barchasi" : "Все"}</span> 
                    <ChevronRight size={12} className="group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {MOCK_REVIEWS.map((rev) => (
                    <div key={rev.id} className="p-4 bg-neutral-50 border border-neutral-100 rounded-2xl">
                      <div className="flex items-center gap-2 mb-3">
                        <Image src={rev.avatar} alt={rev.author} width={28} height={28} className="rounded-full object-cover" />
                        <p className="font-sans font-bold text-xs text-neutral-800">{rev.author}</p>
                      </div>
                      <div className="flex gap-0.5 mb-2">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} size={11} className={i < rev.rating ? "fill-amber-500 text-amber-500" : "text-neutral-200 fill-neutral-200"} />
                        ))}
                      </div>
                      <p className="text-xs text-neutral-500 leading-normal line-clamp-2">{rev.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ── PROFILE TAB ──────────────────────────── */}
          {activeTab === "profile" && (
            <div className="max-w-2xl space-y-6 animate-fade-in">
              {/* Verification status */}
              <div className="bg-white border border-neutral-200/50 rounded-3xl p-5 flex items-center justify-between shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="w-9.5 h-9.5 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center border border-emerald-500/20">
                    <Check size={16} />
                  </div>
                  <div>
                    <p className="font-sans font-bold text-sm text-neutral-800">{L.verified}</p>
                    <p className="text-[10px] font-sans font-semibold text-neutral-400">Tuylar.uz tomonidan rasman tasdiqlangan</p>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 text-[10px] font-black select-none uppercase tracking-wide">{L.verified}</span>
              </div>

              {/* Edit form */}
              <div className="bg-white border border-neutral-200/50 rounded-3xl p-6 space-y-5 shadow-xs">
                <div>
                  <label className="block text-[10px] font-sans font-extrabold text-neutral-400 uppercase tracking-widest mb-2 px-0.5">{L.name}</label>
                  <input className="w-full px-4 py-3 bg-neutral-50 border border-neutral-200 focus:border-amber-500/60 focus:bg-white focus:ring-4 focus:ring-amber-500/5 outline-none rounded-xl font-sans text-sm text-neutral-800 transition-all placeholder:text-neutral-400" value={profileForm.name} onChange={e => setProfileForm(p => ({ ...p, name: e.target.value }))} />
                </div>
                
                <div>
                  <label className="block text-[10px] font-sans font-extrabold text-neutral-400 uppercase tracking-widest mb-2 px-0.5">{L.about}</label>
                  <textarea className="w-full px-4 py-3 bg-neutral-50 border border-neutral-200 focus:border-amber-500/60 focus:bg-white focus:ring-4 focus:ring-amber-500/5 outline-none rounded-xl font-sans text-sm text-neutral-800 transition-all placeholder:text-neutral-400 resize-none h-24" value={profileForm.about} onChange={e => setProfileForm(p => ({ ...p, about: e.target.value }))} />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-sans font-extrabold text-neutral-400 uppercase tracking-widest mb-2 px-0.5">{L.phone}</label>
                    <input className="w-full px-4 py-3 bg-neutral-50 border border-neutral-200 focus:border-amber-500/60 focus:bg-white focus:ring-4 focus:ring-amber-500/5 outline-none rounded-xl font-sans text-sm text-neutral-800 transition-all placeholder:text-neutral-400" value={profileForm.phone} onChange={e => setProfileForm(p => ({ ...p, phone: e.target.value }))} />
                  </div>
                  <div>
                    <label className="block text-[10px] font-sans font-extrabold text-neutral-400 uppercase tracking-widest mb-2 px-0.5">{L.priceFrom}</label>
                    <input type="number" className="w-full px-4 py-3 bg-neutral-50 border border-neutral-200 focus:border-amber-500/60 focus:bg-white focus:ring-4 focus:ring-amber-500/5 outline-none rounded-xl font-sans text-sm text-neutral-800 transition-all placeholder:text-neutral-400" value={profileForm.priceFrom} onChange={e => setProfileForm(p => ({ ...p, priceFrom: e.target.value }))} />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-sans font-extrabold text-neutral-400 uppercase tracking-widest mb-2 px-0.5">Instagram</label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 text-sm font-bold">@</span>
                      <input className="w-full pl-8 pr-4 py-3 bg-neutral-50 border border-neutral-200 focus:border-amber-500/60 focus:bg-white focus:ring-4 focus:ring-amber-500/5 outline-none rounded-xl font-sans text-sm text-neutral-800 transition-all placeholder:text-neutral-400" value={profileForm.instagram} onChange={e => setProfileForm(p => ({ ...p, instagram: e.target.value }))} />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-sans font-extrabold text-neutral-400 uppercase tracking-widest mb-2 px-0.5">Telegram</label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 text-sm font-bold">@</span>
                      <input className="w-full pl-8 pr-4 py-3 bg-neutral-50 border border-neutral-200 focus:border-amber-500/60 focus:bg-white focus:ring-4 focus:ring-amber-500/5 outline-none rounded-xl font-sans text-sm text-neutral-800 transition-all placeholder:text-neutral-400" value={profileForm.telegram} onChange={e => setProfileForm(p => ({ ...p, telegram: e.target.value }))} />
                    </div>
                  </div>
                </div>

                {/* Home visit o'tkazgichi (Toggle) */}
                <div>
                  <label className="flex items-center gap-3 cursor-pointer select-none">
                    <div
                      onClick={() => setProfileForm(p => ({ ...p, homeVisit: !p.homeVisit }))}
                      className={cn("w-11 h-6 rounded-full relative transition-colors duration-200 border border-transparent", profileForm.homeVisit ? "bg-amber-500" : "bg-neutral-200")}
                    >
                      <div className={cn("absolute top-[2px] w-4.5 h-4.5 rounded-full bg-white shadow transition-transform duration-200", profileForm.homeVisit ? "translate-x-5" : "translate-x-0.5")} />
                    </div>
                    <span className="font-sans text-xs font-bold text-neutral-700">{L.homeVisit}</span>
                  </label>
                </div>

                <button className="w-full py-3.5 bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm rounded-xl transition-all duration-200 flex items-center justify-center gap-2 shadow-lg shadow-amber-500/10 active:scale-98">
                  <Check size={15} />
                  <span>{L.saveProfile}</span>
                </button>
              </div>
            </div>
          )}

          {/* ── GALLERY TAB ──────────────────────────── */}
          {activeTab === "gallery" && (
            <div className="max-w-3xl space-y-6 animate-fade-in">
              <div className="flex items-center justify-between">
                <p className="font-sans text-xs font-extrabold text-neutral-400 uppercase tracking-widest">
                  {MOCK_GALLERY.length} {locale === "uz" ? "ta rasm" : "фото"}
                </p>
                <button className="bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-md shadow-amber-500/10 active:scale-98 transition-all flex items-center gap-1.5">
                  <Upload size={13} />
                  <span>{L.addPhoto}</span>
                </button>
              </div>
              
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {MOCK_GALLERY.map((url, i) => (
                  <div key={i} className="relative aspect-square rounded-2xl overflow-hidden group border border-neutral-100">
                    <Image src={url} alt="" fill className="object-cover" />
                    <div className="absolute inset-0 bg-neutral-900/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                      <button className="w-9 h-9 bg-white/90 backdrop-blur-xs rounded-xl flex items-center justify-center text-rose-500 hover:bg-white active:scale-90 transition-all duration-150 shadow-md">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
                
                {/* Rasm qo'shish qutisi */}
                <button className="aspect-square rounded-2xl border-2 border-dashed border-neutral-200 hover:border-amber-500/50 hover:bg-amber-500/5 flex flex-col items-center justify-center gap-2 transition-all duration-300">
                  <Plus size={20} className="text-neutral-400" />
                  <span className="text-xs text-neutral-400 font-bold">{L.addPhoto}</span>
                </button>
              </div>
            </div>
          )}

          {/* ── SERVICES TAB ─────────────────────────── */}
          {activeTab === "services" && (
            <div className="max-w-2xl space-y-6 animate-fade-in">
              <div className="flex items-center justify-between">
                <p className="font-sans text-xs font-extrabold text-neutral-400 uppercase tracking-widest">
                  {MOCK_SERVICES.length} {locale === "uz" ? "ta xizmat" : "услуги"}
                </p>
                <button className="bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-md shadow-amber-500/10 active:scale-98 transition-all flex items-center gap-1.5">
                  <Plus size={13} />
                  <span>{L.addService}</span>
                </button>
              </div>
              
              <div className="space-y-3">
                {MOCK_SERVICES.map((svc) => (
                  <div key={svc.id} className="bg-white border border-neutral-200/50 rounded-2xl p-5 flex items-center gap-4 shadow-xs">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1.5">
                        <p className="font-sans font-bold text-sm text-neutral-800">{svc.name}</p>
                        <span className={cn("px-2 py-0.5 rounded-full text-[9px] font-bold select-none", svc.active ? "bg-emerald-500/10 text-emerald-600" : "bg-neutral-100 text-neutral-400")}>
                          {svc.active ? L.active : L.inactive}
                        </span>
                      </div>
                      <p className="font-sans font-black text-sm text-amber-500">
                        {formatPrice(svc.price, "UZS", locale)}
                      </p>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button className="p-2 rounded-xl text-neutral-400 hover:text-neutral-700 hover:bg-neutral-50 border border-transparent hover:border-neutral-100 transition-all duration-200">
                        <Edit3 size={13} />
                      </button>
                      <button className="p-2 rounded-xl text-rose-400 hover:text-rose-500 hover:bg-rose-50 border border-transparent hover:border-rose-100 transition-all duration-200">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── REVIEWS TAB ──────────────────────────── */}
          {activeTab === "reviews" && (
            <div className="max-w-2xl space-y-5 animate-fade-in">
              {/* Overall rating */}
              <div className="bg-white border border-neutral-200/50 rounded-3xl p-6 flex items-center gap-8 shadow-xs">
                <div className="text-center shrink-0">
                  <p className="font-serif text-5xl font-bold text-amber-500 leading-tight">4.9</p>
                  <div className="flex gap-0.5 justify-center mt-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} size={12} className="fill-amber-500 text-amber-500 shrink-0" />
                    ))}
                  </div>
                  <p className="text-[10px] font-sans font-extrabold text-neutral-400 uppercase tracking-widest mt-2">127 {locale === "uz" ? "sharh" : "отзывов"}</p>
                </div>
                <div className="flex-1 space-y-2">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const pct = star === 5 ? 84 : star === 4 ? 12 : star === 3 ? 4 : 0;
                    return (
                      <div key={star} className="flex items-center gap-2.5">
                        <span className="text-[10px] font-bold text-neutral-400 w-3">{star}</span>
                        <Star size={10} className="fill-amber-500 text-amber-500 flex-shrink-0" />
                        <div className="flex-1 h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                          <div className="h-full bg-amber-500 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-[10px] font-bold text-neutral-400 w-7">{pct}%</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Reviews list */}
              <div className="space-y-3">
                {MOCK_REVIEWS.map((rev) => (
                  <div key={rev.id} className="bg-white border border-neutral-200/50 rounded-2xl p-5 shadow-xs">
                    <div className="flex items-start gap-3 mb-4">
                      <Image src={rev.avatar} alt={rev.author} width={34} height={34} className="rounded-full object-cover shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 mb-0.5">
                          <p className="font-sans font-bold text-neutral-800 text-sm">{rev.author}</p>
                          <p className="text-[10px] font-sans font-semibold text-neutral-400">{rev.date}</p>
                        </div>
                        <div className="flex gap-0.5">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star key={i} size={11} className={i < rev.rating ? "fill-amber-500 text-amber-500" : "text-neutral-200 fill-neutral-200"} />
                          ))}
                        </div>
                      </div>
                    </div>
                    <p className="text-sm text-neutral-600 leading-normal font-sans mb-4 px-1">{rev.text}</p>
                    <button className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 hover:border-amber-500 hover:text-amber-600 text-xs font-bold text-neutral-500 transition-colors duration-200">
                      <MessageSquare size={12} />
                      <span>{L.reply}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── ANALYTICS TAB ────────────────────────── */}
          {activeTab === "analytics" && (
            <div className="space-y-6 max-w-3xl animate-fade-in">
              {/* Monthly stats */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: locale === "uz" ? "Oy ko'rishlari" : "Просмотров/мес", val: 1247, icon: Eye, color: "text-blue-500 bg-blue-500/10 border-blue-500/10" },
                  { label: locale === "uz" ? "Noyob tashrif" : "Уникальных", val: 892, icon: Users, color: "text-teal-500 bg-teal-500/10 border-teal-500/10" },
                  { label: locale === "uz" ? "So'rovlar" : "Заявок", val: 34, icon: MessageSquare, color: "text-amber-500 bg-amber-500/10 border-amber-500/10" },
                  { label: locale === "uz" ? "Konversiya" : "Конверсия", val: "2.7%", icon: TrendingUp, color: "text-emerald-500 bg-emerald-500/10 border-emerald-500/10" },
                ].map((s) => {
                  const IconComponent = s.icon;
                  return (
                    <div key={s.label} className="bg-white border border-neutral-200/50 rounded-2xl p-5 shadow-xs">
                      <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center border mb-3.5", s.color)}>
                        <IconComponent size={16} />
                      </div>
                      <p className="font-sans font-black text-xl text-neutral-800">{s.val}</p>
                      <p className="text-[10px] font-sans font-bold text-neutral-400 uppercase tracking-wider mt-1">{s.label}</p>
                    </div>
                  );
                })}
              </div>

              {/* Top search keywords */}
              <div className="bg-white border border-neutral-200/50 rounded-3xl p-6 shadow-xs">
                <h3 className="font-sans font-bold text-neutral-800 text-sm xl:text-base tracking-tight mb-5">{L.topKeywords}</h3>
                <div className="space-y-3.5">
                  {[
                    { kw: locale === "uz" ? "fotograf toshkent" : "фотограф ташкент", count: 342 },
                    { kw: locale === "uz" ? "to'y fotografi" : "свадебный фотограф", count: 218 },
                    { kw: locale === "uz" ? "premium fotograf" : "премиум фотограф", count: 145 },
                    { kw: locale === "uz" ? "aziza karimova" : "азиза каримова", count: 89 },
                  ].map((row) => (
                    <div key={row.kw} className="flex items-center gap-4">
                      <span className="font-sans font-semibold text-xs text-neutral-700 flex-1">{row.kw}</span>
                      <div className="w-32 h-1.5 bg-neutral-100 rounded-full overflow-hidden shrink-0">
                        <div className="h-full bg-amber-500 rounded-full" style={{ width: `${(row.count / 342) * 100}%` }} />
                      </div>
                      <span className="text-[10px] font-sans font-black text-neutral-400 w-10 text-right">{row.count}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Traffic sources */}
              <div className="bg-white border border-neutral-200/50 rounded-3xl p-6 shadow-xs">
                <h3 className="font-sans font-bold text-neutral-800 text-sm xl:text-base tracking-tight mb-5">
                  {locale === "uz" ? "Trafik manbalari" : "Источники трафика"}
                </h3>
                <div className="space-y-4">
                  {[
                    { src: locale === "uz" ? "Qidiruv" : "Поиск", pct: 58, color: "bg-amber-500" },
                    { src: "Instagram", pct: 24, color: "bg-pink-500" },
                    { src: "Telegram", pct: 12, color: "bg-sky-500" },
                    { src: locale === "uz" ? "Boshqa" : "Другое", pct: 6, color: "bg-neutral-400" },
                  ].map((row) => (
                    <div key={row.src} className="flex items-center gap-3">
                      <div className={cn("w-2 h-2 rounded-full flex-shrink-0", row.color)} />
                      <span className="font-sans font-semibold text-xs text-neutral-700 flex-1">{row.src}</span>
                      <div className="w-32 h-1.5 bg-neutral-100 rounded-full overflow-hidden shrink-0">
                        <div className={cn("h-full rounded-full", row.color)} style={{ width: `${row.pct}%` }} />
                      </div>
                      <span className="text-[10px] font-sans font-black text-neutral-400 w-8 text-right">{row.pct}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ── SETTINGS TAB ─────────────────────────── */}
          {activeTab === "settings" && (
            <div className="max-w-lg space-y-4 animate-fade-in">
              {[
                {
                  title: locale === "uz" ? "Bildirishnomalar" : "Уведомления",
                  icon: Bell,
                  items: [
                    { label: locale === "uz" ? "Yangi so'rovlar" : "Новые заявки", active: true },
                    { label: locale === "uz" ? "Yangi sharhlar" : "Новые отзывы", active: true },
                    { label: locale === "uz" ? "Tizim xabarlari" : "Системные", active: false },
                  ],
                },
                {
                  title: locale === "uz" ? "Maxfiylik" : "Конфиденциальность",
                  icon: Settings,
                  items: [
                    { label: locale === "uz" ? "Profilni ko'rsatish" : "Показывать профиль", active: true },
                    { label: locale === "uz" ? "Telefon raqamini ko'rsatish" : "Показывать телефон", active: false },
                  ],
                },
              ].map((section) => {
                const Icon = section.icon;
                return (
                  <div key={section.title} className="bg-white border border-neutral-200/50 rounded-2xl p-5 shadow-xs">
                    <div className="flex items-center gap-2 mb-4 border-b border-neutral-100 pb-3">
                      <span className="text-amber-500 shrink-0"><Icon size={16} /></span>
                      <h3 className="font-sans font-bold text-neutral-800 text-xs xl:text-sm uppercase tracking-wider">{section.title}</h3>
                    </div>
                    
                    <div className="space-y-3.5">
                      {section.items.map((item) => (
                        <div key={item.label} className="flex items-center justify-between">
                          <span className="font-sans font-bold text-xs text-neutral-600">{item.label}</span>
                          <div className={cn("w-11 h-6 rounded-full relative cursor-pointer transition-colors duration-200 border border-transparent", item.active ? "bg-amber-500" : "bg-neutral-200")}>
                            <div className={cn("absolute top-[2px] w-4.5 h-4.5 rounded-full bg-white shadow-md transition-transform duration-200", item.active ? "translate-x-5" : "translate-x-0.5")} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}

              {/* Danger zone */}
              <div className="bg-white border border-rose-200 rounded-2xl p-5 shadow-xs">
                <h3 className="font-sans font-bold text-rose-500 text-sm mb-3">
                  {locale === "uz" ? "Xavfli zona" : "Опасная зона"}
                </h3>
                <button className="px-4 py-2 bg-rose-500/5 hover:bg-rose-500/10 hover:text-rose-600 border border-rose-200 hover:border-rose-300 rounded-xl font-bold text-xs text-rose-500 transition-colors">
                  {locale === "uz" ? "Akkauntni o'chirish" : "Удалить аккаунт"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}