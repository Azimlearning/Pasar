"use client";

import Link from "next/link";
import { Labu } from "@/components/art/Labu";
import { useRisk } from "@/components/providers/RiskProvider";
import { DriverBars } from "@/components/risk/DriverBars";
import { RainStrip } from "@/components/risk/RainStrip";
import { RiskBadge } from "@/components/ui/RiskBadge";
import { getDistrict } from "@/lib/districts";
import { farmerAdvice } from "@/lib/risk/advice";
import { moodFor, riskStyle } from "@/lib/riskStyle";

export function FarmerRiskPanel({ districtId }: { districtId: string }) {
  const { snapshot, status, scenario } = useRisk();
  const district = getDistrict(districtId);
  const risk = snapshot?.districts[districtId];
  return (
    <section data-tour="farmer-risk" aria-labelledby="farm-risk-heading" className="overflow-hidden rounded-card border border-line bg-card">
      <h2 id="farm-risk-heading" className="sr-only">
        Weather risk for your farm
      </h2>
      {risk && district ? (
        <>
          <div className={`flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5 ${riskStyle[risk.level].soft}`}>
            <Labu mood={moodFor[risk.level]} size={110} className="shrink-0 self-center" />
            <div>
              <p className="text-sm font-semibold text-muted">
                {scenario ? `Replay: ${scenario.label}` : "This week"} in {district.name}
              </p>
              <RiskBadge level={risk.level} score={risk.score} size="lg" className="mt-1" />
              <p className="mt-2 text-xl leading-snug font-bold text-ink">{farmerAdvice(risk.level, district.name).title}</p>
              <p className="mt-1 text-base leading-snug text-ink">{farmerAdvice(risk.level, district.name).body}</p>
            </div>
          </div>
          <div className="grid gap-6 p-4 sm:p-5 md:grid-cols-2">
            <div>
              <h3 className="font-semibold">Rain in the next 7 days</h3>
              <div className="mt-2">
                <RainStrip days={risk.days.filter((d) => d.forecast)} compact />
              </div>
            </div>
            <div>
              <h3 className="font-semibold">Why this score</h3>
              <div className="mt-2">
                <DriverBars risk={risk} />
              </div>
            </div>
          </div>
          <p className="border-t border-line px-4 py-3 text-sm text-muted sm:px-5">
            A student model, not an official warning. For official flood warnings, see{" "}
            <a href="https://publicinfobanjir.water.gov.my" className="font-semibold text-leaf-ink underline">
              Public InfoBanjir
            </a>
            .{" "}
            <Link href="/model" className="font-semibold text-leaf-ink underline">
              How the score works
            </Link>
          </p>
        </>
      ) : (
        <div className="p-5">
          {status === "error" ? <p className="text-muted">The weather risk is not available right now.</p> : <div className="skeleton h-32 rounded" aria-hidden />}
        </div>
      )}
    </section>
  );
}
