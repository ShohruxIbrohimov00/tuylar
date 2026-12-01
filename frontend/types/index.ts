// ============================================
// TUYLAR.UZ — Global Types
// ============================================

export type Locale = "uz" | "ru";

export type City =
  | "toshkent"
  | "samarqand"
  | "buxoro"
  | "namangan"
  | "andijon"
  | "fargona"
  | "navoiy"
  | "qashqadaryo"
  | "surxondaryo"
  | "jizzax"
  | "sirdaryo"
  | "xorazm"
  | "qoraqalpogiston";

// ─── Vendor / Mutaxassis ─────────────────────
export type VendorCategory =
  | "toastmaster"      // Boshlovchi
  | "photographer"     // Fotograf
  | "videographer"     // Videograf
  | "reelsmaker"       // Reelsmaker
  | "stylist"          // Stilist / Makiyajchi
  | "cover_band"       // Kaver-guruh
  | "confectioner"     // Qandolatchi
  | "show_program"     // Shou-dastur
  | "choreographer"    // Xoreograf
  | "dj"               // DJ
  | "dress"            // Kelin libosi
  | "decor"            // Dekor
  | "invitation";      // Taklifnomalar

export type VendorStatus = "active" | "pending" | "suspended";

export interface Vendor {
  id: string;
  slug: string;
  name: string;
  category: VendorCategory;
  city: City;
  avatar: string;
  banner?: string;
  rating: number;
  reviewCount: number;
  priceFrom: number;
  priceTo?: number;
  currency: "UZS" | "USD";
  about: {
    uz: string;
    ru: string;
  };
  services: VendorService[];
  gallery: GalleryItem[];
  socialLinks: SocialLinks;
  phone: string;
  isVerified: boolean;
  homeVisit: boolean;
  status: VendorStatus;
  createdAt: string;
}

export interface VendorService {
  id: string;
  name: { uz: string; ru: string };
  price: number;
  unit: "per_event" | "per_hour" | "per_person";
  description?: { uz: string; ru: string };
}

export interface GalleryItem {
  id: string;
  url: string;
  type: "image" | "video" | "reel";
  thumbnail?: string;
  duration?: number; // seconds
  quality?: "4K" | "FHD" | "HD";
}

export interface SocialLinks {
  telegram?: string;
  instagram?: string;
  youtube?: string;
  tiktok?: string;
}

// ─── Venue / To'y joylari ────────────────────
export type VenueType =
  | "restaurant"    // Restoran
  | "tent"          // Chodir
  | "veranda"       // Veranda
  | "hotel"         // Otel
  | "country_club"  // Zagorodniy klub
  | "loft"          // Loft
  | "yacht_club"    // Yacht-klub
  | "mansion";      // Osobnyak

export interface Venue {
  id: string;
  slug: string;
  name: string;
  type: VenueType;
  city: City;
  address: { uz: string; ru: string };
  coordinates?: { lat: number; lng: number };
  coverImage: string;
  gallery: string[];
  capacity: {
    min: number;
    max: number;
  };
  pricePerPerson?: number;
  priceFlat?: number;
  currency: "UZS" | "USD";
  rating: number;
  reviewCount: number;
  about: { uz: string; ru: string };
  amenities: VenueAmenity[];
  eventFlow?: EventFlowStep[];
  rooms?: HotelRoom[];
  isVerified: boolean;
  parkingSlots?: number;
}

export interface VenueAmenity {
  id: string;
  icon: string;
  label: { uz: string; ru: string };
}

export interface EventFlowStep {
  time: string;
  title: { uz: string; ru: string };
  location: { uz: string; ru: string };
  icon: string;
}

export interface HotelRoom {
  type: "standard" | "deluxe" | "suite";
  count: number;
  pricePerNight: number;
  capacity: number;
}

// ─── Planner / To'y rejashtiruvchi ──────────
export interface Wedding {
  id: string;
  userId: string;
  brideName: string;
  groomName: string;
  date: string; // ISO
  city: City;
  guestCount: number;
  budget: number;
  currency: "UZS" | "USD";
  checklist: ChecklistItem[];
  bookedVendors: BookedVendor[];
  bookedVenue?: string; // venue id
  notes: string;
  createdAt: string;
}

export interface ChecklistItem {
  id: string;
  category: string;
  title: { uz: string; ru: string };
  dueWeeksBefore: number;
  isDone: boolean;
  vendorId?: string;
}

export interface BookedVendor {
  vendorId: string;
  category: VendorCategory;
  price: number;
  status: "inquiry" | "confirmed" | "paid" | "cancelled";
  notes?: string;
}

// ─── Review ──────────────────────────────────
export interface Review {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  targetId: string;
  targetType: "vendor" | "venue";
  rating: number;
  text: { uz?: string; ru?: string };
  photos?: string[];
  weddingDate: string;
  createdAt: string;
  isVerified: boolean;
}

// ─── User ─────────────────────────────────────
export interface User {
  id: string;
  name: string;
  email?: string;
  phone: string;
  avatar?: string;
  city?: City;
  role: "couple" | "vendor" | "admin";
  wedding?: Wedding;
  favorites: string[]; // vendor/venue ids
  createdAt: string;
}

// ─── Catalog / Filters ───────────────────────
export interface CatalogFilters {
  category?: VendorCategory;
  city?: City;
  priceFrom?: number;
  priceTo?: number;
  rating?: number;
  homeVisit?: boolean;
  sortBy?: "rating" | "price_asc" | "price_desc" | "newest";
  page?: number;
  limit?: number;
}

export interface VenueCatalogFilters {
  type?: VenueType;
  city?: City;
  capacityMin?: number;
  capacityMax?: number;
  priceFrom?: number;
  priceTo?: number;
  amenities?: string[];
  sortBy?: "rating" | "price_asc" | "price_desc";
  page?: number;
  limit?: number;
}

// ─── API Response ─────────────────────────────
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, string>;
}

// ─── Invitation ───────────────────────────────
export interface Invitation {
  id: string;
  templateId: string;
  userId: string;
  brideName: string;
  groomName: string;
  weddingDate: string;
  venue: string;
  time: string;
  customMessage?: { uz?: string; ru?: string };
  qrCode?: string;
  viewCount: number;
  createdAt: string;
}
