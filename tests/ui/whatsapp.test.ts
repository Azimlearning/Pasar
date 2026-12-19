import { describe, expect, it } from "vitest";
import { clampQuantity, formatMobile, normaliseMalaysianMobile, orderMessage, whatsappUrl } from "@/lib/whatsapp";

describe("normaliseMalaysianMobile", () => {
  it.each([
    ["012-345 6789", "60123456789"],
    ["0123456789", "60123456789"],
    ["+60 12-345 6789", "60123456789"],
    ["60123456789", "60123456789"],
    ["0060123456789", "60123456789"],
    ["(012) 345.6789", "60123456789"],
    ["011-2345 6789", "601123456789"],
    ["015-4600 1234", "601546001234"],
    ["019 876 5432", "60198765432"],
  ])("%s -> %s", (input, expected) => {
    expect(normaliseMalaysianMobile(input)).toBe(expected);
  });

  it.each([
    "",
    "03-2345 6789", // a landline: WhatsApp needs a mobile
    "012-345 678", // too short
    "012-345 67890", // too long for 012
    "011-234 5678", // 011 numbers have 8 digits after the prefix
    "+65 9123 4567", // Singapore
    "012-345-6789x",
    "call me",
  ])("rejects %j", (input) => {
    expect(normaliseMalaysianMobile(input)).toBeNull();
  });

  it("formats a saved number back", () => {
    expect(formatMobile("60123456789")).toBe("012-345 6789");
    expect(formatMobile("601123456789")).toBe("011-2345 6789");
  });
});

describe("order link", () => {
  const listing = { crop: "tomato", unit: "kg", farmName: "Ladang Pak Hamid" } as const;

  it("writes the message from the spec", () => {
    expect(orderMessage(listing, 5)).toBe("Hi, I'd like to order 5 kg of Tomatoes from your Pasar listing (Ladang Pak Hamid).");
    expect(orderMessage({ crop: "banana", variety: "Berangan", unit: "kg", farmName: "Ladang Norzaini" }, 2)).toContain("2 kg of Banana (Berangan)");
    expect(orderMessage({ crop: "corn", unit: "cob", farmName: "Ladang Jaya" }, 1)).toContain("1 cob of Sweet corn");
    expect(orderMessage({ crop: "corn", unit: "cob", farmName: "Ladang Jaya" }, 12)).toContain("12 cobs");
  });

  it("uses the farmer's number when there is one", () => {
    expect(whatsappUrl("60123456789", "Hi & bye?")).toBe("https://wa.me/60123456789?text=Hi%20%26%20bye%3F");
  });

  it("never invents a number: without one WhatsApp asks who to send to", () => {
    expect(whatsappUrl(null, "Hi")).toBe("https://wa.me/?text=Hi");
    expect(whatsappUrl("", "Hi")).toBe("https://wa.me/?text=Hi");
  });

  it("keeps the quantity within what is available", () => {
    expect(clampQuantity(0, 50)).toBe(1);
    expect(clampQuantity(80, 50)).toBe(50);
    expect(clampQuantity(Number.NaN, 50)).toBe(1);
    expect(clampQuantity(0, 0.5)).toBe(0.5);
    expect(clampQuantity(7, 50)).toBe(7);
  });
});
