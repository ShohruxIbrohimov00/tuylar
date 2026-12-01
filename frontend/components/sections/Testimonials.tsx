"use client";

import { useState } from "react";
import { Star, ChevronLeft, ChevronRight, Quote, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const TESTIMONIALS = {
  uz: [
    {
      id: 1,
      coupleName: "Zulfiya & Bobur",
      weddingDate: "2024-yil mart",
      city: "Toshkent",
      avatar: "https://images.unsplash.com/photo-1474978528675-4a50a4508dc6?w=100&q=80",
      text: "Tuylar.uz orqali fotograf va toastmasterni topdik. Ikkalasi ham juda professional edi. To'yimiz orzularimizdan ham chiroyli bo'ldi!",
      rating: 5,
      vendors: ["Aziza Karimova (Foto)", "Jasur Toshmatov (Boshlovchi)"],
    },
    {
      id: 2,
      coupleName: "Dilnoza & Sardor",
      weddingDate: "2024-yil may",
      city: "Samarqand",
      avatar: "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=100&q=80",
      text: "Samarqandda yaxshi mutaxassis topish qiyin edi. Tuylar.uz da topilgan videograf ishimizni ancha osonlashtirdi. Videolar ajoyib chiqdi!",
      rating: 5,
      vendors: ["Sitora Nazarova (Video)"],
    },
    {
      id: 3,
      coupleName: "Nargiza & Ulugbek",
      weddingDate: "2024-yil iyun",
      city: "Toshkent",
      avatar: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=100&q=80",
      text: "Planner funksiyasi juda qulay — barcha xarajatlarni kuzatdik va checklist bilan hech narsani unutmadik. Rahmat Tuylar.uz!",
      rating: 5,
      vendors: ["Malika Studio (Dekor)", "Cake by Lola (Tort)"],
    },
    {
      id: 4,
      coupleName: "Mohira & Firdavs",
      weddingDate: "2024-yil sentyabr",
      city: "Namangan",
      avatar: "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=100&q=80",
      text: "Namanganda ham tanlov keng ekan! Hamma xizmatlarni bir joydan topdik va narxlar ham qulay edi.",
      rating: 4,
      vendors: ["3 ta mutaxassis"],
    },
  ],
  ru: [
    {
      id: 1,
      coupleName: "Зульфия & Бобур",
      weddingDate: "Март 2024",
      city: "Ташкент",
      avatar: "https://images.unsplash.com/photo-1474978528675-4a50a4508dc6?w=100&q=80",
      text: "Нашли фотографа и тамаду через Tuylar.uz. Оба были очень профессиональны. Свадьба получилась лучше, чем мы мечтали!",
      rating: 5,
      vendors: ["Азиза Каримова (Фото)", "Жасур Тошматов (Тамада)"],
    },
    {
      id: 2,
      coupleName: "Дильноза & Сардор",
      weddingDate: "Май 2024",
      city: "Самарканд",
      avatar: "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=100&q=80",
      text: "В Самарканде сложно найти хорошего специалиста. Видеограф с Tuylar.uz сильно облегчил нам задачу. Видео получились потрясающими!",
      rating: 5,
      vendors: ["Ситора Назарова (Видео)"],
    },
    {
      id: 3,
      coupleName: "Наргиза & Улугбек",
      weddingDate: "Июнь 2024",
      city: "Ташкент",
      avatar: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=100&q=80",
      text: "Функция планировщика очень удобна — отслеживали все расходы, и с чеклистом ничего не забыли. Спасибо Tuylar.uz!",
      rating: 5,
      vendors: ["Malika Studio (Декор)", "Cake by Lola (Торт)"],
    },
    {
      id: 4,
      coupleName: "Мохира & Фирдавс",
      weddingDate: "Сентябрь 2024",
      city: "Наманган",
      avatar: "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=100&q=80",
      text: "В Намангане тоже большой выбор! Нашли все услуги в одном месте, и цены были приятными.",
      rating: 4,
      vendors: ["3 специалиста"],
    },
  ],
};

// Slayd o'tish animatsiyasi sozlamalari
const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 80 : -80,
    opacity: 0,
    scale: 0.98,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
    transition: {
      x: { type: "spring", stiffness: 260, damping: 28 },
      opacity: { duration: 0.4 },
      scale: { duration: 0.4 }
    }
  },
  exit: (direction: number) => ({
    x: direction < 0 ? 80 : -80,
    opacity: 0,
    scale: 0.98,
    transition: {
      x: { duration: 0.35 },
      opacity: { duration: 0.25 }
    }
  })
};

