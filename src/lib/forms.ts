import { crops, isCropId } from "@/lib/crops";
import { addDays, daysBetween, isDate } from "@/lib/dates";
import { getDistrict } from "@/lib/districts";
import type { CropId, FarmerRegistration, Listing, ListingInput, Unit } from "@/lib/types";
import { formatMobile, normaliseMalaysianMobile } from "@/lib/whatsapp";

export type Errors<K extends string> = Partial<Record<K, string>>;

/** What the listing form holds: text, exactly as typed. */
export interface ListingDraft {
  crop: CropId | "";
  variety: string;
  quantity: string;
  unit: Unit;
  price: string;
  harvestedOn: string;
  pickupInfo: string;
  whatsapp: string;
  active: boolean;
}

export type ListingField = keyof ListingDraft;

export function emptyDraft(today: string, defaults: { pickupInfo?: string; whatsapp?: string | null } = {}): ListingDraft {
  return {
    crop: "",
    variety: "",
    quantity: "",
    unit: "kg",
    price: "",
    harvestedOn: today,
    pickupInfo: defaults.pickupInfo ?? "Collect at the farm. Message me first.",
    whatsapp: defaults.whatsapp ? formatMobile(defaults.whatsapp) : "",
    active: true,
  };
}

export function draftFromListing(l: Listing): ListingDraft {
  return {
    crop: l.crop,
    variety: l.variety ?? "",
    quantity: String(l.quantity),
    unit: l.unit,
    price: l.pricePerUnit.toFixed(2),
    harvestedOn: l.harvestedOn,
    pickupInfo: l.pickupInfo,
    whatsapp: l.whatsapp ? formatMobile(l.whatsapp) : "",
    active: l.active,
  };
}

/** Picking a crop also picks the way it is usually sold. */
export function withCrop(draft: ListingDraft, crop: CropId): ListingDraft {
  return { ...draft, crop, unit: draft.crop === "" || draft.unit === crops[draft.crop as CropId]?.unit ? crops[crop].unit : draft.unit };
}

const number = (text: string) => Number(text.replace(/,/g, ".").replace(/^RM\s*/i, "").trim());

/** Checks the form. Returns the listing to save, or what to fix, in plain words. */
export function checkListing(d: ListingDraft, today: string): { input: ListingInput | null; errors: Errors<ListingField> } {
  const errors: Errors<ListingField> = {};
  if (!isCropId(d.crop)) errors.crop = "Choose what you are selling.";
  const quantity = number(d.quantity);
  if (d.quantity.trim() === "") errors.quantity = "Enter how much you have.";
  else if (!Number.isFinite(quantity) || quantity <= 0) errors.quantity = "Enter a number above 0, for example 20.";
  else if (quantity > 100_000) errors.quantity = "That is more than we can list at once. Enter up to 100,000.";
  const price = number(d.price);
  if (d.price.trim() === "") errors.price = "Enter your price.";
  else if (!Number.isFinite(price) || price <= 0) errors.price = "Enter a price above 0, for example 3.50.";
  else if (price > 10_000) errors.price = "Please check the price. It should be under RM 10,000.";
  if (!isDate(d.harvestedOn)) errors.harvestedOn = "Choose the harvest day.";
  else if (daysBetween(today, d.harvestedOn) > 14) errors.harvestedOn = "Choose a day within the next two weeks.";
  else if (daysBetween(d.harvestedOn, today) > 60) errors.harvestedOn = "This is more than two months ago. Choose a more recent day.";
  if (d.pickupInfo.trim().length < 5) errors.pickupInfo = "Tell buyers where and when to collect.";
  else if (d.pickupInfo.length > 300) errors.pickupInfo = "Please keep this under 300 letters.";
  if (d.variety.length > 40) errors.variety = "Please keep this under 40 letters.";
  const whatsapp = d.whatsapp.trim() === "" ? null : normaliseMalaysianMobile(d.whatsapp);
  if (d.whatsapp.trim() !== "" && !whatsapp) errors.whatsapp = "This does not look like a Malaysian mobile number. Try 012-345 6789.";
  if (Object.keys(errors).length > 0) return { input: null, errors };
  return {
    errors,
    input: {
      crop: d.crop as CropId,
      variety: d.variety.trim() || undefined,
      quantity: Math.round(quantity * 10) / 10,
      unit: d.unit,
      pricePerUnit: Math.round(price * 100) / 100,
      pickupInfo: d.pickupInfo.trim(),
      whatsapp,
      harvestedOn: d.harvestedOn,
      active: d.active,
    },
  };
}

/** A listing-shaped object for the live preview, even while the form is half filled. */
export function previewListing(d: ListingDraft, farm: { farmName: string; districtId: string; id: string }, today: string): Listing {
  const quantity = number(d.quantity);
  const price = number(d.price);
  return {
    id: "preview",
    farmerId: farm.id,
    farmName: farm.farmName,
    crop: isCropId(d.crop) ? d.crop : "tomato",
    variety: d.variety.trim() || undefined,
    quantity: Number.isFinite(quantity) && quantity > 0 ? quantity : 0,
    unit: d.unit,
    pricePerUnit: Number.isFinite(price) && price > 0 ? price : 0,
    districtId: farm.districtId,
    pickupInfo: d.pickupInfo,
    whatsapp: null,
    harvestedOn: isDate(d.harvestedOn) ? d.harvestedOn : today,
    active: d.active,
    createdAt: `${today}T00:00:00.000Z`,
    sample: false,
  };
}

export interface RegistrationDraft {
  name: string;
  farmName: string;
  districtId: string;
  whatsapp: string;
  email: string;
  password: string;
}

export type RegistrationField = keyof RegistrationDraft;

export function checkRegistration(d: RegistrationDraft, withAccount: boolean): { input: FarmerRegistration | null; errors: Errors<RegistrationField> } {
  const errors: Errors<RegistrationField> = {};
  if (d.name.trim().length < 2) errors.name = "Enter your name.";
  if (d.farmName.trim().length < 2) errors.farmName = "Enter your farm's name, for example Kebun Siti.";
  if (!getDistrict(d.districtId)) errors.districtId = "Choose the district where your farm is.";
  const whatsapp = d.whatsapp.trim() === "" ? null : normaliseMalaysianMobile(d.whatsapp);
  if (d.whatsapp.trim() !== "" && !whatsapp) errors.whatsapp = "This does not look like a Malaysian mobile number. Try 012-345 6789.";
  if (withAccount) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) errors.email = "Enter an email address, for example siti@gmail.com.";
    if (d.password.length < 6) errors.password = "Use at least 6 letters or numbers.";
  }
  if (Object.keys(errors).length > 0) return { input: null, errors };
  return {
    errors,
    input: {
      name: d.name.trim(),
      farmName: d.farmName.trim(),
      districtId: d.districtId,
      whatsapp,
      ...(withAccount ? { email: d.email.trim(), password: d.password } : {}),
    },
  };
}

/** The harvest-day shortcuts: today, yesterday, two days ago. */
export const harvestShortcuts = (today: string) => [
  { label: "Today", date: today },
  { label: "Yesterday", date: addDays(today, -1) },
  { label: "2 days ago", date: addDays(today, -2) },
];
