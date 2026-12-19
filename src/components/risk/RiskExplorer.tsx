"use client";

import { ArrowRight, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Labu } from "@/components/art/Labu";
import { useRisk } from "@/components/providers/RiskProvider";
import { useStore } from "@/components/providers/StoreProvider";
import { DriverBars } from "@/components/risk/DriverBars";
import { FollowButton } from "@/components/risk/FollowButton";
import { MalaysiaMap } from "@/components/risk/MalaysiaMap";
import { RainStrip } from "@/components/risk/RainStrip";
import { RiverMeter } from "@/components/risk/RiverMeter";
import { DataSource, TimeSwitch } from "@/components/risk/TimeSwitch";
import { Button } from "@/components/ui/Button";
import { LevelShape } from "@/components/ui/LevelShape";
import { RiskBadge } from "@/components/ui/RiskBadge";
import { cropTitle, formatPrice } from "@/lib/crops";
import { districts, getDistrict } from "@/lib/districts";
import { buyerNote, farmerAdvice } from "@/lib/risk/advice";
import { moodFor, riskStyle } from "@/lib/riskStyle";
import type { RiskLevel, RiskSnapshot } from "@/lib/types";

const highest = (snapshot: RiskSnapshot | null) =>
  snapshot ? Object.values(snapshot.districts).sort((a, b) => b.score - a.score)[0]?.districtId ?? null : null;

function Legend() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm" aria-label="Legend">
      {(["LOW", "MEDIUM", "HIGH"] as RiskLevel[]).map((level) => (
        <li key={level} className="inline-flex items-center gap-1.5">
          <LevelShape level={level} size={14} fill={riskStyle[level].fill} />
          {riskStyle[level].word} risk
        </li>
      ))}
    </ul>
  );
}

