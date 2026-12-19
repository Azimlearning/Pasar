// Written by ml/make_scenarios.py. Do not edit by hand.
import type { RiskSnapshot, Scenario } from "@/lib/types";
import index from "@/data/scenarios/index.json";
import s_kelantan_terengganu_2024_11 from "@/data/scenarios/kelantan-terengganu-2024-11.json";
import s_johor_2023_03 from "@/data/scenarios/johor-2023-03.json";
import s_calm_2024_07 from "@/data/scenarios/calm-2024-07.json";

export const scenarioIndex = index as Scenario[];
export const scenarioSnapshots: Record<string, RiskSnapshot> = {
  "kelantan-terengganu-2024-11": s_kelantan_terengganu_2024_11 as unknown as RiskSnapshot,
  "johor-2023-03": s_johor_2023_03 as unknown as RiskSnapshot,
  "calm-2024-07": s_calm_2024_07 as unknown as RiskSnapshot,
};
