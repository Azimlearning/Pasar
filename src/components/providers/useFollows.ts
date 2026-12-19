"use client";

import { useCallback, useMemo } from "react";
import { useRisk } from "@/components/providers/RiskProvider";
import { levelChanges, markSeen, parseFollows, type Follows } from "@/lib/follows";
import { readItem, useStoredItem, writeItem } from "@/lib/storage";

const KEY = "pasar:follows";

const save = (follows: Follows) => writeItem("localStorage", KEY, JSON.stringify(follows));

export function useFollows() {
  const raw = useStoredItem("localStorage", KEY);
  const { snapshot } = useRisk();
  const follows = useMemo(() => parseFollows(raw), [raw]);
  const changes = useMemo(() => levelChanges(follows, snapshot), [follows, snapshot]);

  const toggle = useCallback(
    (districtId: string) => {
      const current = parseFollows(readItem("localStorage", KEY));
      const level = snapshot?.districts[districtId]?.level;
      if (districtId in current) {
        delete current[districtId];
        save(current);
      } else if (level) {
        save({ ...current, [districtId]: level });
      }
    },
    [snapshot],
  );

  const markAllRead = useCallback(() => save(markSeen(parseFollows(readItem("localStorage", KEY)), snapshot)), [snapshot]);

  return { follows, changes, toggle, markAllRead, ready: snapshot !== null };
}
