import type { Schemas } from "@/lib/api/client";

/** Kunning qismlari: nahorgi osh (ertalab), abet (kunduzi), kechki (kechqurun). */
export type Slot = "morning" | "afternoon" | "evening";
export const SLOTS: readonly Slot[] = ["morning", "afternoon", "evening"];

export type BusyDay = Schemas["BusyDay"];

/** `YYYY-MM-DD` → band qismlar to'plami */
export function busyMap(days: readonly BusyDay[] | undefined): Map<string, Set<Slot>> {
  return new Map((days ?? []).map((d) => [d.date, new Set<Slot>(d.slots)]));
}
