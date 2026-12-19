"use client";

import { ArrowLeft, ArrowRight, CalendarDays, MapPin, Package } from "lucide-react";
import Link from "next/link";
import { CropArt } from "@/components/art/CropArt";
import { Labu } from "@/components/art/Labu";
import { ListingCard } from "@/components/market/ListingCard";
import { OrderButton } from "@/components/market/OrderDialog";
import { useRisk } from "@/components/providers/RiskProvider";
import { useStore } from "@/components/providers/StoreProvider";
import { DriverBars } from "@/components/risk/DriverBars";
import { FollowButton } from "@/components/risk/FollowButton";
import { LocatorMap } from "@/components/risk/MalaysiaMap";
import { RainStrip } from "@/components/risk/RainStrip";
import { RiverMeter } from "@/components/risk/RiverMeter";
import { ButtonLink } from "@/components/ui/Button";
import { RiskBadge } from "@/components/ui/RiskBadge";
import { cropTitle, formatPrice, formatQuantity } from "@/lib/crops";
import { formatDate, freshness, malaysiaToday } from "@/lib/dates";
import { getDistrict } from "@/lib/districts";
import { sortListings } from "@/lib/listings";
import { buyerNote } from "@/lib/risk/advice";
import { riskStyle } from "@/lib/riskStyle";

const card = "rounded-card border border-line bg-card p-4 sm:p-5";

function NotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-16 text-center">
      <Labu mood="sorry" size={130} />
      <h1 className="mt-4 font-display text-3xl font-bold text-forest">This listing is not here</h1>
      <p className="mt-2 text-muted">It may have sold out, or the farmer took it down. There is plenty more fresh produce on the market.</p>
      <ButtonLink href="/" className="mt-6">
        <ArrowLeft size={18} aria-hidden /> Back to the market
      </ButtonLink>
    </div>
  );
}

function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-6" aria-busy="true">
      <p className="sr-only" role="status">
        Loading listing
      </p>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="skeleton aspect-[4/3] rounded-card" />
        <div className="space-y-3">
          <div className="skeleton h-9 w-2/3 rounded" />
          <div className="skeleton h-5 w-1/2 rounded" />
          <div className="skeleton h-24 rounded-card" />
        </div>
      </div>
    </div>
  );
}

