import {
  Cormorant_Garamond,
  Inter,
  Lora,
  Manrope,
  Marck_Script,
  Montserrat,
  Nunito,
  Playfair_Display,
} from "next/font/google";

// Backend ruxsat bergan 8 ta shrift. Hammasida kirill bor (rus tilidagi taklifnomalar uchun).
// next/font parametrlari oʻzgaruvchi emas, toʻgʻridan-toʻgʻri yozilishi shart.
const playfair = Playfair_Display({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--f-playfair", display: "swap" });
const cormorant = Cormorant_Garamond({
  subsets: ["latin", "latin-ext", "cyrillic"],
  variable: "--f-cormorant",
  weight: ["400", "600", "700"],
  display: "swap",
});
const lora = Lora({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--f-lora", display: "swap" });
const marck = Marck_Script({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--f-marck", weight: "400", display: "swap" });
const montserrat = Montserrat({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--f-montserrat", display: "swap" });
const inter = Inter({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--f-inter", display: "swap" });
const nunito = Nunito({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--f-nunito", display: "swap" });
const manrope = Manrope({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--f-manrope-inv", display: "swap" });

export const INVITATION_FONT_CLASS = [playfair, cormorant, lora, marck, montserrat, inter, nunito, manrope]
  .map((f) => f.variable)
  .join(" ");

export const FONT_NAMES = [
  "Playfair Display",
  "Cormorant Garamond",
  "Lora",
  "Marck Script",
  "Montserrat",
  "Inter",
  "Nunito",
  "Manrope",
] as const;

const VARS: Record<string, string> = {
  "Playfair Display": "--f-playfair",
  "Cormorant Garamond": "--f-cormorant",
  Lora: "--f-lora",
  "Marck Script": "--f-marck",
  Montserrat: "--f-montserrat",
  Inter: "--f-inter",
  Nunito: "--f-nunito",
  Manrope: "--f-manrope-inv",
};

/** CSS `font-family` qiymati; nomaʼlum nom boʻlsa tizim shrifti */
export function fontFamily(name: string | undefined, fallback: "serif" | "sans-serif"): string {
  const v = name ? VARS[name] : undefined;
  return v ? `var(${v}), ${fallback}` : fallback;
}
