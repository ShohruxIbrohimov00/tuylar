"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Qayta yuborish taymeri. Tugash vaqtiga qarab hisoblanadi: telefon ekrani oʻchib,
 * interval toʻxtab qolsa ham qaytganda toʻgʻri qiymat koʻrinadi.
 */
export function useCountdown() {
  const [deadline, setDeadline] = useState(0);
  const [left, setLeft] = useState(0);

  const start = useCallback((seconds: number) => {
    setDeadline(Date.now() + seconds * 1000);
    setLeft(seconds);
  }, []);

  useEffect(() => {
    if (!deadline) return;
    const timer = setInterval(() => {
      const next = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setLeft(next);
      if (next === 0) clearInterval(timer);
    }, 500);
    return () => clearInterval(timer);
  }, [deadline]);

  return [left, start] as const;
}
