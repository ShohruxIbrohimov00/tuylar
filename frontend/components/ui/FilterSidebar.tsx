"use client";

import { useState, useEffect } from "react";
import { X, SlidersHorizontal, Star } from "lucide-react";
import { CatalogFilters, VendorCategory } from "@/types";
import { cn, CITIES, VENDOR_CATEGORY_ICONS } from "@/lib/utils";
import { useAppStore } from "@/lib/store";

interface FilterSidebarProps {
  filters: CatalogFilters;
  onChange: (filters: CatalogFilters) => void;
  isOpen: boolean;
  onClose: () => void;
}

const CATEGORY_LABELS = {
  uz: {
    toastmaster: "Boshlovchilar", photographer: "Fotograflar", videographer: "Videograflar",
    reelsmaker: "Reelsmakerlar", stylist: "Stilistlar", cover_band: "Kaver-guruhlar",
    confectioner: "Qandolatchilar", show_program: "Shou-dastur", choreographer: "Xoreograflar",
    dj: "DJ va Texnika", dress: "Kelin liboslari", decor: "Dekor", invitation: "Taklifnomalar",
  },
  ru: {
    toastmaster: "Ведущие", photographer: "Фотографы", videographer: "Видеографы",
    reelsmaker: "Рилсмейкеры", stylist: "Стилисты", cover_band: "Кавер-группы",
    confectioner: "Кондитеры", show_program: "Шоу-программа", choreographer: "Хореографы",
    dj: "DJ и Техника", dress: "Свадебные платья", decor: "Декор", invitation: "Приглашения",
  },
};

const CITY_LABELS = {
  uz: {
    toshkent: "Toshkent", samarqand: "Samarqand", buxoro: "Buxoro",
    namangan: "Namangan", andijon: "Andijon", fargona: "Farg'ona",
    navoiy: "Navoiy", qashqadaryo: "Qashqadaryo", surxondaryo: "Surxondaryo",
    jizzax: "Jizzax", sirdaryo: "Sirdaryo", xorazm: "Xorazm", qoraqalpogiston: "QQR",
  },
  ru: {
    toshkent: "Ташкент", samarqand: "Самарканд", buxoro: "Бухара",
    namangan: "Наманган", andijon: "Андижан", fargona: "Фергана",
    navoiy: "Навои", qashqadaryo: "Кашкадарья", surxondaryo: "Сурхандарья",
    jizzax: "Джизак", sirdaryo: "Сырдарья", xorazm: "Хорезм", qoraqalpogiston: "ККР",
  },
};

const CATEGORIES = Object.keys(CATEGORY_LABELS.uz) as VendorCategory[];

