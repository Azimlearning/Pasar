"use client";

import { History } from "lucide-react";
import { useRisk } from "@/components/providers/RiskProvider";

/** Shown on every page while a past week is replayed, so nobody mistakes it for today. */
export function ReplayStrip() {
  const { scenario, setScenario } = useRisk();
  if (!scenario) return null;
  return (
    <div className="border-b border-amber/60 bg-amber-soft" role="status">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 text-sm">
        <History size={18} className="shrink-0 text-amber-ink" aria-hidden />
        <p className="text-ink">
          Replaying <b>{scenario.label}</b>. Scores show what the model said then, not today.
        </p>
        <button
          type="button"
          onClick={() => setScenario(null)}
          className="ml-auto inline-flex min-h-11 items-center rounded-control px-3 font-semibold text-forest underline underline-offset-2 hover:bg-amber/20"
        >
          Back to live
        </button>
      </div>
    </div>
  );
}
