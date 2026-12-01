"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  CalendarHeart, DollarSign, CheckCircle2, Circle,
  Plus, Trash2, ChevronDown, ChevronUp, Sparkles,
  Camera, Video, Music, Cake, Palette, Heart, MapPin,
  Users, Calendar, Mail, Building, ArrowUpRight, Check, Mic
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore, useAuthStore } from "@/lib/store";
import { cn, getDaysUntil, formatPrice, formatDate, CITIES } from "@/lib/utils";

// Standart to'y vazifalari ro'yxati (Checklist)
const DEFAULT_CHECKLIST = {
  uz: [
    { category: "Muhim", items: [
      { id: "1", title: "To'y sanasini belgilang", dueWeeksBefore: 52, isDone: false },
      { id: "2", title: "Byudjetni hisoblang", dueWeeksBefore: 50, isDone: false },
      { id: "3", title: "To'yxonani band qiling", dueWeeksBefore: 40, isDone: false },
      { id: "4", title: "Mehmonlar ro'yxatini tuzing", dueWeeksBefore: 36, isDone: false },
    ]},
    { category: "Xizmatlar", items: [
      { id: "5", title: "Fotografni band qiling", dueWeeksBefore: 36, isDone: false },
      { id: "6", title: "Videografni band qiling", dueWeeksBefore: 36, isDone: false },
      { id: "7", title: "Toastmasterni tanlang", dueWeeksBefore: 30, isDone: false },
      { id: "8", title: "Stilist bron qiling", dueWeeksBefore: 24, isDone: false },
      { id: "9", title: "Tortni buyurtma qiling", dueWeeksBefore: 12, isDone: false },
      { id: "10", title: "Dekoratorni band qiling", dueWeeksBefore: 20, isDone: false },
    ]},
    { category: "Shaxsiy", items: [
      { id: "11", title: "Kelin libosini tanlang", dueWeeksBefore: 32, isDone: false },
      { id: "12", title: "Uzuk va taqinchoqlar", dueWeeksBefore: 16, isDone: false },
      { id: "13", title: "Oy safarni rejalashtiring", dueWeeksBefore: 24, isDone: false },
    ]},
    { category: "So'nggi haftalar", items: [
      { id: "14", title: "Taklifnomalar yuboring", dueWeeksBefore: 6, isDone: false },
      { id: "15", title: "Hamma xizmatlar bilan aloqaga chiqing", dueWeeksBefore: 2, isDone: false },
      { id: "16", title: "To'y kuni jadvalini tuzing", dueWeeksBefore: 1, isDone: false },
    ]},
  ],
  ru: [
    { category: "Важное", items: [
      { id: "1", title: "Выберите дату свадьбы", dueWeeksBefore: 52, isDone: false },
      { id: "2", title: "Рассчитайте бюджет", dueWeeksBefore: 50, isDone: false },
      { id: "3", title: "Забронируйте площадку", dueWeeksBefore: 40, isDone: false },
      { id: "4", title: "Составьте список гостей", dueWeeksBefore: 36, isDone: false },
    ]},
    { category: "Специалисты", items: [
      { id: "5", title: "Забронируйте фотографа", dueWeeksBefore: 36, isDone: false },
      { id: "6", title: "Забронируйте видеографа", dueWeeksBefore: 36, isDone: false },
      { id: "7", title: "Выберите тамаду", dueWeeksBefore: 30, isDone: false },
      { id: "8", title: "Забронируйте стилиста", dueWeeksBefore: 24, isDone: false },
      { id: "9", title: "Закажите торт", dueWeeksBefore: 12, isDone: false },
      { id: "10", title: "Забронируйте декоратора", dueWeeksBefore: 20, isDone: false },
    ]},
    { category: "Личное", items: [
      { id: "11", title: "Выберите свадебное платье", dueWeeksBefore: 32, isDone: false },
      { id: "12", title: "Кольца и украшения", dueWeeksBefore: 16, isDone: false },
      { id: "13", title: "Запланируйте медовый месяц", dueWeeksBefore: 24, isDone: false },
    ]},
    { category: "Последние недели", items: [
      { id: "14", title: "Отправьте приглашения", dueWeeksBefore: 6, isDone: false },
      { id: "15", title: "Свяжитесь со всеми исполнителями", dueWeeksBefore: 2, isDone: false },
      { id: "16", title: "Составьте расписание дня", dueWeeksBefore: 1, isDone: false },
    ]},
  ],
};

