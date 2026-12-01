"use client";

import { useState, useEffect } from "react";
import { Send, Search, CheckCheck, Smile, Paperclip, Sparkles, Building, ChevronLeft, User } from "lucide-react";
import { useAppStore, useAuthStore, useUIStore } from "@/lib/store";
import { cn, formatPrice } from "@/lib/utils";
import Image from "next/image";

// Suhbatlar ro'yxati
const MOCK_CHATS = [
  {
    id: "c1",
    name: "Grand Mir Hotel & Conference",
    type: "venue",
    category: "hotel",
    avatar: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=100&q=80",
    status: "online",
    lastMessage: "Zalimiz 14-sentyabr uchun bo'sh. Menyu variantlari va shartnomani yuboraymi?",
    time: "10:24",
    unreadCount: 1,
    messages: [
      { id: "m1", sender: "user", text: "Assalomu alaykum, 14-sentyabr kuni 300 kishilik to'y uchun zalingiz bo'shimi? Kishiga minimal menyu narxi qancha?", time: "09:50" },
      { id: "m2", sender: "vendor", text: "Vaalaykum assalom! Ha, 14-sentyabr kuni Grand zalimiz hozircha bo'sh. Minimal menyu kishi boshiga 150 000 so'mdan boshlanadi.", time: "10:05" },
      { id: "m3", sender: "user", text: "Ajoyib. Bizga menyu tarkibi va qo'shimcha xizmatlar (bepul parkovka va kelin xonasi) haqida ma'lumot bersangiz.", time: "10:15" },
      { id: "m4", sender: "vendor", text: "Albatta. Bizda 200 mashinalik bepul parkovka va hashamatli kelin xonasi menyu ichiga bepul qo'shib beriladi. Menyu variantlari va shartnomani yuklab olishingiz uchun hozir chatda fayl ko'rinishida yuboraman.", time: "10:24" },
    ]
  },
  {
    id: "c2",
    name: "Aziza Karimova (Photographer)",
    type: "specialist",
    category: "photographer",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&q=80",
    status: "online",
    lastMessage: "Assalomu alaykum, albatta, Love Story foto-sessiyasini ham kelishamiz.",
    time: "09:41",
    unreadCount: 0,
    messages: [
      { id: "m5", sender: "user", text: "Assalomu alaykum Aziza opa, to'y kuni 10 soatlik xizmat haqi va Love Story foto-sessiyasi bilan birga qancha bo'ladi?", time: "09:10" },
      { id: "m6", sender: "vendor", text: "Vaalaykum assalom, albatta, Love Story foto-sessiyasini ham kelishamiz. To'liq to'y kuni paketi va albom tayyorlab berish narxlarini hozir yuboraman.", time: "09:41" },
    ]
  },
  {
    id: "c3",
    name: "Jasur Toshmatov (Boshlovchi)",
    type: "specialist",
    category: "toastmaster",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&q=80",
    status: "offline",
    lastMessage: "Dastur ssenariysi tayyor bo'ldi, ko'rib chiqishingiz mumkin.",
    time: "Kecha",
    unreadCount: 0,
    messages: [
      { id: "m7", sender: "user", text: "Jasur aka, to'y dasturiga qanaqa qiziqarli o'yinlar qo'shishimiz mumkin? Mehmonlarimiz zerikib qolmasligi kerak.", time: "Kecha 15:30" },
      { id: "m8", sender: "vendor", text: "Dastur ssenariysi tayyor bo'ldi, ko'rib chiqishingiz mumkin. Zamonaviy va intellektual o'yinlarni kiritdim.", time: "Kecha 16:12" },
    ]
  }
];

