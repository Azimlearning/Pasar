import { cropTitle, formatQuantity } from "@/lib/crops";
import type { Listing } from "@/lib/types";

/**
 * Turns the ways people write a Malaysian mobile number into what wa.me needs.
 * "012-345 6789" -> "60123456789". Returns null when it is not a Malaysian mobile number.
 */
export function normaliseMalaysianMobile(input: string): string | null {
  if (/[^\d\s()+.-]/.test(input)) return null;
  let digits = input.replace(/\D/g, "").replace(/^00/, "");
  if (digits.startsWith("60")) digits = digits.slice(2);
  digits = digits.replace(/^0/, "");
  // 011 and 015 numbers carry one digit more than the rest.
  return /^(1[15]\d{8}|1[02346-9]\d{7})$/.test(digits) ? `60${digits}` : null;
}

/** "60123456789" -> "012-345 6789", for showing a saved number back. */
export function formatMobile(digits: string): string {
  const local = `0${digits.replace(/^60/, "")}`;
  return local.length === 11
    ? `${local.slice(0, 3)}-${local.slice(3, 7)} ${local.slice(7)}`
    : `${local.slice(0, 3)}-${local.slice(3, 6)} ${local.slice(6)}`;
}

export function orderMessage(listing: Pick<Listing, "crop" | "variety" | "unit" | "farmName">, quantity: number): string {
  return `Hi, I'd like to order ${formatQuantity(quantity, listing.unit)} of ${cropTitle(listing)} from your Pasar listing (${listing.farmName}).`;
}

/** Without a number WhatsApp opens its own contact picker, so a sample farm never reaches a stranger. */
export function whatsappUrl(number: string | null, message: string): string {
  const digits = number?.replace(/\D/g, "") ?? "";
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/** Keeps an order between 1 and what the farm has. A last half kilo can still be ordered. */
export function clampQuantity(value: number, available: number): number {
  if (!Number.isFinite(value)) return Math.min(1, available);
  return Math.min(Math.max(value, Math.min(1, available)), available);
}
