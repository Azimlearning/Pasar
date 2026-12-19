import type { RiskLevel } from "@/lib/types";

/** PRD section 3.3: LOW 0-33, MEDIUM 34-66, HIGH 67-100. */
export function levelFor(score: number): RiskLevel {
  if (score >= 67) return "HIGH";
  if (score >= 34) return "MEDIUM";
  return "LOW";
}