export default function MessagesPage() {
  const { locale } = useAppStore();
  const { isAuthenticated } = useAuthStore();
  const { setAuthModalOpen } = useUIStore();
  
  const [mounted, setMounted] = useState(false);
  const [activeChatId, setActiveChatId] = useState("c1");
  const [typedMessage, setTypedMessage] = useState("");
  const [chats, setChats] = useState(MOCK_CHATS);
  const [mobileActiveView, setMobileActiveView] = useState<"list" | "chat">("list");

  useEffect(() => {
    setMounted(true);
  }, []);

  const L = locale === "uz"
    ? {
        title: "Suhbatlar",
        subtitle: "To'yxonalar va mutaxassislar bilan bevosita muzokaralar",
        search: "Suhbatlarni qidirish...",
        notAuthTitle: "Muloqotni boshlash",
        notAuthDesc: "To'yxonalar (restoranlar) va mutaxassislar bilan narxlarni kelishish hamda savollaringizga javob olish uchun profilingizga kiring.",
        loginBtn: "Kirish va muloqotni boshlash",
        placeholder: "Xabaringizni yozing...",
        send: "Yuborish",
        online: "Tarmoqda",
        offline: "Tarmoqdan tashqarida",
        venue: "To'y joyi",
        specialist: "Mutaxassis"
      }
    : {
        title: "Диалоги",
        subtitle: "Прямые переговоры со свадебными площадками и специалистами",
        search: "Поиск диалогов...",
        notAuthTitle: "Вход для общения",
        notAuthDesc: "Войдите в профиль, чтобы обсуждать условия, меню и цены напрямую с банкетными залами и исполнителями.",
        loginBtn: "Войти и начать общение",
        placeholder: "Напишите сообщение...",
        send: "Отправить",
        online: "В сети",
        offline: "Не в сети",
        venue: "Площадка",
        specialist: "Специалист"
      };

  const activeChat = chats.find(c => c.id === activeChatId);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedMessage.trim() || !activeChat) return;

    const newMessage = {
      id: `m_new_${Date.now()}`,
      sender: "user",
      text: typedMessage,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setChats(prev => prev.map(c => {
      if (c.id === activeChatId) {
        return {
          ...c,
          lastMessage: typedMessage,
          messages: [...c.messages, newMessage]
        };
      }
      return c;
    }));

    setTypedMessage("");
  };

  if (!mounted) return null;

  // ─── TIZIMGA KIRMAGAN HOLAT ───
  if (!isAuthenticated) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center bg-white border border-neutral-200/50 rounded-3xl p-8 shadow-xl shadow-neutral-100/40 animate-fade-up">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center mx-auto mb-5 border border-amber-500/20 select-none animate-pulse">
            <Send size={24} />
          </div>
          <h1 className="font-serif text-2xl font-bold text-neutral-800 mb-2">{L.notAuthTitle}</h1>
          <p className="font-sans text-sm text-neutral-400 leading-normal mb-8">{L.notAuthDesc}</p>
          <button
            onClick={() => setAuthModalOpen(true)}
            className="w-full py-3.5 bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm rounded-xl transition-all duration-200 shadow-lg shadow-amber-500/10 active:scale-98 flex items-center justify-center gap-2"
          >
            {/* User ikonkasi endi tepadagi import qatoriga kiritildi */}
            <User size={15} />
            <span>{L.loginBtn}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 lg:px-8 py-6 md:py-10 h-[calc(100vh-140px)] md:h-[calc(100vh-120px)] flex flex-col animate-fade-in">
      
      {/* Sarlavha qismi */}
      <div className={cn("mb-6 shrink-0 md:block", mobileActiveView === "chat" ? "hidden" : "block")}>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/5 border border-amber-500/10 text-xs font-bold text-amber-600 tracking-wider uppercase mb-3 select-none">
          <Sparkles size={11} />
          MULOQOT TIZIMI
        </span>
        <h1 className="font-serif text-2xl md:text-3xl font-bold text-neutral-800 tracking-tight leading-tight">{L.title}</h1>
        <p className="font-sans text-xs font-semibold text-neutral-400 mt-1">{L.subtitle}</p>
      </div>

      {/* Chat asosi */}
      <div className="flex-1 bg-white border border-neutral-200/50 rounded-3xl overflow-hidden shadow-sm flex h-full min-h-0 relative">
        
        {/* Chap panel: Chatlar ro'yxati */}
        <div className={cn(
          "border-r border-neutral-100 flex flex-col shrink-0 transition-all duration-300",
          "w-full md:w-80",
          mobileActiveView === "chat" ? "hidden md:flex" : "flex"
        )}>
          <div className="p-4 border-b border-neutral-50 shrink-0">
            <div className="relative">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                placeholder={L.search}
                className="w-full pl-9 pr-4 py-2.5 bg-neutral-50 border border-neutral-200/60 focus:border-amber-500/40 focus:bg-white outline-none rounded-xl font-sans text-xs font-semibold text-neutral-800 transition-all placeholder:text-neutral-400"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-neutral-50/50 p-2 space-y-1">
            {chats.map(c => (
              <button
                key={c.id}
                onClick={() => {
                  setActiveChatId(c.id);
                  setMobileActiveView("chat");
                }}
                className={cn(
                  "w-full flex items-start gap-3.5 p-3.5 rounded-2xl text-left border transition-all duration-200",
                  c.id === activeChatId 
                    ? "bg-amber-500/5 border-amber-500/10 text-neutral-900" 
                    : "bg-transparent border-transparent hover:bg-neutral-50"
                )}
              >
                {/* 100% ideal doira avatarlari */}
                <div className="relative shrink-0 select-none">
                  <div className="w-10 h-10 rounded-full overflow-hidden border border-neutral-100 shadow-xs flex items-center justify-center shrink-0 bg-neutral-100">
                    <img 
                      src={c.avatar} 
                      alt="" 
                      className="w-full h-full object-cover rounded-full aspect-square shrink-0" 
                    />
                  </div>
                  {c.status === "online" && (
                    <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full" />
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <p className="font-sans font-bold text-xs text-neutral-800 truncate">{c.name.split(" (")[0]}</p>
                    <span className="text-[10px] font-sans font-bold text-neutral-400 shrink-0">{c.time}</span>
                  </div>
                  
                  <div className="flex items-center gap-1.5 mb-1 select-none">
                    {c.type === "venue" ? (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-blue-500/5 border border-blue-500/10 text-[8px] font-black text-blue-600 uppercase">
                        <Building size={8} />
                        <span>{L.venue}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-500/5 border border-amber-500/10 text-[8px] font-black text-amber-600 uppercase">
                        <Sparkles size={8} />
                        <span>{L.specialist}</span>
                      </span>
                    )}
                  </div>
                  
                  <p className="text-[11px] font-sans font-semibold text-neutral-500 truncate">{c.lastMessage}</p>
                </div>
                {c.unreadCount > 0 && (
                  <span className="text-[9px] font-black bg-amber-500 text-white rounded-full w-4 h-4 flex items-center justify-center shrink-0 shadow-sm mt-1">
                    {c.unreadCount}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* O'ng panel: Aktiv xabarlar suhbati */}
        <div className={cn(
          "flex-col min-w-0 bg-neutral-50/20 transition-all duration-300",
          "flex-1",
          mobileActiveView === "list" ? "hidden md:flex" : "flex"
        )}>
          {activeChat ? (
            <>
              {/* Chat boshi (Header) */}
              <div className="px-5 py-4 border-b border-neutral-100 bg-white flex items-center justify-between shrink-0 select-none">
                <div className="flex items-center gap-3 min-w-0">
                  
                  {/* Mobil orqaga qaytish */}
                  <button 
                    onClick={() => setMobileActiveView("list")}
                    className="p-1.5 rounded-xl bg-neutral-50 hover:bg-neutral-100 border border-neutral-150 text-neutral-500 shrink-0 md:hidden"
                    aria-label="Back to chat list"
                  >
                    <ChevronLeft size={16} />
                  </button>

                  {/* Header avatarlari ideal doira qilindi */}
                  <div className="w-9 h-9 rounded-full overflow-hidden border border-neutral-100 shrink-0 flex items-center justify-center bg-neutral-100">
                    <img 
                      src={activeChat.avatar} 
                      alt="" 
                      className="w-full h-full object-cover rounded-full aspect-square shrink-0" 
                    />
                  </div>

                  <div className="min-w-0">
                    <h3 className="font-sans font-bold text-neutral-800 text-xs sm:text-sm truncate">{activeChat.name}</h3>
                    <p className="text-[9px] sm:text-[10px] font-sans font-bold text-neutral-400 uppercase tracking-wider flex items-center gap-1 mt-0.5">
                      <span className={cn("w-1.5 h-1.5 rounded-full inline-block animate-pulse", activeChat.status === "online" ? "bg-emerald-500" : "bg-neutral-300")} />
                      <span>{activeChat.status === "online" ? L.online : L.offline}</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Xabarlar maydoni */}
              <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 flex flex-col">
                {activeChat.messages.map(m => {
                  const isUser = m.sender === "user";
                  return (
                    <div 
                      key={m.id} 
                      className={cn(
                        "flex flex-col max-w-[85%] md:max-w-[70%] animate-scale-up",
                        isUser ? "self-end items-end" : "self-start items-start"
                      )}
                    >
                      <div className={cn(
                        "px-3.5 py-2.5 rounded-2xl font-sans text-xs md:text-sm shadow-xs border",
                        isUser 
                          ? "bg-amber-500 border-amber-500 text-white rounded-tr-xs" 
                          : "bg-white border-neutral-150 text-neutral-700 rounded-tl-xs"
                      )}>
                        <p className="leading-relaxed">{m.text}</p>
                      </div>
                      <span className="text-[9px] font-sans font-bold text-neutral-400 mt-1 flex items-center gap-1">
                        <span>{m.time}</span>
                        {isUser && <CheckCheck size={11} className="text-amber-500" />}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Yuborish maydoni (Input controller) */}
              <form onSubmit={handleSendMessage} className="p-3 md:p-4 border-t border-neutral-150/80 bg-white flex items-center gap-2.5 md:gap-3.5 shrink-0">
                <button type="button" className="p-1.5 text-neutral-400 hover:text-neutral-600 transition-colors shrink-0" aria-label="Attach file">
                  <Paperclip size={15} />
                </button>
                <input
                  type="text"
                  value={typedMessage}
                  onChange={e => setTypedMessage(e.target.value)}
                  placeholder={L.placeholder}
                  className="flex-1 py-2.5 md:py-3 bg-neutral-50 focus:bg-white outline-none rounded-2xl font-sans text-xs xl:text-sm text-neutral-800 transition-all border border-neutral-200/50 focus:border-amber-500/50 px-4"
                />
                <button 
                  type="submit" 
                  disabled={!typedMessage.trim()}
                  className="bg-amber-500 hover:bg-amber-600 disabled:bg-neutral-100 disabled:text-neutral-400 text-white font-bold p-3 md:p-3.5 rounded-2xl shadow-md shadow-amber-500/10 active:scale-95 transition-all shrink-0 flex items-center justify-center"
                  aria-label="Send message"
                >
                  <Send size={14} />
                </button>
              </form>
            </>
          ) : null}
        </div>

      </div>
    </div>
  );
}