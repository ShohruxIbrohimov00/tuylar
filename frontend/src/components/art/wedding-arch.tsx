import { Bloom, Leaf, type Tone } from "@/components/art/flowers";

const TONES: Tone[] = ["blush", "cream", "rose", "peach", "coral"];

// Arka boʻylab gullar: chap ustun, yuqori toʻsin, oʻng ustun
const GARLAND: [number, number][] = [
  ...[236, 212, 188, 164, 140, 116].map((y): [number, number] => [140, y]),
  ...[140, 162, 184, 206, 228, 250, 260].map((x): [number, number] => [x, 96]),
  ...[116, 140, 164, 188, 212, 236].map((y): [number, number] => [260, y]),
];

const LIGHTS: [number, number][] = [
  [30, 30], [52, 58], [76, 40], [98, 66], [302, 62], [324, 38], [348, 56], [370, 28], [118, 36], [282, 34],
];

function Table({ x, y, w }: { x: number; y: number; w: number }) {
  return (
    <g>
      <path d={`M${x} ${y}h${w}l6 34h-${w + 12}z`} fill="#fdf6f1" />
      <rect x={x} y={y - 3} width={w} height="5" rx="2.5" fill="#ffffff" />
      {[0.22, 0.5, 0.78].map((p) => (
        <g key={p}>
          <rect x={x + w * p - 1.5} y={y - 13} width="3" height="10" rx="1.5" fill="#fff3e2" />
          <ellipse cx={x + w * p} cy={y - 16} rx="2.4" ry="4" fill="#ffc95c" />
        </g>
      ))}
      <Bloom x={x + w * 0.36} y={y - 8} r={7} tone="blush" />
      <Bloom x={x + w * 0.64} y={y - 8} r={7} tone="rose" />
    </g>
  );
}

/** Koʻk osmon ostidagi toʻy arkasi. `preserveAspectRatio` bilan har qanday oʻlchamni toʻldiradi. */
export function WeddingArch({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 320" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden focusable="false">
      <defs>
        <linearGradient id="arch-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7fb8e4" />
          <stop offset="0.55" stopColor="#c9def0" />
          <stop offset="0.82" stopColor="#e4f4ff" />
          <stop offset="1" stopColor="#f4faff" />
        </linearGradient>
      </defs>
      <rect width="400" height="320" fill="url(#arch-sky)" />
      <circle cx="200" cy="198" r="34" fill="#ffffff" opacity="0.9" />
      <rect y="198" width="400" height="30" fill="#78a9c9" />
      <rect y="226" width="400" height="94" fill="#e3eef6" />
      <path d="M172 226h56l54 94H118z" fill="#f7fbfe" />

      {/* Pardalar */}
      <path d="M0 0h118C96 40 70 78 40 120 28 170 30 220 22 320H0z" fill="#ffffff" opacity="0.88" />
      <path d="M0 0h70C58 70 44 110 40 120 56 180 62 236 70 262H0z" fill="#e6f1fa" opacity="0.8" />
      <path d="M400 0H282c22 40 48 78 78 120 12 50 10 100 18 200h22z" fill="#ffffff" opacity="0.88" />
      <path d="M400 0h-70c12 70 26 110 30 120-16 60-22 116-30 142h70z" fill="#e6f1fa" opacity="0.8" />

      {/* Chiroqlar */}
      {LIGHTS.map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r="6" fill="#ffd98a" opacity="0.35" />
          <circle cx={x} cy={y} r="2.4" fill="#fff6dc" />
        </g>
      ))}

      {/* Arka */}
      <g fill="#c3d6e4">
        <rect x="136" y="96" width="8" height="160" />
        <rect x="256" y="96" width="8" height="160" />
        <rect x="132" y="92" width="136" height="9" rx="3" />
      </g>
      {GARLAND.map(([x, y], i) => (
        <g key={`${x}-${y}`}>
          <Leaf x={x} y={y} size={20} turn={(i * 73) % 360} />
          <Leaf x={x} y={y} size={17} turn={(i * 73 + 160) % 360} shade="#9bbfa4" />
          <Bloom x={x + ((i % 3) - 1) * 4} y={y} r={i % 2 ? 10 : 13} tone={TONES[i % TONES.length]} turn={i * 19} />
        </g>
      ))}

      <Table x={34} y={262} w={70} />
      <Table x={296} y={262} w={70} />
      <Table x={2} y={292} w={86} />
      <Table x={312} y={292} w={86} />
    </svg>
  );
}
