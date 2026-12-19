import type { Metadata } from "next";
import { ListingDetail } from "@/components/market/ListingDetail";
import { cropTitle } from "@/lib/crops";
import { sampleListings } from "@/data/sampleListings";
import { malaysiaToday } from "@/lib/dates";

export async function generateMetadata({ params }: PageProps<"/listing/[id]">): Promise<Metadata> {
  const { id } = await params;
  // Listings live in the browser; only the sample farms are known here.
  const sample = sampleListings(malaysiaToday()).find((l) => l.id === id);
  return sample
    ? { title: `${cropTitle(sample)} from ${sample.farmName}`, description: `Fresh ${cropTitle(sample).toLowerCase()} straight from ${sample.farmName}, with this week's supply risk.` }
    : { title: "Listing" };
}

export default async function ListingPage({ params }: PageProps<"/listing/[id]">) {
  const { id } = await params;
  return <ListingDetail id={id} />;
}
