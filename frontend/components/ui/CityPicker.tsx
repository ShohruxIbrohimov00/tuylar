"use client";

import { useState } from "react";
import { X, MapPin, Search, Check, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useUIStore, useAppStore } from "@/lib/store";
import { CITIES } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { City } from "@/types";

const CITY_DATA = {
  uz: {
    toshkent: { label: "Toshkent", desc: "Poytaxt" },
    samarqand: { label: "Samarqand", desc: "Tarixiy shahar" },
    buxoro: { label: "Buxoro", desc: "Qadimiy shahar" },
    namangan: { label: "Namangan", desc: "Farg'ona vodiysi" },
    andijon: { label: "Andijon", desc: "Farg'ona vodiysi" },
    fargona: { label: "Farg'ona", desc: "Farg'ona vodiysi" },
    navoiy: { label: "Navoiy", desc: "Sanoat shahri" },
    qashqadaryo: { label: "Qashqadaryo", desc: "Janubiy viloyat" },
    surxondaryo: { label: "Surxondaryo", desc: "Janubiy viloyat" },
    jizzax: { label: "Jizzax", desc: "Markaziy viloyat" },
    sirdaryo: { label: "Sirdaryo", desc: "Shimoliy viloyat" },
    xorazm: { label: "Xorazm", desc: "G'arbiy viloyat" },
    qoraqalpogiston: { label: "Qoraqalpog'iston", desc: "Muxtoriyat" },
  },
  ru: {
    toshkent: { label: "Ташкент", desc: "Столица" },
    samarqand: { label: "Самарканд", desc: "Исторический город" },
    buxoro: { label: "Бухара", desc: "Древний город" },
    namangan: { label: "Наманган", desc: "Ферганская долина" },
    andijon: { label: "Андижан", desc: "Ферганская долина" },
    fargona: { label: "Фергана", desc: "Ферганская долина" },
    navoiy: { label: "Навои", desc: "Промышленный город" },
    qashqadaryo: { label: "Кашкадарья", desc: "Южная область" },
    surxondaryo: { label: "Сурхандарья", desc: "Южная область" },
    jizzax: { label: "Джизак", desc: "Центральная область" },
    sirdaryo: { label: "Сырдарья", desc: "Северная область" },
    xorazm: { label: "Хорезм", desc: "Западная область" },
    qoraqalpogiston: { label: "Каракалпакстан", desc: "Автономия" },
  },
};

