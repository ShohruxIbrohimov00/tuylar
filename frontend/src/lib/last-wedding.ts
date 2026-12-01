/** Oxirgi ochilgan toʻy: kirgandan keyin oʻsha ochiladi. Faqat ID saqlanadi. */
const KEY = "tuylar-last-wedding";

export function readLastWedding(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null; // xotira bloklangan (maxfiy rejim)
  }
}

export function saveLastWedding(id: string): void {
  try {
    localStorage.setItem(KEY, id);
  } catch {
    // eslab qolish shart emas
  }
}
