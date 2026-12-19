"use client";

import map from "@/data/map.json";
import { shapePath } from "@/components/ui/LevelShape";
import { districts, getDistrict } from "@/lib/districts";
import { riskStyle } from "@/lib/riskStyle";
import type { RiskSnapshot } from "@/lib/types";

type Point = [number, number];
const points = map.points as unknown as Record<string, Point>;

// Two frames: the peninsula, where most districts are, gets the room; Sabah and Sarawak sit beside it at a smaller scale.
const frames = [
  { id: "peninsula", label: "Peninsular Malaysia", box: [20, 80, 480, 565] },
  { id: "borneo", label: "Sabah and Sarawak", box: [585, 15, 990, 670] },
] as const;

const inFrame = (frame: (typeof frames)[number], [x]: Point) => x >= frame.box[0] && x <= frame.box[0] + frame.box[2];

function Land({ highlightState }: { highlightState?: string }) {
  return (
    <g>
      {map.states.map((s) => (
        <path
          key={s.state}
          d={s.d}
          fill={s.state === highlightState ? "#d6ecdc" : "#eef1e8"}
          stroke="#c9cfc3"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      ))}
    </g>
  );
}

/** Interactive map: one marker per district, coloured and shaped by level. Keyboard: Tab to a marker, Enter to choose. */
export function MalaysiaMap({
  snapshot,
  selected,
  onSelect,
}: {
  snapshot: RiskSnapshot | null;
  selected: string | null;
  onSelect: (districtId: string) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-[3fr_2fr]">
      {frames.map((frame) => (
        <figure key={frame.id} className={`relative ${frame.id === "borneo" ? "self-start rounded-control border border-line sm:mt-6" : ""}`}>
          <figcaption className={`absolute left-2 text-xs font-medium text-muted ${frame.id === "peninsula" ? "bottom-2" : "top-1"}`}>
            {frame.label}
            {frame.id === "borneo" && <span className="font-normal"> (smaller scale)</span>}
          </figcaption>
          <svg viewBox={frame.box.join(" ")} className="block h-auto w-full" role="group" aria-label={`${frame.label} districts`}>
            <Land />
            {districts
              .filter((d) => points[d.id] && inFrame(frame, points[d.id]))
              .map((d) => {
                const [x, y] = points[d.id];
                const risk = snapshot?.districts[d.id];
                const isSelected = d.id === selected;
                const level = risk?.level;
                const r = frame.id === "peninsula" ? 9 : 22;
                const name = `${d.name}, ${d.state}: ${risk ? `${riskStyle[risk.level].word} risk, ${risk.score} out of 100` : "no score yet"}`;
                return (
                  <g
                    key={d.id}
                    role="button"
                    tabIndex={0}
                    aria-label={name}
                    aria-pressed={isSelected}
                    className="cursor-pointer outline-none [&:focus-visible>.ring]:stroke-amber"
                    onClick={() => onSelect(d.id)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        onSelect(d.id);
                      }
                    }}
                  >
                    <title>{name}</title>
                    <circle cx={x} cy={y} r={r * 2.4} fill="transparent" />
                    <circle className="ring" cx={x} cy={y} r={r * 1.9} fill="none" stroke={isSelected ? "#1f2a24" : "transparent"} strokeWidth={r * 0.35} />
                    {level ? (
                      <path d={shapePath(level, x, y, r)} fill={riskStyle[level].fill} stroke="#fff" strokeWidth={r * 0.3} strokeLinejoin="round" />
                    ) : (
                      <circle cx={x} cy={y} r={r * 0.8} fill="#b8beb5" stroke="#fff" strokeWidth={r * 0.3} />
                    )}
                    {isSelected && (
                      <text
                        x={x + r * 2.2}
                        y={y + r * 0.45}
                        fontSize={r * 1.6}
                        fontWeight="700"
                        fill="#1f2a24"
                        stroke="#fafaf7"
                        strokeWidth={r * 0.5}
                        paintOrder="stroke"
                        textAnchor={x > frame.box[0] + frame.box[2] * 0.62 ? "end" : "start"}
                        dx={x > frame.box[0] + frame.box[2] * 0.62 ? -r * 4.4 : 0}
                      >
                        {d.name}
                      </text>
                    )}
                  </g>
                );
              })}
          </svg>
        </figure>
      ))}
    </div>
  );
}

/** A small, still map with a pin on one district. */
export function LocatorMap({ districtId }: { districtId: string }) {
  const p = points[districtId];
  const district = getDistrict(districtId);
  if (!p || !district) return null;
  const frame = frames.find((f) => inFrame(f, p)) ?? frames[0];
  const r = frame.id === "peninsula" ? 10 : 18;
  return (
    <svg viewBox={frame.box.join(" ")} className="block h-auto w-full" role="img" aria-label={`Map of Malaysia with ${district.name}, ${district.state} marked`}>
      <Land highlightState={district.state} />
      <circle cx={p[0]} cy={p[1]} r={r * 2.2} fill="#1b6b3a" opacity="0.15" />
      <path
        d={`M${p[0]} ${p[1]} l${-r * 0.9} ${-r * 1.6} a${r} ${r} 0 1 1 ${r * 1.8} 0 z`}
        transform={`translate(0 ${-r * 0.1})`}
        fill="#1b6b3a"
        stroke="#fff"
        strokeWidth={r * 0.25}
      />
      <circle cx={p[0]} cy={p[1] - r * 2.1} r={r * 0.4} fill="#fff" />
    </svg>
  );
}
