"use client";

import { useState, useEffect, useRef } from "react";
import { 
  User, Phone, MapPin, Calendar, LogOut, 
  Check, Loader2, Sparkles, ShieldCheck, Camera
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuthStore, useUIStore, useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export default function ProfilePage() {
  const { locale } = useAppStore();
  const { user, isAuthenticated, logout, setUser } = useAuthStore();
  const { setAuthModalOpen } = useUIStore();
  
  const [mounted, setMounted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [avatar, setAvatar] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
    if (user) {
      setName(user.name || "");
      setPhone(user.phone || "");
      setAvatar(user.avatar || null);
    }
  }, [user]);

  const L = locale === "uz"
    ? {
        title: "Shaxsiy kabinet",
        subtitle: "Ma'lumotlaringizni boshqaring",
        notAuthTitle: "Profilga kirish",
        notAuthDesc: "Shaxsiy profilingizni ko'rish, sevimlilar va to'y rejalaringizni boshqarish uchun tizimga kiring.",
        loginBtn: "Tizimga kirish",
        name: "To'liq ismingiz",
        phone: "Telefon raqami",
        save: "O'zgarishlarni saqlash",
        logout: "Akkaunddan chiqish",
        success: "Ma'lumotlar muvaffaqiyatli saqlandi!",
        memberSince: "A'zolik sanasi",
        role: "Foydalanuvchi turi",
        couple: "Kelin-kuyov",
        uploadLabel: "Rasm yuklash"
      }
    : {
        title: "Личный кабинет",
        subtitle: "Управляйте вашими данными",
        notAuthTitle: "Вход в профиль",
        notAuthDesc: "Войдите в систему, чтобы просматривать свой профиль, управлять избранным и планировать свадьбу.",
        loginBtn: "Войти в систему",
        name: "Ваше полное имя",
        phone: "Номер телефона",
        save: "Сохранить изменения",
        logout: "Выйти из аккаунта",
        success: "Данные успешно сохранены!",
        memberSince: "Дата регистрации",
        role: "Тип аккаунта",
        couple: "Молодожены",
        uploadLabel: "Загрузить фото"
      };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setSuccess(false);
    
    try {
      await new Promise(r => setTimeout(r, 800)); // mock API call
      if (user) {
        setUser({ ...user, name, phone, avatar: avatar || undefined });
      }
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } finally {
      setIsLoading(false);
    }
  };

  // Profil rasmini tanlash va yuklash (Simulyatsiya)
  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsUploading(true);
      const reader = new FileReader();
      reader.onloadend = () => {
        setTimeout(() => {
          setAvatar(reader.result as string);
          setIsUploading(false);
        }, 1000); // 1 soniyalik silliq yuklanish mantiqi
      };
      reader.readAsDataURL(file);
    }
  };

  if (!mounted) return null;

  // ─── TIZIMGA KIRMAGAN HOLAT (UNAUTHORIZED) ───
  if (!isAuthenticated) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4 bg-[#FAF9F6]">
        <div className="max-w-md w-full text-center bg-white border border-green-100/40 rounded-[2rem] p-8 shadow-2xl shadow-green-950/[0.015] animate-fade-up">
          <div className="w-16 h-16 rounded-2xl bg-green-500/10 text-green-600 flex items-center justify-center mx-auto mb-5 border border-green-500/20 select-none">
            <ShieldCheck size={28} />
          </div>
          <h1 className="font-sans font-black text-2xl text-neutral-900 tracking-tighter leading-none mb-3 uppercase select-none">{L.notAuthTitle}</h1>
          <p className="font-sans text-xs sm:text-sm text-neutral-500 leading-normal mb-8 px-2">{L.notAuthDesc}</p>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setAuthModalOpen(true)}
            className="w-full py-3.5 bg-green-600 hover:bg-green-700 text-white font-bold text-xs sm:text-sm rounded-xl transition-all duration-300 flex items-center justify-center gap-2 shadow-lg shadow-green-500/10"
          >
            <User size={14} />
            <span>{L.loginBtn}</span>
          </motion.button>
        </div>
      </div>
    );
  }

  // ─── TIZIMGA KIRGAN HOLAT (AUTHORIZED - KENGAYTIRILGAN 7X LAYOUT) ───
  return (
    <div className="max-w-7xl mx-auto px-5 lg:px-8 py-16 relative z-10 font-sans min-h-[85vh]">
      
      {/* Sarlavha qismi (Geist Black Display) */}
      <div className="mb-10">
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-green-50 border border-green-100 text-xs font-bold text-green-700 tracking-wider uppercase mb-4 select-none">
          <Sparkles className="text-green-600 animate-pulse" size={11} />
          KABINET
        </span>
        <h1 className="font-sans font-black text-3xl md:text-5xl text-neutral-900 tracking-tighter leading-[0.95] mb-4">
          {L.title}
        </h1>
        <p className="font-sans text-sm md:text-base text-neutral-500 leading-relaxed">{L.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* CHAP TOMON: Profil kartasi (INTERAKTIV AVATAR UPLOAD BILAN) (lg:col-span-4) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-green-100/40 rounded-[2rem] p-6 shadow-xl shadow-green-950/[0.01] text-center relative overflow-hidden group">
            
            {/* Ambient yashil fon yorug'ligi */}
            <div className="absolute top-0 right-0 w-24 h-24 bg-green-500/[0.02] rounded-full translate-x-8 -translate-y-8" />
            
            {/* Interaktiv rasm yuklash idishi */}
            <div 
              onClick={handleAvatarClick}
              className="relative w-20 h-20 rounded-full border-4 border-white bg-[#FAF9F6] shadow-md flex items-center justify-center mx-auto mb-5 text-green-600 shrink-0 cursor-pointer overflow-hidden group/avatar"
            >
              {isUploading ? (
                <Loader2 size={24} className="animate-spin text-green-600" />
              ) : avatar ? (
                <img src={avatar} alt="Profile" className="w-full h-full object-cover rounded-full" />
              ) : (
                <User size={32} className="text-neutral-400 group-hover/avatar:text-green-600 transition-colors" />
              )}
              {/* Rasm yuklash ustki qavati (Hover Overlay) */}
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/avatar:opacity-100 transition-opacity duration-300 flex items-center justify-center text-[9px] text-white font-bold select-none text-center p-1">
                {L.uploadLabel}
              </div>
            </div>

            {/* Yashirin fayl tanlagich */}
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileChange} 
              accept="image/*" 
              className="hidden" 
            />
            
            <h3 className="font-sans font-black text-neutral-850 text-base leading-none mb-1.5">{user?.name}</h3>
            <p className="text-xs text-neutral-450 font-bold">{user?.phone}</p>
            
            <div className="mt-6 pt-5 border-t border-neutral-100/80 text-left space-y-3.5 select-none">
              <div className="flex justify-between items-center text-xs font-bold">
                <span className="text-neutral-400">{L.role}:</span>
                <span className="text-green-700 bg-green-500/10 border border-green-500/10 px-2.5 py-0.5 rounded-full">{L.couple}</span>
              </div>
              <div className="flex justify-between items-center text-xs font-bold">
                <span className="text-neutral-400">{L.memberSince}:</span>
                <span className="text-neutral-700">{user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : "2026"}</span>
              </div>
            </div>
          </div>

          <motion.button
            onClick={() => logout()}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            className="w-full py-3.5 bg-rose-500/[0.04] hover:bg-rose-500/[0.08] text-rose-500 border border-rose-100 hover:border-rose-200 rounded-2xl font-bold text-xs transition-colors duration-300 flex items-center justify-center gap-2"
          >
            <LogOut size={14} />
            <span>{L.logout}</span>
          </motion.button>
        </div>

        {/* O'NG TOMON: Tahrirlash formasi (lg:col-span-8) */}
        <div className="lg:col-span-8">
          <form onSubmit={handleSave} className="bg-white border border-green-100/40 rounded-[2rem] p-6 sm:p-8 space-y-6 shadow-xl shadow-green-950/[0.015] hover:border-green-300 transition-colors duration-500">
            <div>
              <label className="block text-[10px] font-sans font-black text-neutral-455 uppercase tracking-widest mb-2.5 px-0.5 select-none">
                {L.name}
              </label>
              <input
                type="text"
                required
                className="w-full px-4 py-3 bg-[#FAFBF9] border border-green-100/40 focus:border-green-500 focus:bg-white focus:ring-4 focus:ring-green-500/5 outline-none rounded-xl font-sans text-sm text-neutral-800 transition-all placeholder:text-neutral-400"
                value={name}
                onChange={e => setName(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-[10px] font-sans font-black text-neutral-455 uppercase tracking-widest mb-2.5 px-0.5 select-none">
                {L.phone}
              </label>
              <input
                type="tel"
                required
                disabled
                className="w-full px-4 py-3 bg-neutral-100/50 border border-neutral-200 rounded-xl font-sans text-sm text-neutral-450 cursor-not-allowed select-none"
                value={phone}
              />
            </div>

            <AnimatePresence>
              {success && (
                <motion.p 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="text-xs text-green-600 font-sans font-bold pl-0.5"
                >
                  ✓ {L.success}
                </motion.p>
              )}
            </AnimatePresence>

            <motion.button
              type="submit"
              disabled={isLoading}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              className="w-full py-4 bg-green-600 hover:bg-green-700 text-white font-bold text-xs sm:text-sm rounded-xl transition-colors duration-300 flex items-center justify-center gap-1.5 shadow-lg shadow-green-500/10"
            >
              {isLoading ? <Loader2 size={15} className="animate-spin" /> : <Check size={14} />}
              <span>{L.save}</span>
            </motion.button>
          </form>
        </div>

      </div>
    </div>
  );
}