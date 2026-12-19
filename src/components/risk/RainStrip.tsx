"use client";

import { useId } from "react";
import { useRisk } from "@/components/providers/RiskProvider";
import { formatDate, weekday } from "@/lib/dates";
import type { RiskDay } from "@/lib/types";

const RAIN = "#2b6f9e";

const mm = (n: number) => `${n.toLocaleString("en-MY", { maximumFractionDigits: 1 })} mm`;

/** Daily rain as columns: solid for days already past, striped for the forecast. */
export function RainStrip({ days, compact = false }: { days: RiskDay[]; compact?: boolean }) {
  const id = useId().replace(/:/g, "");
  const replay = useRisk().scenario !== null;
  const past = days.filter((d) => !d.forecast);
  const next = days.filter((d) => d.forecast);
  const top = Math.max(20, Math.ceil(Math.max(...days.map((d) => d.rainMm)) / 10) * 10);
  const height = compact ? 72 : 110;
  const n = days.length;
  const slot = 100 / n;
  const firstForecast = days.findIndex((d) => d.forecast);
  const wettest = days.reduce((a, b) => (b.rainMm > a.rainMm ? b : a), days[0]);
  const total = (list: RiskDay[]) => list.reduce((sum, d) => sum + d.rainMm, 0);

  return (
    <figure>
      <div className="mb-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {past.length > 0 && (
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block size-3 rounded-sm" style={{ background: RAIN }} aria-hidden />
            Past {past.length} days: <b className="tabular-nums">{mm(total(past))}</b>
          </span>
        )}
        {next.length > 0 && (
          <span className="inline-flex items-center gap-1.5">
            <svg width="12" height="12" aria-hidden>
              <rect width="12" height="12" rx="2" fill={`url(#${id}-hatch)`} stroke={RAIN} />
            </svg>
            Next {next.length} days: <b className="tabular-nums">{mm(total(next))}</b>
          </span>
        )}
      </div>
      <div className="relative" aria-hidden>
        <svg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" className="block w-full" style={{ height }}>
          <defs>
            <pattern id={`${id}-hatch`} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="4" height="4" fill="#dbe8f2" />
              <rect width="1.6" height="4" fill={RAIN} />
            </pattern>
          </defs>
          <line x1="0" x2="100" y1={height - 0.5} y2={height - 0.5} stroke="#d5d5cf" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          <line x1="0" x2="100" y1="0.5" y2="0.5" stroke="#ecece6" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          {firstForecast > 0 && (
            <line x1={firstForecast * slot} x2={firstForecast * slot} y1="0" y2={height} stroke="#9aa39d" strokeDasharray="4 3" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          )}
          {days.map((d, i) => {
            const h = Math.max(d.rainMm > 0 ? 2 : 0, (d.rainMm / top) * (height - 4));
            return (
              <rect
                key={d.date}
                x={i * slot + slot * 0.18}
                y={height - h}
                width={slot * 0.64}
                height={h}
                fill={d.forecast ? `url(#${id}-hatch)` : RAIN}
                stroke={d.forecast ? RAIN : "none"}
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
              />
            );
          })}
        </svg>
        <span className="absolute top-0 left-0 -translate-y-1/2 bg-card pr-1 text-[10px] leading-none text-muted tabular-nums">{top} mm</span>
        {firstForecast > 0 && (
          <span className="absolute top-0 bg-card px-1 text-[10px] leading-none font-semibold whitespace-nowrap text-muted" style={firstForecast > n / 2 ? { right: `${100 - firstForecast * slot}%` } : { left: `${firstForecast * slot}%` }}>
            {replay ? "Forecast" : "Today, then forecast"}
          </span>
        )}
      </div>
      <div className="mt-1 grid text-center text-[10px] leading-tight text-muted tabular-nums" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }} aria-hidden>
        {days.map((d, i) => (
          <span key={d.date} className={i === firstForecast ? "font-bold text-ink" : ""}>
            {compact ? (i === 0 && !replay ? "Today" : weekday(d.date).slice(0, 2)) : Number(d.date.slice(8))}
          </span>
        ))}
      </div>
      <figcaption className="mt-2 text-xs text-muted">
        Wettest day: {weekday(wettest.date)} {formatDate(wettest.date)}, {mm(wettest.rainMm)}
        {wettest.forecast ? " (forecast)" : ""}.
      </figcaption>
      <table className="sr-only">
        <caption>Daily rain</caption>
        <thead>
          <tr>
            <th>Day</th>
            <th>Rain</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.date}>
              <td>
                {weekday(d.date)} {formatDate(d.date)}
                {d.forecast ? ", forecast" : ""}
              </td>
              <td>{mm(d.rainMm)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
