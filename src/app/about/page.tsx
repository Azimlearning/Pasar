import { CloudRain, ExternalLink, MessageCircle, Sprout } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Labu } from "@/components/art/Labu";

export const metadata: Metadata = {
  title: "About",
  description: "Why Pasar exists, how it works, and what is real and what is invented in this demo.",
};

const why = [
  { icon: Sprout, title: "Direct from farmer", text: "No middlemen. Farmers set fair prices and buyers know exactly which farm their food comes from." },
  { icon: CloudRain, title: "Supply risk intelligence", text: "A model reads rain forecasts and river levels and warns before floods disrupt supply, so buyers can order early and farmers can sell early." },
  { icon: MessageCircle, title: "WhatsApp-native", text: "Order the way Malaysians already do. Pasar writes the message, you send it to the farmer." },
];

const steps = [
  { title: "Farmers list their harvest", text: "Crop, amount, price and where to collect. It takes about a minute." },
  { title: "Every listing gets a risk score", text: "From the 7-day rain forecast, recent rain and the river level near the farm's district." },
  { title: "Buyers order on WhatsApp", text: "They pick up from the farm and pay the farmer directly. Pasar takes no cut." },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 pt-6 md:pt-10">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
        <div className="flex-1">
          <h1 className="font-display text-4xl font-bold text-forest md:text-5xl">About Pasar</h1>
          <div className="mt-4 space-y-3 text-lg text-ink">
            <p>Pasar connects Malaysian farmers directly with the people who buy their produce: families, small restaurants and stall owners nearby.</p>
            <p>
              Farming here lives with the monsoon. When heavy rain and rising rivers are on the way, a farmer may need to harvest and sell early, and a buyer may want to stock up before
              supply is cut. Pasar puts that weather outlook on every listing, in plain words.
            </p>
            <p>There is no checkout and no fee. Buyers message the farmer on WhatsApp and pay them directly.</p>
          </div>
        </div>
        <Labu mood="happy" size={170} className="shrink-0 self-center" />
      </div>

      <section aria-labelledby="why-heading" data-tour="about-why" className="mt-12">
        <h2 id="why-heading" className="font-display text-3xl font-bold text-forest">
          Why Pasar?
        </h2>
        <ul className="mt-4 grid gap-4 md:grid-cols-3">
          {why.map(({ icon: Icon, title, text }) => (
            <li key={title} className="overflow-hidden rounded-card border border-line bg-card">
              <div className="awning-edge" aria-hidden />
              <div className="p-5">
                <span className="grid size-12 place-items-center rounded-control bg-leaf-soft text-forest">
                  <Icon size={26} aria-hidden />
                </span>
                <h3 className="mt-3 text-lg font-bold">{title}</h3>
                <p className="mt-1 text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="how-heading" className="mt-12">
        <h2 id="how-heading" className="font-display text-3xl font-bold text-forest">
          How it works
        </h2>
        <ol className="mt-4 grid gap-4 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="flex gap-3 rounded-card border border-line bg-card p-5">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-forest font-display text-xl font-bold text-white" aria-hidden>
                {i + 1}
              </span>
              <div>
                <h3 className="font-bold">{s.title}</h3>
                <p className="mt-1 text-muted">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-4">
          <Link href="/model" className="font-semibold text-leaf-ink underline underline-offset-2">
            How the risk score works
          </Link>
        </p>
      </section>

      <section aria-labelledby="notes-heading" className="mt-12 rounded-card border border-line bg-card p-5 md:p-6">
        <h2 id="notes-heading" className="font-display text-3xl font-bold text-forest">
          Honest notes
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-ink">
          <li>
            Pasar was first built by the two-person team Gepuk Hackers for PutraHack 2026 in April 2026. That code was lost. This version was rebuilt in December 2026 from the original
            product document and Lovable prompt by one of the two team members.
          </li>
          <li>The farms and their produce are invented samples. They have no phone numbers, so orders never reach a stranger.</li>
          <li>The weather and river data are real, from Open-Meteo and GloFAS.</li>
          <li>
            The risk score comes from a student model. It is not an official flood warning. For official warnings, use{" "}
            <a href="https://publicinfobanjir.water.gov.my" className="inline-flex items-center gap-1 font-semibold text-leaf-ink underline">
              Public InfoBanjir by JPS <ExternalLink size={14} aria-hidden />
            </a>
            .
          </li>
        </ul>
      </section>
    </div>
  );
}