const CITIES_LABELS = {
  uz: {
    toshkent: "Toshkent", samarqand: "Samarqand", buxoro: "Buxoro",
    namangan: "Namangan", andijon: "Andijon", fargona: "Farg'ona",
    navoiy: "Navoiy"
  },
  ru: {
    toshkent: "Ташкент", samarqand: "Самарканд", buxoro: "Бухара",
    namangan: "Наманган", andijon: "Андижан", fargona: "Фергана",
    navoiy: "Навои"
  }
};

// Local Card Components for robust compilation
const LocalCard = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={cn("rounded-3xl border border-green-100/40 bg-white shadow-xl shadow-green-950/[0.015]", className)}>{children}</div>
);
const LocalCardContent = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={cn("p-6 md:p-8", className)}>{children}</div>
);

export default function PlannerPage() {
  const { locale } = useAppStore();
  const { isAuthenticated } = useAuthStore();

  const [weddingData, setWeddingData] = useState({
    brideName: "", groomName: "", weddingDate: "", guestCount: "", budget: "", city: "toshkent",
  });
  const [isCityOpen, setIsCityOpen] = useState(false);
  const [isSetup, setIsSetup] = useState(false);
  
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Checklist holati
  const [checklistState, setChecklistState] = useState(
    () => DEFAULT_CHECKLIST[locale].map(cat => ({ ...cat, items: cat.items.map(i => ({ ...i })) }))
  );
  
  const [openCategories, setOpenCategories] = useState<string[]>(["Muhim", "Важное"]);
  const [budgetSpent, setBudgetSpent] = useState(0);

  const L = locale === "uz"
    ? {
        title: "Mening to'yim", subtitle: "To'y rejaingiz bir joyda",
        daysLeft: "kun qoldi", setup: "To'y ma'lumotlarini kiriting",
        brideName: "Kelinning ismi", groomName: "Kuyovning ismi",
        date: "To'y sanasi", guests: "Mehmonlar soni", budget: "Byudjet (UZS)",
        city: "Shahar", start: "Boshlaymiz!", checklist: "Vazifalar",
        progress: "Bajarildi", budget2: "Byudjet", spent: "Sarflangan",
        left: "Qolgan", vendors: "Band qilingan xizmatlar",
        addVendor: "Xizmat qo'shish", done: "ta bajarildi",
        cityPlaceholder: "Hududni tanlang"
      }
    : {
        title: "Моя свадьба", subtitle: "Весь план в одном месте",
        daysLeft: "дней осталось", setup: "Введите данные свадьбы",
        brideName: "Имя невесты", groomName: "Имя жениха",
        date: "Дата свадьбы", guests: "Количество гостей", budget: "Бюджет (UZS)",
        city: "Город", start: "Начнём!",
        checklist: "Задачи", progress: "Выполнено", budget2: "Бюджет",
        spent: "Потрачено", left: "Осталось", vendors: "Забронированные услуги",
        addVendor: "Добавить услугу", done: "выполнено",
        cityPlaceholder: "Выберите регион"
      };

  const daysLeft = weddingData.weddingDate ? getDaysUntil(weddingData.weddingDate) : 0;
  const totalTasks = checklistState.reduce((acc, cat) => acc + cat.items.length, 0);
  const doneTasks = checklistState.reduce((acc, cat) => acc + cat.items.filter(i => i.isDone).length, 0);
  const progress = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;
  const budgetNum = Number(weddingData.budget) || 0;
  const remaining = budgetNum - budgetSpent;

  const toggleTask = (catIndex: number, itemIndex: number) => {
    setChecklistState(prev => {
      const next = prev.map((cat, ci) => ci !== catIndex ? cat : {
        ...cat,
        items: cat.items.map((item, ii) => ii !== itemIndex ? item : { ...item, isDone: !item.isDone }),
      });
      return next;
    });
  };

  const toggleCategory = (name: string) => {
    setOpenCategories(prev =>
      prev.includes(name) ? prev.filter(c => c !== name) : [...prev, name]
    );
  };

  // Tashqariga bosganda dropdownni yopish
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsCityOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const currentCityLabel = CITIES_LABELS[locale][weddingData.city as keyof typeof CITIES_LABELS["uz"]] || "Toshkent";

  // ─── SETUP ONBOARDING BOSQIChI (oqartiruvchi tumanlarsiz silliq va baland dizayn) ───
  if (!isSetup) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-start justify-center p-5 pt-12 pb-16">
        <div className="max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center mt-6">
          
          {/* CHAP TOMON: Form paneli (lg:col-span-6) */}
          <div className="lg:col-span-6 space-y-8">
            <div className="text-left select-none">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-green-50 border border-green-100 text-xs font-bold text-green-700 tracking-wider uppercase mb-4 select-none">
                <Sparkles size={11} className="text-green-600 animate-pulse" />
                {L.title}
              </span>
              <h1 className="font-sans font-black text-3xl md:text-[44px] text-neutral-900 tracking-tighter leading-[0.95] mb-4 uppercase">{L.setup}</h1>
              <p className="font-sans text-sm text-neutral-500">{L.subtitle}</p>
            </div>

            <div className="bg-white border border-green-100/40 rounded-[2rem] p-6 sm:p-8 space-y-5 shadow-xl shadow-green-950/[0.015] hover:border-green-300 transition-colors duration-500">
              
              {/* Ism familiyalar */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-sans font-black text-neutral-455 uppercase tracking-widest mb-2 px-0.5">{L.brideName}</label>
                  <input
                    required
                    className="w-full px-4 py-3 bg-[#FAFBF9] border border-green-100/40 focus:border-green-500 focus:bg-white focus:ring-4 focus:ring-green-500/5 outline-none rounded-xl font-sans text-sm text-neutral-800 transition-all placeholder:text-neutral-455"
                    value={weddingData.brideName}
                    onChange={e => setWeddingData(p => ({ ...p, brideName: e.target.value }))}
                    placeholder="Zulfiya"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-sans font-black text-neutral-455 uppercase tracking-widest mb-2 px-0.5">{L.groomName}</label>
                  <input
                    required
                    className="w-full px-4 py-3 bg-[#FAFBF9] border border-green-100/40 focus:border-green-500 focus:bg-white focus:ring-4 focus:ring-green-500/5 outline-none rounded-xl font-sans text-sm text-neutral-800 transition-all placeholder:text-neutral-455"
                    value={weddingData.groomName}
                    onChange={e => setWeddingData(p => ({ ...p, groomName: e.target.value }))}
                    placeholder="Bobur"
                  />
                </div>
              </div>

              {/* To'y sanasi */}
              <div>
                <label className="block text-[10px] font-sans font-black text-neutral-455 uppercase tracking-widest mb-2 px-0.5">{L.date}</label>
                <input
                  type="date"
                  className="w-full px-4 py-3 bg-[#FAFBF9] border border-green-100/40 focus:border-green-500 focus:bg-white focus:ring-4 focus:ring-green-500/5 outline-none rounded-xl font-sans text-sm text-neutral-800 transition-all"
                  value={weddingData.weddingDate}
                  onChange={e => setWeddingData(p => ({ ...p, weddingDate: e.target.value }))}
                  min={new Date().toISOString().split("T")[0]}
                />
              </div>

              {/* Mehmonlar soni va Byudjet */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-sans font-black text-neutral-455 uppercase tracking-widest mb-2 px-0.5">{L.guests}</label>
                  <input
                    type="number"
                    className="w-full px-4 py-3 bg-[#FAFBF9] border border-green-100/40 focus:border-green-500 focus:bg-white focus:ring-4 focus:ring-green-500/5 outline-none rounded-xl font-sans text-sm text-neutral-800 transition-all placeholder:text-neutral-455"
                    value={weddingData.guestCount}
                    onChange={e => setWeddingData(p => ({ ...p, guestCount: e.target.value }))}
                    placeholder="200"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-sans font-black text-neutral-455 uppercase tracking-widest mb-2 px-0.5">{L.budget}</label>
                  <input
                    type="number"
                    className="w-full px-4 py-3 bg-[#FAFBF9] border border-green-100/40 focus:border-green-500 focus:bg-white focus:ring-4 focus:ring-green-500/5 outline-none rounded-xl font-sans text-sm text-neutral-800 transition-all placeholder:text-neutral-455"
                    value={weddingData.budget}
                    onChange={e => setWeddingData(p => ({ ...p, budget: e.target.value }))}
                    placeholder="50,000,000"
                  />
                </div>
              </div>

              {/* Shiroyli Custom City Selector */}
              <div className="relative" ref={dropdownRef}>
                <label className="block text-[10px] font-sans font-black text-neutral-455 uppercase tracking-widest mb-2 px-0.5 select-none">{L.city}</label>
                <button
                  type="button"
                  onClick={() => setIsCityOpen(!isCityOpen)}
                  className="w-full flex items-center justify-between gap-3 px-4 py-3 bg-[#FAFBF9] border border-green-100/40 hover:border-green-200/50 rounded-xl transition-all duration-300"
                >
                  <div className="flex items-center gap-2.5">
                    <MapPin className="text-green-600 shrink-0" size={16} />
                    <span className="text-sm font-bold text-neutral-800">{currentCityLabel}</span>
                  </div>
                  <ChevronDown size={14} className={cn("text-neutral-400 transition-transform duration-300", isCityOpen && "rotate-180")} />
                </button>

                <AnimatePresence>
                  {isCityOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      transition={{ duration: 0.2 }}
                      className="absolute top-full left-0 w-full bg-white rounded-2xl shadow-2xl py-2 border border-green-100/20 z-[100] max-h-52 overflow-y-auto scrollbar-none"
                    >
                      {CITIES.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => {
                            setWeddingData(p => ({ ...p, city: c }));
                            setIsCityOpen(false);
                          }}
                          className={cn(
                            "w-full text-left px-5 py-2.5 text-xs sm:text-sm font-bold transition-all flex items-center justify-between",
                            weddingData.city === c 
                              ? "bg-green-50 text-green-700" 
                              : "text-neutral-600 hover:bg-neutral-50 hover:text-neutral-800"
                          )}
                        >
                          <span className="capitalize">{c}</span>
                          {weddingData.city === c && <Check size={14} className="text-green-600 shrink-0" />}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Start button */}
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => weddingData.brideName && weddingData.weddingDate && setIsSetup(true)}
                className="w-full py-3.5 bg-green-600 hover:bg-green-700 disabled:bg-neutral-100 disabled:text-neutral-400 text-white font-bold text-xs sm:text-sm rounded-xl transition-all duration-300 flex items-center justify-center gap-1.5 shadow-lg shadow-green-500/10"
                disabled={!weddingData.brideName || !weddingData.weddingDate}
              >
                <Sparkles size={15} />
                <span>{L.start}</span>
              </motion.button>
            </div>
          </div>

          {/* O'NG TOMON: Toza va xiraliklarsiz premium real-time taklifnoma kartasi (lg:col-span-6) */}
          <div className="lg:col-span-6 hidden lg:flex justify-center select-none">
            <div className="relative w-full max-w-[420px] h-[500px] rounded-[2.5rem] bg-[#FCFBF7] border-2 border-[#E1E6E1]/80 p-8 flex flex-col justify-between shadow-2xl shadow-green-950/[0.015] hover:border-green-200 transition-colors duration-500">
              
              {/* Stamp and sparkles */}
              <div className="flex items-center justify-between z-10">
                <span className="text-[10px] font-sans font-black text-green-700 bg-green-50 px-3 py-1.5 rounded-full border border-green-100 uppercase tracking-widest leading-none">TAKLIFNOMA</span>
                <Sparkles size={16} className="text-green-600 animate-pulse" />
              </div>

              {/* Dynamic couple name */}
              <div className="my-auto text-center space-y-4 z-10">
                <div className="w-12 h-12 rounded-full border border-green-100 bg-green-50 flex items-center justify-center mx-auto mb-4">
                  <Heart size={20} className="text-green-600 fill-green-600/10" />
                </div>
                <h3 className="font-serif text-3xl md:text-[36px] text-neutral-850 tracking-tight leading-tight px-2 break-words">
                  {weddingData.brideName || "Zulfiya"} <span className="font-serif italic font-normal text-green-600">&</span> {weddingData.groomName || "Bobur"}
                </h3>
                <p className="font-sans text-[11px] font-black text-neutral-450 uppercase tracking-widest leading-none mt-2">{locale === "uz" ? "Taklif etamiz!" : "Приглашаем!"}</p>
              </div>

              {/* Dotted split date & city info */}
              <div className="flex items-center justify-between border-t border-green-100/60 pt-5 z-10">
                <div className="text-left">
                  <p className="text-[9px] font-sans font-black text-neutral-400 uppercase tracking-wide leading-none mb-1.5">{L.date}</p>
                  <p className="font-sans font-bold text-xs text-neutral-750">{weddingData.weddingDate ? formatDate(weddingData.weddingDate, locale) : "—"}</p>
                </div>
                <div className="w-1.5 h-1.5 rounded-full bg-green-600/30" />
                <div className="text-right">
                  <p className="text-[9px] font-sans font-black text-neutral-450 uppercase tracking-wide leading-none mb-1.5">{L.city}</p>
                  <p className="font-sans font-bold text-xs text-neutral-750 capitalize">{currentCityLabel}</p>
                </div>
              </div>

            </div>
          </div>

        </div>
      </div>
    );
  }

  // ─── TIZIM SOZLANGANIDAN KEYINGI JONLI BOSQICh (PLANNER DASHBOARD) ───
  return (
    <div className="min-h-screen bg-[#FAF9F6] pt-16">
      
      {/* Maysa yashili tepa banner */}
      <div className="bg-zinc-950 text-white py-14 px-5 relative overflow-hidden select-none">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(34,197,94,0.06),transparent_50%)] pointer-events-none" />
        
        <div className="max-w-7xl mx-auto relative z-10">
          <div className="flex items-center justify-between gap-6 flex-wrap">
            <div>
              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-green-500/10 border border-green-500/20 text-[9px] font-black text-green-400 uppercase tracking-widest mb-3.5 select-none">{L.title}</span>
              {/* Geist Black qalin sarlavha */}
              <h1 className="font-sans font-black text-3xl md:text-5xl lg:text-6xl text-white tracking-tighter leading-[0.95] mt-1">
                {weddingData.brideName} <span className="text-green-500 italic">♥</span> {weddingData.groomName}
              </h1>
              {weddingData.weddingDate && (
                <p className="font-sans text-xs font-semibold text-zinc-400 mt-3.5 flex items-center gap-1.5 select-none">
                  <Calendar size={13} className="text-green-500" />
                  <span>{formatDate(weddingData.weddingDate, locale)}</span>
                </p>
              )}
            </div>
            {daysLeft > 0 && (
              <div className="text-center bg-white/5 border border-white/10 rounded-[2rem] px-8 py-5.5 min-w-[130px] shadow-sm select-none">
                <p className="font-sans text-4xl xl:text-5xl font-black text-green-500 leading-none">{daysLeft}</p>
                <p className="font-sans text-[10px] font-bold text-zinc-400 uppercase tracking-widest mt-1.5">{L.daysLeft}</p>
              </div>
            )}
          </div>

          {/* Progress ko'rsatkichi */}
          <div className="mt-8 border-t border-zinc-900 pt-6">
            <div className="flex justify-between text-xs font-bold text-zinc-400 mb-2.5 select-none">
              <span>{L.progress}: {doneTasks}/{totalTasks} ({L.done})</span>
              <span>{progress}%</span>
            </div>
            <div className="h-1.5 bg-zinc-900 rounded-full overflow-hidden">
              <div
                className="h-full bg-green-600 rounded-full transition-all duration-500 shadow-md shadow-green-500/30"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-5 lg:px-8 py-12 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Vazifalar qismi (Checklist) (lg:col-span-8) */}
          <div className="lg:col-span-8 space-y-4">
            <h2 className="font-sans font-black text-sm uppercase tracking-wider mb-2 select-none text-neutral-450">{L.checklist}</h2>

            {checklistState.map((cat, catIndex) => {
              const isOpen = openCategories.includes(cat.category);
              const catDone = cat.items.filter(i => i.isDone).length;
              return (
                <div key={cat.category} className="bg-white border border-green-100/40 rounded-3xl overflow-hidden shadow-xl shadow-green-950/[0.01]">
                  <button
                    onClick={() => toggleCategory(cat.category)}
                    className="w-full flex items-center justify-between p-5 hover:bg-green-50/20 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-sans font-bold text-sm text-neutral-855">{cat.category}</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-green-500/5 border border-green-500/10 text-[9px] font-black text-green-700">{catDone}/{cat.items.length}</span>
                    </div>
                    {isOpen ? <ChevronUp size={15} className="text-neutral-400 shrink-0" /> : <ChevronDown size={15} className="text-neutral-400 shrink-0" />}
                  </button>

                  {isOpen && (
                    <div className="border-t border-neutral-100 divide-y divide-neutral-100 animate-fade-in">
                      {cat.items.map((item, itemIndex) => (
                        <label
                          key={item.id}
                          className={cn(
                            "flex items-center gap-3.5 px-5 py-4 cursor-pointer transition-colors select-none",
                            item.isDone ? "bg-green-500/[0.015]" : "hover:bg-neutral-50/50"
                          )}
                        >
                          <button
                            onClick={() => toggleTask(catIndex, itemIndex)}
                            className="flex-shrink-0"
                          >
                            {item.isDone
                              ? <CheckCircle2 size={19} className="text-green-500 shrink-0" />
                              : <Circle size={19} className="text-neutral-300 hover:text-green-500 transition-colors shrink-0" />
                            }
                          </button>
                          <span className={cn(
                            "font-sans text-xs xl:text-sm font-medium flex-1 leading-normal",
                            item.isDone ? "line-through text-neutral-450" : "text-neutral-750"
                          )}>
                            {item.title}
                          </span>
                          <span className="text-[10px] font-sans font-extrabold text-neutral-400 flex-shrink-0">
                            -{item.dueWeeksBefore} {locale === "uz" ? "h." : "нед."}
                          </span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* O'ng tomon yon paneli (Sidebar) (lg:col-span-4) */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Byudjet kartasi */}
            {budgetNum > 0 && (
              <div className="bg-white border border-green-100/40 rounded-[2rem] p-6 shadow-xl shadow-green-950/[0.015]">
                <div className="flex items-center gap-2 mb-4 border-b border-neutral-100 pb-3">
                  <span className="text-green-600 shrink-0"><DollarSign size={15} /></span>
                  <h3 className="font-sans font-black text-neutral-800 text-[11px] uppercase tracking-wider select-none">{L.budget2}</h3>
                </div>
                <div className="space-y-3.5">
                  {[
                    { label: L.budget2, val: budgetNum, color: "text-neutral-800" },
                    { label: L.spent, val: budgetSpent, color: "text-rose-500 font-bold" },
                    { label: L.left, val: remaining, color: remaining >= 0 ? "text-green-600 font-bold" : "text-rose-500 font-bold" },
                  ].map((row) => (
                    <div key={row.label} className="flex justify-between items-center py-0.5">
                      <span className="text-xs font-sans font-semibold text-neutral-400">{row.label}</span>
                      <span className={cn("font-sans font-bold text-sm", row.color)}>
                        {formatPrice(row.val, "UZS", locale)}
                      </span>
                    </div>
                  ))}
                </div>
                {/* Byudjet to'lish ko'rsatkichi (Budget bar) */}
                <div className="mt-5 pt-4 border-t border-neutral-100">
                  <div className="h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                    <div
                      className={cn("h-full rounded-full transition-all duration-500", remaining >= 0 ? "bg-green-600" : "bg-rose-400")}
                      style={{ width: `${Math.min(100, budgetNum > 0 ? (budgetSpent / budgetNum) * 100 : 0)}%` }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* To'yxona haqida ma'lumot */}
            <div className="bg-white border border-green-100/40 rounded-[2rem] p-6 shadow-xl shadow-green-950/[0.015]">
              <h3 className="font-sans font-black text-neutral-800 text-[11px] uppercase tracking-wider mb-4 select-none">{locale === "uz" ? "To'y haqida" : "О свадьбе"}</h3>
              <div className="space-y-4">
                {[
                  { icon: MapPin, label: weddingData.city },
                  { icon: Users, label: `${weddingData.guestCount || "—"} ${locale === "uz" ? "mehmon" : "гостей"}` },
                  { icon: Calendar, label: weddingData.weddingDate ? formatDate(weddingData.weddingDate, locale) : "—" },
                  { icon: CheckCircle2, label: `${doneTasks}/${totalTasks} ${L.done}` },
                ].map((row) => {
                  const Icon = row.icon;
                  return (
                    <div key={row.label} className="flex items-center gap-3">
                      <span className="text-neutral-400 shrink-0"><Icon size={14} /></span>
                      <span className="font-sans font-bold text-xs text-neutral-700 capitalize">{row.label}</span>
                    </div>
                  );
                })}
              </div>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setIsSetup(false)}
                className="w-full mt-5 py-3 border border-neutral-200 hover:border-green-500 hover:text-green-655 rounded-xl font-bold text-xs text-neutral-500 transition-all duration-300"
              >
                {locale === "uz" ? "Ma'lumotlarni tahrirlash" : "Редактировать данные"}
              </motion.button>
            </div>

            {/* Quick links */}
            <div className="bg-white border border-green-100/40 rounded-[2rem] p-6 shadow-xl shadow-green-950/[0.015]">
              <h3 className="font-sans font-black text-neutral-800 text-[11px] uppercase tracking-wider mb-4 select-none">{locale === "uz" ? "Tezkor havolalar" : "Быстрые ссылки"}</h3>
              <div className="space-y-2 select-none">
                {[
                  { href: "/catalog?category=photographer", label: locale === "uz" ? "Fotograf topish" : "Найти фотографа", icon: Camera },
                  { href: "/catalog?category=toastmaster", label: locale === "uz" ? "Boshlovchi topish" : "Найти тамаду", icon: Mic },
                  { href: "/venues", label: locale === "uz" ? "To'yxona topish" : "Найти площадку", icon: Building },
                  { href: "/invitations", label: locale === "uz" ? "Taklifnoma yaratish" : "Создать приглашение", icon: Mail },
                ].map((link) => {
                  const LinkIcon = link.icon;
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      className="flex items-center gap-3 px-3.5 py-3 rounded-2xl bg-[#FAF9F6] hover:bg-green-50 border border-transparent hover:border-green-150 group transition-all duration-300"
                    >
                      <span className="text-neutral-455 group-hover:text-green-600 transition-colors shrink-0"><LinkIcon size={14} /></span>
                      <span className="font-sans font-bold text-xs text-neutral-700 group-hover:text-neutral-900 transition-colors flex-1">{link.label}</span>
                      <ArrowUpRight size={13} className="opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all duration-300 text-green-500 shrink-0 ml-1" />
                    </Link>
                  );
                })}
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}