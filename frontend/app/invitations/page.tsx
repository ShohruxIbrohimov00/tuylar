"use client";

import { useState } from "react";
import Image from "next/image";
import {
  Sparkles, Eye, Share2, Download, Edit3,
  Check, ChevronRight, Copy, Send, QrCode, Heart, ChevronLeft
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";

// Taklifnoma shablonlari ro'yxati
const TEMPLATES = [
  {
    id: "t1", name: { uz: "Klassik Oltin", ru: "Классик Голд" },
    preview: "https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=400&q=80",
    style: "bg-gradient-to-br from-amber-50 via-yellow-50 to-amber-100 border border-amber-100",
    accent: "#B8860B", category: "classic",
  },
  {
    id: "t2", name: { uz: "Zamonaviy Qora", ru: "Современный Чёрный" },
    preview: "https://images.unsplash.com/photo-1606216794074-735e91aa2c92?w=400&q=80",
    style: "bg-gradient-to-br from-neutral-900 via-neutral-800 to-neutral-950 border border-neutral-800",
    accent: "#D4A017", category: "modern",
  },
  {
    id: "t3", name: { uz: "Romantik Pushti", ru: "Романтик Роуз" },
    preview: "https://images.unsplash.com/photo-1537047902294-62a40c20a6ae?w=400&q=80",
    style: "bg-gradient-to-br from-rose-50 via-pink-50 to-rose-100 border border-rose-100",
    accent: "#E8A0A0", category: "romantic",
  },
  {
    id: "t4", name: { uz: "Tabiat Yashil", ru: "Природа Грин" },
    preview: "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=400&q=80",
    style: "bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50 border border-emerald-100",
    accent: "#87A878", category: "nature",
  },
  {
    id: "t5", name: { uz: "Zafaronli Oq", ru: "Жемчужный Белый" },
    preview: "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?w=400&q=80",
    style: "bg-gradient-to-br from-white via-stone-50 to-neutral-100 border border-neutral-200/60",
    accent: "#B8860B", category: "minimal",
  },
  {
    id: "t6", name: { uz: "Ko'k Ultramarin", ru: "Синий Ультрамарин" },
    preview: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=400&q=80",
    style: "bg-gradient-to-br from-blue-900 via-indigo-800 to-blue-950 border border-indigo-900",
    accent: "#D4A017", category: "luxury",
  },
];

type Step = "template" | "customize" | "preview" | "share";

export default function InvitationsPage() {
  const { locale } = useAppStore();
  const [step, setStep] = useState<Step>("template");
  const [selectedTemplate, setSelectedTemplate] = useState(TEMPLATES[0]);
  const [form, setForm] = useState({
    brideName: "", groomName: "",
    date: "", time: "18:00",
    venue: "", address: "",
    message: "",
  });
  const [copied, setCopied] = useState(false);

  const L = locale === "uz"
    ? {
        eyebrow: "Taklifnomalar",
        title: "Elektron taklifnomalar",
        subtitle: "To'yingiz uchun zamonaviy va chiroyli raqamli taklifnomalar yarating",
        step1: "Shablon tanlang", step2: "Sozlang", step3: "Ko'rib chiqish", step4: "Ulashish",
        chooseTemplate: "Shablonni tanlang",
        next: "Davom etish", back: "Orqaga",
        brideName: "Kelinning ismi", groomName: "Kuyovning ismi",
        date: "To'y sanasi", time: "To'y vaqti",
        venue: "To'yxona nomi", address: "Manzil",
        message: "Shaxsiy xabar (ixtiyoriy)",
        preview: "Ko'rib chiqish",
        shareTelegram: "Telegram orqali ulashish",
        copyLink: "Havolani nusxalash",
        copied: "Nusxalandi!",
        download: "PDF yuklash",
        createAnother: "Yangi yaratish",
        invitePreview: "Taklifnomani ko'rish",
        invitesYou: "nikohiga taklif qilamiz",
        atVenue: "Manzil:",
        atTime: "Soat:",
        dearGuest: "Aziz mehmonga!",
        defaultMsg: "Siz bilan bu baxtli kunni birgalikda o'tkazishimizdan mamnunmiz.",
        all: "Barchasi", classic: "Klassik", modern: "Zamonaviy",
        romantic: "Romantik", nature: "Tabiat", minimal: "Minimal", luxury: "Hashamatli",
      }
    : {
        eyebrow: "Пригласительные",
        title: "Электронные приглашения",
        subtitle: "Создавайте красивые цифровые приглашения для вашей свадьбы",
        step1: "Шаблон", step2: "Настройка", step3: "Превью", step4: "Поделиться",
        chooseTemplate: "Выберите шаблон",
        next: "Продолжить", back: "Назад",
        brideName: "Имя невесты", groomName: "Имя жениха",
        date: "Дата свадьбы", time: "Время свадьбы",
        venue: "Название площадки", address: "Адрес",
        message: "Личное сообщение (необязательно)",
        preview: "Предпросмотр",
        shareTelegram: "Поделиться в Telegram",
        copyLink: "Скопировать ссылку",
        copied: "Скопировано!",
        download: "Скачать PDF",
        createAnother: "Создать новое",
        invitePreview: "Просмотр приглашения",
        invitesYou: "приглашают вас на торжество",
        atVenue: "Место:",
        atTime: "Время:",
        dearGuest: "Дорогой гость!",
        defaultMsg: "Мы будем рады разделить с вами этот счастливый день.",
        all: "Все", classic: "Классик", modern: "Современный",
        romantic: "Романтик", nature: "Природа", minimal: "Минимал", luxury: "Люкс",
      };

  const STEPS: { id: Step; label: string }[] = [
    { id: "template", label: L.step1 },
    { id: "customize", label: L.step2 },
    { id: "preview", label: L.step3 },
    { id: "share", label: L.step4 },
  ];

  const stepIndex = STEPS.findIndex(s => s.id === step);
  const [filterCat, setFilterCat] = useState("all");
  const cats = ["all", "classic", "modern", "romantic", "nature", "minimal", "luxury"];
  const catLabelMap: Record<string, string> = {
    all: L.all, classic: L.classic, modern: L.modern,
    romantic: L.romantic, nature: L.nature, minimal: L.minimal, luxury: L.luxury,
  };

  const filteredTemplates = filterCat === "all"
    ? TEMPLATES
    : TEMPLATES.filter(t => t.category === filterCat);

  const copyLink = () => {
    navigator.clipboard.writeText(`https://tuylar.uz/i/abc123`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isDark = selectedTemplate.id === "t2" || selectedTemplate.id === "t6";

  return (
    <div className="min-h-screen bg-neutral-50/50 pt-24 pb-16">
      
      {/* ─── HEADER & STEP PROGRESS ─── */}
      <div className="bg-white border-b border-neutral-100">
        <div className="max-w-5xl mx-auto px-4 lg:px-8 py-6">
          <div className="flex items-center gap-3 mb-6">
            <span className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
              <Sparkles size={18} />
            </span>
            <div>
              <h1 className="font-serif font-bold text-xl md:text-2xl text-neutral-800 tracking-tight leading-none mb-1">{L.title}</h1>
              <p className="font-sans text-xs font-semibold text-neutral-400">{L.subtitle}</p>
            </div>
          </div>

          {/* Qadamlar paneli (Step progress bar) */}
          <div className="flex items-center gap-2.5 flex-wrap">
            {STEPS.map((s, i) => (
              <div key={s.id} className="flex items-center gap-2">
                <button
                  onClick={() => i <= stepIndex && setStep(s.id)}
                  className={cn(
                    "flex items-center gap-2 text-xs font-bold transition-colors duration-200",
                    step === s.id 
                      ? "text-amber-600" 
                      : i < stepIndex 
                        ? "text-neutral-500 hover:text-neutral-950" 
                        : "text-neutral-400 pointer-events-none"
                  )}
                >
                  <span className={cn(
                    "w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold transition-all",
                    step === s.id 
                      ? "bg-amber-500 text-white shadow-md shadow-amber-500/10" 
                      : i < stepIndex 
                        ? "bg-neutral-800 text-white" 
                        : "bg-neutral-100 text-neutral-400 border border-neutral-200"
                  )}>
                    {i < stepIndex ? <Check size={10} /> : i + 1}
                  </span>
                  <span>{s.label}</span>
                </button>
                {i < STEPS.length - 1 && <ChevronRight size={12} className="text-neutral-300" />}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 lg:px-8 py-8 relative z-10">
        
        {/* 1-QADAM: Shablon tanlash */}
        {step === "template" && (
          <div className="animate-fade-in">
            <h2 className="font-sans font-bold text-neutral-800 text-sm xl:text-base uppercase tracking-wider mb-5">{L.chooseTemplate}</h2>
            
            {/* Kategoriya tablari */}
            <div className="flex gap-1.5 flex-wrap mb-6">
              {cats.map(c => (
                <button
                  key={c}
                  onClick={() => setFilterCat(c)}
                  className={cn(
                    "px-3.5 py-1.5 rounded-full border text-xs font-bold transition-all duration-250",
                    filterCat === c 
                      ? "bg-amber-500 text-white border-amber-500 shadow-md shadow-amber-500/10" 
                      : "border-neutral-200 text-neutral-500 bg-white hover:border-amber-500/30 hover:text-amber-600"
                  )}
                >
                  {catLabelMap[c]}
                </button>
              ))}
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 lg:gap-6 mb-8">
              {filteredTemplates.map(t => (
                <button
                  key={t.id}
                  onClick={() => setSelectedTemplate(t)}
                  className={cn(
                    "relative rounded-2xl overflow-hidden border-2 transition-all duration-350 group",
                    selectedTemplate.id === t.id 
                      ? "border-amber-500 shadow-xl shadow-amber-500/5 -translate-y-0.5" 
                      : "border-transparent hover:border-amber-500/20"
                  )}
                >
                  <div className="aspect-[3/4] relative">
                    <Image src={t.preview} alt={t.name[locale]} fill className="object-cover" />
                    <div className="absolute inset-0 bg-neutral-950/20 transition-opacity group-hover:opacity-10" />
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/70 via-black/30 to-transparent">
                    <p className="font-sans text-xs font-bold text-white text-left">{t.name[locale]}</p>
                  </div>
                  {selectedTemplate.id === t.id && (
                    <div className="absolute top-3 right-3 w-6 h-6 bg-amber-500 rounded-full flex items-center justify-center shadow-md shadow-amber-500/20 animate-scale-up">
                      <Check size={12} className="text-white" />
                    </div>
                  )}
                </button>
              ))}
            </div>
            
            <button 
              onClick={() => setStep("customize")} 
              className="py-3.5 px-6 bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm rounded-xl transition-all duration-200 flex items-center gap-2 shadow-lg shadow-amber-500/10 active:scale-98"
            >
              <span>{L.next}</span> 
              <ChevronRight size={15} />
            </button>
          </div>
        )}

        {/* 2-QADAM: Sozlash va Ma'lumotlarni kiritish */}
        {step === "customize" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 animate-fade-in">
            <div>
              <h2 className="font-sans font-bold text-neutral-800 text-sm xl:text-base uppercase tracking-wider mb-5">{L.step2}</h2>
              
              <div className="bg-white border border-neutral-200/50 rounded-3xl p-6 space-y-5 shadow-xs">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-sans font-extrabold text-neutral-400 uppercase tracking-widest mb-2 px-0.5">{L.brideName}</label>
                    <input className="w-full px-4 py-3 bg-neutral-50 border border-neutral-200 focus:border-amber-500/60 focus:bg-white focus:ring-4 focus:ring-amber-500/5 outline-none rounded-xl font-sans text-sm text-neutral-800 transition-all placeholder:text-neutral-400" placeholder="Zulfiya" value={form.brideName} onChange={e => setForm(p => ({ ...p, brideName: e.target.value }))} />
                  </div>
                  <div>
                    <label className="block text-[10px] font-sans font-extrabold text-neutral-400 uppercase tracking-widest mb-2 px-0.5">{L.groomName}</label>
                    <input className="w-full px-4 py-3 bg-neutral-50 border border-neutral-200 focus:border-amber-500/60 focus:bg-white focus:ring-4 focus:ring-amber-500/5 outline-none rounded-xl font-sans text-sm text-neutral-800 transition-all placeholder:text-neutral-400" placeholder="Bobur" value={form.groomName} onChange={e => setForm(p => ({ ...p, groomName: e.target.value }))} />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-sans font-extrabold text-neutral-400 uppercase tracking-widest mb-2 px-0.5">{L.date}</label>
                    <input type="date" className="w-full px-4 py-3 bg-neutral-50 border border-neutral-200 focus:border-amber-500/60 focus:bg-white focus:ring-4 focus:ring-amber-500/5 outline-none rounded-xl font-sans text-sm text-neutral-800 transition-all" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} />
                  </div>
                  <div>
                    <label className="block text-[10px] font-sans font-extrabold text-neutral-400 uppercase tracking-widest mb-2 px-0.5">{L.time}</label>
                    <input type="time" className="w-full px-4 py-3 bg-neutral-50 border border-neutral-200 focus:border-amber-500/60 focus:bg-white focus:ring-4 focus:ring-amber-500/5 outline-none rounded-xl font-sans text-sm text-neutral-800 transition-all" value={form.time} onChange={e => setForm(p => ({ ...p, time: e.target.value }))} />
                  </div>
                </div>
                
                <div>
                  <label className="block text-[10px] font-sans font-extrabold text-neutral-400 uppercase tracking-widest mb-2 px-0.5">{L.venue}</label>
                  <input className="w-full px-4 py-3 bg-neutral-50 border border-neutral-200 focus:border-amber-500/60 focus:bg-white focus:ring-4 focus:ring-amber-500/5 outline-none rounded-xl font-sans text-sm text-neutral-800 transition-all placeholder:text-neutral-400" placeholder="Grand Mir Hotel" value={form.venue} onChange={e => setForm(p => ({ ...p, venue: e.target.value }))} />
                </div>
                
                <div>
                  <label className="block text-[10px] font-sans font-extrabold text-neutral-400 uppercase tracking-widest mb-2 px-0.5">{L.address}</label>
                  <input className="w-full px-4 py-3 bg-neutral-50 border border-neutral-200 focus:border-amber-500/60 focus:bg-white focus:ring-4 focus:ring-amber-500/5 outline-none rounded-xl font-sans text-sm text-neutral-800 transition-all placeholder:text-neutral-400" placeholder="Toshkent, Yunusobod..." value={form.address} onChange={e => setForm(p => ({ ...p, address: e.target.value }))} />
                </div>
                
                <div>
                  <label className="block text-[10px] font-sans font-extrabold text-neutral-400 uppercase tracking-widest mb-2 px-0.5">{L.message}</label>
                  <textarea className="w-full px-4 py-3 bg-neutral-50 border border-neutral-200 focus:border-amber-500/60 focus:bg-white focus:ring-4 focus:ring-amber-500/5 outline-none rounded-xl font-sans text-sm text-neutral-800 transition-all placeholder:text-neutral-400 resize-none h-20" value={form.message} onChange={e => setForm(p => ({ ...p, message: e.target.value }))} />
                </div>
              </div>
              
              <div className="flex gap-3 mt-5">
                <button onClick={() => setStep("template")} className="flex-1 py-3 bg-white border border-neutral-200 hover:bg-neutral-50 rounded-xl font-bold text-xs text-neutral-700 active:scale-98 transition-all">{L.back}</button>
                <button onClick={() => setStep("preview")} className="flex-1 py-3 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-xl shadow-md shadow-amber-500/10 active:scale-98 transition-all flex items-center justify-center gap-1.5">
                  <span>{L.next}</span> 
                  <ChevronRight size={13} />
                </button>
              </div>
            </div>

            {/* O'ng taraf: Jonli kichik ko'rinish (Live Preview) */}
            <div>
              <p className="font-sans font-bold text-neutral-800 text-sm xl:text-base uppercase tracking-wider mb-5">{L.preview}</p>
              <InvitationPreview form={form} template={selectedTemplate} isDark={isDark} L={L} />
            </div>
          </div>
        )}

        {/* 3-QADAM: To'liq o'lchamda ko'rib chiqish */}
        {step === "preview" && (
          <div className="max-w-md mx-auto animate-fade-in">
            <h2 className="font-serif font-bold text-lg md:text-xl text-neutral-800 text-center mb-6">{L.invitePreview}</h2>
            <InvitationPreview form={form} template={selectedTemplate} isDark={isDark} L={L} large />
            <div className="flex gap-3 mt-6">
              <button onClick={() => setStep("customize")} className="flex-1 py-3.5 bg-white border border-neutral-200 hover:bg-neutral-50 rounded-xl font-bold text-xs text-neutral-700 active:scale-98 transition-all">{L.back}</button>
              <button onClick={() => setStep("share")} className="flex-1 py-3.5 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-xl shadow-md shadow-amber-500/10 active:scale-98 transition-all flex items-center justify-center gap-1.5">
                <span>{L.next}</span> 
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}

        {/* 4-QADAM: Havolani ulashish va Yuklab olish */}
        {step === "share" && (
          <div className="max-w-md mx-auto text-center animate-fade-in">
            <div className="w-14 h-14 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center justify-center mx-auto mb-4 select-none">
              <Share2 size={20} className="text-emerald-600" />
            </div>
            <h2 className="font-serif font-bold text-xl md:text-2xl text-neutral-800 mb-1.5">{L.step4}</h2>
            <p className="font-sans text-xs font-semibold text-neutral-400 mb-8 max-w-xs mx-auto leading-normal">
              {locale === "uz" ? "Taklifnomangiz tayyor! Havolani nusxalab, yaqinlaringizga yuboring." : "Ваше приглашение полностью готово! Скопируйте ссылку и делитесь с близкими."}
            </p>
            
            <div className="bg-white border border-neutral-200/60 rounded-2xl p-4 mb-4 flex items-center gap-3 shadow-xs">
              <div className="flex-1 text-left bg-neutral-50 border border-neutral-100 rounded-xl px-3.5 py-3">
                <p className="text-xs font-mono font-bold text-neutral-600 truncate">https://tuylar.uz/i/abc123</p>
              </div>
              <button onClick={copyLink} className={cn("px-4 py-3.5 font-bold text-xs rounded-xl active:scale-95 transition-all duration-300 flex items-center justify-center gap-1.5 shrink-0 shadow-sm", copied ? "bg-emerald-500 text-white" : "bg-amber-500 hover:bg-amber-600 text-white")}>
                {copied ? <Check size={14} /> : <Copy size={14} />}
                <span>{copied ? L.copied : L.copyLink.split(" ")[0]}</span>
              </button>
            </div>
            
            <div className="space-y-2">
              <a
                href={`https://t.me/share/url?url=https://tuylar.uz/i/abc123`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3.5 border border-[#26A5E4]/20 hover:border-[#26A5E4]/50 bg-white hover:bg-[#26A5E4]/5 text-[#26A5E4] font-bold text-xs rounded-xl flex items-center justify-center gap-2 active:scale-98 transition-all"
              >
                <Send size={14} />
                <span>{L.shareTelegram}</span>
              </a>
              <button className="w-full py-3.5 border border-neutral-200 bg-white hover:bg-neutral-50 text-neutral-600 font-bold text-xs rounded-xl flex items-center justify-center gap-2 active:scale-98 transition-all">
                <QrCode size={14} />
                <span>QR-kod {locale === "uz" ? "yuklash" : "скачать"}</span>
              </button>
              <button className="w-full py-3.5 border border-neutral-200 bg-white hover:bg-neutral-50 text-neutral-600 font-bold text-xs rounded-xl flex items-center justify-center gap-2 active:scale-98 transition-all">
                <Download size={14} />
                <span>{L.download}</span>
              </button>
            </div>
            
            <button onClick={() => { setStep("template"); setForm({ brideName: "", groomName: "", date: "", time: "18:00", venue: "", address: "", message: "" }); }} className="mt-8 px-6 py-3 border border-neutral-200 hover:border-amber-500 hover:text-amber-600 font-bold text-xs rounded-xl active:scale-98 transition-all">
              {L.createAnother}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── TAKLIFNOMA PREVIEW KOMPONENTI ───
function InvitationPreview({
  form, template, isDark, L, large = false,
}: {
  form: Record<string, string>;
  template: typeof TEMPLATES[0];
  isDark: boolean;
  L: Record<string, string>;
  large?: boolean;
}) {
  const textColor = isDark ? "text-white" : "text-neutral-800";
  const subtextColor = isDark ? "text-white/60" : "text-neutral-500";
  const dividerColor = isDark ? "border-white/20" : "border-neutral-200";

  return (
    <div className={cn(
      "rounded-3xl p-8 relative overflow-hidden border transition-all duration-300",
      template.style,
      large ? "shadow-2xl shadow-neutral-100" : "shadow-xs"
    )}>
      {/* Hashamatli dekorativ burchak aylanasi */}
      <div className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-10 pointer-events-none" style={{ background: template.accent, transform: "translate(30%, -30%)" }} />

      <div className="relative text-center">
        <p className={cn("font-sans text-[10px] font-extrabold uppercase tracking-widest mb-5 opacity-60", textColor)}>
          {L.dearGuest}
        </p>

        {/* Kelin va Kuyov ismlari */}
        <div className="mb-6">
          <h2 className="font-serif text-3xl font-bold mb-1" style={{ color: isDark ? undefined : template.accent }}>
            {form.brideName || "Zulfiya"}
          </h2>
          <div className="flex items-center justify-center gap-4 my-3">
            <div className={cn("flex-1 h-px border-t", dividerColor)} />
            <Heart size={14} className="fill-amber-500 text-amber-500 shrink-0" style={{ color: template.accent, fill: template.accent }} />
            <div className={cn("flex-1 h-px border-t", dividerColor)} />
          </div>
          <h2 className="font-serif text-3xl font-bold" style={{ color: isDark ? undefined : template.accent }}>
            {form.groomName || "Bobur"}
          </h2>
        </div>

        {/* Taklif matni */}
        <p className={cn("font-sans text-sm mb-6 leading-relaxed px-1", subtextColor)}>
          {form.message || L.defaultMsg}
        </p>

        {/* Tafsilotlar bo'limi (Sana, vaqt va joy) */}
        <div className={cn("rounded-2xl p-4.5 space-y-3 mb-4 border border-neutral-200/10", isDark ? "bg-white/10" : "bg-white/50")}>
          {form.date && (
            <div className="flex items-center justify-between text-xs font-sans font-bold">
              <span className={subtextColor}>{L.date}</span>
              <span className={textColor}>{form.date}</span>
            </div>
          )}
          {form.time && (
            <div className="flex items-center justify-between text-xs font-sans font-bold">
              <span className={subtextColor}>{L.atTime}</span>
              <span className={textColor}>{form.time}</span>
            </div>
          )}
          {form.venue && (
            <div className="flex items-center justify-between text-xs font-sans font-bold">
              <span className={subtextColor}>{L.atVenue}</span>
              <span className="truncate max-w-[140px] text-right" style={{ color: isDark ? undefined : template.accent }}>{form.venue}</span>
            </div>
          )}
        </div>

        <p className={cn("text-[9px] font-sans font-extrabold uppercase tracking-widest opacity-40 mt-5", textColor)}>Tuylar.uz</p>
      </div>
    </div>
  );
}