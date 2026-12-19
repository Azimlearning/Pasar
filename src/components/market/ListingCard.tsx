"use client";

import { Clock } from "lucide-react";
import Link from "next/link";
import { CropArt } from "@/components/art/CropArt";
import { OrderButton } from "@/components/market/OrderDialog";
import { useRisk } from "@/components/providers/RiskProvider";
import { RiskBadge, RiskBadgeSkeleton } from "@/components/ui/RiskBadge";
import { cropTitle, formatPrice, formatQuantity } from "@/lib/crops";
import { freshness, malaysiaToday } from "@/lib/dates";
import { getDistrict } from "@/lib/districts";
import type { Listing } from "@/lib/types";

export function ListingCard({ listing, first = false }: { listing: Listing; first?: boolean }) {
  const { snapshot, status } = useRisk();
  const risk = snapshot?.districts[listing.districtId];
  const district = getDistrict(listing.districtId);
  return (
    <article data-tour={first ? "first-card" : undefined} className="group relative flex w-full flex-col overflow-hidden rounded-card border border-line bg-card">
      <div className="relative aspect-[4/3]">
        <CropArt crop={listing.crop} className="absolute inset-0 h-full w-full" />
        <div className="absolute top-2 right-2" data-tour={first ? "risk-badge" : undefined}>
          {risk ? <RiskBadge level={risk.level} /> : status === "loading" ? <RiskBadgeSkeleton /> : null}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <h3 className="text-base leading-snug font-bold">
          <Link href={`/listing/${listing.id}`} className="after:absolute after:inset-0 hover:underline focus-visible:outline-none">
            {cropTitle(listing)}
          </Link>
        </h3>
        <p className="mt-0.5 text-[13px] leading-snug text-muted">
          {listing.farmName} · {district ? district.name : listing.districtId}
          <span className="hidden sm:inline">, {district?.state}</span>
        </p>
        <p className="mt-2 text-lg leading-tight font-bold text-leaf-ink">
          {formatPrice(listing.pricePerUnit)} <span className="text-sm font-semibold">/ {listing.unit}</span>
        </p>
        <p className="mt-1 text-[13px] text-ink">Available: {formatQuantity(listing.quantity, listing.unit)}</p>
        <p className="mt-0.5 flex items-center gap-1 text-[13px] text-muted">
          <Clock size={13} aria-hidden /> {freshness(listing.harvestedOn, malaysiaToday())}
        </p>
        <div className="relative z-10 mt-auto pt-3">
          <OrderButton listing={listing} tour={first} compact className="px-2 text-[15px]" />
        </div>
      </div>
    </article>
  );
}

export function ListingCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-card border border-line bg-card" aria-hidden>
      <div className="skeleton aspect-[4/3]" />
      <div className="space-y-2 p-4">
        <div className="skeleton h-4 w-2/3 rounded" />
        <div className="skeleton h-3 w-1/2 rounded" />
        <div className="skeleton h-5 w-1/3 rounded" />
        <div className="skeleton mt-4 h-11 rounded-control" />
      </div>
    </div>
  );
}
