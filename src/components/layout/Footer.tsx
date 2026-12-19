import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-line bg-card">
      <div className="mx-auto max-w-6xl px-4 pt-8 pb-24 text-sm text-muted md:pb-10">
        <div className="flex flex-col gap-6 md:flex-row md:justify-between">
          <div className="max-w-sm">
            <p className="font-display text-xl font-bold text-forest">Pasar</p>
            <p className="mt-1">Fresh from the farm. Direct to you. A student project; the farms shown are invented samples.</p>
          </div>
          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-5 gap-y-1">
              <li>
                <Link href="/model" className="inline-flex min-h-11 items-center font-semibold text-ink hover:text-forest">
                  How the score works
                </Link>
              </li>
              <li>
                <Link href="/about" className="inline-flex min-h-11 items-center font-semibold text-ink hover:text-forest">
                  About
                </Link>
              </li>
              <li>
                <a href="https://github.com/Azimlearning/Pasar" className="inline-flex min-h-11 items-center font-semibold text-ink hover:text-forest">
                  GitHub
                </a>
              </li>
            </ul>
          </nav>
        </div>
        <div className="mt-6 space-y-1 border-t border-line pt-4 text-xs">
          <p>
            Weather and river data:{" "}
            <a href="https://open-meteo.com/" className="underline">
              Open-Meteo.com
            </a>{" "}
            (CC BY 4.0), GloFAS. Boundaries: DOSM.
          </p>
          <p>
            Not an official flood warning. For those, see{" "}
            <a href="https://publicinfobanjir.water.gov.my" className="underline">
              Public InfoBanjir by JPS
            </a>
            .
          </p>
        </div>
      </div>
    </footer>
  );
}
