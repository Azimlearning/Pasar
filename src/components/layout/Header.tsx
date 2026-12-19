"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/art/Logo";
import { Bell } from "@/components/layout/Bell";

const nav = [
  { href: "/", label: "Market", tour: "nav-market" },
  { href: "/risk", label: "Risk map", tour: "nav-risk" },
  { href: "/farmers", label: "For farmers", tour: "nav-farmers" },
  { href: "/about", label: "About", tour: undefined },
];

const isActive = (pathname: string, href: string) => (href === "/" ? pathname === "/" || pathname.startsWith("/listing") : pathname.startsWith(href));

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="sticky top-0 z-40 bg-card">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
        <Link href="/" className="flex min-h-11 items-center gap-2 rounded-control pr-2" aria-label="Pasar, go to the market">
          <Logo size={40} />
          <span className="font-display text-[28px] leading-none font-bold text-forest">Pasar</span>
        </Link>
        <nav aria-label="Main" className="ml-auto hidden md:block">
          <ul className="flex items-center gap-1">
            {nav.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    data-tour={item.tour}
                    aria-current={active ? "page" : undefined}
                    className={`inline-flex min-h-11 items-center rounded-control px-3 text-[15px] font-semibold ${
                      active ? "bg-leaf-soft text-forest" : "text-ink hover:bg-paper"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-1 md:ml-2">
          <Bell />
          <button
            type="button"
            data-tour="menu"
            className="grid size-11 place-items-center rounded-control text-forest hover:bg-leaf-soft md:hidden"
            aria-expanded={open}
            aria-controls="phone-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={24} aria-hidden /> : <Menu size={24} aria-hidden />}
          </button>
        </div>
      </div>
      {open && (
        <nav id="phone-menu" aria-label="Main" className="border-t border-line bg-card md:hidden">
          <ul className="mx-auto max-w-6xl px-2 py-2">
            {nav.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    data-tour={item.tour}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-12 items-center rounded-control px-3 text-base font-semibold ${active ? "bg-leaf-soft text-forest" : "text-ink"}`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
      <div className="awning-edge" aria-hidden />
    </header>
  );
}
