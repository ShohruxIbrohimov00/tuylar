import { Bloom, Leaf, type Tone } from "@/components/art/flowers";

const BLOOMS: [number, number, number, Tone][] = [
  [200, 150, 52, "blush"],
  [132, 176, 40, "cream"],
  [268, 174, 42, "peach"],
  [166, 104, 34, "coral"],
  [244, 108, 36, "cream"],
  [206, 212, 38, "rose"],
  [106, 126, 26, "rose"],
  [300, 126, 24, "blush"],
  [150, 226, 28, "peach"],
  [262, 230, 26, "coral"],
  [204, 68, 22, "blush"],
];

/** Kelin guldastasi va ikki uzuk */
export function Bouquet({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden focusable="false">
      <circle cx="200" cy="190" r="168" fill="#ffffff" opacity="0.55" />
      <circle cx="200" cy="190" r="128" fill="#ffffff" opacity="0.6" />
      {[200, 225, 250, 150, 125, 335, 305, 25, 55].map((turn, i) => (
        <Leaf key={turn} x={200} y={175} size={150 - (i % 3) * 14} turn={turn - 10} shade={i % 2 ? "#9bbfa4" : "#7fa58a"} />
      ))}
      <g stroke="#6f9779" strokeWidth="7" strokeLinecap="round" fill="none">
        <path d="M182 240 L214 350" />
        <path d="M200 238 L200 356" />
        <path d="M220 240 L186 350" />
      </g>
      {BLOOMS.map(([x, y, r, tone]) => (
        <Bloom key={`${x}-${y}`} x={x} y={y} r={r} tone={tone} turn={(x + y) % 60} />
      ))}
      {/* Lenta */}
      <path d="M176 270h48v26h-48z" fill="#02a2fe" />
      <path d="M196 292l-30 58 16-4 10 14 14-62zM206 292l22 62 8-15 16 3-32-54z" fill="#02a2fe" opacity="0.85" />
      {/* Uzuklar */}
      <g fill="none" stroke="#7fc4ee" strokeWidth="6">
        <circle cx="304" cy="300" r="24" />
        <circle cx="332" cy="312" r="24" />
      </g>
      <path d="M304 262l10 10-10 10-10-10z" fill="#bfe6ff" stroke="#6cc3f5" strokeWidth="2" />
    </svg>
  );
}
