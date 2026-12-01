// app/page.tsx — Asosiy Bosh Sahifa (Root `/`)

import { HeroSection } from "@/components/sections/HeroSection";
import { CategoriesSection } from "@/components/sections/CategoriesSection";
import { FeaturedVendors } from "@/components/sections/FeaturedVendors";
import { FeaturedVenues } from "@/components/sections/FeaturedVenues";
import { HowItWorks } from "@/components/sections/HowItWorks";
import { Testimonials } from "@/components/sections/Testimonials";
import { ForVendorsCTA } from "@/components/sections/ForVendorsCTA";

export default function HomePage() {
  return (
    <>
      {/* 1. Birinchi kirish bloki va tezkor qidiruv */}
      <HeroSection />

      {/* 2. Xizmat turlari (Kategoriyalar) */}
      <CategoriesSection />

      {/* 3. Tanlangan/Tavsiya etilgan mutaxassislar */}
      <FeaturedVendors />

      {/* 4. Mashhur to'yxonalar va to'y joylari */}
      <FeaturedVenues />

      {/* 5. Platforma qanday ishlashi haqida yo'riqnoma */}
      <HowItWorks />

      {/* 6. Haqiqiy juftliklar sharhlari */}
      <Testimonials />

    </>
  );
}