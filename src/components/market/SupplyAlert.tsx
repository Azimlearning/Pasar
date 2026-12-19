"use client";

import { TriangleAlert, X } from "lucide-react";
import Link from "next/link";
import { getDistrict } from "@/lib/districts";
import { alertKey, joinNames } from "@/lib/listings";
import { useStoredItem, writeItem } from "@/lib/storage";

const KEY = "pasar:alert-dismissed";

/** Names the HIGH-risk districts that have produce on sale. Comes back when that set of districts changes. */
export function SupplyAlert({ districtIds }: { districtIds: string[] }) {
  const dismissed = useStoredItem("localStorage", KEY);
  const key = alertKey(districtIds);
  if (districtIds.length === 0 || dismissed === key) return null;
  const names = districtIds.map((id) => {
    const d = getDistrict(id);
    return d ? `${d.name} (${d.state})` : id;
  });
  return (
    <div data-tour="alert-banner" role="region" aria-label="Supply alert" className="flex items-start gap-3 rounded-card border border-amber bg-amber-soft p-3 pr-1 sm:p-4 sm:pr-2">
      <TriangleAlert size={22} className="mt-0.5 shrink-0 text-amber-ink" aria-hidden />
      <div className="flex-1 text-[15px] text-ink">
        <p>
          <b>Supply disruption alert:</b> farms in {joinNames(names)} may be affected by flooding this week. Stock up now.
        </p>
        <p className="mt-1 text-sm">
          <Link href="/?sort=risk" className="font-semibold text-forest underline underline-offset-2">
            Show these listings first
          </Link>
          <span className="text-muted"> · </span>
          <Link href="/risk" className="font-semibold text-forest underline underline-offset-2">
            See the risk map
          </Link>
        </p>
      </div>
      <button
        type="button"
        onClick={() => writeItem("localStorage", KEY, key)}
        className="-mt-1 grid size-11 shrink-0 place-items-center rounded-control text-ink hover:bg-amber/25"
        aria-label="Dismiss supply alert"
      >
        <X size={20} aria-hidden />
      </button>
    </div>
  );
}
