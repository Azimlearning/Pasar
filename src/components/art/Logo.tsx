import { LabuBody } from "./Labu";

const STRIPES = [0, 1, 2, 3, 4, 5, 6];

/** A striped market awning, 112 wide, whose scallops end at y = 45. */
function Awning() {
  const w = 16;
  return (
    <g>
      {STRIPES.map((i) => {
        const x = 4 + i * w;
        const top = 16 + i * (88 / 7);
        const topNext = 16 + (i + 1) * (88 / 7);
        return (
          <path
            key={i}
            d={`M${top.toFixed(2)} 8 H${topNext.toFixed(2)} L${x + w} 34 A8 10 0 0 1 ${x} 34 Z`}
            fill={i % 2 === 0 ? "#1b6b3a" : "#fff8e7"}
          />
        );
      })}
      <path d="M16 8 H104 L116 34 A8 10 0 0 1 100 34 A8 10 0 0 1 84 34 A8 10 0 0 1 68 34 A8 10 0 0 1 52 34 A8 10 0 0 1 36 34 A8 10 0 0 1 20 34 A8 10 0 0 1 4 34 Z" fill="none" stroke="#124d29" strokeWidth="2.5" strokeLinejoin="round" />
    </g>
  );
}

/** The Pasar mark: Labu at a market stall. The awning is also the shelter from the rain. */
export function Logo({ size = 40, title }: { size?: number; title?: string }) {
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <path d="M12 36 V113 M108 36 V113" stroke="#8a5a2b" strokeWidth="4.5" strokeLinecap="round" />
      <g transform="translate(9 10.5) scale(0.85 0.9)">
        <LabuBody stem={false} />
      </g>
      <Awning />
    </svg>
  );
}
