"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { 
  Search, MapPin, ChevronDown, ArrowRight, Sparkles, Shield, Zap, Star, 
  SlidersHorizontal, PhoneCall, Quote, ChevronLeft, ChevronRight, CheckCircle2,
  UserCheck, HeartHandshake, Map, Calendar, Camera, Mic
} from "lucide-react";
import { motion, AnimatePresence, useScroll, useTransform, useMotionValue, animate, useSpring } from "framer-motion";
import { useAppStore } from "@/lib/store";
import type { City } from "@/types";
import { cn, VENDOR_CATEGORY_ICONS } from "@/lib/utils";

// ─── i18n ────────────────────────────────────────────────────────────
const L = {
  uz: {
    badge: "O'zbekistonning №1 to'y platformasi",
    h1a: "Orzu to'yingizni",
    h1b: "haqiqatga aylantiring",
    subtitle: "1200+ professional mutaxassis va 500+ nafis to'y joylari sizning xizmatingizda",
    placeholder: "Fotograf, boshlovchi, to'yxonasi...",
    btn: "Qidirish",
    city: "Viloyat",
    quick: "Tez tanlov",
    stats: [
      { val: 1200, suffix: "+", key: "vendor", icon: UserCheck },
      { val: 500,  suffix: "+", key: "venue",  icon: HeartHandshake },
      { val: 13,   suffix: "",  key: "city",   icon: Map },
    ],
    statLabels: { vendor: "mutaxassis", venue: "to'y joyi", city: "shahar" },
    cats: {
      photographer: "Fotograf",
      toastmaster:  "Boshlovchi",
      videographer: "Videograf",
      stylist:      "Stilist",
      confectioner: "Qandolatchi",
      dj:           "DJ",
    },
    trust: ["1 200+ tasdiqlangan profil", "Bepul ro'yxatdan o'tish", "Tezkor javob kafolati"],
  },
  ru: {
    badge: "Свадебная платформа №1 в Узбекистане",
    h1a: "Воплотите свадьбу",
    h1b: "мечты в реальность",
    subtitle: "1200+ профессиональных специалистов и 500+ площадок к вашим услугам",
    placeholder: "Фотограф, ведущий, банкетный зал...",
    btn: "Найти",
    city: "Регион",
    quick: "Быстрый выбор",
    stats: [
      { val: 1200, suffix: "+", key: "vendor", icon: UserCheck },
      { val: 500,  suffix: "+", key: "venue",  icon: HeartHandshake },
      { val: 13,   suffix: "",  key: "city",   icon: Map },
    ],
    statLabels: { vendor: "специалистов", venue: "площадок", city: "городов" },
    cats: {
      photographer: "Фотограф",
      toastmaster:  "Ведущий",
      videographer: "Видеограф",
      stylist:      "Стилист",
      confectioner: "Кондитер",
      dj:           "DJ",
    },
    trust: ["1 200+ проверенных анкет", "Бесплатная регистрация", "Гарантия быстрого ответа"],
  }
} as const;

const CITIES = [
  { value: "toshkent", label: "Toshkent" },
  { value: "samarqand", label: "Samarqand" },
  { value: "buxoro", label: "Buxoro" },
  { value: "namangan", label: "Namangan" },
  { value: "andijon", label: "Andijon" },
  { value: "fargona", label: "Farg'ona" },
  { value: "navoiy", label: "Navoiy" },
];

const QUICK_CATS = ["photographer", "toastmaster", "videographer", "stylist", "confectioner", "dj"] as const;

// Karusel Slayderi uchun rasmlar
const SLIDES = [
  "https://images.unsplash.com/photo-1519741497674-611481863552?w=800&q=80", 
  "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=800&q=80", 
  "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=800&q=80", 
  "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=800&q=80", 
  "https://images.unsplash.com/photo-1522673607200-164d1b6ce486?w=800&q=80", 
];

// Local Card components for ScrollTimeline
const LocalCard = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={cn("rounded-3xl border bg-white shadow-xl shadow-green-950/[0.02]", className)}>{children}</div>
);
const LocalCardContent = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={cn("p-6 md:p-8", className)}>{children}</div>
);

// ─── Format value for CountUp ────────────────────────────────────────
const formatValue = (val: number, precision: number, sep: string): string => {
  return val.toFixed(precision).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
};

// ─── CountUp Component ───────────────────────────────────────────────
interface CountUpProps {
  value: number;
  duration?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  easing?: "linear" | "easeIn" | "easeOut" | "easeInOut";
  separator?: string;
  className?: string;
  numberClassName?: string;
}

