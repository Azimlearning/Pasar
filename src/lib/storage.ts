"use client";

import { useSyncExternalStore } from "react";

type Area = "localStorage" | "sessionStorage";

// Browsers can block storage (private windows, strict settings). Then values live in memory until the page closes.
const memory = new Map<string, string>();
const listeners = new Map<string, Set<() => void>>();

export function readItem(area: Area, key: string): string | null {
  if (memory.has(key)) return memory.get(key) ?? null;
  try {
    return window[area].getItem(key);
  } catch {
    return null;
  }
}

export function writeItem(area: Area, key: string, value: string | null): void {
  memory.delete(key);
  try {
    if (value === null) window[area].removeItem(key);
    else window[area].setItem(key, value);
  } catch {
    if (value !== null) memory.set(key, value);
  }
  listeners.get(key)?.forEach((notify) => notify());
}

/** False when saved things will be gone after the page closes. */
export function storageWorks(): boolean {
  try {
    window.localStorage.setItem("pasar:test", "1");
    window.localStorage.removeItem("pasar:test");
    return true;
  } catch {
    return false;
  }
}

/** Calls back when the key changes here or in another tab. */
export function watchItem(key: string, notify: () => void): () => void {
  const set = listeners.get(key) ?? new Set();
  listeners.set(key, set.add(notify));
  const onStorage = (event: StorageEvent) => {
    if (event.key === key || event.key === null) notify();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    set.delete(notify);
    window.removeEventListener("storage", onStorage);
  };
}

/** A stored string that stays in step across components and tabs. Null while rendering on the server. */
export function useStoredItem(area: Area, key: string): string | null {
  return useSyncExternalStore(
    (notify) => watchItem(key, notify),
    () => readItem(area, key),
    () => null,
  );
}
