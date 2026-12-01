"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { X, Phone, ArrowRight, Check, Loader2, ChevronLeft, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useUIStore, useAuthStore, useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";

type AuthStep = "phone" | "otp" | "name";

// Tizimda allaqachon ro'yxatdan o'tgan telefon raqamlar bazasi (Simulyatsiya)
const MOCK_EXISTING_USERS = [
  "+998 90 123 45 67",
  "+998 90 765 43 21",
  "+998 99 123 45 67"
];

export function AuthModal() {
  const { isAuthModalOpen, setAuthModalOpen } = useUIStore();
  const { setUser, setToken } = useAuthStore();
  const { locale } = useAppStore();

  const [step, setStep] = useState<AuthStep>("phone");
  const [phone, setPhone] = useState("+998");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [name, setName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [countdown, setCountdown] = useState(0);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const L = locale === "uz"
    ? {
        title: "Xush kelibsiz",
        subtitle: "Profilingizga kirish yoki yangi profil yaratish uchun telefon raqamingizni kiriting",
        phone: "Telefon raqami",
        sendOtp: "SMS kod yuborish",
        otpTitle: "SMS-kodni kiriting",
        otpSubtitle: (p: string) => `${p} raqamiga yuborilgan tasdiqlash kodini kiriting`,
        resend: "Kodni qayta yuborish",
        resendIn: (s: number) => `${s} soniyadan so'ng`,
        verify: "Kodni tasdiqlash",
        nameTitle: "Ismingizni kiriting",
        nameSubtitle: "Siz bilan bog'lanishimiz va tizimda ko'rsatishimiz uchun ismingizni kiriting",
        namePlaceholder: "Ism va familiyangiz",
        finish: "Boshlash",
        agree: "Kirish orqali siz foydalanish shartlariga va maxfiylik siyosatiga rozilik bildirasiz",
        invalidPhone: "Telefon raqamini to'g'ri kiriting",
        invalidOtp: "Kodni to'liq kiriting",
      }
    : {
        title: "Добро пожаловать",
        subtitle: "Введите ваш номер телефона для входа или регистрации нового профиля",
        phone: "Номер телефона",
        sendOtp: "Получить SMS-код",
        otpTitle: "Введите SMS-код",
        otpSubtitle: (p: string) => `Введите код подтверждения, отправленный на номер ${p}`,
        resend: "Отправить код повторно",
        resendIn: (s: number) => `Через ${s} сек.`,
        verify: "Подтвердить код",
        nameTitle: "Введите ваше имя",
        nameSubtitle: "Введите ваше имя для отображения в профиле и общения на платформе",
        namePlaceholder: "Ваше имя и фамилия",
        finish: "Начать работу",
        agree: "Входя в систему, вы соглашаетесь с условиями использования и политикой конфиденциальности",
        invalidPhone: "Введите корректный номер телефона",
        invalidOtp: "Заполните код полностью",
      };

  useEffect(() => {
    if (countdown > 0) {
      timerRef.current = setInterval(() => setCountdown(p => p - 1), 1000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [countdown]);

  const close = () => {
    setAuthModalOpen(false);
    setTimeout(() => { setStep("phone"); setOtp(["", "", "", "", "", ""]); setError(""); }, 300);
  };

  const formatPhone = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 12);
    if (!digits.startsWith("998")) return "+998";
    const num = digits.slice(3);
    let formatted = "+998";
    if (num.length > 0) formatted += " " + num.slice(0, 2);
    if (num.length > 2) formatted += " " + num.slice(2, 5);
    if (num.length > 5) formatted += " " + num.slice(5, 7);
    if (num.length > 7) formatted += " " + num.slice(7, 9);
    return formatted;
  };

  const sendOtp = async () => {
    const digits = phone.replace(/\D/g, "");
    if (digits.length !== 12) { setError(L.invalidPhone); return; }
    setError("");
    setIsLoading(true);
    try {
      await new Promise(r => setTimeout(r, 800)); // mock API call
      setStep("otp");
      setCountdown(60);
      setTimeout(() => otpRefs.current[0]?.focus(), 100);
    } catch {
      setError(locale === "uz" ? "Tizim xatoligi yuz berdi" : "Системная ошибка");
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);
    if (value && index < 5) otpRefs.current[index + 1]?.focus();
    if (newOtp.every(d => d) && newOtp.join("").length === 6) verifyOtp(newOtp.join(""));
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const verifyOtp = async (code: string) => {
    if (code.length !== 6) { setError(L.invalidOtp); return; }
    setError("");
    setIsLoading(true);
    try {
      await new Promise(r => setTimeout(r, 850)); // mock API verify
      
      const isRegisteredUser = MOCK_EXISTING_USERS.includes(phone);

      if (isRegisteredUser) {
        setToken("mock-token-123");
        setUser({
          id: "u1",
          name: "Sardor Raximov", 
          phone,
          role: "couple",
          favorites: [],
          createdAt: "2024-01-10T12:00:00.000Z",
        });
        close();
      } else {
        setStep("name");
      }
    } catch {
      setError(locale === "uz" ? "Tasdiqlash kodi noto'g'ri" : "Неверный код подтверждения");
    } finally {
      setIsLoading(false);
    }
  };

  const finishAuth = async () => {
    if (!name.trim()) {
      setError(locale === "uz" ? "Ismingizni kiriting" : "Введите имя");
      return;
    }
    setIsLoading(true);
    try {
      await new Promise(r => setTimeout(r, 600));
      setToken("mock-token-123");
      setUser({
        id: `u_new_${Date.now()}`, 
        name: name.trim(), 
        phone,
        role: "couple", 
        favorites: [], 
        createdAt: new Date().toISOString(),
      });
      close();
    } finally {
      setIsLoading(false);
    }
  };

  if (!isAuthModalOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-stretch sm:items-center justify-center sm:p-4">
      {/* Backdrop (Orqa fon xiralashishi) */}
      <div className="absolute inset-0 bg-neutral-950/30 backdrop-blur-xs transition-opacity duration-300" onClick={close} />

      {/* Modal Container (Kengaytirilgan 50/50 responsive dizayn) */}
      <div className="relative bg-white w-full h-full sm:h-auto sm:max-w-3xl rounded-none sm:rounded-[2rem] shadow-2xl border border-neutral-100/50 overflow-hidden flex flex-col sm:flex-row z-10 animate-fade-up">
        
        {/* CHAP TOMON: Form paneli (Telefon, OTP va Ism kiritish) */}
        <div className="w-full sm:w-[50%] p-6 sm:p-10 flex flex-col justify-between">
          
          {/* Ustki qism (Logo & Orqaga/Yopish tugmalari) */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {step !== "phone" && (
                <button
                  onClick={() => { setStep(step === "otp" ? "phone" : "otp"); setError(""); }}
                  className="p-2 rounded-xl hover:bg-green-50 border border-green-100/30 transition-all duration-300"
                  aria-label="Back"
                >
                  <ChevronLeft size={15} className="text-green-600" />
                </button>
              )}
              {/* Oq gradient butunlay yo'qotildi */}
              <div className="w-8.5 h-8.5 rounded-xl bg-green-600 flex items-center justify-center shadow-md shadow-green-500/10">
                <span className="text-white font-serif font-black text-sm">T</span>
              </div>
            </div>
            <button 
              onClick={close} 
              className="p-2 rounded-xl hover:bg-green-50 border border-green-100/30 transition-all duration-300"
              aria-label="Close"
            >
              <X size={14} className="text-neutral-400" />
            </button>
          </div>

          {/* Markaziy qism (Formalar) */}
          <div className="my-auto py-8">
            {/* Qadamli chiziqlar (Step Progress) */}
            <div className="flex justify-start gap-1.5 mb-8">
              {(["phone", "otp", "name"] as AuthStep[]).map((s, i) => (
                <div
                  key={s}
                  className={cn(
                    "h-1 rounded-full transition-all duration-500 ease-out",
                    step === s 
                      ? "w-8 bg-green-600" 
                      : i < ["phone", "otp", "name"].indexOf(step) 
                        ? "w-1.5 bg-green-600/30" 
                        : "w-1.5 bg-neutral-200"
                  )}
                />
              ))}
            </div>

            {/* 1-BOSQICH: TELEFON RAQAM KIRITISH */}
            {step === "phone" && (
              <div className="animate-fade-in">
                <h2 className="font-sans font-black text-2xl md:text-3xl text-neutral-900 tracking-tighter leading-[0.95] mb-3 uppercase select-none">{L.title}</h2>
                <p className="font-sans text-xs text-neutral-500 mb-6 leading-relaxed">{L.subtitle}</p>
                
                <div className="mb-5">
                  <label className="block text-[10px] font-sans font-black text-neutral-450 uppercase tracking-widest mb-2 px-0.5 select-none">
                    {L.phone}
                  </label>
                  <div className="relative">
                    <Phone size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={e => { setPhone(formatPhone(e.target.value)); setError(""); }}
                      onKeyDown={e => e.key === "Enter" && sendOtp()}
                      className="w-full pl-10 pr-4 py-3 bg-[#FAFBF9] border border-green-100/40 focus:border-green-500 focus:bg-white focus:ring-4 focus:ring-green-500/5 outline-none rounded-xl font-sans text-sm tracking-wide text-neutral-800 transition-all placeholder:text-neutral-400"
                      placeholder="+998 99 123 45 67"
                      autoFocus
                    />
                  </div>
                  {error && <p className="text-xs text-rose-500 mt-2 font-sans font-semibold pl-0.5">{error}</p>}
                </div>

                <button 
                  onClick={sendOtp} 
                  disabled={isLoading} 
                  className="w-full py-3.5 bg-green-600 hover:bg-green-700 disabled:bg-green-300 text-white font-bold text-xs rounded-xl transition-all duration-300 flex items-center justify-center gap-1.5 shadow-lg shadow-green-500/10 active:scale-[0.97]"
                >
                  {isLoading ? <Loader2 size={14} className="animate-spin" /> : <ArrowRight size={14} />}
                  <span>{L.sendOtp}</span>
                </button>
                
                <p className="text-[10px] text-neutral-400 font-sans font-semibold text-center mt-6 leading-relaxed px-1 select-none">{L.agree}</p>
              </div>
            )}

            {/* 2-BOSQICH: SMS-KOD (OTP) TASDIQLASH */}
            {step === "otp" && (
              <div className="animate-fade-in">
                <h2 className="font-sans font-black text-2xl md:text-3xl text-neutral-900 tracking-tighter leading-[0.95] mb-3 uppercase select-none">{L.otpTitle}</h2>
                <p className="font-sans text-xs text-neutral-500 mb-6 leading-relaxed">{L.otpSubtitle(phone)}</p>

                <div className="flex justify-start gap-2 my-6">
                  {otp.map((digit, i) => (
                    <input
                      key={i}
                      ref={el => { otpRefs.current[i] = el; }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={e => handleOtpChange(i, e.target.value)}
                      onKeyDown={e => handleOtpKeyDown(i, e)}
                      className={cn(
                        "w-10 h-12 text-center font-sans font-extrabold text-lg border rounded-xl transition-all duration-300 outline-none shadow-sm",
                        digit 
                          ? "border-green-500 bg-green-500/5 text-green-700 focus:ring-4 focus:ring-green-500/10" 
                          : "border-neutral-250 focus:border-green-500/60 focus:ring-4 focus:ring-green-500/5"
                      )}
                    />
                  ))}
                </div>

                {error && <p className="text-xs text-rose-500 mb-4 font-sans font-semibold pl-1">{error}</p>}

                <button
                  onClick={() => verifyOtp(otp.join(""))}
                  disabled={isLoading || otp.some(d => !d)}
                  className="w-full py-3.5 bg-green-600 hover:bg-green-700 disabled:bg-neutral-100 disabled:text-neutral-400 text-white font-bold text-xs rounded-xl transition-all duration-300 flex items-center justify-center gap-1.5 shadow-lg shadow-green-500/10 active:scale-[0.97]"
                >
                  {isLoading ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                  <span>{L.verify}</span>
                </button>

                <div className="text-center mt-5 select-none">
                  {countdown > 0 ? (
                    <p className="text-xs text-neutral-400 font-sans font-semibold">{L.resendIn(countdown)}</p>
                  ) : (
                    <button 
                      onClick={() => { setCountdown(60); }} 
                      className="text-xs text-green-600 font-sans font-bold hover:text-green-700 transition-colors"
                    >
                      {L.resend}
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* 3-BOSQICH: ISM KIRITISH (Faqat yangi ro'yxatdan o'tayotganlar uchun) */}
            {step === "name" && (
              <div className="animate-fade-in text-center">
                {/* Emojilar miltillovchi maysa yashil nish bilan almashtirildi */}
                <div className="w-14 h-14 rounded-2xl bg-green-500/10 text-green-600 flex items-center justify-center mx-auto mb-4 border border-green-500/20 select-none">
                  <Sparkles size={24} className="text-green-600 shrink-0" />
                </div>
                <h2 className="font-sans font-black text-2xl md:text-3xl text-neutral-900 tracking-tighter leading-[0.95] mb-3 uppercase select-none">{L.nameTitle}</h2>
                <p className="font-sans text-xs text-neutral-500 leading-relaxed mb-6 px-1">{L.nameSubtitle}</p>
                
                <input
                  type="text"
                  value={name}
                  onChange={e => { setName(e.target.value); setError(""); }}
                  onKeyDown={e => e.key === "Enter" && finishAuth()}
                  placeholder={L.namePlaceholder}
                  className="w-full px-4 py-3 bg-[#FAFBF9] border border-green-100/40 focus:border-green-500/60 focus:bg-white focus:ring-4 focus:ring-green-500/5 outline-none rounded-xl font-sans text-sm text-neutral-800 transition-all placeholder:text-neutral-400 mb-2"
                  autoFocus
                />

                {error && <p className="text-xs text-rose-500 mb-4 font-sans font-semibold text-left pl-0.5">{error}</p>}

                <button 
                  onClick={finishAuth} 
                  disabled={isLoading || !name.trim()} 
                  className="w-full py-3.5 bg-green-600 hover:bg-green-700 disabled:bg-neutral-100 disabled:text-neutral-400 text-white font-bold text-xs rounded-xl transition-all duration-300 flex items-center justify-center gap-1.5 shadow-lg shadow-green-500/10 active:scale-[0.97]"
                >
                  {isLoading ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                  <span>{L.finish}</span>
                </button>
              </div>
            )}
          </div>

          {/* Pastki yorliq */}
          <div className="text-center text-[10px] text-neutral-400 select-none font-sans font-semibold">
            Tuylar.uz
          </div>
        </div>

        {/* O'NG TOMON: Kompyuter ekrani uchun dabdabali to'y surati (Desktop split banner) */}
        <div className="hidden sm:block sm:w-[50%] relative min-h-[500px]">
          <Image
            src="https://images.unsplash.com/photo-1519741497674-611481863552?w=900&q=80"
            alt="To'y"
            fill
            className="object-cover"
            priority
          />
          {/* Silliq maysa yashil / to'q yashil gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-green-950/65 via-green-950/10 to-transparent" />
        </div>

      </div>
    </div>
  );
}