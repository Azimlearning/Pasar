"use client";

import { History, Radio } from "lucide-react";
import { useRisk } from "@/components/providers/RiskProvider";
import { formatDate } from "@/lib/dates";

/** Live forecast, or one of the replayed flood weeks. The choice applies to the whole app. */
export function TimeSwitch() {
  const { scenarios, scenario, setScenario } = useRisk();
  const options = [{ id: null, label: "Live forecast", detail: "Today's forecast and river levels", date: null as string | null }, ...scenarios.map((s) => ({ id: s.id as string | null, label: s.label, detail: s.summary, date: s.date }))];
  return (
    <fieldset data-tour="risk-time" className="min-w-0 rounded-card border border-line bg-card p-3 sm:p-4">
      <legend className="px-1 font-semibold">Which week?</legend>
      <p className="mb-2 px-1 text-sm text-muted">Look at today, or replay a past flood to see what the model said days before.</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((o) => {
          const checked = (scenario?.id ?? null) === o.id;
          return (
            <label
              key={o.id ?? "live"}
              className={`flex min-h-11 cursor-pointer gap-3 rounded-control border p-3 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-amber ${
                checked ? "border-forest bg-leaf-soft" : "border-line hover:bg-paper"
              }`}
            >
              <input type="radio" name="risk-time" className="sr-only" checked={checked} onChange={() => setScenario(o.id)} />
              <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 ${checked ? "border-forest" : "border-muted"}`} aria-hidden>
                {checked && <span className="size-2.5 rounded-full bg-forest" />}
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-1.5 font-semibold">
                  {o.id ? <History size={16} className="shrink-0 text-amber-ink" aria-hidden /> : <Radio size={16} className="shrink-0 text-leaf-ink" aria-hidden />}
                  {o.id ? "Replay: " : ""}
                  {o.label}
                </span>
                <span className="mt-0.5 block text-sm text-muted">{o.date ? `From ${formatDate(o.date)}` : o.detail}</span>
              </span>
            </label>
          );
        })}
      </div>
      {scenario && <p className="mt-3 rounded-control bg-amber-soft p-3 text-sm text-ink">{scenario.summary}</p>}
      {scenarios.length === 0 && <p className="mt-2 px-1 text-sm text-muted">No past weeks are available to replay yet.</p>}
    </fieldset>
  );
}

/** When the data was read and where it came from. */
export function DataSource() {
  const { snapshot } = useRisk();
  if (!snapshot) return null;
  const source =
    snapshot.source === "live" ? "live forecast" : snapshot.source === "archive" ? "weather archive" : "saved copy, weather service unavailable";
  return (
    <p className="text-sm text-muted">
      {snapshot.source === "archive" ? "Replayed date" : "Data read"}: <b className="text-ink">{snapshot.source === "archive" ? formatDate(snapshot.asOf) : formatDateTimeSafe(snapshot.asOf)}</b> · Source:{" "}
      <b className={snapshot.source === "fallback" ? "text-amber-ink" : "text-ink"}>{source}</b>
    </p>
  );
}

function formatDateTimeSafe(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kuala_Lumpur" }).format(date);
}
