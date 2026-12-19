import { LevelShape } from "@/components/ui/LevelShape";
import { riskStyle } from "@/lib/riskStyle";
import type { RiskLevel } from "@/lib/types";

export function RiskBadge({ level, score, size = "sm", className = "" }: { level: RiskLevel; score?: number; size?: "sm" | "lg"; className?: string }) {
  const s = riskStyle[level];
  const big = size === "lg";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-control font-bold tracking-wide whitespace-nowrap ${s.pill} ${
        big ? "px-3 py-1.5 text-sm" : "px-2 py-1 text-[11px] leading-none"
      } ${level === "HIGH" ? "risk-pulse" : ""} ${className}`}
    >
      <LevelShape level={level} size={big ? 12 : 9} />
      {s.label}
      {score !== undefined && <span className="font-semibold opacity-90">· {score}/100</span>}
    </span>
  );
}

export function RiskBadgeSkeleton() {
  return <span className="skeleton inline-block h-[23px] w-[78px] rounded-control" aria-hidden />;
}
