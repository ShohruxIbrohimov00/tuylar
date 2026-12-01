import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Brand palette — warm ivory + deep charcoal + gold
        gold: {
          DEFAULT: "#B8860B",
          light: "#D4A017",
          pale: "#F5E6C8",
          50: "#FFFDF5",
          100: "#FFF8E1",
          200: "#FFECB3",
          300: "#FFD54F",
          400: "#FFCA28",
          500: "#B8860B",
          600: "#9A6F08",
          700: "#7D5906",
          800: "#5F4204",
          900: "#3D2B02",
        },
        ivory: {
          DEFAULT: "#FAF7F2",
          dark: "#F0EAE0",
        },
        charcoal: {
          DEFAULT: "#1C1C1C",
          soft: "#2D2D2D",
          muted: "#4A4A4A",
        },
        blush: {
          DEFAULT: "#F4C2C2",
          light: "#FDE8E8",
          deep: "#E8A0A0",
        },
        sage: {
          DEFAULT: "#87A878",
          light: "#B8D4AC",
        },
      },
      fontFamily: {
        display: ["'Cormorant Garamond'", "Georgia", "serif"],
        body: ["'Jost'", "sans-serif"],
        mono: ["'JetBrains Mono'", "monospace"],
      },
      fontSize: {
        "2xs": ["0.625rem", { lineHeight: "1rem" }],
      },
      spacing: {
        "safe-bottom": "env(safe-area-inset-bottom)",
        "18": "4.5rem",
        "22": "5.5rem",
        "88": "22rem",
        "128": "32rem",
      },
      borderRadius: {
        "4xl": "2rem",
        "5xl": "2.5rem",
      },
      boxShadow: {
        gold: "0 4px 24px rgba(184, 134, 11, 0.15)",
        "gold-lg": "0 8px 40px rgba(184, 134, 11, 0.25)",
        card: "0 2px 16px rgba(28, 28, 28, 0.08)",
        "card-hover": "0 8px 32px rgba(28, 28, 28, 0.14)",
        glass: "0 8px 32px rgba(28, 28, 28, 0.06), inset 0 1px 0 rgba(255,255,255,0.6)",
      },
      backgroundImage: {
        "grain": "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.04'/%3E%3C/svg%3E\")",
        "gold-gradient": "linear-gradient(135deg, #B8860B 0%, #D4A017 50%, #B8860B 100%)",
        "ivory-gradient": "linear-gradient(180deg, #FAF7F2 0%, #F0EAE0 100%)",
        "hero-pattern": "radial-gradient(ellipse at 20% 50%, rgba(184,134,11,0.08) 0%, transparent 60%), radial-gradient(ellipse at 80% 20%, rgba(244,194,194,0.12) 0%, transparent 50%)",
      },
      animation: {
        "fade-up": "fadeUp 0.6s ease forwards",
        "fade-in": "fadeIn 0.4s ease forwards",
        "slide-in-left": "slideInLeft 0.5s ease forwards",
        "slide-in-right": "slideInRight 0.5s ease forwards",
        "float": "float 6s ease-in-out infinite",
        "shimmer": "shimmer 2s linear infinite",
      },
      keyframes: {
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(20px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideInLeft: {
          "0%": { opacity: "0", transform: "translateX(-20px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        slideInRight: {
          "0%": { opacity: "0", transform: "translateX(20px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-10px)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      backdropBlur: {
        xs: "2px",
      },
    },
  },
  plugins: [],
};

export default config;
