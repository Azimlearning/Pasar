import type { RiskLevel, RiskSnapshot } from "@/lib/types";

/** District id -> the level the visitor last saw there. */
export type Follows = Record<string, RiskLevel>;

export interface LevelChange {
  districtId: string;
  from: RiskLevel;
  to: RiskLevel;
}

const levels: RiskLevel[] = ["LOW", "MEDIUM", "HIGH"];

export const isRiskLevel = (value: unknown): value is RiskLevel => levels.includes(value as RiskLevel);

/** Followed districts whose level is not the one last seen. Rising risk first. */
export function levelChanges(follows: Follows, risk: RiskSnapshot | null): LevelChange[] {
  if (!risk) return [];
  return Object.entries(follows)
    .flatMap(([districtId, from]) => {
      const to = risk.districts[districtId]?.level;
      return to && to !== from ? [{ districtId, from, to }] : [];
    })
    .sort((a, b) => levels.indexOf(b.to) - levels.indexOf(a.to) || a.districtId.localeCompare(b.districtId));
}

export function markSeen(follows: Follows, risk: RiskSnapshot | null): Follows {
  return Object.fromEntries(Object.entries(follows).map(([id, seen]) => [id, risk?.districts[id]?.level ?? seen]));
}

export function parseFollows(raw: string | null): Follows {
  try {
    const value: unknown = JSON.parse(raw ?? "{}");
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter((entry): entry is [string, RiskLevel] => isRiskLevel(entry[1])));
  } catch {
    return {};
  }
}
