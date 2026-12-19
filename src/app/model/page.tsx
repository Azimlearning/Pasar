import { ExternalLink, TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { LevelShape } from "@/components/ui/LevelShape";
import { RiskBadge } from "@/components/ui/RiskBadge";
import { formatDate } from "@/lib/dates";
import { modelReport as report, type MethodMetrics, type ScenarioDistrictResult } from "@/lib/risk/report";
import { riskStyle } from "@/lib/riskStyle";

export const metadata: Metadata = {
  title: "How the risk score works",
  description: "What goes into Pasar's supply risk score, how well it did against simpler methods, and where it falls short.",
};

const pct = (v: number | null) => (v === null ? "n/a" : `${Math.round(v * 100)}%`);
const count = (n: number) => n.toLocaleString("en-MY");
const section = "mt-12";
const h2 = "font-display text-3xl font-bold text-forest";

function MaeBars({ metrics }: { metrics: MethodMetrics[] }) {
  const max = Math.max(...metrics.map((m) => m.mae));
  return (
    <ul className="space-y-3">
      {metrics.map((m, i) => (
        <li key={m.id}>
          <div className="flex items-baseline justify-between gap-2 text-sm">
            <span className={i === 0 ? "font-bold" : "font-medium"}>{m.name}</span>
            <span className="text-muted">{m.description}</span>
          </div>
          <div className="mt-1 flex items-center gap-2">
            <div className="h-4 flex-1">
              <div className={`h-4 rounded-r ${i === 0 ? "bg-forest" : "bg-[#9aa39d]"}`} style={{ width: `${(m.mae / max) * 100}%` }} />
            </div>
            <span className="w-20 shrink-0 text-right text-sm font-semibold tabular-nums">{m.mae.toFixed(1)} points</span>
          </div>
        </li>
      ))}
    </ul>
  );
}


function ScenarioTable({ districts: rows }: { districts: ScenarioDistrictResult[] }) {
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full min-w-[420px] text-sm">
        <thead className="border-b border-line text-left">
          <tr>
            <th scope="col" className="py-2 pr-2 font-semibold">
              District
            </th>
            <th scope="col" className="py-2 pr-2 font-semibold">
              The model said
            </th>
            <th scope="col" className="py-2 font-semibold">
              What the river did next
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((d) => (
            <tr key={d.districtId} className="border-b border-line last:border-0">
              <th scope="row" className="py-2 pr-2 text-left font-medium">
                {d.name}
              </th>
              <td className="py-2 pr-2">
                <span className={`inline-flex items-center gap-1.5 ${riskStyle[d.level].text} font-semibold`}>
                  <LevelShape level={d.level} size={10} />
                  {riskStyle[d.level].word}, {d.score}
                </span>
              </td>
              <td className="py-2">
                <span className={`inline-flex items-center gap-1.5 ${riskStyle[d.actualLevel].text} font-semibold`}>
                  <LevelShape level={d.actualLevel} size={10} />
                  {riskStyle[d.actualLevel].word}, {d.actualScore}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function ModelPage() {
  const { model, periods, metrics, scenarios, confusion } = report;
  const forest = metrics[0];
  const mainFeatures = report.features.filter((f, i) => i < 4 || f.importance >= 0.02);
  const minorFeatures = report.features.filter((f) => !mainFeatures.includes(f));
  return (
    <div className="mx-auto max-w-4xl px-4 pt-6 md:pt-10">
      <h1 className="font-display text-4xl font-bold text-forest md:text-5xl">How the risk score works</h1>
      <p className="mt-3 text-lg">
        Every district gets a score from 0 to 100 each day. It says how likely the main river nearby is to run unusually high in the next 7 days, which is when farms flood,
        roads close and harvests are lost. Here is what goes in, what comes out, and how well it did on years it had never seen.
      </p>
      {report.provisional && (
        <p className="mt-4 flex gap-2 rounded-card border border-amber bg-amber-soft p-3 text-sm">
          <TriangleAlert size={18} className="mt-0.5 shrink-0 text-amber-ink" aria-hidden />
          The figures on this page are placeholders until the model has finished training. They will be replaced by the real test results.
        </p>
      )}

      <section aria-labelledby="in-heading" className={section}>
        <h2 id="in-heading" className={h2}>
          What goes in
        </h2>
        <p className="mt-2 text-muted">
          A {model.name.toLowerCase()} of {model.trees} decision trees looks at these readings for the district. The bars show how much the model leans on each one.
        </p>
        <ul className="mt-4 space-y-2.5">
          {mainFeatures.map((f) => (
            <li key={f.key} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 sm:grid-cols-[16rem_1fr_auto]">
              <span className="text-sm font-medium">{f.label}</span>
              <div className="col-span-2 h-3 rounded-full bg-paper sm:col-span-1" aria-hidden>
                <div className="h-3 rounded-full bg-[#2b6f9e]" style={{ width: `${Math.max(2, f.importance * 100)}%` }} />
              </div>
              <span className="row-start-1 text-right text-sm text-muted tabular-nums sm:col-start-3">{pct(f.importance)}</span>
            </li>
          ))}
        </ul>
        {minorFeatures.length > 0 && (
          <p className="mt-3 text-sm text-muted">
            It also looks at {minorFeatures.map((f) => f.label.toLowerCase()).join(", ")}, which together count for {pct(minorFeatures.reduce((sum, f) => sum + f.importance, 0))}.
          </p>
        )}
        <p className="mt-4 text-sm text-muted">
          Data:{" "}
          {report.sources.map((s, i) => (
            <span key={s.url}>
              {i > 0 && "; "}
              <a href={s.url} className="underline">
                {s.name}
              </a>{" "}
              ({s.use.toLowerCase()}, {s.licence})
            </span>
          ))}
          .
        </p>
      </section>

      <section aria-labelledby="out-heading" className={section}>
        <h2 id="out-heading" className={h2}>
          What comes out
        </h2>
        <p className="mt-2">{model.target}</p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            { level: "LOW" as const, range: "0 to 33", text: "The river should stay within its usual range." },
            { level: "MEDIUM" as const, range: "34 to 66", text: "Likely to rise higher than on 4 days in 5." },
            { level: "HIGH" as const, range: "67 to 100", text: "Likely to reach its top 5% of days: flood weather." },
          ].map((b) => (
            <li key={b.level} className={`rounded-card p-4 ${riskStyle[b.level].soft}`}>
              <RiskBadge level={b.level} />
              <p className="mt-2 font-semibold">Score {b.range}</p>
              <p className="text-sm text-ink">{b.text}</p>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-muted">
          Every score comes with its reasons. A usual day scores about {Math.round(model.baseScore)}; each reading then adds or takes away points, and the listing page shows those as bars
          under &ldquo;Why this score&rdquo;.
        </p>
      </section>

      <section aria-labelledby="results-heading" data-tour="model-results" className={section}>
        <h2 id="results-heading" className={h2}>
          How well it did
        </h2>
        <p className="mt-2 text-muted">
          Trained on {formatDate(periods.train.start)} to {formatDate(periods.train.end)}, then tested on {count(periods.test.rows)} district-days from{" "}
          {formatDate(periods.test.start)} to {formatDate(periods.test.end)}, with a {periods.gapDays}-day gap between the two so nothing leaks across. Compared with three simpler
          ways of guessing:
        </p>
        <div className="mt-5 rounded-card border border-line bg-card p-4 sm:p-5">
          <h3 className="font-semibold">Average miss, in points on the 0 to 100 scale (shorter is better)</h3>
          <div className="mt-3">
            <MaeBars metrics={metrics} />
          </div>
        </div>
        <div className="mt-4 overflow-x-auto rounded-card border border-line bg-card">
          <table className="w-full min-w-[560px] text-left text-sm">
            <caption className="sr-only">Results on the test years</caption>
            <thead className="border-b border-line bg-paper">
              <tr>
                <th scope="col" className="p-3 font-semibold">
                  Method
                </th>
                <th scope="col" className="p-3 text-right font-semibold">
                  Average miss
                </th>
                <th scope="col" className="p-3 text-right font-semibold">
                  High weeks caught
                </th>
                <th scope="col" className="p-3 text-right font-semibold">
                  High alerts that were right
                </th>
                <th scope="col" className="p-3 text-right font-semibold">
                  Medium or high caught
                </th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {metrics.map((m, i) => (
                <tr key={m.id} className={`border-b border-line last:border-0 ${i === 0 ? "bg-leaf-soft font-semibold" : ""}`}>
                  <th scope="row" className="p-3 font-semibold">
                    {m.name}
                  </th>
                  <td className="p-3 text-right">{m.mae.toFixed(1)}</td>
                  <td className="p-3 text-right">{pct(m.high.recall)}</td>
                  <td className="p-3 text-right">{pct(m.high.precision)}</td>
                  <td className="p-3 text-right">{pct(m.mediumPlus.recall)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm text-muted">
          &ldquo;Caught&rdquo; means the model said high before a high week really came. &ldquo;Right&rdquo; means a high score was followed by a high week. On the test years the model
          caught {pct(forest.high.recall)} of high weeks, and {pct(forest.high.precision)} of its high scores were followed by one.
        </p>
        {report.forecastRain && (
          <p className="mt-3 rounded-control bg-paper p-3 text-sm">
            <b>With forecast rain instead of the rain that fell:</b> average miss {report.forecastRain.forecast.mae.toFixed(1)} points against{" "}
            {report.forecastRain.observed.mae.toFixed(1)}. {report.forecastRain.note}
          </p>
        )}
        <div className="mt-4 overflow-x-auto rounded-card border border-line bg-card">
          <table className="w-full min-w-[420px] text-sm tabular-nums">
            <caption className="p-3 text-left font-semibold">What it said, against what happened (test days)</caption>
            <thead className="border-y border-line bg-paper">
              <tr>
                <th scope="col" className="p-2 text-left font-semibold">
                  What happened
                </th>
                {confusion.labels.map((l) => (
                  <th key={l} scope="col" className="p-2 text-right font-semibold">
                    Said {riskStyle[l].word.toLowerCase()}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {confusion.labels.map((actual, i) => (
                <tr key={actual} className="border-b border-line last:border-0">
                  <th scope="row" className="p-2 text-left font-medium">
                    <span className="inline-flex items-center gap-1.5">
                      <LevelShape level={actual} size={11} fill={riskStyle[actual].fill} />
                      {riskStyle[actual].word}
                    </span>
                  </th>
                  {confusion.counts[i].map((n, j) => (
                    <td key={j} className={`p-2 text-right ${i === j ? "font-bold" : "text-muted"}`}>
                      {count(n)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="floods-heading" className={section}>
        <h2 id="floods-heading" className={h2}>
          Replayed floods
        </h2>
        <p className="mt-2 text-muted">
          Real flood weeks the model never trained on. You can replay each one on the{" "}
          <Link href="/risk" className="font-semibold text-leaf-ink underline">
            risk map
          </Link>
          .
        </p>
        {scenarios.length === 0 ? (
          <p className="mt-3 rounded-control bg-paper p-3 text-sm text-muted">The replayed weeks will appear here once the model results are in.</p>
        ) : (
          <div className="mt-4 space-y-4">
            {scenarios.map((s) => (
              <article key={s.id} className="rounded-card border border-line bg-card p-4 sm:p-5">
                <h3 className="text-lg font-bold">{s.label}</h3>
                <p className="text-sm text-muted">
                  {formatDate(s.date)}. {s.summary}
                </p>
                <ScenarioTable districts={s.districts.slice(0, 6)} />
                {s.districts.length > 6 && (
                  <details className="mt-2">
                    <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold text-leaf-ink">Show all {s.districts.length} districts</summary>
                    <ScenarioTable districts={s.districts.slice(6)} />
                  </details>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="limits-heading" data-tour="model-limits" className={section}>
        <h2 id="limits-heading" className={h2}>
          Where it falls short
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5">
          {report.limitations.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
        <p className="mt-5 rounded-card border border-line bg-card p-4">
          This is a student model, not an official flood warning. For official warnings, use{" "}
          <a href="https://publicinfobanjir.water.gov.my" className="inline-flex items-center gap-1 font-semibold text-leaf-ink underline">
            Public InfoBanjir by JPS <ExternalLink size={14} aria-hidden />
          </a>
          .
        </p>
      </section>
    </div>
  );
}
