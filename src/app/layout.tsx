import type { Metadata, Viewport } from "next";
import { Baloo_2, Inter } from "next/font/google";
import { Onboarding } from "@/components/Onboarding";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { ReplayStrip } from "@/components/layout/ReplayStrip";
import { RiskProvider } from "@/components/providers/RiskProvider";
import { StoreProvider } from "@/components/providers/StoreProvider";
import { listScenarios } from "@/lib/risk/engine";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const baloo = Baloo_2({ subsets: ["latin"], variable: "--font-baloo", weight: ["600", "700", "800"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://pasar-putrahack.vercel.app"),
  title: { default: "Pasar: fresh from the farm, direct to you", template: "%s · Pasar" },
  description:
    "Buy produce straight from Malaysian farms. Every listing shows how likely floods and heavy rain are to disrupt supply from that district this week.",
  openGraph: { siteName: "Pasar", type: "website" },
};

export const viewport: Viewport = { themeColor: "#1b6b3a" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-MY" className={`${inter.variable} ${baloo.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <a
          href="#main"
          className="sr-only z-50 rounded-control bg-forest px-4 py-3 font-semibold text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          Skip to content
        </a>
        <RiskProvider scenarios={listScenarios()}>
          <StoreProvider>
            <Header />
            <ReplayStrip />
            <main id="main" tabIndex={-1} className="flex-1 outline-none">
              {children}
            </main>
            <Footer />
            <Onboarding />
          </StoreProvider>
        </RiskProvider>
      </body>
    </html>
  );
}
