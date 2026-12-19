"use client";

import { Bell as BellIcon, Check, MapPin } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { useFollows } from "@/components/providers/useFollows";
import { LevelShape } from "@/components/ui/LevelShape";
import { getDistrict } from "@/lib/districts";
import { riskStyle } from "@/lib/riskStyle";

/** Followed districts whose level changed since the visitor last looked. */
export function Bell() {
  const { follows, changes, markAllRead } = useFollows();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const root = useRef<HTMLDivElement>(null);
  const count = changes.length;
  const followed = Object.keys(follows);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        root.current?.querySelector("button")?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        data-tour="bell"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={count ? `Alerts, ${count} unread` : "Alerts"}
        onClick={() => setOpen((v) => !v)}
        className="relative grid size-11 place-items-center rounded-control text-forest hover:bg-leaf-soft"
      >
        <BellIcon size={22} aria-hidden />
        {count > 0 && (
          <span className="absolute top-1.5 right-1.5 grid min-w-[18px] place-items-center rounded-full bg-danger px-1 text-[11px] leading-[18px] font-bold text-white" aria-hidden>
            {count}
          </span>
        )}
      </button>
      {open && (
        <div
          id={panelId}
          role="region"
          aria-label="Alerts"
          className="fixed inset-x-3 top-[4.25rem] z-50 rounded-card border border-line bg-card shadow-lg sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-[22rem]"
        >
          <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
            <p className="font-semibold">Districts you follow</p>
            {count > 0 && (
              <button type="button" onClick={markAllRead} className="inline-flex min-h-11 items-center gap-1 rounded-control px-2 text-sm font-semibold text-leaf-ink hover:bg-leaf-soft">
                <Check size={16} aria-hidden /> Mark as read
              </button>
            )}
          </div>
          {followed.length === 0 ? (
            <p className="px-4 py-4 text-sm text-muted">
              You are not following any district yet. Open a listing or the{" "}
              <Link href="/risk" className="font-semibold text-leaf-ink underline" onClick={() => setOpen(false)}>
                risk map
              </Link>{" "}
              and press Follow. When its risk level changes, it shows up here.
            </p>
          ) : count === 0 ? (
            <p className="px-4 py-4 text-sm text-muted">
              No changes since you last looked at {followed.map((id) => getDistrict(id)?.name ?? id).join(", ")}.
            </p>
          ) : (
            <ul className="max-h-80 overflow-auto py-1">
              {changes.map((c) => {
                const d = getDistrict(c.districtId);
                return (
                  <li key={c.districtId}>
                    <Link
                      href={`/risk?district=${c.districtId}`}
                      onClick={() => setOpen(false)}
                      className="flex items-start gap-3 px-4 py-3 hover:bg-paper"
                    >
                      <MapPin size={18} className="mt-0.5 shrink-0 text-muted" aria-hidden />
                      <span className="text-sm">
                        <b>{d?.name ?? c.districtId}</b> went from {riskStyle[c.from].word.toLowerCase()} to{" "}
                        <span className={`inline-flex items-center gap-1 font-semibold ${riskStyle[c.to].text}`}>
                          <LevelShape level={c.to} size={9} />
                          {riskStyle[c.to].word.toLowerCase()} risk
                        </span>
                        .
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
