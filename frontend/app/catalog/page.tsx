"use client";

import { Suspense, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { SlidersHorizontal, LayoutGrid, LayoutList, ChevronDown, X, Sparkles, Search, MapPin } from "lucide-react";
import { ServiceCard, ServiceCardSkeleton } from "@/components/cards/ServiceCard";
import { FilterSidebar } from "@/components/ui/FilterSidebar";
import { vendorsApi } from "@/lib/api";
import { useAppStore } from "@/lib/store";
import { CatalogFilters, VendorCategory, Vendor, PaginatedResponse } from "@/types";
import { cn, VENDOR_CATEGORY_ICONS, VENDOR_CATEGORIES } from "@/lib/utils";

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

const SORT_OPTIONS = {
  uz: [
    { value: "rating", label: "Reyting bo'yicha" },
    { value: "price_asc", label: "Arzon birinchi" },
    { value: "price_desc", label: "Qimmat birinchi" },
    { value: "newest", label: "Yangi birinchi" },
  ],
  ru: [
    { value: "rating", label: "По рейтингу" },
    { value: "price_asc", label: "Сначала дешевле" },
    { value: "price_desc", label: "Сначала дороже" },
    { value: "newest", label: "Сначала новые" },
  ],
};

// Rivojlantirish bosqichi uchun mock ma'lumotlar
const MOCK_VENDORS: Vendor[] = Array.from({ length: 12 }, (_, i) => ({
  id: String(i + 1),
  slug: `vendor-${i + 1}`,
  name: ["Aziza Karimova", "Jasur Toshmatov", "Sitora Nazarova", "Malika Studio",
         "Cake by Lola", "DJ Timur Pro", "Flash Photo", "GreenDecor",
         "Elegance Style", "Music Band Oz", "Choreo Pro", "WeddingReels"][i],
  category: VENDOR_CATEGORIES[i % VENDOR_CATEGORIES.length],
  city: ["toshkent", "samarqand", "buxoro", "namangan"][i % 4] as any,
  avatar: `https://images.unsplash.com/photo-${1494790108377 + i * 1000}-be9c29b29330?w=100&q=80`,
  banner: [
    "https://images.unsplash.com/photo-1606216794074-735e91aa2c92?w=800&q=80",
    "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&q=80",
    "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?w=800&q=80",
    "https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=800&q=80",
    "https://images.unsplash.com/photo-1562777717-dc6984f65a63?w=800&q=80",
    "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=800&q=80",
    "https://images.unsplash.com/photo-1606216794074-735e91aa2c92?w=800&q=80",
    "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=800&q=80",
    "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=800&q=80",
    "https://images.unsplash.com/photo-1537047902294-62a40c20a6ae?w=800&q=80",
    "https://images.unsplash.com/photo-1606216794074-735e91aa2c92?w=800&q=80",
    "https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=800&q=80",
  ][i],
  rating: 4.5 + (i % 5) * 0.1,
  reviewCount: 20 + i * 15,
  priceFrom: (500000 + i * 200000),
  currency: "UZS" as const,
  about: { uz: "Mutaxassis", ru: "Специалист" },
  services: [], gallery: [], socialLinks: {}, phone: "+998901234567",
  isVerified: i % 3 !== 0, homeVisit: i % 2 === 0, status: "active" as const,
  createdAt: "2023-01-01",
}));

// useSearchParams() Suspense chegarasini talab qiladi
export default function CatalogPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <CatalogContent />
    </Suspense>
  );
}

