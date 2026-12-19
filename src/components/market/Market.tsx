"use client";

import { RefreshCw, Search, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Labu } from "@/components/art/Labu";
import { ListingCard, ListingCardSkeleton } from "@/components/market/ListingCard";
import { SupplyAlert } from "@/components/market/SupplyAlert";
import { useRisk } from "@/components/providers/RiskProvider";
import { useStore } from "@/components/providers/StoreProvider";
import { Button } from "@/components/ui/Button";
import { cropIds, crops } from "@/lib/crops";
import { states } from "@/lib/districts";
import { filterListings, filtersToQuery, highRiskDistricts, noFilters, parseFilters, sortListings, sortOptions, type Filters } from "@/lib/listings";

const control = "h-12 rounded-control border border-line bg-card px-3 text-[15px] text-ink";

function setUrl(filters: Filters) {
  const query = filtersToQuery(filters);
  window.history.replaceState(null, "", query ? `/?${query}` : "/");
}

export function Market() {
  const params = useSearchParams();
  const fromUrl = parseFilters(params);
  // The search box keeps its own text so typing never waits for the address bar.
  const [q, setQ] = useState(fromUrl.q);
  const filters: Filters = { ...fromUrl, q };
  const { listings, status, retry } = useStore();
  const { snapshot } = useRisk();

  const shown = useMemo(
    () => sortListings(filterListings(listings, filters), filters.sort, snapshot),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [listings, snapshot, filters.q, filters.state, filters.crop, filters.sort],
  );
  const high = useMemo(() => highRiskDistricts(listings, snapshot), [listings, snapshot]);
  const update = (patch: Partial<Filters>) => setUrl({ ...filters, ...patch });
  const filtered = filters.q.trim() !== "" || filters.state !== "" || filters.crop !== null;
  const clear = () => {
    setQ("");
    setUrl({ ...noFilters, sort: filters.sort });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 md:pt-8">
      <h1 className="font-display text-3xl leading-tight font-bold text-forest md:text-[40px]">Fresh from the farm. Direct to you.</h1>
      <p className="mt-1 max-w-2xl text-muted">
        Buy straight from Malaysian farmers. Every listing shows how likely floods and heavy rain are to disrupt supply from that district this week.
      </p>

      <search className="mt-5 block" aria-label="Find produce">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1" data-tour="search">
            <label htmlFor="market-search" className="sr-only">
              Search by produce or farm
            </label>
            <Search size={20} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" aria-hidden />
            <input
              id="market-search"
              type="search"
              value={q}
              placeholder="Search by produce or farm"
              onChange={(event) => {
                setQ(event.target.value);
                setUrl({ ...filters, q: event.target.value });
              }}
              className={`${control} w-full pl-10`}
            />
          </div>
          <div className="flex gap-2" data-tour="filters">
            <label htmlFor="market-state" className="sr-only">
              Region
            </label>
            <select id="market-state" value={filters.state} onChange={(event) => update({ state: event.target.value })} className={`${control} min-w-0 flex-1 sm:w-44`}>
              <option value="">All Regions</option>
              {states.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <label htmlFor="market-sort" className="sr-only">
              Sort
            </label>
            <select
              id="market-sort"
              value={filters.sort}
              onChange={(event) => update({ sort: event.target.value as Filters["sort"] })}
              className={`${control} min-w-0 flex-1 sm:w-48`}
            >
              {sortOptions.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="-mx-4 mt-3 overflow-x-auto px-4 pb-1" role="group" aria-label="Crop">
          <ul className="flex w-max gap-2">
            {[null, ...cropIds].map((id) => {
              const active = filters.crop === id;
              return (
                <li key={id ?? "all"}>
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => update({ crop: id })}
                    className={`min-h-11 rounded-full border px-4 text-sm font-semibold whitespace-nowrap ${
                      active ? "border-forest bg-forest text-white" : "border-line bg-card text-ink hover:border-forest"
                    }`}
                  >
                    {id ? crops[id].name : "All produce"}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </search>

      <div className="mt-4 space-y-4">
        <SupplyAlert districtIds={high} />
        <div className="flex min-h-11 items-center justify-between gap-3">
          <p aria-live="polite" className="text-sm font-medium text-muted">
            {status === "ready" ? `${shown.length} ${shown.length === 1 ? "listing" : "listings"}${filtered ? " found" : ""}` : status === "loading" ? "Loading listings" : ""}
          </p>
          {filtered && (
            <button type="button" onClick={clear} className="inline-flex min-h-11 items-center gap-1 rounded-control px-2 text-sm font-semibold text-leaf-ink hover:bg-leaf-soft">
              <X size={16} aria-hidden /> Clear filters
            </button>
          )}
        </div>
      </div>

      {status === "error" ? (
        <div className="flex flex-col items-center rounded-card border border-line bg-card px-4 py-10 text-center">
          <Labu mood="sorry" size={110} />
          <h2 className="mt-3 font-display text-2xl font-bold text-forest">We could not load the listings</h2>
          <p className="mt-1 max-w-md text-muted">Please check your connection and try again.</p>
          <Button className="mt-4" onClick={retry}>
            <RefreshCw size={18} aria-hidden /> Try again
          </Button>
        </div>
      ) : status === "loading" ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <ListingCardSkeleton key={i} />
          ))}
        </div>
      ) : shown.length === 0 ? (
        <div className="flex flex-col items-center rounded-card border border-line bg-card px-4 py-10 text-center">
          <Labu mood="sorry" size={110} />
          <h2 className="mt-3 font-display text-2xl font-bold text-forest">Nothing matches yet</h2>
          <p className="mt-1 max-w-md text-muted">
            {filters.q.trim() ? <>No produce matches &ldquo;{filters.q.trim()}&rdquo;</> : "No produce matches these choices"}
            {filters.state ? ` in ${filters.state}` : ""}
            {filters.crop ? ` for ${crops[filters.crop].name.toLowerCase()}` : ""}. Try another word, or look across all regions.
          </p>
          <Button className="mt-4" variant="outline" onClick={clear}>
            Show all produce
          </Button>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3" aria-label="Listings">
          {shown.map((listing, i) => (
            <li key={listing.id} className="flex">
              <ListingCard listing={listing} first={i === 0} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** What the page shows before the browser has read the address bar. */
export function MarketFallback() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 md:pt-8">
      <h1 className="font-display text-3xl leading-tight font-bold text-forest md:text-[40px]">Fresh from the farm. Direct to you.</h1>
      <div className="skeleton mt-6 h-12 rounded-control" />
      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <ListingCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