export function ListingDetail({ id }: { id: string }) {
  const { listings, status } = useStore();
  const { snapshot, status: riskStatus } = useRisk();
  if (status === "loading") return <Loading />;
  const listing = listings.find((l) => l.id === id);
  if (!listing) return <NotFound />;

  const district = getDistrict(listing.districtId);
  const risk = snapshot?.districts[listing.districtId];
  const title = cropTitle(listing);
  const more = sortListings(
    listings.filter((l) => l.active && l.id !== listing.id && getDistrict(l.districtId)?.state === district?.state),
    "fresh",
    snapshot,
  ).slice(0, 3);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-4 pb-28 md:pb-0">
      <Link href="/" className="inline-flex min-h-11 items-center gap-1 rounded-control pr-2 text-sm font-semibold text-forest hover:underline">
        <ArrowLeft size={18} aria-hidden /> Back to the market
      </Link>

      <div className="mt-2 grid gap-6 md:grid-cols-2 md:gap-8">
        <div className="relative aspect-[4/3] overflow-hidden rounded-card border border-line">
          <CropArt crop={listing.crop} className="absolute inset-0 h-full w-full" />
        </div>

        <div>
          <h1 className="font-display text-4xl leading-tight font-bold text-ink">{title}</h1>
          <p className="mt-1 text-muted">
            {listing.farmName} · {district ? `${district.name}, ${district.state}` : listing.districtId}
          </p>
          {!listing.active && <p className="mt-2 inline-block rounded-control bg-paper px-2 py-1 text-sm font-semibold text-muted">Paused by the farmer</p>}
          <p className="mt-4 text-3xl font-bold text-leaf-ink">
            {formatPrice(listing.pricePerUnit)} <span className="text-lg font-semibold">/ {listing.unit}</span>
          </p>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-control border border-line bg-card p-3">
              <dt className="flex items-center gap-1 text-muted">
                <Package size={15} aria-hidden /> Available
              </dt>
              <dd className="mt-0.5 font-semibold">{formatQuantity(listing.quantity, listing.unit)}</dd>
            </div>
            <div className="rounded-control border border-line bg-card p-3">
              <dt className="flex items-center gap-1 text-muted">
                <CalendarDays size={15} aria-hidden /> Harvest
              </dt>
              <dd className="mt-0.5 font-semibold">
                {freshness(listing.harvestedOn, malaysiaToday())}
                <span className="block text-xs font-normal text-muted">{formatDate(listing.harvestedOn)}</span>
              </dd>
            </div>
          </dl>

          <section aria-labelledby="risk-heading" className={`mt-4 rounded-card border p-4 ${risk ? `${riskStyle[risk.level].soft} border-transparent` : "border-line bg-card"}`}>
            <h2 id="risk-heading" className="sr-only">
              Supply risk this week
            </h2>
            {risk ? (
              <>
                <RiskBadge level={risk.level} score={risk.score} size="lg" />
                <p className="mt-2 text-[15px] text-ink">{buyerNote(risk.level)}</p>
              </>
            ) : (
              <p className="text-sm text-muted">{riskStatus === "error" ? "The risk score is not available right now." : "Reading the weather for this district..."}</p>
            )}
          </section>

          <div className="mt-4 hidden md:block">
            <OrderButton listing={listing} className="min-h-13 text-base" />
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[3fr_2fr]">
        <section aria-labelledby="why-heading" className={card}>
          <h2 id="why-heading" className="font-display text-2xl font-bold text-forest">
            Why this score
          </h2>
          {risk ? (
            <>
              <p className="mt-1 text-sm text-muted">What pushed the risk for {district?.name} up or down this week.</p>
              <div className="mt-4" data-tour="risk-why">
                <DriverBars risk={risk} />
              </div>
              <h3 className="mt-6 font-semibold">Rain over two weeks</h3>
              <div className="mt-2" data-tour="risk-rain">
                <RainStrip days={risk.days} />
              </div>
              <h3 className="mt-6 font-semibold">River today</h3>
              <div className="mt-2">
                <RiverMeter percentile={risk.riverPercentile} />
              </div>
              <Link href="/model" className="mt-5 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-leaf-ink hover:underline">
                How the score works <ArrowRight size={16} aria-hidden />
              </Link>
            </>
          ) : (
            <div className="mt-4 space-y-3" aria-hidden>
              <div className="skeleton h-10 rounded" />
              <div className="skeleton h-10 rounded" />
              <div className="skeleton h-28 rounded" />
            </div>
          )}
        </section>

        <div className="space-y-6">
          <section aria-labelledby="pickup-heading" className={card}>
            <h2 id="pickup-heading" className="font-display text-2xl font-bold text-forest">
              Pickup
            </h2>
            <p className="mt-2 flex gap-2 text-[15px]">
              <MapPin size={18} className="mt-0.5 shrink-0 text-muted" aria-hidden />
              {listing.pickupInfo}
            </p>
          </section>

          <section aria-labelledby="farm-heading" className={card}>
            <h2 id="farm-heading" className="font-display text-2xl font-bold text-forest">
              About this farm
            </h2>
            <p className="mt-1 font-semibold">{listing.farmName}</p>
            <p className="text-sm text-muted">{district ? `${district.name}, ${district.state}` : listing.districtId}</p>
            {listing.sample && <p className="mt-2 text-sm text-muted">A sample farm, invented for this demo.</p>}
            <div className="mt-3 flex justify-center rounded-control border border-line bg-paper p-2 [&>svg]:max-h-56 [&>svg]:w-auto">
              <LocatorMap districtId={listing.districtId} />
            </div>
            <FollowButton districtId={listing.districtId} className="mt-4" />
            <p className="mt-2 text-sm text-muted">The bell at the top tells you when the risk level here changes.</p>
          </section>
        </div>
      </div>

      {more.length > 0 && (
        <section aria-labelledby="more-heading" className="mt-10">
          <h2 id="more-heading" className="font-display text-2xl font-bold text-forest">
            More from {district?.state}
          </h2>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {more.map((l) => (
              <li key={l.id} className="flex">
                <ListingCard listing={l} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="pill-clearance fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card py-3 pl-4 md:hidden">
        <OrderButton listing={listing} className="min-h-12 px-3 text-sm whitespace-nowrap" label="Order on WhatsApp" />
      </div>
    </div>
  );
}
