import { Waves } from "lucide-react";

/** Today's river flow against the district's own record, with the levels where the score turns medium and high. */
export function RiverMeter({ percentile }: { percentile: number }) {
  const p = Math.min(100, Math.max(0, Math.round(percentile)));
  return (
    <div>
      <p className="flex items-center gap-2 text-sm">
        <Waves size={18} className="text-[#2b6f9e]" aria-hidden />
        <span>
          The river is higher than on <b className="tabular-nums">{p}%</b> of days in its record.
        </span>
      </p>
      <div className="relative mt-3 h-2.5 rounded-full bg-[#dbe8f2]" role="img" aria-label={`River level: higher than ${p}% of days`}>
        <div className="absolute inset-y-0 left-0 rounded-full bg-[#2b6f9e]" style={{ width: `${p}%` }} />
        {[80, 95].map((mark) => (
          <span key={mark} className="absolute -top-1 -bottom-1 w-0.5 bg-ink/50" style={{ left: `${mark}%` }} aria-hidden />
        ))}
      </div>
      <div className="relative mt-1.5 h-4 text-[10px] text-muted" aria-hidden>
        <span className="absolute left-0">Usual</span>
        <span className="absolute -translate-x-full" style={{ left: "80%" }}>
          High
        </span>
        <span className="absolute right-0">Very high</span>
      </div>
    </div>
  );
}