export function CityPicker() {
  const { isCityPickerOpen, setCityPickerOpen } = useUIStore();
  const { locale, city, setCity } = useAppStore();
  const [search, setSearch] = useState("");

  const cityData = CITY_DATA[locale];
  const L = locale === "uz"
    ? { title: "Hududni tanlang", placeholder: "Shahar yoki viloyat qidiring...", popular: "Mashhur hududlar", all: "Barcha hududlar" }
    : { title: "Выберите регион", placeholder: "Поиск города или области...", popular: "Популярные регионы", all: "Все регионы" };

  const popularCities: City[] = ["toshkent", "samarqand", "buxoro", "namangan", "andijon", "fargona"];
  
  const filtered = CITIES.filter(c => {
    const label = cityData[c as keyof typeof cityData]?.label?.toLowerCase() || c;
    return label.includes(search.toLowerCase());
  });

  const handleSelect = (c: City) => {
    setCity(c);
    setCityPickerOpen(false);
    setSearch("");
  };

  if (!isCityPickerOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center sm:p-4">
      {/* Orqa fon pardasi */}
      <div className="absolute inset-0 bg-neutral-950/30 backdrop-blur-xs transition-opacity duration-300" onClick={() => setCityPickerOpen(false)} />
      
      {/* Modal oynasi (Desktopda kengroq va burchaklari silliq bento modalga aylantirildi) */}
      <div className="relative bg-white rounded-t-[2rem] sm:rounded-[2rem] w-full sm:max-w-2xl shadow-2xl border border-neutral-100/50 overflow-hidden max-h-[85vh] flex flex-col z-10 animate-fade-up">
        
        {/* Ustki qism (Header) */}
        <div className="flex items-center justify-between p-6 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-green-500/10 text-green-600 flex items-center justify-center shrink-0">
              <MapPin size={16} />
            </span>
            <h2 className="font-sans font-black text-xl text-neutral-900 tracking-tighter leading-none select-none">{L.title}</h2>
          </div>
          <button 
            onClick={() => setCityPickerOpen(false)} 
            className="p-2 rounded-xl hover:bg-green-50 border border-green-100/30 transition-all duration-300"
          >
            <X size={15} className="text-neutral-400" />
          </button>
        </div>

        {/* Qidiruv qatori (Search Input) */}
        <div className="px-6 pb-5">
          <div className="relative">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-450" />
            <input
              autoFocus
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={L.placeholder}
              className="w-full pl-10 pr-4 py-3 bg-[#FAFBF9] border border-green-100/40 focus:border-green-500 focus:bg-white focus:ring-4 focus:ring-green-500/5 outline-none rounded-xl font-sans text-sm text-neutral-800 transition-all placeholder:text-neutral-400"
            />
          </div>
        </div>

        {/* Shaharlar ro'yxati */}
        <div className="overflow-y-auto flex-1 px-4 pb-6 scrollbar-none">
          {!search && (
            <>
              {/* Mashhur hududlar bo'limi */}
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-50 border border-green-100 text-[10px] font-bold text-green-700 uppercase tracking-wider mb-4 select-none">
                <Sparkles className="text-green-650 animate-pulse" size={10} />
                {L.popular}
              </span>
              
              {/* Mashhur shaharlar - kompyuterda 3 ta ustunli qilingan */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-8 px-1">
                {popularCities.map(c => {
                  const d = cityData[c as keyof typeof cityData];
                  const isActive = city === c;
                  return (
                    <button
                      key={c}
                      onClick={() => handleSelect(c)}
                      className={cn(
                        "flex items-center gap-3 px-3.5 py-3 rounded-2xl border transition-all duration-300 text-left active:scale-97",
                        isActive 
                          ? "bg-green-600 border-green-600 text-white shadow-lg shadow-green-500/10" 
                          : "bg-[#F5F7F5] border-transparent hover:bg-green-50/50 text-neutral-800 hover:border-green-100/40"
                      )}
                    >
                      <div className={cn(
                        "w-7 h-7 rounded-xl flex items-center justify-center shrink-0 border transition-colors duration-300",
                        isActive ? "bg-white/15 border-white/20 text-white" : "bg-white border-neutral-100 text-neutral-400"
                      )}>
                        <MapPin size={13} />
                      </div>
                      <div className="min-w-0 flex-1 select-none">
                        <p className="font-sans font-bold text-xs truncate leading-snug">{d?.label}</p>
                        <p className={cn("text-[9px] font-bold truncate mt-0.5", isActive ? "text-white/80" : "text-neutral-400")}>{d?.desc}</p>
                      </div>
                      {isActive && <Check size={13} className="text-white shrink-0 ml-1" />}
                    </button>
                  );
                })}
              </div>

              {/* Barcha hududlar bo'limi */}
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-50 border border-green-100 text-[10px] font-bold text-green-700 uppercase tracking-wider mb-4 select-none">
                {L.all}
              </span>
            </>
          )}

          {/* Barcha hududlar ro'yxati - kompyuterda uzun bo'lib ketmasligi uchun 2 ta ustunli qilingan */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 px-1">
            {filtered.map(c => {
              const d = cityData[c as keyof typeof cityData];
              const isActive = city === c;
              return (
                <button
                  key={c}
                  onClick={() => handleSelect(c)}
                  className={cn(
                    "w-full flex items-center gap-3 px-3.5 py-3 rounded-xl border transition-all duration-300 text-left active:scale-97",
                    isActive 
                      ? "bg-green-50 border-green-200 text-green-700" 
                      : "bg-[#F5F7F5]/30 border-transparent hover:bg-green-50/30 text-neutral-700 hover:border-green-100/40"
                  )}
                >
                  <div className={cn(
                    "w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border transition-colors duration-300",
                    isActive ? "bg-green-500/10 border-green-500/20 text-green-600" : "bg-neutral-50 border-neutral-100 text-neutral-400"
                  )}>
                    <MapPin size={11} />
                  </div>
                  <div className="flex-1 min-w-0 select-none">
                    <p className={cn("font-sans font-bold text-xs", isActive ? "text-green-700" : "text-neutral-700")}>{d?.label || c}</p>
                  </div>
                  {isActive && <Check size={14} className="text-green-600 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
}