export function CountUp({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  separator = " ",
  className,
  numberClassName,
}: CountUpProps) {
  const [hasAnimated, setHasAnimated] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const count = useMotionValue(0);
  const rounded = useTransform(count, (latest) => formatValue(latest, decimals, separator));

  const animationConfig = {
    type: "spring" as const,
    stiffness: 60,
    damping: 15,
    ease: [0, 0, 0.58, 1] as [number, number, number, number],
  };

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasAnimated) {
          animate(count.get(), value, {
            ...animationConfig,
            onUpdate: (latest) => count.set(latest),
            onComplete: () => setHasAnimated(true),
          });
        }
      },
      { threshold: 0.1 }
    );

    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [value, hasAnimated]);

  return (
    <div ref={containerRef} className={cn("inline-flex items-center", className)}>
      <div className={cn("flex items-center", numberClassName)}>
        {prefix && <span className="mr-1">{prefix}</span>}
        <motion.span>{rounded}</motion.span>
        {suffix && <span className="ml-0.5">{suffix}</span>}
      </div>
    </div>
  );
}

// ─── Magnetic Button Component ───────────────────────────────────────
interface MagneticButtonProps {
  children: React.ReactNode;
  strength?: number;
  radius?: number;
  onClick?: () => void;
  className?: string;
}

export function MagneticButton({
  children,
  strength = 0.35,
  radius = 80,
  onClick,
  className,
}: MagneticButtonProps) {
  const buttonRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);

  const springConfig = { stiffness: 200, damping: 18, mass: 0.6 };
  const rawX = useSpring(0, springConfig);
  const rawY = useSpring(0, springConfig);

  const textX = useTransform(rawX, (v) => v * 0.4);
  const textY = useTransform(rawY, (v) => v * 0.4);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;

    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const distX = e.clientX - centerX;
    const distY = e.clientY - centerY;
    const dist = Math.sqrt(distX ** 2 + distY ** 2);

    if (dist < radius) {
      rawX.set(distX * strength);
      rawY.set(distY * strength);
      setIsHovered(true);
    } else {
      rawX.set(0);
      rawY.set(0);
      setIsHovered(false);
    }
  };

  const handleMouseLeave = () => {
    rawX.set(0);
    rawY.set(0);
    setIsHovered(false);
  };

  return (
    <div
      ref={buttonRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="inline-flex cursor-pointer"
    >
      <motion.button
        type="button"
        onClick={onClick}
        style={{ x: rawX, y: rawY }}
        animate={{ scale: isHovered ? 1.03 : 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
        className={cn(
          "relative inline-flex items-center justify-center font-bold tracking-tight focus-visible:outline-none focus-visible:ring-2 overflow-hidden",
          "bg-green-600 text-white hover:bg-green-700 shadow-lg shadow-green-500/10 rounded-2xl md:h-12 px-8 py-3.5 text-sm",
          className
        )}
      >
        <motion.span
          animate={{ opacity: isHovered ? 1 : 0 }}
          transition={{ duration: 0.25 }}
          className="pointer-events-none absolute inset-0 rounded-2xl bg-white/10"
        />
        <motion.span style={{ x: textX, y: textY }} className="relative z-10 flex items-center gap-2">
          {children}
        </motion.span>
      </motion.button>
    </div>
  );
}

// ─── Word-by-word Reveal Component (ScrollReveal Matn Animatsiyasi) ───
function AnimatedRevealText({ 
  text, 
  className,
  delay = 0,
  stagger = 0.04
}: { 
  text: string; 
  className?: string; 
  delay?: number; 
  stagger?: number;
}) {
  const words = useMemo(() => {
    return text.split(/(\s+)/).map((part, index) => ({
      value: part,
      isSpace: part.match(/^\s+$/) && part.length > 0,
      originalIndex: index,
    })).filter(item => item.value.length > 0);
  }, [text]);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: stagger,
        delayChildren: delay,
      },
    },
  };

  const wordVariants = {
    hidden: {
      opacity: 0,
      filter: "blur(6px)",
      y: 20,
    },
    visible: {
      opacity: 1,
      filter: "blur(0px)",
      y: 0,
      transition: {
        type: "spring",
        damping: 24,
        stiffness: 100,
        mass: 0.9,
      },
    },
  };

  return (
    <motion.span
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className={className}
    >
      {words.map((item) => (
        item.isSpace ? (
          <span key={`space-${item.originalIndex}`}>{item.value}</span>
        ) : (
          <motion.span
            key={`word-${item.originalIndex}`}
            className="inline-block"
            variants={wordVariants}
          >
            {item.value}
          </motion.span>
        )
      ))}
    </motion.span>
  );
}

// ─── 3D Image Ring Component ─────────────────────────────────────────
interface ThreeDImageRingProps {
  images: string[];
  width?: number;
  perspective?: number;
  imageDistance?: number;
  initialRotation?: number;
  staggerDelay?: number;
  hoverOpacity?: number;
  containerClassName?: string;
  ringClassName?: string;
  imageClassName?: string;
  backgroundColor?: string;
  draggable?: boolean;
  mobileBreakpoint?: number;
  mobileScaleFactor?: number;
}

