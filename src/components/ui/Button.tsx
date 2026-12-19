import Link from "next/link";
import type { ComponentProps } from "react";

const variants = {
  primary: "bg-leaf-ink text-white hover:bg-forest",
  forest: "bg-forest text-white hover:bg-forest-dark",
  outline: "border border-line bg-card text-ink hover:bg-paper",
  danger: "bg-danger text-white hover:bg-danger-ink",
  ghost: "text-forest hover:bg-leaf-soft",
};

type Variant = keyof typeof variants;

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-4 py-2.5 text-[15px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60";

export function buttonClass(variant: Variant = "primary", extra = "") {
  return `${base} ${variants[variant]} ${extra}`;
}

export function Button({ variant = "primary", className = "", type = "button", ...props }: ComponentProps<"button"> & { variant?: Variant }) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />;
}

export function ButtonLink({ variant = "primary", className = "", ...props }: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={buttonClass(variant, className)} {...props} />;
}
