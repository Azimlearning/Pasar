"use client";

import { CheckCircle2, LogOut, Pause, Pencil, Play, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { CropArt } from "@/components/art/CropArt";
import { Labu } from "@/components/art/Labu";
import { FarmerRiskPanel } from "@/components/farmer/FarmerRiskPanel";
import { ListingEditor } from "@/components/farmer/ListingEditor";
import { useStore } from "@/components/providers/StoreProvider";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { cropTitle, formatPrice, formatQuantity } from "@/lib/crops";
import { freshness, malaysiaToday } from "@/lib/dates";
import { getDistrict } from "@/lib/districts";
import { draftFromListing, emptyDraft } from "@/lib/forms";
import type { Farmer, Listing, ListingInput } from "@/lib/types";

type Editing = { id: string | null } | null;

export function Dashboard({ farmer }: { farmer: Farmer }) {
  const { store, listings } = useStore();
  const mine = listings.filter((l) => l.farmerId === farmer.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const [editing, setEditing] = useState<Editing>(null);
  const [toDelete, setToDelete] = useState<Listing | null>(null);
  const [notice, setNotice] = useState<{ text: string; celebrate: boolean } | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const editorRef = useRef<HTMLHeadingElement>(null);
  const listRef = useRef<HTMLHeadingElement>(null);
  const district = getDistrict(farmer.districtId);
  const today = malaysiaToday();

  const open = (id: string | null) => {
    setNotice(null);
    setEditing({ id });
    requestAnimationFrame(() => {
      editorRef.current?.scrollIntoView({ block: "start" });
      editorRef.current?.focus();
    });
  };
  const close = () => {
    setEditing(null);
    requestAnimationFrame(() => listRef.current?.focus());
  };

  async function save(input: ListingInput) {
    if (!store || !editing) return;
    const saved = await store.saveListing(editing.id, input);
    const created = editing.id === null;
    setEditing(null);
    setNotice({
      text: created
        ? `Saved. Your ${cropTitle(saved).toLowerCase()} listing ${saved.active ? "is on the market now" : "is saved but hidden"}.`
        : `Saved your changes to the ${cropTitle(saved).toLowerCase()} listing.`,
      celebrate: created,
    });
    requestAnimationFrame(() => listRef.current?.scrollIntoView({ block: "start" }));
  }

  async function run(action: () => Promise<unknown>, done: string) {
    setFailure(null);
    try {
      await action();
      setNotice({ text: done, celebrate: false });
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    }
  }

  const togglePause = (l: Listing) => {
    const { crop, variety, quantity, unit, pricePerUnit, pickupInfo, whatsapp, harvestedOn } = l;
    return run(
      () => store!.saveListing(l.id, { crop, variety, quantity, unit, pricePerUnit, pickupInfo, whatsapp, harvestedOn, active: !l.active }),
      l.active ? `${cropTitle(l)} is paused. Buyers will not see it.` : `${cropTitle(l)} is back on the market.`,
    );
  };

  const editingListing = editing?.id ? mine.find((l) => l.id === editing.id) : undefined;
  const lastPickup = mine[0]?.pickupInfo;

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 md:pt-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl leading-tight font-bold text-forest md:text-4xl">Hello, {farmer.name}</h1>
          <p className="text-muted">
            {farmer.farmName} · {district ? `${district.name}, ${district.state}` : farmer.districtId}
          </p>
        </div>
        <Button variant="outline" onClick={() => store?.signOut()}>
          <LogOut size={18} aria-hidden /> Sign out
        </Button>
      </div>
      {store?.kind === "browser" && (
        <p className="mt-3 rounded-control bg-paper px-3 py-2 text-sm text-muted">
          {farmer.demo ? "You are the demo farmer. " : ""}Everything here stays in this browser. Nothing is sent anywhere.
        </p>
      )}

      <div className="mt-5">
        <FarmerRiskPanel districtId={farmer.districtId} />
      </div>

      <div aria-live="polite" className="mt-6">
        {notice && (
          <div className="flex items-center gap-3 rounded-card border border-leaf bg-leaf-soft p-3">
            {notice.celebrate ? <Labu mood="celebrate" size={64} className="shrink-0" /> : <CheckCircle2 size={22} className="shrink-0 text-leaf-ink" aria-hidden />}
            <p className="font-semibold text-ink">
              {notice.text}{" "}
              {notice.celebrate && (
                <Link href="/" className="text-leaf-ink underline">
                  See the market
                </Link>
              )}
            </p>
          </div>
        )}
        {failure && (
          <p role="alert" className="rounded-control bg-danger-soft p-3 text-sm font-medium text-danger-ink">
            {failure}
          </p>
        )}
      </div>

      {editing ? (
        <section aria-labelledby="editor-heading" className="mt-6 rounded-card border border-line bg-card p-4 sm:p-6">
          <h2 id="editor-heading" ref={editorRef} tabIndex={-1} className="mb-4 font-display text-2xl font-bold text-forest outline-none">
            {editing.id ? `Change ${editingListing ? cropTitle(editingListing).toLowerCase() : "listing"}` : "New listing"}
          </h2>
          <ListingEditor
            key={editing.id ?? "new"}
            farmer={farmer}
            editing={editing.id !== null}
            initial={editingListing ? draftFromListing(editingListing) : emptyDraft(today, { pickupInfo: lastPickup, whatsapp: farmer.whatsapp })}
            onSave={save}
            onCancel={close}
          />
        </section>
      ) : (
        <section data-tour="farmer-list" aria-labelledby="mine-heading" className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="mine-heading" ref={listRef} tabIndex={-1} className="font-display text-2xl font-bold text-forest outline-none">
              My listings <span className="text-lg font-semibold text-muted">({mine.length})</span>
            </h2>
            <Button data-tour="farmer-new" variant="forest" onClick={() => open(null)} className="min-h-12 text-base">
              <Plus size={20} aria-hidden /> New listing
            </Button>
          </div>
          {mine.length === 0 ? (
            <div className="mt-3 flex flex-col items-center rounded-card border border-dashed border-line bg-card px-4 py-10 text-center">
              <Labu mood="happy" size={96} />
              <p className="mt-3 text-lg font-semibold">Nothing on the market yet</p>
              <p className="mt-1 text-muted">Press New listing to sell your first harvest. It takes about a minute.</p>
            </div>
          ) : (
            <ul className="mt-3 space-y-3">
              {mine.map((l) => (
                <li key={l.id} className="flex flex-col gap-3 rounded-card border border-line bg-card p-3 sm:flex-row sm:items-center">
                  <div className="flex flex-1 items-center gap-3">
                    <CropArt crop={l.crop} className={`h-[66px] w-[88px] shrink-0 rounded-control ${l.active ? "" : "opacity-50 grayscale"}`} />
                    <div className="min-w-0">
                      <p className="text-lg font-bold">
                        <Link href={`/listing/${l.id}`} className="hover:underline">
                          {cropTitle(l)}
                        </Link>
                      </p>
                      <p className="text-sm text-ink">
                        {formatPrice(l.pricePerUnit)} / {l.unit} · {formatQuantity(l.quantity, l.unit)}
                      </p>
                      <p className="text-sm text-muted">
                        <span className={`font-semibold ${l.active ? "text-leaf-ink" : "text-amber-ink"}`}>{l.active ? "On sale" : "Paused"}</span> ·{" "}
                        {freshness(l.harvestedOn, today)}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 sm:flex">
                    <Button variant="outline" onClick={() => open(l.id)} aria-label={`Change ${cropTitle(l)}`}>
                      <Pencil size={17} aria-hidden /> Change
                    </Button>
                    <Button variant="outline" onClick={() => togglePause(l)} aria-label={`${l.active ? "Pause" : "Resume"} ${cropTitle(l)}`}>
                      {l.active ? <Pause size={17} aria-hidden /> : <Play size={17} aria-hidden />}
                      {l.active ? "Pause" : "Resume"}
                    </Button>
                    <Button variant="outline" onClick={() => setToDelete(l)} className="text-danger-ink" aria-label={`Delete ${cropTitle(l)}`}>
                      <Trash2 size={17} aria-hidden /> Delete
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <Dialog open={toDelete !== null} onClose={() => setToDelete(null)} title="Delete this listing?">
        {toDelete && (
          <div>
            <p className="text-[15px]">
              <b>{cropTitle(toDelete)}</b>, {formatQuantity(toDelete.quantity, toDelete.unit)} at {formatPrice(toDelete.pricePerUnit)} / {toDelete.unit}, will be taken off the market. This cannot be
              undone. To hide it for a while, use Pause instead.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button
                variant="danger"
                autoFocus={false}
                onClick={() => {
                  const target = toDelete;
                  setToDelete(null);
                  run(() => store!.deleteListing(target.id), `${cropTitle(target)} was deleted.`);
                }}
              >
                <Trash2 size={18} aria-hidden /> Yes, delete it
              </Button>
              <Button variant="outline" autoFocus onClick={() => setToDelete(null)}>
                Keep it
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