function Detail({ districtId }: { districtId: string }) {
  const { snapshot } = useRisk();
  const { listings } = useStore();
  const district = getDistrict(districtId);
  const risk = snapshot?.districts[districtId];
  if (!district || !risk) return null;
  const here = listings.filter((l) => l.active && l.districtId === districtId);
  return (
    <section data-tour="risk-detail" aria-labelledby="detail-heading" aria-live="polite" className="rounded-card border border-line bg-card">
      <div className={`flex items-center gap-3 rounded-t-card p-4 ${riskStyle[risk.level].soft}`}>
        <Labu mood={moodFor[risk.level]} size={84} className="shrink-0" />
        <div className="min-w-0">
          <h2 id="detail-heading" className="font-display text-2xl leading-tight font-bold text-ink">
            {district.name}
          </h2>
          <p className="text-sm text-muted">{district.state}</p>
          <RiskBadge level={risk.level} score={risk.score} size="lg" className="mt-2" />
        </div>
      </div>
      <div className="space-y-5 p-4">
        <div className="space-y-2 text-[15px]">
          <p>
            <b>For buyers:</b> {buyerNote(risk.level)}
          </p>
          <p>
            <b>For farmers:</b> {farmerAdvice(risk.level, district.name).body}
          </p>
        </div>
        <FollowButton districtId={districtId} />
        <div>
          <h3 className="font-semibold">Why this score</h3>
          <div className="mt-2" data-tour="risk-why">
            <DriverBars risk={risk} />
          </div>
        </div>
        <div>
          <h3 className="font-semibold">Rain over two weeks</h3>
          <div className="mt-2" data-tour="risk-rain">
            <RainStrip days={risk.days} />
          </div>
        </div>
        <div>
          <h3 className="font-semibold">River today</h3>
          <div className="mt-2">
            <RiverMeter percentile={risk.riverPercentile} />
          </div>
        </div>
        <div>
          <h3 className="font-semibold">On sale from {district.name}</h3>
          {here.length === 0 ? (
            <p className="mt-1 text-sm text-muted">No listings from here right now.</p>
          ) : (
            <ul className="mt-1 divide-y divide-line">
              {here.map((l) => (
                <li key={l.id}>
                  <Link href={`/listing/${l.id}`} className="flex min-h-11 items-center justify-between gap-2 py-2 hover:underline">
                    <span className="text-sm">
                      <b>{cropTitle(l)}</b> · {l.farmName}
                    </span>
                    <span className="shrink-0 text-sm font-semibold text-leaf-ink">
                      {formatPrice(l.pricePerUnit)} / {l.unit}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

export function RiskExplorer() {
  const params = useSearchParams();
  const { snapshot, status, retry } = useRisk();
  const [picked, setPicked] = useState<string | null>(() => {
    const wanted = params.get("district");
    return wanted && getDistrict(wanted) ? wanted : null;
  });
  const selected = picked ?? highest(snapshot);
  const ranked = snapshot ? districts.filter((d) => snapshot.districts[d.id]).sort((a, b) => snapshot.districts[b.id].score - snapshot.districts[a.id].score) : [];

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 md:pt-8">
      <h1 className="font-display text-3xl font-bold text-forest md:text-[40px]">Supply risk map</h1>
      <p className="mt-1 max-w-2xl text-muted">
        How likely floods and heavy rain are to disrupt farm supply in each district over the next 7 days.{" "}
        <Link href="/model" className="font-semibold text-leaf-ink underline underline-offset-2">
          How the score works
        </Link>
      </p>

      <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start">
        <div className="min-w-0 space-y-4">
          <TimeSwitch />
          <div data-tour="risk-map" className="rounded-card border border-line bg-card p-3 sm:p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <Legend />
              <DataSource />
            </div>
            {status === "error" ? (
              <div className="flex flex-col items-center py-10 text-center">
                <Labu mood="sorry" size={100} />
                <p className="mt-3 font-semibold">The risk scores could not be loaded.</p>
                <Button className="mt-3" onClick={retry}>
                  <RefreshCw size={18} aria-hidden /> Try again
                </Button>
              </div>
            ) : (
              <div className={status === "loading" ? "opacity-60" : ""} aria-busy={status === "loading"}>
                <MalaysiaMap snapshot={snapshot} selected={selected} onSelect={setPicked} />
              </div>
            )}
          </div>
        </div>
        <div className="lg:row-span-2">
          {selected && snapshot ? (
            <Detail districtId={selected} />
          ) : (
            <div data-tour="risk-detail" className="rounded-card border border-line bg-card p-4">
              <div className="skeleton h-24 rounded" />
              <div className="skeleton mt-4 h-40 rounded" />
            </div>
          )}
          <Link href="/model" className="mt-3 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-leaf-ink hover:underline">
            How the score works <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
        <div className="min-w-0 lg:col-start-1 lg:row-start-2">
          <section aria-labelledby="list-heading" className="rounded-card border border-line bg-card p-3 sm:p-4">
            <h2 id="list-heading" className="font-semibold">
              All districts, highest risk first
            </h2>
            {ranked.length === 0 ? (
              <div className="mt-2 space-y-2" aria-hidden>
                {Array.from({ length: 4 }, (_, i) => (
                  <div key={i} className="skeleton h-11 rounded-control" />
                ))}
              </div>
            ) : (
              <ul className="mt-2 grid gap-1 sm:grid-cols-2">
                {ranked.map((d) => {
                  const r = snapshot!.districts[d.id];
                  const active = d.id === selected;
                  return (
                    <li key={d.id}>
                      <button
                        type="button"
                        aria-pressed={active}
                        onClick={() => setPicked(d.id)}
                        className={`flex min-h-11 w-full items-center gap-2 rounded-control px-2 text-left text-sm ${active ? "bg-leaf-soft font-semibold" : "hover:bg-paper"}`}
                      >
                        <LevelShape level={r.level} size={13} fill={riskStyle[r.level].fill} />
                        <span className="flex-1">
                          {d.name} <span className="text-muted">· {d.state}</span>
                        </span>
                        <span className="tabular-nums">{r.score}</span>
                        <span className="sr-only">out of 100, {riskStyle[r.level].word} risk</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
