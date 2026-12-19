"use client";

import { BellRing, Check } from "lucide-react";
import { useFollows } from "@/components/providers/useFollows";
import { getDistrict } from "@/lib/districts";

export function FollowButton({ districtId, className = "" }: { districtId: string; className?: string }) {
  const { follows, toggle, ready } = useFollows();
  const following = districtId in follows;
  const name = getDistrict(districtId)?.name ?? districtId;
  return (
    <div className={className}>
      <button
        type="button"
        data-tour="follow"
        aria-pressed={following}
        disabled={!ready && !following}
        onClick={() => toggle(districtId)}
        className={`inline-flex min-h-11 items-center gap-2 rounded-control border px-4 text-[15px] font-semibold transition-colors disabled:opacity-60 ${
          following ? "border-forest bg-forest text-white hover:bg-forest-dark" : "border-forest bg-card text-forest hover:bg-leaf-soft"
        }`}
      >
        {following ? <Check size={18} aria-hidden /> : <BellRing size={18} aria-hidden />}
        {following ? `Following ${name}` : `Follow ${name}`}
      </button>
      <p className="sr-only" aria-live="polite">
        {following ? `You follow ${name}. The bell tells you when its risk level changes.` : ""}
      </p>
    </div>
  );
}