export function ThreeDImageRing({
  images,
  width = 280,
  perspective = 2200,
  imageDistance = 220,
  initialRotation = 180,
  staggerDelay = 0.08,
  hoverOpacity = 0.35,
  containerClassName,
  ringClassName,
  imageClassName,
  backgroundColor,
  draggable = true,
  mobileBreakpoint = 768,
  mobileScaleFactor = 0.88,
}: ThreeDImageRingProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  const rotationY = useMotionValue(initialRotation);
  const startX = useRef<number>(0);
  const currentRotationY = useRef<number>(initialRotation);
  const isDragging = useRef<boolean>(false);
  const velocity = useRef<number>(0);

  const [currentScale, setCurrentScale] = useState(1);
  const [showImages, setShowImages] = useState(false);

  const angle = useMemo(() => 360 / images.length, [images.length]);

  const getBgPos = (imageIndex: number, currentRot: number, scale: number) => {
    const scaledImageDistance = imageDistance * scale;
    const effectiveRotation = currentRot - 180 - imageIndex * angle;
    const parallaxOffset = ((effectiveRotation % 360 + 360) % 360) / 360;
    return `${-(parallaxOffset * (scaledImageDistance / 1.4))}px 0px`;
  };

  useEffect(() => {
    const unsubscribe = rotationY.on("change", (latestRotation) => {
      if (ringRef.current) {
        Array.from(ringRef.current.children).forEach((imgElement, i) => {
          (imgElement as HTMLElement).style.backgroundPosition = getBgPos(
            i,
            latestRotation,
            currentScale
          );
        });
      }
      currentRotationY.current = latestRotation;
    });
    return () => unsubscribe();
  }, [rotationY, images.length, imageDistance, currentScale, angle]);

  useEffect(() => {
    const handleResize = () => {
      const viewportWidth = window.innerWidth;
      const newScale = viewportWidth <= mobileBreakpoint ? mobileScaleFactor : 1;
      setCurrentScale(newScale);
    };

    window.addEventListener("resize", handleResize);
    handleResize();

    return () => window.removeEventListener("resize", handleResize);
  }, [mobileBreakpoint, mobileScaleFactor]);

  useEffect(() => {
    setShowImages(true);
  }, []);

  // Avtomatik bir me'yorda aylanish
  useEffect(() => {
    let animationFrameId: number;
    const tick = () => {
      if (!isDragging.current) {
        rotationY.set(rotationY.get() + 0.08);
      }
      animationFrameId = requestAnimationFrame(tick);
    };
    animationFrameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animationFrameId);
  }, [rotationY]);

  const handleDragStart = (event: React.MouseEvent | React.TouchEvent) => {
    if (!draggable) return;
    isDragging.current = true;
    const clientX = "touches" in event ? event.touches[0].clientX : event.clientX;
    startX.current = clientX;
    rotationY.stop();
    velocity.current = 0;
    if (ringRef.current) {
      ringRef.current.style.cursor = "grabbing";
    }
    document.addEventListener("mousemove", handleDrag);
    document.addEventListener("mouseup", handleDragEnd);
    document.addEventListener("touchmove", handleDrag);
    document.addEventListener("touchend", handleDragEnd);
  };

  const handleDrag = (event: MouseEvent | TouchEvent) => {
    if (!draggable || !isDragging.current) return;

    const clientX = "touches" in event ? (event as TouchEvent).touches[0].clientX : (event as MouseEvent).clientX;
    const deltaX = clientX - startX.current;

    velocity.current = -deltaX * 0.45;
    rotationY.set(currentRotationY.current + velocity.current);
    startX.current = clientX;
  };

  const handleDragEnd = () => {
    isDragging.current = false;
    if (ringRef.current) {
      ringRef.current.style.cursor = "grab";
      currentRotationY.current = rotationY.get();
    }

    document.removeEventListener("mousemove", handleDrag);
    document.removeEventListener("mouseup", handleDragEnd);
    document.removeEventListener("touchmove", handleDrag);
    document.removeEventListener("touchend", handleDragEnd);

    const initial = rotationY.get();
    const target = initial + velocity.current * 18;

    animate(initial, target, {
      type: "inertia",
      velocity: velocity.current * 18,
      power: 0.8,
      timeConstant: 300,
      restDelta: 0.5,
      modifyTarget: (target) => Math.round(target / angle) * angle,
      onUpdate: (latest) => {
        rotationY.set(latest);
      },
    });

    velocity.current = 0;
  };

  return (
    <div
      ref={containerRef}
      className={cn(
        "w-full h-full overflow-visible select-none relative flex items-center justify-center",
        containerClassName
      )}
      style={{
        backgroundColor,
        transform: `scale(${currentScale})`,
        transformOrigin: "center center",
      }}
      onMouseDown={draggable ? handleDragStart : undefined}
      onTouchStart={draggable ? handleDragStart : undefined}
    >
      <div
        style={{
          perspective: `${perspective}px`,
          width: `${width}px`,
          height: `${width * 1.35}px`,
          position: "relative",
        }}
      >
        <motion.div
          ref={ringRef}
          className={cn("w-full h-full absolute", ringClassName)}
          style={{
            transformStyle: "preserve-3d",
            rotateY: rotationY,
            cursor: draggable ? "grab" : "default",
          }}
        >
          <AnimatePresence>
            {showImages && images.map((imageUrl, index) => (
              <motion.div
                key={index}
                className={cn(
                  "w-full h-full absolute rounded-[2rem] overflow-hidden border-2 border-white shadow-2xl",
                  imageClassName
                )}
                style={{
                  transformStyle: "preserve-3d",
                  backgroundImage: `url(${imageUrl})`,
                  backgroundSize: "cover",
                  backgroundRepeat: "no-repeat",
                  backfaceVisibility: "hidden",
                  rotateY: index * -angle,
                  z: -imageDistance * currentScale,
                  transformOrigin: `50% 50% ${imageDistance * currentScale}px`,
                  backgroundPosition: getBgPos(index, currentRotationY.current, currentScale),
                }}
                initial={{ y: 150, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 150, opacity: 0 }}
                transition={{
                  delay: index * staggerDelay,
                  duration: 1.2,
                  ease: "easeOut",
                }}
                whileHover={{ opacity: 1, transition: { duration: 0.15 } }}
                onHoverStart={() => {
                  if (isDragging.current) return;
                  if (ringRef.current) {
                    Array.from(ringRef.current.children).forEach((imgEl, i) => {
                      if (i !== index) {
                        (imgEl as HTMLElement).style.opacity = `${hoverOpacity}`;
                      }
                    });
                  }
                }}
                onHoverEnd={() => {
                  if (isDragging.current) return;
                  if (ringRef.current) {
                    Array.from(ringRef.current.children).forEach((imgEl) => {
                      (imgEl as HTMLElement).style.opacity = `1`;
                    });
                  }
                }}
              />
            ))}
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
}


