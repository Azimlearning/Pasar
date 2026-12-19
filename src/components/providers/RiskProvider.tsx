"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useStoredItem, writeItem } from "@/lib/storage";
import type { DistrictRisk, RiskSnapshot, Scenario } from "@/lib/types";

const SCENARIO_KEY = "pasar:scenario";

interface RiskState {
  status: "loading" | "ready" | "error";
  snapshot: RiskSnapshot | null;
  scenarios: Scenario[];
  /** The replay in use, or null for the live forecast. */
  scenario: Scenario | null;
  setScenario(id: string | null): void;
  retry(): void;
}

const RiskContext = createContext<RiskState | null>(null);

export function RiskProvider({ scenarios, children }: { scenarios: Scenario[]; children: ReactNode }) {
  const storedId = useStoredItem("sessionStorage", SCENARIO_KEY);
  // Null on the server and during hydration, so the first render always matches: live forecast.
  const scenario = scenarios.find((s) => s.id === storedId) ?? null;
  const wanted = scenario?.id ?? "live";

  // Snapshots already read in this visit, so switching back and forth is instant.
  const [snapshots, setSnapshots] = useState<Record<string, RiskSnapshot>>({});
  const [failed, setFailed] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const snapshot = snapshots[wanted] ?? null;

  useEffect(() => {
    if (snapshot) return;
    const controller = new AbortController();
    const url = wanted === "live" ? "/api/risk" : `/api/risk?scenario=${encodeURIComponent(wanted)}`;
    fetch(url, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Risk scores answered ${response.status}`);
        const data = (await response.json()) as RiskSnapshot;
        setSnapshots((all) => ({ ...all, [wanted]: data }));
        setFailed(null);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(wanted);
      });
    return () => controller.abort();
  }, [wanted, snapshot, attempt]);

  const setScenario = useCallback((id: string | null) => writeItem("sessionStorage", SCENARIO_KEY, id), []);
  const retry = useCallback(() => {
    setFailed(null);
    setAttempt((n) => n + 1);
  }, []);

  const value = useMemo<RiskState>(
    () => ({
      status: snapshot ? "ready" : failed === wanted ? "error" : "loading",
      snapshot,
      scenarios,
      scenario,
      setScenario,
      retry,
    }),
    [snapshot, failed, wanted, scenarios, scenario, setScenario, retry],
  );

  return <RiskContext value={value}>{children}</RiskContext>;
}

export function useRisk(): RiskState {
  const value = useContext(RiskContext);
  if (!value) throw new Error("useRisk needs RiskProvider above it");
  return value;
}

export function useDistrictRisk(districtId: string): DistrictRisk | null {
  return useRisk().snapshot?.districts[districtId] ?? null;
}
