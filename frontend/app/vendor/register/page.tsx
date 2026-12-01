"use client";

import { useState } from "react";
import { Sparkles, Check, Loader2, ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { motion } from "framer-motion";
import { useAppStore } from "@/lib/store";
import { cn, CITIES } from "@/lib/utils";

export default function VendorRegisterPage() {
  const { locale } = useAppStore();
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  
  const [form, setForm] = useState({
    brandName: "",
    category: "photographer",
    phone: "",
    city: "toshkent",
    price: "",
  });

  const L = locale === "uz"
    ? {
        title: "Platformaga qo'shiling",
        subtitle: "Xizmatlaringizni to'y mutaxassislari portalida taqdim eting va bevosita buyurtmalar oling",
        step1: "Brend ma'lumotlari",
        step2: "Aloqa va narx",
        successTitle: "Muvaffaqiyatli topshirildi!",
        successDesc: "Sizning arizangiz tekshirish uchun qabul qilindi. Operatorlarimiz tez orada siz bilan bog'lanishadi.",
        brandName: "Ismingiz yoki brend nomi",
        category: "Mutaxassislik yo'nalishingiz",
        phone: "Aloqa telefon raqamingiz",
        city: "Siz faoliyat yuritadigan hudud",
        price: "Boshlang'ich xizmat narxingiz (UZS)",
        back: "Orqaga",
        next: "Davom etish",
        submit: "Ariza topshirish",
      }
    : {
        title: "Присоединяйтесь к платформе",
        subtitle: "Разместите свои услуги в каталоге свадебных специалистов и получайте прямые заказы",
        step1: "Данные бренда",
        step2: "Контакты и цены",
        successTitle: "Заявка принята!",
        successDesc: "Ваша заявка успешно отправлена на модерацию. Наши операторы свяжутся с вами в ближайшее время.",
        brandName: "Ваше имя или название бренда",
        category: "Ваша специализация",
        phone: "Контактный номер телефона",
        city: "Регион деятельности",
        price: "Начальная цена за услуги (UZS)",
        back: "Назад",
        next: "Продолжить",
        submit: "Подать заявку",
      };

  const categories = [
    { value: "photographer", label: locale === "uz" ? "Fotograf" : "Фотограф" },
    { value: "videographer", label: locale === "uz" ? "Videograf" : "Видеограф" },
    { value: "toastmaster", label: locale === "uz" ? "Boshlovchi" : "Ведущий" },
    { value: "dj", label: locale === "uz" ? "DJ va Texnika" : "DJ" },
    { value: "decor", label: locale === "uz" ? "Dekor" : "Декор" },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await new Promise(r => setTimeout(r, 1200)); // mock submit api call
      setSuccess(true);
    } finally {
      setIsLoading(false);
    }
  };

  // ─── ARIZA MUVAFFAQIYATLI TOPSHIRILGAN HOLAT ───
  if (success) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center p-4 bg-[#FAF9F6] font-sans">
        <div className="max-w-md w-full text-center bg-white border border-green-100/40 rounded-[2rem] p-8 shadow-2xl shadow-green-950/[0.015] animate-fade-up">
          <div className="w-16 h-16 rounded-2xl bg-green-500/10 text-green-600 flex items-center justify-center mx-auto mb-5 border border-green-500/20 select-none">
            <ShieldCheck size={28} />
          </div>
          <h1 className="font-sans font-black text-2xl text-neutral-900 tracking-tighter leading-none mb-3 select-none">
            {L.successTitle}
          </h1>
          <p className="font-sans text-xs sm:text-sm text-neutral-500 leading-normal mb-8">{L.successDesc}</p>
          
          <motion.a
            href="/"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            className="w-full py-3.5 bg-green-600 hover:bg-green-700 text-white font-bold text-xs rounded-xl transition-colors duration-300 shadow-lg shadow-green-500/10 flex items-center justify-center gap-2 select-none"
          >
            <span>Bosh sahifaga qaytish</span>
          </motion.a>
        </div>
      </div>
    );
  }

  // ─── RO'YXATDAN O'TISH BOSQIChLARI (Och yashil bento dizayn) ───
  return (
    <div className="min-h-screen bg-[#FAF9F6] py-16 lg:py-24 font-sans flex flex-col justify-center">
      <div className="max-w-lg w-full mx-auto px-5">
        
        {/* Sarlavha qismi */}
        <div className="text-center mb-8 select-none">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-green-50 border border-green-100 text-xs font-bold text-green-700 tracking-wider uppercase mb-4 select-none">
            <Sparkles size={11} className="text-green-600 animate-pulse" />
            HAMKORLIK
          </span>
          <h1 className="font-sans font-black text-3xl md:text-4xl text-neutral-900 tracking-tighter leading-[0.95] mb-4">
            {L.title}
          </h1>
          <p className="font-sans text-xs sm:text-sm text-neutral-550 max-w-sm mx-auto leading-normal">{L.subtitle}</p>
        </div>

        {/* Qadam belgisi (Step Progress) */}
        <div className="flex justify-center gap-1.5 mb-8 select-none">
          {[1, 2].map((s) => (
            <div
              key={s}
              className={cn(
                "rounded-full transition-all duration-500",
                step === s ? "w-8 h-1.5 bg-green-600" : "w-1.5 h-1.5 bg-neutral-200"
              )}
            />
          ))}
        </div>

        {/* Form oynasi */}
        <form onSubmit={handleSubmit} className="bg-white border border-green-100/40 rounded-[2rem] p-6 sm:p-8 space-y-5 shadow-xl shadow-green-950/[0.015] hover:border-green-300 transition-colors duration-500">
          
          {/* STEP 1: Brend ma'lumotlari */}
          {step === 1 && (
            <div className="space-y-5 animate-fade-in">
              <div>
                <label className="block text-[10px] font-sans font-black text-neutral-450 uppercase tracking-widest mb-2 px-0.5 select-none">{L.brandName}</label>
                <input
                  required
                  type="text"
                  className="w-full px-4 py-3 bg-[#FAFBF9] border border-green-100/40 focus:border-green-500 focus:bg-white focus:ring-4 focus:ring-green-500/5 outline-none rounded-xl font-sans text-sm text-neutral-800 transition-all placeholder:text-neutral-400"
                  placeholder="Nodir Ali Photography"
                  value={form.brandName}
                  onChange={e => setForm(p => ({ ...p, brandName: e.target.value }))}
                />
              </div>

              <div>
                <label className="block text-[10px] font-sans font-black text-neutral-455 uppercase tracking-widest mb-2 px-0.5 select-none">{L.category}</label>
                <select
                  className="w-full px-4 py-3.5 bg-[#FAFBF9] border border-green-100/40 focus:border-green-500 focus:bg-white focus:ring-4 focus:ring-green-500/5 outline-none rounded-xl font-sans text-sm text-neutral-800 transition-all"
                  value={form.category}
                  onChange={e => setForm(p => ({ ...p, category: e.target.value }))}
                >
                  {categories.map(c => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>

              <motion.button
                type="button"
                disabled={!form.brandName}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setStep(2)}
                className="w-full py-3.5 bg-green-600 hover:bg-green-700 disabled:bg-neutral-100 disabled:text-neutral-400 text-white font-bold text-xs sm:text-sm rounded-xl transition-all duration-300 flex items-center justify-center gap-2 shadow-lg shadow-green-500/10"
              >
                <span>{L.next}</span>
                <ArrowRight size={14} />
              </motion.button>
            </div>
          )}

          {/* STEP 2: Aloqa va Narx ko'rsatkichlari */}
          {step === 2 && (
            <div className="space-y-5 animate-fade-in">
              <div>
                <label className="block text-[10px] font-sans font-black text-neutral-455 uppercase tracking-widest mb-2 px-0.5 select-none">{L.phone}</label>
                <input
                  required
                  type="tel"
                  className="w-full px-4 py-3 bg-[#FAFBF9] border border-green-100/40 focus:border-green-500 focus:bg-white focus:ring-4 focus:ring-green-500/5 outline-none rounded-xl font-sans text-sm text-neutral-800 transition-all placeholder:text-neutral-400"
                  placeholder="+998 90 123 45 67"
                  value={form.phone}
                  onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-sans font-black text-neutral-455 uppercase tracking-widest mb-2 px-0.5 select-none">{L.city}</label>
                  <select
                    className="w-full px-4 py-3.5 bg-[#FAFBF9] border border-green-100/40 focus:border-green-500 focus:bg-white focus:ring-4 focus:ring-green-500/5 outline-none rounded-xl font-sans text-sm text-neutral-800 transition-all capitalize"
                    value={form.city}
                    onChange={e => setForm(p => ({ ...p, city: e.target.value }))}
                  >
                    {CITIES.map(c => (
                      <option key={c} value={c} className="capitalize">{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-sans font-black text-neutral-455 uppercase tracking-widest mb-2 px-0.5 select-none">{L.price}</label>
                  <input
                    required
                    type="number"
                    className="w-full px-4 py-3 bg-[#FAFBF9] border border-green-100/40 focus:border-green-500 focus:bg-white focus:ring-4 focus:ring-green-500/5 outline-none rounded-xl font-sans text-sm text-neutral-800 transition-all placeholder:text-neutral-400"
                    placeholder="1500000"
                    value={form.price}
                    onChange={e => setForm(p => ({ ...p, price: e.target.value }))}
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setStep(1)}
                  className="flex-1 py-3 bg-white border border-neutral-200 hover:bg-neutral-50 rounded-xl font-bold text-xs text-neutral-700 active:scale-98 transition-all flex items-center justify-center gap-1.5"
                >
                  <ArrowLeft size={13} className="text-neutral-500" />
                  <span>{L.back}</span>
                </motion.button>
                
                <motion.button
                  type="submit"
                  disabled={isLoading || !form.phone || !form.price}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  className="flex-1 py-3 bg-green-600 hover:bg-green-700 disabled:bg-neutral-100 disabled:text-neutral-400 text-white font-bold text-xs rounded-xl shadow-md shadow-green-500/10 transition-all flex items-center justify-center gap-1.5"
                >
                  {isLoading ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                  <span>{L.submit}</span>
                </motion.button>
              </div>
            </div>
          )}

        </form>
      </div>
    </div>
  );
}