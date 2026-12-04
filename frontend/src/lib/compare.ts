"use client";

import { useCallback, useSyncExternalStore } from "react";

/** Solishtirish roʻyxati: eng koʻpi bilan 3 ta vendor (slug). Faqat shu brauzer sessiyasida saqlanadi. */
export const COMPARE_MAX = 3;
const KEY = "tuylar.compare";
const EMPTY: string[] = [];

let cache: string[] = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded) return;
  loaded = true;
  try {
    const raw = JSON.parse(sessionStorage.getItem(KEY) ?? "[]");
    if (Array.isArray(raw)) cache = raw.filter((x) => typeof x === "string").slice(0, COMPARE_MAX);
  } catch {
    /* sessionStorage yoʻq boʻlsa xotirada ishlaydi */
  }
}

function set(next: string[]) {
  cache = next;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  load();
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function useCompare() {
  const slugs = useSyncExternalStore(
    subscribe,
    () => {
      load();
      return cache;
    },
    () => EMPTY,
  );
  const toggle = useCallback((slug: string) => {
    if (cache.includes(slug)) set(cache.filter((s) => s !== slug));
    else if (cache.length < COMPARE_MAX) set([...cache, slug]);
  }, []);
  const remove = useCallback((slug: string) => set(cache.filter((s) => s !== slug)), []);
  const clear = useCallback(() => set(EMPTY), []);
  return { slugs, toggle, remove, clear, full: slugs.length >= COMPARE_MAX };
}
