import { ArrowDown, ArrowUp } from "lucide-react";
import type { DistrictRisk } from "@/lib/types";

/** Each reason as a bar from zero: right and red raises the risk, left and green lowers it. */
export function DriverBars({ risk }: { risk: DistrictRisk }) {
  const max = Math.max(20, ...risk.drivers.map((d) => Math.abs(d.points)));
  return (
    <div>
      <ul className="space-y-3">
        {risk.drivers.map((d) => {
          const up = d.points > 0;
          const none = d.points === 0;
          const width = `${(Math.abs(d.points) / max) * 50}%`;
          return (
            <li key={d.key}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="font-medium text-ink">{d.label}</span>
                <span className="shrink-0 text-muted tabular-nums">{d.value}</span>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <div className="relative h-3 flex-1" aria-hidden>
                  <div className="absolute inset-y-[-3px] left-1/2 w-px bg-line" />
                  <div
                    className={`absolute top-0 h-3 ${up ? "left-1/2 rounded-r bg-danger" : "right-1/2 rounded-l bg-leaf-ink"}`}
                    style={{ width }}
                  />
                </div>
                <span
                  className={`inline-flex w-[88px] shrink-0 items-center justify-end gap-0.5 text-xs font-semibold tabular-nums ${
                    none ? "text-muted" : up ? "text-danger-ink" : "text-leaf-ink"
                  }`}
                >
                  {none ? null : up ? <ArrowUp size={13} aria-hidden /> : <ArrowDown size={13} aria-hidden />}
                  {none ? "" : up ? "+" : "−"}
                  {Math.abs(d.points)} {Math.abs(d.points) === 1 ? "point" : "points"}
                  <span className="sr-only">{none ? ", no effect" : up ? ", raises the risk" : ", lowers the risk"}</span>
                </span>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-3 text-xs text-muted">
        <span>
          A usual day scores <b className="text-ink">{risk.base}</b>. The reasons above take it to <b className="text-ink">{risk.score}</b>.
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-4 rounded-sm bg-danger" aria-hidden /> raises risk
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-4 rounded-sm bg-leaf-ink" aria-hidden /> lowers risk
        </span>
      </p>
    </div>
  );
}