// ─── HeroSection Komponenti (To'liq matn animatsiyasi bilan) ──────────
export function HeroSection() {
  const { locale, city, setCity } = useAppStore();
  const t = L[locale];
  const [query, setQuery] = useState("");
  const [isCityOpen, setIsCityOpen] = useState(false);
  const router = useRouter();
  
  const sectionRef = useRef<HTMLElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Parallax effekti
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end start"] });
  const bgY    = useTransform(scrollYProgress, [0, 1], ["0%", "15%"]);
  const imageY = useTransform(scrollYProgress, [0, 1], ["0%", "8%"]);
  const textY  = useTransform(scrollYProgress, [0, 1], ["0%", "4%"]);

  const handleSearch = () => {
    const q = query.trim();
    router.push(q ? `/catalog?q=${encodeURIComponent(q)}` : "/catalog");
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsCityOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const currentCity = CITIES.find(c => c.value === city)?.label || "Toshkent";

  return (
    <section 
      ref={sectionRef} 
      className="relative min-h-[96vh] flex items-center overflow-hidden bg-[#FAF9F6] pt-14 pb-12 lg:pt-28 lg:pb-24 font-sans text-neutral-900"
    >
      {/* ── Background decoration ── */}
      <motion.div style={{ y: bgY }} className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 right-0 w-[800px] h-[800px] rounded-full bg-[radial-gradient(circle,rgba(34,197,94,0.035),transparent_65%)] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] rounded-full bg-[radial-gradient(circle,rgba(34,197,94,0.025),transparent_65%)] pointer-events-none" />
        <div
          className="absolute inset-0 opacity-[0.015]"
          style={{
            backgroundImage: "radial-gradient(circle, #15803d 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />
      </motion.div>

      <div className="relative z-10 w-full max-w-7xl mx-auto px-5 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          
          {/* ── Chap taraf: Matnlar va Qidiruv (Geist Black uslubida qalin va zich) ── */}
          <motion.div
            style={{ y: textY }}
            className="lg:col-span-7 space-y-6 lg:space-y-8 relative z-40"
          >
            {/* Silliq och yashil nish (Badge) */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            >
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-green-50 border border-green-100 text-xs font-bold text-green-700 tracking-wider uppercase mb-2 select-none">
                <Sparkles className="text-green-600 animate-pulse" size={11} />
                {t.badge}
              </span>
            </motion.div>

            {/* Sarlavha (Geist Black uslubida o'ta zich, qalin va H1 ko'rinishida) */}
            <h1 className="text-4xl sm:text-5xl lg:text-[72px] leading-[0.95] font-black tracking-tighter flex flex-col gap-y-1.5 select-none">
              <span className="block text-neutral-900">
                <AnimatedRevealText text={t.h1a} delay={0.1} />
              </span>
              <span className="block text-green-700 italic font-medium tracking-tight">
                <AnimatedRevealText text={t.h1b} delay={0.4} />
              </span>
            </h1>

            {/* Kichik sarlavha */}
            <p className="text-sm sm:text-base text-neutral-500 max-w-xl leading-relaxed">
              <AnimatedRevealText text={t.subtitle} delay={0.7} stagger={0.02} />
            </p>

            {/* ── Qidiruv paneli ── */}
            <div className="relative z-50 bg-white rounded-3xl p-2 shadow-xl shadow-green-950/[0.02] border border-neutral-100/70 max-w-2xl">
              <div className="flex flex-col md:flex-row items-center gap-2">
  
                {/* 1. Qidiruv Input (Mobil ekranda tepada to'liq eni bilan turadi) */}
                <div className="flex-1 flex items-center gap-3 px-4 py-3 w-full">
                  <Search className="text-neutral-455 shrink-0" size={18} />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                    placeholder={t.placeholder}
                    className="flex-1 bg-transparent text-lg font-medium placeholder:text-neutral-400 text-neutral-800 focus:outline-none"
                  />
                </div>

                {/* Ajratuvchi chiziq */}
                <div className="hidden md:block w-px bg-neutral-100 my-2 self-stretch" />

                {/* YANGI GURUH: Viloyat tanlash va Qidiruv tugmasini mobil ekranlarda yonma-yon qilish */}
                <div className="flex flex-row items-center gap-2 w-full md:w-auto">
                  
                  {/* 2. Custom City Selector (Mobil ekranda enining 50% qismini oladi) */}
                  <div className="relative flex-1 md:w-56" ref={dropdownRef}>
                    <button
                      onClick={() => setIsCityOpen(!isCityOpen)}
                      className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-neutral-50/50 hover:bg-green-50/50 border border-transparent hover:border-green-100/40 transition-all duration-300"
                    >
                      <div className="flex items-center gap-2.5">
                        <MapPin className="text-green-600 shrink-0" size={16} />
                        <div className="text-left">
                          <p className="text-[10px] font-bold text-neutral-400 uppercase tracking-wide leading-none">{t.city}</p>
                          <p className="font-bold text-neutral-800 text-sm mt-1">{currentCity}</p>
                        </div>
                      </div>
                      <ChevronDown size={14} className={cn("text-neutral-400 transition-transform duration-300", isCityOpen && "rotate-180")} />
                    </button>

                    <AnimatePresence>
                      {isCityOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: 12, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 12, scale: 0.95 }}
                          transition={{ duration: 0.2, ease: "easeOut" }}
                          className="absolute top-[115%] left-0 w-full bg-white rounded-2xl shadow-2xl py-2 border border-neutral-100 z-[100]"
                        >
                          {CITIES.map((c) => (
                            <button
                              key={c.value}
                              onClick={() => {
                                setCity(c.value as City);
                                setIsCityOpen(false);
                              }}
                              className={cn(
                                "w-full text-left px-5 py-2.5 text-sm transition-colors",
                                city === c.value 
                                  ? "bg-green-50 text-green-755 font-bold" 
                                  : "text-neutral-600 hover:bg-neutral-50 hover:text-neutral-800"
                              )}
                            >
                              {c.label}
                            </button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* 3. Qidirish tugmasi (Mobil ekranda qolgan 50% qismni to'ldiradi) */}
                  <div className="flex-1 md:flex-initial">
                    <MagneticButton onClick={handleSearch} className="w-full md:w-auto md:h-12">
                      <span>{t.btn}</span>
                      <ArrowRight size={14} />
                    </MagneticButton>
                  </div>

                </div>
              </div>
            </div>

            {/* ── Dynamic Island "Tez Tanlov" Doki (Cheksiz silliq avto-gorizontal harakatlanuvchi) ── */}
            <motion.div 
              className="flex items-center p-1.5 rounded-2xl shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_8px_30px_rgba(0,0,0,0.04)] backdrop-blur-xl bg-white/75 border border-neutral-100 max-w-full overflow-hidden"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.9, duration: 0.5 }}
            >
              {/* Chap tomondagi statsionar (qimirlamaydigan) yorliq */}
              <span className="text-[10px] font-black text-neutral-450 uppercase tracking-wider px-3 select-none z-10 bg-white/5 opacity-90">
                {t.quick}
              </span>
              <div className="w-[1px] h-3.5 bg-neutral-200/80 mx-1 z-10" />

              {/* Silliq harakatlanuvchi cheksiz tasma qismi (Marquee track) */}
              <div className="flex-1 overflow-hidden relative">
                <motion.div 
                  className="flex items-center gap-1.5 whitespace-nowrap"
                  animate={{ x: [0, "-33.33%"] }}
                  transition={{
                    ease: "linear",
                    duration: 20, // Tezlikni sozlash (soniya qancha kam bo'lsa, tezroq aylanadi)
                    repeat: Infinity,
                  }}
                >
                  {/* Uzilishsiz silliq aylanish uchun massiv 3 marta takrorlandi */}
                  {[...QUICK_CATS, ...QUICK_CATS, ...QUICK_CATS].map((cat, idx) => (
                    <div key={`${cat}-${idx}`} className="flex items-center shrink-0">
                      {idx > 0 && <div className="w-[1px] h-3.5 bg-neutral-200/50 mx-1" />}
                      <Link
                        href={`/catalog?category=${cat}`}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-neutral-655 hover:text-green-700 hover:bg-green-50/70 transition-all duration-300"
                      >
                        <span className="scale-90 opacity-70">{VENDOR_CATEGORY_ICONS[cat]}</span>
                        <span>{t.cats?.[cat] || cat}</span>
                      </Link>
                    </div>
                  ))}
                </motion.div>

                {/* O'ng chetidan rasmlar silliq yo'qolib chiqishi uchun mayin tumanli gradient maska */}
                <div className="absolute top-0 bottom-0 right-0 w-8 bg-gradient-to-l from-white/70 to-transparent pointer-events-none z-25" />
              </div>
            </motion.div>
          </motion.div>

          {/* ── O'ng taraf: INTEGRATSIYA QILINGAN PREMIUM 3D IMAGE RING ── */}
          <motion.div
            style={{ y: imageY }}
            className="lg:col-span-5 relative flex items-center justify-center z-10 w-full h-[400px] lg:h-[500px]"
          >
            {/* Orqa fon porlash effekti */}
            <div className="absolute w-[360px] h-[360px] lg:w-[440px] lg:h-[440px] rounded-full bg-green-500/[0.03] filter blur-3xl pointer-events-none" />

            <ThreeDImageRing 
              images={SLIDES}
              width={260}
              imageDistance={210}
              containerClassName="w-full h-full overflow-visible"
            />
          </motion.div>

        </div>
      </div>

      {/* Wave element */}
      <div className="absolute bottom-0 left-0 right-0 pointer-events-none z-10">
        <svg viewBox="0 0 1440 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto block">
          <path d="M0 48H1440V28C1200 4 960 40 720 22C480 4 240 44 0 24V48Z" fill="#ffffff" />
        </svg>
      </div>
    </section>
  );
}


// ══════════════════════════════════════════════════════════════════════
// 5.  ScrollTimeline (Mukammal yashil to'lqin)
// ══════════════════════════════════════════════════════════════════════

export interface TimelineEvent {
  year: string;
  title: string;
  subtitle?: string;
  description: string;
  icon?: React.ReactNode;
}

export interface ScrollTimelineProps {
  events: TimelineEvent[];
  title?: string;
  subtitle?: string;
  animationOrder?: "sequential" | "staggered" | "simultaneous";
  cardAlignment?: "alternating" | "left" | "right";
  lineColor?: string;
  activeColor?: string;
  progressIndicator?: boolean;
  cardVariant?: "default" | "elevated" | "outlined" | "filled";
  cardEffect?: "none" | "glow" | "shadow" | "bounce";
  parallaxIntensity?: number;
  progressLineWidth?: number;
  progressLineCap?: "round" | "square";
  dateFormat?: "text" | "badge";
  className?: string;
  revealAnimation?: "fade" | "slide" | "scale" | "flip" | "none";
  connectorStyle?: "dots" | "line" | "dashed";
  perspective?: boolean;
  darkMode?: boolean;
  smoothScroll?: boolean;
}

export const ScrollTimeline = ({
  events = [
    {
      year: "01",
      title: "Kategoriyani tanlang",
      description: "13 ta kategoriyadan kerakli mutaxassisni toping — fotograf, boshlovchi, videograf va boshqalar.",
      icon: <Search className="h-4 w-4 text-green-600" />
    },
    {
      year: "02",
      title: "Profillarni solishtiring",
      description: "Narx, reyting, portfolio va sharhlar asosida eng yaxshisini tanlang. Filterlar yordam beradi.",
      icon: <SlidersHorizontal className="h-4 w-4 text-green-600" />
    },
    {
      year: "03",
      title: "To'g'ridan-to'g'ri bog'laning",
      description: "Telefon yoki Telegram orqali bevosita muloqot qiling. Hech qanday vositachi yo'q.",
      icon: <PhoneCall className="h-4 w-4 text-green-600" />
    },
    {
      year: "04",
      title: "Sharh qoldiring",
      description: "To'ydan keyin sharh yozing. Bu boshqa juftliklarning to'g'ri tanlov qilishiga yordam beradi.",
      icon: <Star className="h-4 w-4 text-green-600" />
    }
  ],
  title = "Qanday ishlaydi?",
  subtitle = "4 oddiy qadam bilan orzu to'yingizni rejalashtiring",
  animationOrder = "sequential",
  cardAlignment = "alternating",
  lineColor = "bg-green-100",
  activeColor = "bg-green-600",
  progressIndicator = true,
  cardVariant = "default",
  cardEffect = "shadow",
  parallaxIntensity = 0.15,
  progressLineWidth = 3,
  progressLineCap = "round",
  dateFormat = "badge",
  revealAnimation = "fade",
  className = "",
  connectorStyle = "line",
  perspective = false,
  darkMode = false,
}: ScrollTimelineProps) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const timelineRefs = useRef<(HTMLDivElement | null)[]>([]);
  const { scrollYProgress } = useScroll({
    target: scrollRef,
    offset: ["start start", "end end"],
  });
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001,
  });
  const progressHeight = useTransform(smoothProgress, [0, 1], ["0%", "100%"]);
  
  useEffect(() => {
    const unsubscribe = scrollYProgress.onChange((v) => {
      const newIndex = Math.floor(v * events.length);
      if (newIndex !== activeIndex && newIndex >= 0 && newIndex < events.length) {
        setActiveIndex(newIndex);
      }
    });
    return () => unsubscribe();
  }, [scrollYProgress, events.length, activeIndex]);

  const getCardVariants = (index: number) => {
    const baseDelay = animationOrder === "simultaneous" ? 0 : animationOrder === "staggered" ? index * 0.15 : index * 0.2;
    const initialStates = {
      fade: { opacity: 0, y: 30 },
      slide: {
        x: cardAlignment === "left" ? -100 : cardAlignment === "right" ? 100 : index % 2 === 0 ? -100 : 100,
        opacity: 0,
      },
      scale: { scale: 0.8, opacity: 0 },
      flip: { rotateY: 90, opacity: 0 },
      none: { opacity: 1 },
    };
    return {
      initial: initialStates[revealAnimation],
      whileInView: {
        opacity: 1,
        y: 0,
        x: 0,
        scale: 1,
        rotateY: 0,
        transition: {
          duration: 0.7,
          delay: baseDelay,
          ease: [0.25, 0.1, 0.25, 1.0] as [number, number, number, number],
        },
      },
      viewport: { once: false, margin: "-100px" },
    };
  };

  const getConnectorClasses = () => {
    const baseClasses = cn("absolute left-1/2 transform -translate-x-1/2", lineColor);
    const widthStyle = `w-[${progressLineWidth}px]`;
    switch (connectorStyle) {
      case "dots":
        return cn(baseClasses, "w-1 rounded-full");
      case "dashed":
        return cn(
          baseClasses,
          widthStyle,
          `[mask-image:linear-gradient(to_bottom,black_33%,transparent_33%,transparent_66%,black_66%)] [mask-size:1px_12px]`
        );
      case "line":
      default:
        return cn(baseClasses, widthStyle);
    }
  };

  const getCardClasses = (index: number) => {
    const baseClasses = "relative z-30 rounded-3xl transition-all duration-300";
    const variantClasses = {
      default: "bg-white border border-neutral-100 shadow-sm",
      elevated: "bg-white border border-neutral-100 shadow-md",
      outlined: "bg-white/50 backdrop-blur border-2 border-green-500/20",
      filled: "bg-green-50 border border-green-200/50",
    };
    const effectClasses = {
      none: "",
      glow: "hover:shadow-[0_0_15px_rgba(34,197,94,0.4)]",
      shadow: "hover:shadow-xl hover:shadow-green-950/[0.03] hover:-translate-y-1.5",
      bounce: "hover:scale-[1.03] hover:shadow-md active:scale-[0.97]",
    };
    const alignmentClassesDesktop =
      cardAlignment === "alternating"
        ? index % 2 === 0
          ? "lg:mr-[calc(50%+20px)]"
          : "lg:ml-[calc(50%+20px)]"
        : cardAlignment === "left"
        ? "lg:mr-auto lg:ml-0"
        : "lg:ml-auto lg:mr-0";
    return cn(
      baseClasses,
      variantClasses[cardVariant],
      effectClasses[cardEffect],
      alignmentClassesDesktop,
      "w-full lg:w-[calc(50%-40px)]"
    );
  };

  return (
    <div
      ref={scrollRef}
      className={cn(
        "relative min-h-screen w-full overflow-hidden py-12 lg:py-24 bg-[#FAF9F6] border-b border-[#E1E6E1]/70",
        darkMode ? "bg-zinc-950 text-white" : "",
        className
      )}
    >
      <div className="text-center pb-16 px-4">
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-green-50 border border-green-100 text-xs font-bold text-green-700 tracking-wider uppercase mb-4 select-none">
          <Sparkles className="text-green-600 animate-pulse" size={11} />
          Jarayon
        </span>
        <h2 className="font-serif text-3xl md:text-5xl font-black mb-4 text-neutral-900 tracking-tight">{title}</h2>
        <p className="font-sans text-sm md:text-base text-neutral-500 max-w-lg mx-auto">
          {subtitle}
        </p>
      </div>

      <div className="relative max-w-5xl mx-auto px-5 pb-16">
        <div className="relative mx-auto">
          <div className={cn(getConnectorClasses(), "h-full absolute top-0 z-10")} />
          
          {progressIndicator && (
            <>
              {/* Filled progress line */}
              <motion.div
                className="absolute top-0 z-10"
                style={{
                  height: progressHeight,
                  width: progressLineWidth,
                  left: "50%",
                  transform: "translateX(-50%)",
                  borderRadius: progressLineCap === "round" ? "9999px" : "0px",
                  background: `linear-gradient(to bottom, #86efac, #22c55e, #15803d)`,
                  boxShadow: `0 0 15px rgba(34,197,94,0.4)`,
                }}
              />
              {/* Traveling glow comet */}
              <motion.div
                className="absolute z-20"
                style={{
                  top: progressHeight,
                  left: "50%",
                  translateX: "-50%",
                  translateY: "-50%",
                }}
              >
                <motion.div
                  className="w-5 h-5 rounded-full"
                  style={{
                    background: "radial-gradient(circle, rgba(34,197,94,0.9) 0%, rgba(22,163,74,0.5) 40%, rgba(22,163,74,0) 70%)",
                    boxShadow: `
                      0 0 15px 4px rgba(34, 197, 94, 0.6),
                      0 0 25px 8px rgba(22, 163, 74, 0.4)
                    `,
                  }}
                  animate={{ scale: [1, 1.3, 1] }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                />
              </motion.div>
            </>
          )}

          <div className="relative z-20">
            {events.map((event, index) => {
              const yOffset = useTransform(
                smoothProgress,
                [0, 1],
                [parallaxIntensity * 80, -parallaxIntensity * 80]
              );
              return (
                <div
                  key={index}
                  ref={(el) => {
                    timelineRefs.current[index] = el;
                  }}
                  className={cn(
                    "relative flex items-center mb-16 py-4 flex-col lg:flex-row",
                    cardAlignment === "alternating"
                      ? index % 2 === 0
                        ? "lg:justify-start"
                        : "lg:flex-row-reverse lg:justify-start"
                      : cardAlignment === "left"
                      ? "lg:justify-start"
                      : "lg:flex-row-reverse lg:justify-start"
                  )}
                >
                  {/* Indicator bullet */}
                  <div className="absolute top-1/2 transform -translate-y-1/2 z-30 left-1/2 -translate-x-1/2">
                    <motion.div
                      className={cn(
                        "w-7 h-7 rounded-full border-4 bg-white flex items-center justify-center transition-colors duration-300",
                        index <= activeIndex ? "border-green-600" : "border-neutral-200"
                      )}
                      animate={
                        index <= activeIndex
                          ? {
                              scale: [1, 1.25, 1],
                              boxShadow: [
                                "0 0 0px rgba(34,197,94,0)",
                                "0 0 12px rgba(34,197,94,0.5)",
                                "0 0 0px rgba(34,197,94,0)",
                              ],
                            }
                          : {}
                      }
                      transition={{ duration: 0.8, repeat: Infinity, repeatDelay: 3.5, ease: "easeInOut" }}
                    />
                  </div>

                  {/* Card wrapper */}
                  <motion.div
                    className={cn(getCardClasses(index), "mt-12 lg:mt-0")}
                    variants={getCardVariants(index)}
                    initial="initial"
                    whileInView="whileInView"
                    viewport={{ once: false, margin: "-100px" }}
                    style={parallaxIntensity > 0 ? { y: yOffset } : undefined}
                  >
                    <LocalCard>
                      <LocalCardContent>
                        {dateFormat === "badge" ? (
                          <div className="flex items-center mb-3">
                            <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center mr-3">
                              {event.icon || <Calendar className="h-4 w-4 text-green-600" />}
                            </div>
                            <span className="text-sm font-black text-green-700 tracking-wider">
                              {event.year}
                            </span>
                          </div>
                        ) : (
                          <p className="text-lg font-black text-green-600 mb-2">
                            {event.year}
                          </p>
                        )}
                        <h3 className="text-xl font-bold text-neutral-850 mb-1.5 leading-none">
                          {event.title}
                        </h3>
                        {event.subtitle && (
                          <p className="text-neutral-500 font-semibold mb-2 text-xs">
                            {event.subtitle}
                          </p>
                        )}
                        <p className="text-neutral-500 text-sm leading-relaxed">
                          {event.description}
                        </p>
                      </LocalCardContent>
                    </LocalCard>
                  </motion.div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};