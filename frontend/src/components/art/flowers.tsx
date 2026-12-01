/** Original vektor gullar: fotosurat oʻrnidagi bezak. Hammasi aria-hidden SVG ichida ishlatiladi. */

export const PETALS = {
  blush: ["#f7b9c0", "#fbd5d8"],
  coral: ["#f08f7e", "#f8b4a6"],
  rose: ["#d9607a", "#ea8ea2"],
  cream: ["#fff3e2", "#ffffff"],
  peach: ["#f9c59a", "#fcdcc0"],
} as const;

export type Tone = keyof typeof PETALS;

export function Bloom({ x, y, r, tone, turn = 0 }: { x: number; y: number; r: number; tone: Tone; turn?: number }) {
  const [outer, inner] = PETALS[tone];
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <ellipse key={a} cx="0" cy={-r * 0.58} rx={r * 0.46} ry={r * 0.6} fill={outer} transform={`rotate(${a})`} />
      ))}
      {[30, 102, 174, 246, 318].map((a) => (
        <ellipse key={a} cx="0" cy={-r * 0.32} rx={r * 0.3} ry={r * 0.4} fill={inner} transform={`rotate(${a})`} />
      ))}
      <circle r={r * 0.2} fill="#f2b84b" />
    </g>
  );
}

export function Leaf({ x, y, size, turn, shade = "#7fa58a" }: { x: number; y: number; size: number; turn: number; shade?: string }) {
  return (
    <path
      d={`M0 0 C ${size * 0.3} ${-size * 0.42} ${size * 0.75} ${-size * 0.38} ${size} 0 C ${size * 0.75} ${size * 0.38} ${size * 0.3} ${size * 0.42} 0 0Z`}
      transform={`translate(${x} ${y}) rotate(${turn})`}
      fill={shade}
    />
  );
}

/** Burchakdagi gulchambar (kirish ekrani) */
export function FloralCorner({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 200" className={className} aria-hidden focusable="false">
      <Leaf x={20} y={30} size={70} turn={8} />
      <Leaf x={44} y={26} size={64} turn={-6} shade="#9bbfa4" />
      <Leaf x={16} y={50} size={78} turn={68} shade="#9bbfa4" />
      <Leaf x={22} y={78} size={72} turn={96} />
      <Leaf x={52} y={46} size={60} turn={38} />
      <Bloom x={30} y={34} r={30} tone="rose" turn={12} />
      <Bloom x={78} y={20} r={22} tone="peach" turn={-20} />
      <Bloom x={20} y={88} r={23} tone="blush" turn={30} />
      <Bloom x={66} y={64} r={17} tone="cream" />
      <Bloom x={14} y={134} r={14} tone="coral" />
      <Bloom x={122} y={14} r={11} tone="blush" />
    </svg>
  );
}
