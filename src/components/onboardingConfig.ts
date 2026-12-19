import { firebaseConfigured } from "@/lib/store/firebaseConfig";
import { pictures } from "./onboardingPictures";

const SOURCE = "https://github.com/Azimlearning/Pasar";

// The same intro and tour run in every build. Only the launcher's name and the "what is real" lines change:
// the hosted demo (NEXT_PUBLIC_DEMO=1) calls itself one, and a Firebase build says where listings are saved.
const DEMO = process.env.NEXT_PUBLIC_DEMO === "1";
const SHARED = firebaseConfigured();

// The farmer steps need someone signed in. If the visitor pressed Next instead of "Try it as a demo farmer", step in
// as the demo farmer for them (it lives only in this browser), so the dashboard steps light their real controls.
function enterAsDemoFarmer(): Promise<void> | void {
  if (typeof document === "undefined" || document.querySelector('[data-tour="farmer-risk"]')) return;
  const demo = document.querySelector<HTMLElement>('[data-tour="farmer-demo"]');
  if (!demo) return;
  demo.click();
  return new Promise((done) => setTimeout(done, 300));
}
const WHERE_SAVED = SHARED
  ? "Listings you add are saved to this app's Firebase project."
  : "Anything you add stays in this browser.";

// Six chapters, at least one on every page. Targets are data-tour attributes on the real controls.
export const onboardingConfig = {
  app: "Pasar",
  brandSub: DEMO ? "Hosted demo" : "Farm to table",
  user: "visitor",
  storageKey: "pasar",
  version: 1,
  scrollOffset: 72,
  launcher: {
    label: DEMO ? "Hosted demo" : "Tour",
    position: { right: "16px", bottom: "16px" },
    info: {
      title: DEMO ? "Pasar, hosted demo" : "Pasar",
      lines: [
        "Real: the weather and river data, and the risk model that scores each district.",
        `Invented: the sample farms and their produce. ${WHERE_SAVED}`,
        "The score is a student model, not an official flood warning.",
      ],
      links: [{ text: "Source on GitHub", href: SOURCE }],
    },
  },
  slides: [
    {
      title: "Fresh from the farm, with a weather eye",
      body: ["Pasar lets Malaysian farmers sell straight to buyers, and shows how likely <b>floods and heavy rain</b> are to disrupt supply from each district."],
      picture: pictures.stall,
    },
    {
      title: "Every listing carries a risk badge",
      body: ["<b>Low, medium or high</b>, from a model that reads the 7-day rain forecast, recent rain and river levels. Buyers know when to order early. Farmers know when to sell early."],
      picture: pictures.rain,
    },
    {
      title: DEMO ? "What is real in this demo" : "What is real here",
      body: [
        `The forecasts and the risk model are <b>real and live</b>. The sample farms are <b>invented</b>. ${WHERE_SAVED}`,
      ],
      event: "Built for PutraHack 2026 at UPM, April 2026, by Gepuk Hackers.",
      picture: pictures.celebrate,
    },
  ],
  chapters: [
    {
      id: "market", title: "Find produce", summary: "Search, compare, order", route: "/",
      steps: [
        { target: ["search", "filters"], title: "Search", text: "Type a crop or a farm, or pick your state to see what is near you." },
        { target: "first-card", title: "A listing", text: "The price, how much is left, when it was picked and which farm grew it." },
        { target: "risk-badge", title: "The risk badge", text: "How likely bad weather is to disrupt supply from this district in the next 7 days." },
        { target: "alert-banner", title: "Supply alert", text: "When a district here is at high risk, this banner names it so you can order in time.", optional: true, timeout: 1500 },
        { target: "order-button", title: "Order on WhatsApp", text: "There is no checkout. Pasar writes the message and you send it to the farmer yourself." },
      ],
    },
    {
      id: "listing", title: "One listing", summary: "Why it got that score", route: "/listing/tomato-pak-hamid",
      steps: [
        { target: "risk-why", title: "Why this score", text: "Each bar shows what pushed the risk up or down, so the number is never a mystery." },
        { target: "risk-rain", title: "Two weeks of rain", text: "The last 7 days that soaked the ground, then the 7 days in the forecast." },
        { target: "follow", title: "Follow a district", text: "Follow the places you buy from and the bell tells you when their risk changes." },
      ],
    },
    {
      id: "risk", title: "Risk map", summary: "24 districts, live", route: "/risk",
      steps: [
        { target: "risk-map", title: "Malaysia this week", text: "One marker per district, scored from today's forecast." },
        { target: "risk-detail", title: "Pick a district", text: "Choose a marker to see its score, the reasons and what to do about it." },
        { target: "risk-time", title: "Replay a real flood", text: "Go back to a past flood week and see what the model would have said days before." },
        { target: ["bell", "menu"], title: "Your alerts", text: "When a district you follow changes level, it shows up here." },
      ],
    },
    {
      id: "farmers", title: "For farmers", summary: "List and sell early", route: "/farmers",
      steps: [
        { target: ["farmer-demo", "farmer-risk"], title: "Try the farmer side", text: "Step in as a demo farmer from Kota Bharu. No account needed.", action: "click", tryText: "Press the button to go in" },
        { target: "farmer-risk", before: enterAsDemoFarmer, title: "Your district's risk", text: "The same score buyers see, turned into plain advice about when to sell." },
        { target: "farmer-new", before: enterAsDemoFarmer, title: "List your produce", text: "Crop, amount, price and pickup. Buyers see it on the market straight away." },
        { target: "farmer-list", before: enterAsDemoFarmer, title: "Your listings", text: "Change the price, pause a listing or take it down whenever you like." },
      ],
    },
    {
      id: "model", title: "Can you trust it?", summary: "Results and limits", route: "/model",
      steps: [
        { target: "model-results", title: "Tested on unseen years", text: "How the model did against simple guesses, on years it never learned from." },
        { target: "model-limits", title: "What it cannot do", text: "Read this before relying on a score. For real warnings, use Public InfoBanjir." },
      ],
    },
    {
      id: "about", title: "About Pasar", summary: "Why it exists", route: "/about",
      steps: [{ target: "about-why", title: "Why Pasar", text: "The idea behind the project, and the hackathon it came from." }],
    },
  ],
};
