"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getStore } from "@/lib/store";
import type { PasarStore } from "@/lib/store/types";
import type { Farmer, Listing } from "@/lib/types";

interface StoreState {
  status: "loading" | "ready" | "error";
  store: PasarStore | null;
  listings: Listing[];
  /** undefined until we know whether somebody is signed in. */
  farmer: Farmer | null | undefined;
  retry(): void;
}

const StoreContext = createContext<StoreState | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [store, setStore] = useState<PasarStore | null>(null);
  const [listings, setListings] = useState<Listing[] | null>(null);
  const [farmer, setFarmer] = useState<Farmer | null | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let stopped = false;
    const stops: (() => void)[] = [];
    getStore()
      .then((ready) => {
        if (stopped) return;
        setStore(ready);
        stops.push(
          ready.subscribeFarmer(setFarmer),
          ready.subscribeListings(
            (next) => {
              setListings(next);
              setFailed(false);
            },
            () => setFailed(true),
          ),
        );
      })
      .catch(() => {
        if (!stopped) setFailed(true);
      });
    return () => {
      stopped = true;
      stops.forEach((stop) => stop());
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setFailed(false);
    setAttempt((n) => n + 1);
  }, []);

  const value = useMemo<StoreState>(
    () => ({ status: listings ? "ready" : failed ? "error" : "loading", store, listings: listings ?? [], farmer, retry }),
    [store, listings, farmer, failed, retry],
  );

  return <StoreContext value={value}>{children}</StoreContext>;
}

export function useStore(): StoreState {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore needs StoreProvider above it");
  return value;
}
