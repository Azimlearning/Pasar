import type { Metadata } from "next";
import { FarmerArea } from "@/components/farmer/FarmerArea";

export const metadata: Metadata = {
  title: "For farmers",
  description: "List your produce in a minute, take orders on WhatsApp and see this week's flood risk for your district.",
};

export default function FarmersPage() {
  return <FarmerArea />;
}