export function FilterSidebar({ filters, onChange, isOpen, onClose }: FilterSidebarProps) {
  const { locale } = useAppStore();
  const [local, setLocal] = useState<CatalogFilters>(filters);

  useEffect(() => { setLocal(filters); }, [filters]);

  const apply = () => {
    onChange(local);
    onClose();
  };

  const reset = () => {
    const cleared: CatalogFilters = {};
    setLocal(cleared);
    onChange(cleared);
  };

  const catLabels = CATEGORY_LABELS[locale];
  const cityLabels = CITY_LABELS[locale];

  const L = locale === "uz"
    ? {
        title: "Filtrlar", category: "Kategoriya", city: "Shahar",
        price: "Narx oralig'i (UZS)", minPrice: "Minimal", maxPrice: "Maksimal",
        minRating: "Minimal reyting", homeVisit: "Faqat manzilga boradi",
        apply: "Qo'llash", reset: "Tozalash", allCategories: "Barcha kategoriyalar",
      }
    : {
        title: "Фильтры", category: "Категория", city: "Город",
        price: "Диапазон цен (UZS)", minPrice: "Мин.", maxPrice: "Макс.",
        minRating: "Минимальный рейтинг", homeVisit: "Только с выездом",
        apply: "Применить", reset: "Сбросить", allCategories: "Все категории",
      };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white">
      {/* Sarlavha Qismi (Och yashil nish bilan jihozlandi) */}
      <div className="flex items-center justify-between p-5 border-b border-neutral-100">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-green-500/10 text-green-600 flex items-center justify-center shrink-0">
            <SlidersHorizontal size={14} />
          </span>
          <h2 className="font-sans font-black text-neutral-900 text-sm xl:text-base tracking-tight select-none">{L.title}</h2>
        </div>
        <button 
          onClick={onClose} 
          className="p-1.5 rounded-xl hover:bg-green-50 border border-green-100/30 transition-colors"
          aria-label="Close"
        >
          <X size={15} className="text-neutral-400" />
        </button>
      </div>

      {/* Skroll bo'ladigan asosiy tana (Scrollable Body) */}
      <div className="flex-1 overflow-y-auto p-5 space-y-7 scrollbar-none">
        
        {/* Kategoriyalar filtri */}
        <div>
          <label className="block text-[10px] font-sans font-black text-neutral-450 uppercase tracking-widest mb-3.5 select-none">
            {L.category}
          </label>
          <div className="space-y-1">
            <button
              onClick={() => setLocal((p) => ({ ...p, category: undefined }))}
              className={cn(
                "w-full flex items-center justify-center px-4 py-2.5 rounded-xl text-xs font-bold transition-all duration-300 active:scale-97",
                !local.category
                  ? "bg-green-600 text-white shadow-lg shadow-green-500/10"
                  : "text-neutral-650 hover:bg-green-50 hover:text-green-755 border border-transparent hover:border-green-100/40"
              )}
            >
              {L.allCategories}
            </button>
            
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setLocal((p) => ({ ...p, category: cat }))}
                className={cn(
                  "w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold text-left transition-all duration-300 group border active:scale-97",
                  local.category === cat
                    ? "bg-green-600 border-green-600 text-white shadow-lg shadow-green-500/10"
                    : "bg-transparent border-transparent text-neutral-600 hover:bg-green-50 hover:border-green-100 hover:text-green-700"
                )}
              >
                {/* Vektor Ikonka */}
                <span className={cn(
                  "scale-90 transition-transform duration-200 group-hover:scale-105 shrink-0",
                  local.category === cat ? "text-white" : "text-neutral-400 group-hover:text-green-600"
                )}>
                  {VENDOR_CATEGORY_ICONS[cat]}
                </span>
                <span className="truncate">{catLabels[cat]}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Shaharlar filtri */}
        <div>
          <label className="block text-[10px] font-sans font-black text-neutral-450 uppercase tracking-widest mb-3.5 select-none">
            {L.city}
          </label>
          <div className="flex flex-wrap gap-1.5">
            {CITIES.map((c) => (
              <button
                key={c}
                onClick={() => setLocal((p) => ({ ...p, city: p.city === c ? undefined : c }))}
                className={cn(
                  "px-3 py-1.5 rounded-full text-xs font-bold border transition-all duration-300 active:scale-97",
                  local.city === c
                    ? "bg-green-600 text-white border-green-600 shadow-md shadow-green-500/10"
                    : "border-neutral-200 text-neutral-500 hover:border-green-300 hover:text-green-600"
                )}
              >
                {cityLabels[c as keyof typeof cityLabels]}
              </button>
            ))}
          </div>
        </div>

        {/* Narx oralig'i filtri */}
        <div>
          <label className="block text-[10px] font-sans font-black text-neutral-450 uppercase tracking-widest mb-3.5 select-none">
            {L.price}
          </label>
          <div className="flex gap-2.5">
            <input
              type="number"
              placeholder={L.minPrice}
              value={local.priceFrom || ""}
              onChange={(e) => setLocal((p) => ({ ...p, priceFrom: Number(e.target.value) || undefined }))}
              className="w-full px-3.5 py-2.5 bg-[#FAFBF9] border border-green-100/40 focus:border-green-500 focus:bg-white focus:ring-4 focus:ring-green-500/5 outline-none rounded-xl font-sans text-xs font-semibold text-neutral-800 transition-all placeholder:text-neutral-400"
            />
            <input
              type="number"
              placeholder={L.maxPrice}
              value={local.priceTo || ""}
              onChange={(e) => setLocal((p) => ({ ...p, priceTo: Number(e.target.value) || undefined }))}
              className="w-full px-3.5 py-2.5 bg-[#FAFBF9] border border-green-100/40 focus:border-green-500 focus:bg-white focus:ring-4 focus:ring-green-500/5 outline-none rounded-xl font-sans text-xs font-semibold text-neutral-800 transition-all placeholder:text-neutral-400"
            />
          </div>
        </div>

        {/* Minimal Reyting filtri */}
        <div>
          <label className="block text-[10px] font-sans font-black text-neutral-455 uppercase tracking-widest mb-3.5 select-none">
            {L.minRating}
          </label>
          <div className="flex gap-1.5 flex-wrap">
            {[3, 3.5, 4, 4.5, 5].map((r) => (
              <button
                key={r}
                onClick={() => setLocal((p) => ({ ...p, rating: p.rating === r ? undefined : r }))}
                className={cn(
                  "flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all duration-300 active:scale-97",
                  local.rating === r
                    ? "bg-green-600 text-white border-green-600 shadow-md shadow-green-500/10"
                    : "border-neutral-200 text-neutral-500 hover:border-green-300 hover:text-green-650"
                )}
              >
                <Star size={11} className={local.rating === r ? "fill-white text-white" : "fill-green-500 text-green-500 shrink-0"} />
                <span>{r}+</span>
              </button>
            ))}
          </div>
        </div>

        {/* Uyga / Manzilga borish o'tkazgichi (Toggle) */}
        <div>
          <label className="flex items-center gap-3 cursor-pointer select-none">
            <div
              onClick={() => setLocal((p) => ({ ...p, homeVisit: !p.homeVisit }))}
              className={cn(
                "w-11 h-6 rounded-full transition-colors duration-300 relative flex-shrink-0 border border-transparent",
                local.homeVisit ? "bg-green-600" : "bg-neutral-200"
              )}
            >
              <div className={cn(
                "absolute top-[2px] w-4.5 h-4.5 rounded-full bg-white shadow-md transition-transform duration-300",
                local.homeVisit ? "translate-x-5" : "translate-x-0.5"
              )} />
            </div>
            <span className="font-sans text-xs font-bold text-neutral-700">{L.homeVisit}</span>
          </label>
        </div>

      </div>

      {/* Pastki tugmalar (Footer actions) */}
      <div className="p-5 border-t border-neutral-100 flex gap-3 bg-[#FAF9F6]">
        <button 
          onClick={reset} 
          className="flex-1 py-3 bg-white border border-neutral-200 hover:bg-neutral-50 rounded-xl font-bold text-xs text-neutral-700 active:scale-97 transition-all duration-350"
        >
          {L.reset}
        </button>
        <button 
          onClick={apply} 
          className="flex-1 py-3 bg-green-600 hover:bg-green-700 text-white font-bold text-xs rounded-xl shadow-md shadow-green-500/10 active:scale-97 transition-all duration-350"
        >
          {L.apply}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Kompyuter ekrani uchun sidebar */}
      <aside className="hidden lg:block w-72 flex-shrink-0">
        <div className="bg-white border border-neutral-200/50 rounded-[2rem] sticky top-[100px] max-h-[calc(100vh-120px)] overflow-hidden shadow-xs">
          {sidebarContent}
        </div>
      </aside>

      {/* Mobil ekrani uchun tortma (Drawer) */}
      <div className={cn("fixed inset-0 z-[150] lg:hidden", !isOpen && "pointer-events-none")}>
        <div
          className={cn(
            "absolute inset-0 bg-neutral-950/40 backdrop-blur-3xs transition-opacity duration-300",
            isOpen ? "opacity-100" : "opacity-0"
          )}
          onClick={onClose}
        />
        <div
          className={cn(
            "absolute right-0 top-0 bottom-0 w-80 bg-white shadow-2xl border-l border-neutral-150 transition-transform duration-350 ease-out z-10",
            isOpen ? "translate-x-0" : "translate-x-full"
          )}
        >
          {sidebarContent}
        </div>
      </div>
    </>
  );
}