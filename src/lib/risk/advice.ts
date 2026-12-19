// Plain words for farmers and buyers. Pure functions, safe in the browser.
import type { RiskLevel } from "@/lib/types";

export function farmerAdvice(level: RiskLevel, districtName: string): { title: string; body: string } {
  if (level === "HIGH") {
    return {
      title: "High flood risk this week",
      body: `High flood risk for ${districtName} this week. Consider listing your produce now to secure buyers before the event.`,
    };
  }
  if (level === "MEDIUM") {
    return {
      title: "Some rain expected",
      body: `Rivers around ${districtName} may run higher than usual this week. Keep an eye on the forecast and plan your harvest and pickups early.`,
    };
  }
  return {
    title: "Normal conditions",
    body: `No weather disruptions are forecast for ${districtName} this week. List and sell as usual.`,
  };
}

export function buyerNote(level: RiskLevel): string {
  if (level === "HIGH") {
    return "Flood risk detected for this region. The farmer may need to sell quickly, so ordering now helps.";
  }
  if (level === "MEDIUM") return "Some rainfall forecast this week. Consider ordering soon.";
  return "No weather disruptions forecast for this region.";
}
