"use client";

import { useState, type FormEvent } from "react";
import { CropArt } from "@/components/art/CropArt";
import { ListingCard } from "@/components/market/ListingCard";
import { Button } from "@/components/ui/Button";
import { describe, Field, inputClass } from "@/components/ui/Field";
import { cropIds, crops, unitPlural, units } from "@/lib/crops";
import { malaysiaToday } from "@/lib/dates";
import { checkListing, harvestShortcuts, previewListing, withCrop, type Errors, type ListingDraft, type ListingField } from "@/lib/forms";
import type { Farmer, ListingInput } from "@/lib/types";

/** The listing form, with a preview of the card buyers will see. */
export function ListingEditor({
  farmer,
  initial,
  editing,
  onSave,
  onCancel,
}: {
  farmer: Farmer;
  initial: ListingDraft;
  editing: boolean;
  onSave: (input: ListingInput) => Promise<void>;
  onCancel: () => void;
}) {
  const today = malaysiaToday();
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<Errors<ListingField>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = <K extends ListingField>(key: K, value: ListingDraft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { input, errors: found } = checkListing(draft, today);
    setErrors(found);
    setFailure(null);
    if (!input) {
      const first = Object.keys(found)[0];
      const target = first === "crop" ? document.querySelector<HTMLElement>("[name=crop]") : document.getElementById(`ls-${first}`);
      target?.focus();
      return;
    }
    setBusy(true);
    try {
      await onSave(input);
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "Could not save. Please try again.");
      setBusy(false);
    }
  }

  const preview = previewListing(draft, farmer, today);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <form onSubmit={submit} noValidate className="min-w-0 space-y-5">
        <fieldset className="min-w-0">
          <legend className="text-base font-semibold">What are you selling?</legend>
          <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6" aria-describedby={errors.crop ? "ls-crop-error" : undefined}>
            {cropIds.map((id) => {
              const checked = draft.crop === id;
              return (
                <label
                  key={id}
                  className={`relative cursor-pointer overflow-hidden rounded-control border-2 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-amber ${
                    checked ? "border-forest" : "border-line hover:border-muted"
                  }`}
                >
                  <input type="radio" name="crop" value={id} checked={checked} onChange={() => {
                      setDraft((d) => withCrop(d, id));
                      setErrors((e) => ({ ...e, crop: undefined }));
                    }} className="sr-only" />
                  <CropArt crop={id} className="block aspect-[4/3] w-full" />
                  <span className={`block px-1 py-1.5 text-center text-sm font-semibold ${checked ? "bg-forest text-white" : "bg-card"}`}>{crops[id].name}</span>
                </label>
              );
            })}
          </div>
          {errors.crop && (
            <p id="ls-crop-error" className="mt-1.5 text-sm font-medium text-danger-ink">
              {errors.crop}
            </p>
          )}
        </fieldset>

        <Field id="ls-variety" label="Variety" optional hint="For example Berangan for bananas." error={errors.variety}>
          <input {...describe("ls-variety", errors.variety, true)} value={draft.variety} onChange={(e) => set("variety", e.target.value)} className={inputClass(!!errors.variety)} />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="ls-quantity" label="How much do you have?" error={errors.quantity}>
            <div className="flex gap-2">
              <input
                {...describe("ls-quantity", errors.quantity)}
                inputMode="decimal"
                value={draft.quantity}
                onChange={(e) => set("quantity", e.target.value)}
                className={`${inputClass(!!errors.quantity, "min-w-0 flex-1")}`}
              />
              <label htmlFor="ls-unit" className="sr-only">
                Unit
              </label>
              <select id="ls-unit" value={draft.unit} onChange={(e) => set("unit", e.target.value as ListingDraft["unit"])} className={inputClass(false, "w-36 shrink-0")}>
                {units.map((u) => (
                  <option key={u} value={u}>
                    {unitPlural(u)}
                  </option>
                ))}
              </select>
            </div>
          </Field>
          <Field id="ls-price" label={`Price for one ${draft.unit}`} error={errors.price}>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 font-semibold text-muted">RM</span>
              <input {...describe("ls-price", errors.price)} inputMode="decimal" value={draft.price} onChange={(e) => set("price", e.target.value)} className={`${inputClass(!!errors.price)} pl-11`} />
            </div>
          </Field>
        </div>

        <Field id="ls-harvestedOn" label="When was it picked?" error={errors.harvestedOn}>
          <div className="flex flex-wrap gap-2">
            {harvestShortcuts(today).map((s) => (
              <button
                key={s.date}
                type="button"
                aria-pressed={draft.harvestedOn === s.date}
                onClick={() => set("harvestedOn", s.date)}
                className={`min-h-12 rounded-control border px-4 font-semibold ${draft.harvestedOn === s.date ? "border-forest bg-forest text-white" : "border-line bg-card hover:bg-paper"}`}
              >
                {s.label}
              </button>
            ))}
            <input
              {...describe("ls-harvestedOn", errors.harvestedOn)}
              type="date"
              aria-label="Or choose a day"
              value={draft.harvestedOn}
              onChange={(e) => set("harvestedOn", e.target.value)}
              className={inputClass(!!errors.harvestedOn, "w-auto")}
            />
          </div>
        </Field>

        <Field id="ls-pickupInfo" label="Where and when can buyers collect?" error={errors.pickupInfo}>
          <textarea
            {...describe("ls-pickupInfo", errors.pickupInfo)}
            rows={3}
            value={draft.pickupInfo}
            onChange={(e) => set("pickupInfo", e.target.value)}
            className={`${inputClass(!!errors.pickupInfo)} py-2.5`}
          />
        </Field>

        <Field id="ls-whatsapp" label="WhatsApp number for orders" optional hint={farmer.demo ? "Demo farm: leave empty, so test orders reach nobody." : "For example 012-345 6789."} error={errors.whatsapp}>
          <input
            {...describe("ls-whatsapp", errors.whatsapp, true)}
            type="tel"
            inputMode="tel"
            value={draft.whatsapp}
            onChange={(e) => set("whatsapp", e.target.value)}
            className={inputClass(!!errors.whatsapp)}
          />
        </Field>

        <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-control border border-line bg-card px-3">
          <input type="checkbox" checked={draft.active} onChange={(e) => set("active", e.target.checked)} className="size-5 accent-[#1b6b3a]" />
          <span className="font-semibold">Show it on the market now</span>
        </label>

        {failure && (
          <p role="alert" className="rounded-control bg-danger-soft p-3 text-sm font-medium text-danger-ink">
            {failure}
          </p>
        )}
        {Object.values(errors).some(Boolean) && (
          <p role="alert" className="text-sm font-medium text-danger-ink">
            Please fix the {Object.values(errors).filter(Boolean).length === 1 ? "item" : "items"} marked in red.
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" variant="forest" disabled={busy} className="min-h-12 px-6 text-base">
            {busy ? "Saving..." : editing ? "Save changes" : "Put it on the market"}
          </Button>
          <Button variant="outline" onClick={onCancel} disabled={busy} className="min-h-12 text-base">
            Cancel
          </Button>
        </div>
      </form>

      <aside aria-label="Preview" className="lg:sticky lg:top-24 lg:self-start">
        <p className="mb-2 text-sm font-semibold text-muted">What buyers will see</p>
        {draft.crop ? (
          <div className="pointer-events-none max-w-[300px]" inert>
            <ListingCard listing={preview} />
          </div>
        ) : (
          <div className="grid aspect-[3/4] max-w-[300px] place-items-center rounded-card border-2 border-dashed border-line p-6 text-center text-muted">
            Choose what you are selling and your card appears here.
          </div>
        )}
        {!draft.active && <p className="mt-2 text-sm text-muted">Hidden from the market until you turn it on.</p>}
      </aside>
    </div>
  );
}
