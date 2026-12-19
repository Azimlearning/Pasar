"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { onboardingConfig } from "./onboardingConfig";

/** Loads the welcome intro and the tour (public/onboarding) once, in every build (the launcher reads "Hosted demo" when NEXT_PUBLIC_DEMO=1, else "Tour"). */
export function Onboarding() {
  const router = useRouter();
  useEffect(() => {
    const w = window as unknown as { OB_CONFIG?: unknown };
    if (w.OB_CONFIG) return;
    w.OB_CONFIG = {
      ...onboardingConfig,
      navigate: (route: string) => router.push(route),
      onRoute: (route: string) => window.location.pathname === route,
    };
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "/onboarding/ob-tour.css";
    const theme = document.createElement("link");
    theme.rel = "stylesheet";
    theme.href = "/onboarding/theme.css";
    document.head.append(css, theme);
    const script = document.createElement("script");
    script.src = "/onboarding/ob-tour.js";
    script.defer = true;
    document.body.append(script);
  }, [router]);
  return null;
}
