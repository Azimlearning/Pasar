"use client";

import { Dashboard } from "@/components/farmer/Dashboard";
import { SignedOut } from "@/components/farmer/SignedOut";
import { useStore } from "@/components/providers/StoreProvider";

export function FarmerArea() {
  const { farmer, status } = useStore();
  if (farmer === undefined && status !== "error") {
    return (
      <div className="mx-auto max-w-6xl px-4 pt-8" aria-busy="true">
        <p className="sr-only" role="status">
          Loading
        </p>
        <div className="skeleton h-10 w-1/2 rounded" />
        <div className="skeleton mt-4 h-48 rounded-card" />
      </div>
    );
  }
  return farmer ? <Dashboard farmer={farmer} /> : <SignedOut />;
}
