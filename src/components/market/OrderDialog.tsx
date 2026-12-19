"use client";

import { Info, Minus, Plus } from "lucide-react";
import { useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { buttonClass } from "@/components/ui/Button";
import { cropTitle, formatPrice, formatQuantity, unitPlural } from "@/lib/crops";
import type { Listing } from "@/lib/types";
import { clampQuantity, orderMessage, whatsappUrl } from "@/lib/whatsapp";

function OrderForm({ listing }: { listing: Listing }) {
  const [quantity, setQuantity] = useState(() => clampQuantity(Math.min(5, listing.quantity), listing.quantity));
  const [edited, setEdited] = useState<string | null>(null);
  const message = edited ?? orderMessage(listing, quantity);
  const total = quantity * listing.pricePerUnit;
  const step = (delta: number) => setQuantity((q) => clampQuantity(q + delta, listing.quantity));

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm text-muted">
          {cropTitle(listing)} from {listing.farmName}, {formatPrice(listing.pricePerUnit)} / {listing.unit}
        </p>
        <label htmlFor="order-qty" className="mt-3 block font-semibold">
          How much? <span className="font-normal text-muted">({formatQuantity(listing.quantity, listing.unit)} available)</span>
        </label>
        <div className="mt-2 flex items-center gap-2">
          <button
            type="button"
            onClick={() => step(-1)}
            disabled={quantity <= Math.min(1, listing.quantity)}
            className="grid size-12 place-items-center rounded-control border border-line text-forest hover:bg-paper disabled:opacity-40"
            aria-label="One less"
          >
            <Minus size={20} aria-hidden />
          </button>
          <input
            id="order-qty"
            type="number"
            inputMode="decimal"
            min={Math.min(1, listing.quantity)}
            max={listing.quantity}
            value={quantity}
            onChange={(event) => setQuantity(clampQuantity(Number(event.target.value), listing.quantity))}
            className="h-12 w-24 rounded-control border border-line text-center text-lg font-semibold tabular-nums"
          />
          <span className="text-muted">{unitPlural(listing.unit)}</span>
          <button
            type="button"
            onClick={() => step(1)}
            disabled={quantity >= listing.quantity}
            className="grid size-12 place-items-center rounded-control border border-line text-forest hover:bg-paper disabled:opacity-40"
            aria-label="One more"
          >
            <Plus size={20} aria-hidden />
          </button>
        </div>
      </div>

      <div>
        <div className="flex items-baseline justify-between">
          <label htmlFor="order-message" className="font-semibold">
            Your message
          </label>
          {edited !== null && (
            <button type="button" onClick={() => setEdited(null)} className="min-h-11 text-sm font-semibold text-leaf-ink underline">
              Reset
            </button>
          )}
        </div>
        <textarea
          id="order-message"
          rows={4}
          value={message}
          onChange={(event) => setEdited(event.target.value)}
          className="mt-2 w-full rounded-control border border-line p-3 text-[15px] leading-relaxed"
        />
      </div>

      <p className="flex items-baseline justify-between border-t border-line pt-4" aria-live="polite">
        <span className="text-muted">Total to pay the farmer</span>
        <span className="text-xl font-bold text-leaf-ink tabular-nums">{formatPrice(total)}</span>
      </p>

      {!listing.whatsapp && (
        <p className="flex gap-2 rounded-control bg-amber-soft p-3 text-sm text-ink">
          <Info size={18} className="mt-0.5 shrink-0 text-amber-ink" aria-hidden />
          <span>This is a sample farm with no real phone number, so WhatsApp will ask who to send the message to.</span>
        </p>
      )}

      <a
        href={whatsappUrl(listing.whatsapp, message)}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonClass("primary", "w-full min-h-12 text-base")}
      >
        <WhatsAppIcon size={20} /> Open WhatsApp
      </a>
    </div>
  );
}

/** The order button and its dialog. No number is ever invented: sample farms open WhatsApp without one. */
export function OrderButton({
  listing,
  tour,
  className = "",
  label = "Order via WhatsApp",
  compact = false,
}: {
  listing: Listing;
  tour?: boolean;
  className?: string;
  label?: string;
  compact?: boolean; // narrow cards on phones say "Order on WhatsApp" in fewer words
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        data-tour={tour ? "order-button" : undefined}
        onClick={() => setOpen(true)}
        className={buttonClass("primary", `w-full ${className}`)}
        aria-haspopup="dialog"
        aria-label={compact ? `${label}: ${cropTitle(listing)}, ${listing.farmName}` : undefined}
      >
        <WhatsAppIcon />
        {compact ? (
          <>
            <span className="sm:hidden">Order</span>
            <span className="hidden sm:inline">{label}</span>
          </>
        ) : (
          label
        )}
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Order via WhatsApp">
        <OrderForm listing={listing} />
      </Dialog>
    </>
  );
}
