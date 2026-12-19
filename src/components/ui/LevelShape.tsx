import type { RiskLevel } from "@/lib/types";

/** Circle for low, diamond for medium, triangle for high: the same shapes as on the map. */
export function shapePath(level: RiskLevel, cx: number, cy: number, r: number): string {
  if (level === "LOW") return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
  if (level === "MEDIUM") return `M${cx} ${cy - r * 1.15}L${cx + r * 1.15} ${cy}L${cx} ${cy + r * 1.15}L${cx - r * 1.15} ${cy}Z`;
  return `M${cx} ${cy - r * 1.2}L${cx + r * 1.25} ${cy + r * 0.95}L${cx - r * 1.25} ${cy + r * 0.95}Z`;
}

export function LevelShape({ level, size = 10, className, fill = "currentColor" }: { level: RiskLevel; size?: number; className?: string; fill?: string }) {
  return (
    <svg viewBox="0 0 12 12" width={size} height={size} aria-hidden className={className}>
      <path d={shapePath(level, 6, 6.3, 4.6)} fill={fill} />
    </svg>
  );
}
