1. Venue (To'yxonalar ob'ekti)
JSON
{
  "id": "uuid",
  "name": "Yulduz Restorani",
  "category": "restaurant", // restaurant, loft, shater, etc.
  "price_per_person": 350000, // Faqat so'mda
  "capacity": { "min": 100, "max": 500 },
  "address": "Toshkent sh., Chilonzor 5-kvartal",
  "rating": 4.8,
  "features": ["parking", "ac", "wifi", "separate_osh_hall"],
  "images": ["url1", "url2"]
}
2. UserBudget (Byudjet kalkulyatori uchun)
JSON
{
  "total_budget": 100000000, // 100 mln so'm
  "expenses": [
    {
      "category": "Venue",
      "planned": 55000000,
      "paid": 5000000,
      "remains": 50000000,
      "status": "partial_paid"
    }
  ]
}
3. Guest (Mehmonlar mantiqi)
JSON
{
  "id": "uuid",
  "full_name": "Ibrohimov Shohrux",
  "side": "groom", // groom (kuyov) yoki bride (kelin)
  "category": "friends",
  "status": "confirmed", // confirmed, pending, declined
  "table_number": 12,
  "plus_ones": 1
}
4. SitemakerConfig (Taklifnoma sayti sozlamalari)
JSON
{
  "template_id": "minimalist_01",
  "colors": { "primary": "#B8860B", "background": "#FFFFFF" },
  "music_url": "audio_link",
  "content": {
    "groom_name": "Shohrux",
    "bride_name": "Zuhra",
    "wedding_date": "2026-09-20",
    "location_coords": "41.3110, 69.2405"
  }
}
Nega bu fayl hozir muhim?
Claude uchun: Claude database-schema.mdni o'qigach, "Aha, price_per_person raqam bo'lishi kerak, category esa cheklangan variantlardan iborat ekan" deb tushunadi va xatosiz kod yozadi.

Keyinchalik Backend uchun: Qachonki backend yozishga o'tsak, bizda tayyor "Xarita" bo'ladi.

Mock Data: Sahifalarni bo'sh ko'rmasligimiz uchun Claude ushbu schema asosida avtomatik "JSON server" yoki soxta massivlar yaratib beradi.