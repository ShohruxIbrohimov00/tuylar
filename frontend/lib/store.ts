import { create } from "zustand";
import { persist } from "zustand/middleware";
import { User, City, Locale } from "@/types";

// ─── Auth Store ───────────────────────────────
interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  setUser: (user: User) => void;
  setToken: (token: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      setUser: (user) => set({ user, isAuthenticated: true }),
      setToken: (token) => set({ token }),
      logout: () => set({ user: null, token: null, isAuthenticated: false }),
    }),
    {
      name: "tuylar-auth",
      partialize: (state) => ({ token: state.token, user: state.user }),
    }
  )
);

// ─── App Store (locale, city, etc.) ──────────
interface AppState {
  locale: Locale;
  city: City;
  setLocale: (locale: Locale) => void;
  setCity: (city: City) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      locale: "uz",
      city: "toshkent",
      setLocale: (locale) => set({ locale }),
      setCity: (city) => set({ city }),
    }),
    {
      name: "tuylar-app",
    }
  )
);

// ─── Favorites Store ──────────────────────────
interface FavoritesState {
  ids: Set<string>;
  toggle: (id: string) => void;
  has: (id: string) => boolean;
  clear: () => void;
}

export const useFavoritesStore = create<FavoritesState>()(
  persist(
    (set, get) => ({
      ids: new Set<string>(),
      toggle: (id) =>
        set((state) => {
          const next = new Set(state.ids);
          if (next.has(id)) next.delete(id);
          else next.add(id);
          return { ids: next };
        }),
      has: (id) => get().ids.has(id),
      clear: () => set({ ids: new Set() }),
    }),
    {
      name: "tuylar-favorites",
      partialize: (state) => ({ ids: Array.from(state.ids) }),
      merge: (persisted: unknown, current) => ({
        ...current,
        ids: new Set((persisted as { ids: string[] })?.ids || []),
      }),
    }
  )
);

// ─── Modal / UI Store ─────────────────────────
interface UIState {
  isMobileMenuOpen: boolean;
  isAuthModalOpen: boolean;
  isCityPickerOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
  setAuthModalOpen: (open: boolean) => void;
  setCityPickerOpen: (open: boolean) => void;
}

export const useUIStore = create<UIState>((set) => ({
  isMobileMenuOpen: false,
  isAuthModalOpen: false,
  isCityPickerOpen: false,
  setMobileMenuOpen: (open) => set({ isMobileMenuOpen: open }),
  setAuthModalOpen: (open) => set({ isAuthModalOpen: open }),
  setCityPickerOpen: (open) => set({ isCityPickerOpen: open }),
}));
