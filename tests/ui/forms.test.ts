import { describe, expect, it } from "vitest";
import { checkListing, checkRegistration, emptyDraft, withCrop } from "@/lib/forms";

const today = "2026-12-19";

describe("listing form", () => {
  it("explains every missing field in plain words", () => {
    const { input, errors } = checkListing({ ...emptyDraft(today), pickupInfo: "" }, today);
    expect(input).toBeNull();
    expect(Object.keys(errors).sort()).toEqual(["crop", "pickupInfo", "price", "quantity"]);
  });

  it("accepts a filled form and tidies the numbers", () => {
    const draft = { ...withCrop(emptyDraft(today), "corn"), quantity: "120", price: "RM 1,80", whatsapp: "012-345 6789" };
    const { input } = checkListing(draft, today);
    expect(input).toMatchObject({ crop: "corn", unit: "cob", quantity: 120, pricePerUnit: 1.8, whatsapp: "60123456789", harvestedOn: today, active: true });
  });

  it("picks the usual unit for a crop unless the farmer changed it", () => {
    const corn = withCrop(emptyDraft(today), "corn");
    expect(corn.unit).toBe("cob");
    expect(withCrop(corn, "kangkung").unit).toBe("bunch");
    expect(withCrop({ ...corn, unit: "kg" }, "kangkung").unit).toBe("kg");
  });

  it("rejects silly values", () => {
    const base = { ...withCrop(emptyDraft(today), "tomato"), quantity: "10", price: "3" };
    expect(checkListing({ ...base, quantity: "-2" }, today).errors.quantity).toBeDefined();
    expect(checkListing({ ...base, price: "abc" }, today).errors.price).toBeDefined();
    expect(checkListing({ ...base, harvestedOn: "2027-02-01" }, today).errors.harvestedOn).toBeDefined();
    expect(checkListing({ ...base, whatsapp: "03-1234 5678" }, today).errors.whatsapp).toBeDefined();
    expect(checkListing(base, today).input).not.toBeNull();
  });
});

describe("registration", () => {
  const ok = { name: "Siti", farmName: "Kebun Siti", districtId: "kuala-selangor", whatsapp: "", email: "", password: "" };
  it("needs no email or password in browser mode", () => {
    expect(checkRegistration(ok, false).input).toEqual({ name: "Siti", farmName: "Kebun Siti", districtId: "kuala-selangor", whatsapp: null });
  });
  it("needs both with an account", () => {
    expect(Object.keys(checkRegistration(ok, true).errors).sort()).toEqual(["email", "password"]);
    expect(checkRegistration({ ...ok, email: "siti@gmail.com", password: "secret1" }, true).input).toMatchObject({ email: "siti@gmail.com" });
  });
  it("rejects an unknown district", () => {
    expect(checkRegistration({ ...ok, districtId: "atlantis" }, false).errors.districtId).toBeDefined();
  });
});