export function Testimonials() {
  const { locale } = useAppStore();
  const items = TESTIMONIALS[locale];
  
  const [active, setActive] = useState(0);
  const [[page, direction], setPage] = useState([0, 0]);

  const L = locale === "uz"
    ? { eyebrow: "Sharhlar", title: "Juftliklar nima deydi?", subtitle: "Haqiqiy to'ylardan olingan haqiqiy tajribalar" }
    : { eyebrow: "Отзывы", title: "Что говорят пары", subtitle: "Настоящий опыт реальных свадеб" };

  const navigate = (nextIndex: number, newDirection: number) => {
    setActive(nextIndex);
    setPage([nextIndex, newDirection]);
  };

  const prev = () => {
    const nextIndex = (active - 1 + items.length) % items.length;
    navigate(nextIndex, -1);
  };

  const next = () => {
    const nextIndex = (active + 1) % items.length;
    navigate(nextIndex, 1);
  };

  const current = items[active];

  return (
    <section className="py-24 bg-[#FAF9F6] border-t border-b border-[#EAE6DF]/60 overflow-hidden relative">
      
      {/* Silliq orqa fon nurlari va och yashil radial yorug'lik */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,rgba(34,197,94,0.03),transparent_40%)] pointer-events-none" />
      <div className="absolute top-1/4 right-0 w-80 h-80 rounded-full bg-green-500/[0.015] blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 lg:px-8 relative z-10">
        
        {/* Sarlavha Qismi (Scroll bo'lganda silliq chiqadi) */}
        <motion.div 
          className="text-center mb-16"
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        >
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-green-50 border border-green-100 text-xs font-bold text-green-700 tracking-wider uppercase mb-4 select-none">
            <Sparkles size={11} className="animate-pulse" />
            {L.eyebrow}
          </span>
          <h2 className="font-serif text-3xl md:text-5xl font-bold text-neutral-900 tracking-tight leading-tight mb-4">
            {L.title}
          </h2>
          <p className="font-sans text-sm md:text-base text-neutral-500 max-w-lg mx-auto leading-relaxed">
            {L.subtitle}
          </p>
        </motion.div>

        {/* Asosiy sharh kartasi */}
        <div className="max-w-4xl mx-auto mb-12 min-h-[380px] md:min-h-[300px] flex flex-col justify-center">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div 
              key={active}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="bg-white border border-[#E1E6E1]/70 rounded-3xl p-8 md:p-12 shadow-xl shadow-green-950/[0.01] hover:shadow-[0_20px_50px_rgba(34,197,94,0.05)] transition-shadow duration-500 relative overflow-hidden w-full"
            >
              {/* Katta fon tirnog'i */}
              <div className="absolute top-6 right-8 text-neutral-150 pointer-events-none select-none transition-transform duration-700 group-hover:scale-105">
                <Quote size={110} className="stroke-[1.5] text-green-500/5 fill-green-500/[0.01]" />
              </div>

              {/* Reyting Yulduzlari */}
              <div className="flex gap-1.5 mb-6">
                {Array.from({ length: 5 }).map((_, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, scale: 0.6 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.05, type: "spring", stiffness: 200 }}
                  >
                    <Star 
                      size={15} 
                      className={cn(
                        i < current.rating 
                          ? "fill-green-500 text-green-500" 
                          : "text-neutral-200 fill-neutral-200"
                      )} 
                    />
                  </motion.div>
                ))}
              </div>

              <p className="font-serif text-lg md:text-xl font-medium text-neutral-705 leading-relaxed mb-8 italic">
                "{current.text}"
              </p>

              <div className="flex items-center justify-between gap-6 flex-wrap pt-6 border-t border-neutral-100">
                
                {/* Juftlik Ma'lumotlari */}
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-green-500/10 bg-[#FAFBF9] shrink-0 flex items-center justify-center p-0.5 shadow-inner">
                    <img
                      src={current.avatar}
                      alt=""
                      className="w-full h-full object-cover rounded-full aspect-square shrink-0"
                    />
                  </div>
                  <div>
                    <h4 className="font-sans font-bold text-neutral-900 text-sm md:text-base">{current.coupleName}</h4>
                    <p className="font-sans text-xs font-semibold text-neutral-450 mt-0.5">
                      {current.weddingDate} · {current.city}
                    </p>
                  </div>
                </div>

                {/* Mutaxassislar (Tags) */}
                <div className="flex flex-wrap gap-1.5">
                  {current.vendors.map((v) => (
                    <motion.span 
                      key={v}
                      whileHover={{ y: -2, scale: 1.03 }}
                      transition={{ type: "spring", stiffness: 300, damping: 15 }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-green-50 border border-green-100 text-[10px] font-bold text-green-700 select-none shadow-sm cursor-default"
                    >
                      <span className="w-1 h-1 rounded-full bg-green-500" />
                      {v}
                    </motion.span>
                  ))}
                </div>

              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Slayd Boshqaruvi va Nuqtalar */}
        <div className="flex items-center justify-center gap-6">
          <motion.button
            onClick={prev}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.93 }}
            className="w-11 h-11 rounded-full border border-neutral-200/80 bg-white flex items-center justify-center text-neutral-500 hover:border-green-550 hover:text-green-600 transition-colors duration-300 shadow-sm"
            aria-label="Previous testimonial"
          >
            <ChevronLeft size={18} />
          </motion.button>

          {/* Nuqtali chiziq */}
          <div className="flex gap-2.5 items-center">
            {items.map((_, i) => (
              <button
                key={i}
                onClick={() => navigate(i, i > active ? 1 : -1)}
                className="py-2 focus:outline-none"
                aria-label={`Go to slide ${i + 1}`}
              >
                <div className={cn(
                  "h-2 rounded-full transition-all duration-500 ease-out",
                  i === active 
                    ? "w-8 bg-green-500 shadow-sm shadow-green-500/20" 
                    : "w-2 bg-neutral-200 hover:bg-green-500/30"
                )} />
              </button>
            ))}
          </div>

          <motion.button
            onClick={next}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.93 }}
            className="w-11 h-11 rounded-full border border-neutral-200/80 bg-white flex items-center justify-center text-neutral-500 hover:border-green-550 hover:text-green-600 transition-colors duration-300 shadow-sm"
            aria-label="Next testimonial"
          >
            <ChevronRight size={18} />
          </motion.button>
        </div>

        {/* Mini Avatarlar Qatori (Sinxron och yashil kontur bilan) */}
        <motion.div 
          className="flex justify-center gap-4 mt-12"
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
        >
          {items.map((item, i) => (
            <motion.button 
              key={i} 
              onClick={() => navigate(i, i > active ? 1 : -1)}
              aria-label={`Select testimonial ${i + 1}`}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              className={cn(
                "w-11 h-11 rounded-full overflow-hidden border-2 transition-all duration-350 shrink-0 flex items-center justify-center bg-white p-0.5 shadow-sm",
                i === active 
                  ? "border-green-500 scale-110 shadow-md shadow-green-500/20" 
                  : "border-neutral-200/60 opacity-50 hover:opacity-100"
              )}
            >
              <img
                src={item.avatar}
                alt=""
                className="w-full h-full object-cover rounded-full aspect-square shrink-0"
              />
            </motion.button>
          ))}
        </motion.div>

      </div>
    </section>
  );
}