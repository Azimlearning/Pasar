import type { Metadata } from "next";
import { Suspense } from "react";
import { RiskExplorer } from "@/components/risk/RiskExplorer";

export const metadata: Metadata = {
  title: "Supply risk map",
  description: "Flood and heavy rain risk to farm supply in 24 Malaysian districts over the next 7 days, with a replay of past flood weeks.",
};

export default function RiskPage() {
  return (
    <Suspense>
      <RiskExplorer />
    </Suspense>
  );
}
