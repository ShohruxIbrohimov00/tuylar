import { HeroSection } from "@/components/sections/HeroSection";
import { CategoriesSection } from "@/components/sections/CategoriesSection";
import { FeaturedVendors } from "@/components/sections/FeaturedVendors";
import { FeaturedVenues } from "@/components/sections/FeaturedVenues";
import { HowItWorks } from "@/components/sections/HowItWorks";
import { Testimonials } from "@/components/sections/Testimonials";
import { ForVendorsCTA } from "@/components/sections/ForVendorsCTA";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Tuylar.uz — O'zbekistondagi eng yaxshi to'y xizmatlari",
  description:
    "O'zbekistondagi eng yaxshi to'y mutaxassislari va joylari. 1200+ tasdiqlangan fotograf, videograf, toastmaster, to'yxona.",
};

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <CategoriesSection />
      <FeaturedVendors />
      <HowItWorks />
      <FeaturedVenues />
      <Testimonials />
      <ForVendorsCTA />
    </>
  );
}
