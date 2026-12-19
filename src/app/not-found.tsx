import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import { Labu } from "@/components/art/Labu";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-16 text-center">
      <Labu mood="sorry" size={140} />
      <h1 className="mt-4 font-display text-4xl font-bold text-forest">We could not find that page</h1>
      <p className="mt-2 text-muted">The link may be old or mistyped. The market is still open.</p>
      <ButtonLink href="/" className="mt-6">
        <ArrowLeft size={18} aria-hidden /> Back to the market
      </ButtonLink>
    </div>
  );
}