function CatalogContent() {
  const { locale } = useAppStore();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortOpen, setSortOpen] = useState(false);

  const [filters, setFilters] = useState<CatalogFilters>({
    category: (searchParams.get("category") as VendorCategory) || undefined,
    city: (searchParams.get("city") as any) || undefined,
    sortBy: "rating",
    page: 1,
    limit: 12,
  });

  const catLabels = CATEGORY_LABELS[locale];
  const sortOptions = SORT_OPTIONS[locale];

  const { data, isLoading } = useQuery({
    queryKey: ["vendors", filters],
    queryFn: () => vendorsApi.list(filters as any).then((r) => r.data as PaginatedResponse<Vendor>),
    placeholderData: { items: MOCK_VENDORS, total: MOCK_VENDORS.length, page: 1, limit: 12, totalPages: 1 },
  });

  const vendors = data?.items || MOCK_VENDORS;
  const total = data?.total || MOCK_VENDORS.length;

  const L = locale === "uz"
    ? {
        eyebrow: "Mutaxassislar",
        title: "Mutaxassislar katalogi",
        found: `${total} ta mutaxassis topildi`,
        filters: "Filtrlar",
        sortBy: "Saralash",
        allCats: "Barcha kategoriyalar",
        loadMore: "Ko'proq yuklash",
        noResults: "Natija topilmadi",
        noResultsDesc: "Qidiruv parametrlarini yoki filtrlarni o'zgartirib ko'ring",
      }
    : {
        eyebrow: "Специалисты",
        title: "Каталог специалистов",
        found: `Найдено ${total} специалистов`,
        filters: "Фильтры",
        sortBy: "Сортировка",
        allCats: "Все категории",
        loadMore: "Загрузить ещё",
        noResults: "Ничего не найдено",
        noResultsDesc: "Попробуйте изменить параметры фильтров или поиска",
      };

  const currentSort = sortOptions.find((o) => o.value === filters.sortBy);
  const activeFiltersCount = Object.values(filters).filter(
    (v) => v !== undefined && v !== "rating" && v !== 1 && v !== 12
  ).length;

  return (
    // pt-24 o'rniga global layoutga moslab pt-4 o'rnatildi (Double padding tuzatildi)
    <div className="min-h-screen bg-neutral-50/50 pt-4 pb-16">
      <div className="max-w-7xl mx-auto px-4 lg:px-8 py-8 relative z-10">
        
        {/* Sarlavha qismi (Page Header) */}
        <div className="mb-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/5 border border-amber-500/10 text-xs font-bold text-amber-600 tracking-wider uppercase mb-3.5 select-none">
            <Sparkles size={11} />
            {L.eyebrow}
          </span>
          <h1 className="font-serif text-3xl md:text-4xl lg:text-5xl font-bold text-neutral-800 tracking-tight leading-tight mb-2">
            {L.title}
          </h1>
          <p className="font-sans text-sm font-semibold text-neutral-400">{L.found}</p>
        </div>

        {/* Kategoriya tablari (Horizontal Scroll) */}
        <div className="flex gap-2 overflow-x-auto scrollbar-none pb-3 mb-8 px-1">
          <button
            onClick={() => setFilters((p) => ({ ...p, category: undefined, page: 1 }))}
            className={cn(
              "flex-shrink-0 px-4 py-2.5 rounded-full border text-xs font-bold transition-all duration-300 active:scale-95 shadow-xs",
              !filters.category
                ? "bg-amber-500 text-white border-amber-500 shadow-md shadow-amber-500/10"
                : "border-neutral-200 text-neutral-500 bg-white hover:border-amber-500/30 hover:text-amber-600"
            )}
          >
            {L.allCats}
          </button>
          
          {VENDOR_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setFilters((p) => ({ ...p, category: cat, page: 1 }))}
              className={cn(
                "flex-shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-full border text-xs font-bold transition-all duration-300 active:scale-95 shadow-xs group",
                filters.category === cat
                  ? "bg-amber-500 text-white border-amber-500 shadow-md shadow-amber-500/10"
                  : "border-neutral-200 text-neutral-500 bg-white hover:border-amber-500/30 hover:text-amber-600"
              )}
            >
              {/* Yangi Vektor Ikonka */}
              <span className={cn(
                "scale-90 transition-transform duration-200 group-hover:scale-105 shrink-0",
                filters.category === cat ? "text-white" : "text-neutral-400 group-hover:text-amber-600"
              )}>
                {VENDOR_CATEGORY_ICONS[cat]}
              </span>
              <span>{catLabels[cat]}</span>
            </button>
          ))}
        </div>

        {/* Asboblar paneli (Toolbar) */}
        <div className="flex items-center justify-between gap-3 mb-8">
          <div className="flex items-center gap-2">
            
            {/* Mobil uchun filtr tugmasi */}
            <button
              onClick={() => setIsFilterOpen(true)}
              className={cn(
                "flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-bold transition-all duration-200 lg:hidden shadow-xs",
                activeFiltersCount > 0
                  ? "bg-amber-500 border-amber-500 text-white"
                  : "border-neutral-200 text-neutral-700 bg-white hover:border-neutral-300"
              )}
            >
              <SlidersHorizontal size={14} />
              <span>{L.filters}</span>
              {activeFiltersCount > 0 && (
                <span className="w-5 h-5 bg-white text-amber-600 rounded-full text-[10px] font-black flex items-center justify-center shadow-sm">
                  {activeFiltersCount}
                </span>
              )}
            </button>

            {/* Faol filtrlar nishonlari */}
            <div className="hidden lg:flex items-center gap-2 flex-wrap select-none">
              {filters.category && (
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-amber-500/5 border border-amber-500/10 rounded-full text-xs font-bold text-amber-600 shadow-xs">
                  <span className="scale-75 shrink-0 text-amber-500">{VENDOR_CATEGORY_ICONS[filters.category]}</span>
                  <span>{catLabels[filters.category]}</span>
                  <button onClick={() => setFilters((p) => ({ ...p, category: undefined }))} className="hover:text-amber-800 ml-1 shrink-0">
                    <X size={12} />
                  </button>
                </span>
              )}
              {filters.city && (
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-neutral-100 border border-neutral-200 rounded-full text-xs font-bold text-neutral-600 shadow-xs">
                  <MapPin size={11} className="text-neutral-400 shrink-0" />
                  <span className="capitalize">{filters.city}</span>
                  <button onClick={() => setFilters((p) => ({ ...p, city: undefined }))} className="hover:text-neutral-800 ml-1 shrink-0">
                    <X size={12} />
                  </button>
                </span>
              )}
            </div>
          </div>

          {/* O'ng tomon: Saralash va Rejimlar */}
          <div className="flex items-center gap-2">
            
            {/* Saralash menyusi */}
            <div className="relative">
              <button
                onClick={() => setSortOpen((p) => !p)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-neutral-200 bg-white text-xs font-bold text-neutral-700 hover:border-amber-500/30 transition-all duration-200 shadow-xs"
              >
                <span>{currentSort?.label}</span>
                <ChevronDown size={13} className={cn("transition-transform duration-250 text-neutral-400", sortOpen && "rotate-180")} />
              </button>
              
              {sortOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-52 bg-white rounded-xl shadow-xl border border-neutral-150 z-20 overflow-hidden animate-fade-in">
                  {sortOptions.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => {
                        setFilters((p) => ({ ...p, sortBy: opt.value as any }));
                        setSortOpen(false);
                      }}
                      className={cn(
                        "w-full text-left px-4 py-3 text-xs font-bold transition-colors duration-150",
                        filters.sortBy === opt.value
                          ? "text-amber-600 bg-amber-500/5"
                          : "text-neutral-500 hover:bg-neutral-50 hover:text-neutral-800"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Grid/List rejimini almashtirish */}
            <div className="hidden md:flex items-center border border-neutral-200 rounded-xl overflow-hidden bg-white p-0.5 shadow-xs">
              <button
                onClick={() => setViewMode("grid")}
                className={cn("p-2 rounded-lg transition-colors", viewMode === "grid" ? "bg-amber-500 text-white" : "text-neutral-400 hover:bg-neutral-50")}
                aria-label="Grid view"
              >
                <LayoutGrid size={15} />
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={cn("p-2 rounded-lg transition-colors", viewMode === "list" ? "bg-amber-500 text-white" : "text-neutral-400 hover:bg-neutral-50")}
                aria-label="List view"
              >
                <LayoutList size={15} />
              </button>
            </div>

          </div>
        </div>

        {/* Asosiy qism (Sidebar + Natijalar paneli) */}
        <div className="flex gap-6 lg:gap-8">
          
          {/* Yon filtrlar sidebar paneli */}
          <FilterSidebar
            filters={filters}
            onChange={(f) => setFilters({ ...f, page: 1 })}
            isOpen={isFilterOpen}
            onClose={() => setIsFilterOpen(false)}
          />

          {/* Natijalar ro'yxati */}
          <div className="flex-1 min-w-0">
            {isLoading ? (
              <div className={cn(
                "grid gap-6",
                viewMode === "grid" ? "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3" : "grid-cols-1"
              )}>
                {Array.from({ length: 6 }).map((_, i) => <ServiceCardSkeleton key={i} />)}
              </div>
            ) : vendors.length === 0 ? (
              
              /* Natija topilmagan holat */
              <div className="text-center py-24 bg-white border border-neutral-200/50 rounded-3xl p-8 shadow-xs">
                <div className="w-16 h-16 rounded-2xl bg-neutral-50 border border-neutral-100 flex items-center justify-center text-neutral-400 mx-auto mb-4 select-none">
                  <Search size={24} />
                </div>
                <h3 className="font-serif font-bold text-xl text-neutral-800 mb-2">{L.noResults}</h3>
                <p className="font-sans text-sm text-neutral-400 max-w-xs mx-auto leading-normal">{L.noResultsDesc}</p>
                <button
                  onClick={() => setFilters({ sortBy: "rating", page: 1, limit: 12 })}
                  className="mt-6 px-5 py-2.5 border border-neutral-200 hover:border-amber-500 hover:text-amber-600 font-bold text-xs rounded-xl transition-all active:scale-98"
                >
                  {locale === "uz" ? "Filtrlarni tozalash" : "Сбросить фильтры"}
                </button>
              </div>
            ) : (
              <>
                <div className={cn(
                  "grid gap-6 lg:gap-8",
                  viewMode === "grid" ? "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3" : "grid-cols-1"
                )}>
                  {vendors.map((v, i) => (
                    <div key={v.id} className="transition-transform duration-300 hover:-translate-y-1">
                      <ServiceCard vendor={v} priority={i < 3} />
                    </div>
                  ))}
                </div>

                {/* Ko'proq yuklash tugmasi */}
                {(data?.totalPages || 1) > (filters.page || 1) && (
                  <div className="mt-12 text-center">
                    <button
                      onClick={() => setFilters((p) => ({ ...p, page: (p.page || 1) + 1 }))}
                      className="px-6 py-3 bg-white hover:bg-neutral-50 border border-neutral-200 hover:border-amber-500 hover:text-amber-600 font-bold text-xs rounded-xl active:scale-98 transition-all"
                    >
                      {L.loadMore}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
          
        </div>
      </div>
    </div>
  );
}