"use client";

import { RefreshCw } from "lucide-react";
import { useEffect } from "react";
import { Labu } from "@/components/art/Labu";
import { Button } from "@/components/ui/Button";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-16 text-center">
      <Labu mood="sorry" size={140} />
      <h1 className="mt-4 font-display text-4xl font-bold text-forest">Something went wrong</h1>
      <p className="mt-2 text-muted">Sorry about that. Please try again.</p>
      <Button className="mt-6" onClick={() => retry()}>
        <RefreshCw size={18} aria-hidden /> Try again
      </Button>
    </div>
  );
}
