import type { RiskLevel } from "@/lib/types";

/** Colours and words for each level. The words and the marker shape always travel with the colour. */
export const riskStyle: Record<RiskLevel, { label: string; short: string; word: string; pill: string; soft: string; text: string; fill: string }> = {
  LOW: { label: "LOW RISK", short: "LOW", word: "Low", pill: "bg-leaf-ink text-white", soft: "bg-leaf-soft", text: "text-leaf-ink", fill: "#1a7a42" },
  MEDIUM: { label: "MED RISK", short: "MED", word: "Medium", pill: "bg-amber text-ink", soft: "bg-amber-soft", text: "text-amber-ink", fill: "#e8a020" },
  HIGH: { label: "HIGH RISK", short: "HIGH", word: "High", pill: "bg-danger text-white", soft: "bg-danger-soft", text: "text-danger-ink", fill: "#c0392b" },
};

export const moodFor = { LOW: "happy", MEDIUM: "watchful", HIGH: "rain" } as const;
