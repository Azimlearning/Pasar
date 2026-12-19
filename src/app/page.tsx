import { Suspense } from "react";
import { Market, MarketFallback } from "@/components/market/Market";

export default function Home() {
  // The market reads its filters from the address bar, which only exists in the browser.
  return (
    <Suspense fallback={<MarketFallback />}>
      <Market />
    </Suspense>
  );
}
