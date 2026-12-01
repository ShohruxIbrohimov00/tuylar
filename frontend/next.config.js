/** @type {import('next').NextConfig} */
const withPWA = require("next-pwa")({
  dest: "public",
  register: true,
  skipWaiting: true,
  disable: process.env.NODE_ENV === "development",
});

const nextConfig = {
  images: {
    // Mahalliy dev rejimda ulanish vaqti tugashini (timeout) oldini olish uchun unoptimized yoqiladi
    unoptimized: process.env.NODE_ENV === "development",
    remotePatterns: [
      { protocol: "https", hostname: "**.tuylar.uz" },
      { protocol: "https", hostname: "images.unsplash.com", port: "", pathname: "/**" },
      { protocol: "https", hostname: "cdn.tuylar.uz", port: "", pathname: "/**" },
    ],
  },
  experimental: {
    optimizeCss: true,
  },
};

module.exports = withPWA(nextConfig);