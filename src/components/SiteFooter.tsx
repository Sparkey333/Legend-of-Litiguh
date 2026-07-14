import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-[var(--line)] bg-[color-mix(in_oklab,var(--matter-deep)_92%,black)] text-temple">
      <div className="section-shell grid gap-8 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="font-display text-2xl">Legend of Litiguh</p>
          <p className="mt-2 max-w-md text-sm text-temple/75">
            Epic fantasy by B. L. Barkey. Creation Stones, Guardians of Cephas,
            and the Greater War for Proelum.
          </p>
        </div>
        <div className="text-sm">
          <p className="mb-2 font-medium text-sun-soft">Books</p>
          <ul className="space-y-1 text-temple/80">
            <li>
              <Link href="/books/stone-of-matter">Stone of Matter</Link>
            </li>
            <li>
              <Link href="/books/stone-of-water">Stone of Water</Link>
            </li>
            <li>
              <Link href="/studio">Book 3 · Stone of Fire</Link>
            </li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="mb-2 font-medium text-sun-soft">Studio</p>
          <ul className="space-y-1 text-temple/80">
            <li>
              <Link href="/setup">Setup &amp; regen keys</Link>
            </li>
            <li>
              <a href="/setup.html">HTML setup guide</a>
            </li>
            <li>
              <Link href="/explore">3D / VR Explore</Link>
            </li>
            <li>
              <Link href="/assets">Higgsfield Assets</Link>
            </li>
            <li>
              <Link href="/connections">Connections / BYOK</Link>
            </li>
            <li>
              <Link href="/intake">Drive & uploads</Link>
            </li>
            <li>
              <a href="/downloads/Legend-of-Litiguh-Studio-macOS.dmg" download>
                Mac Studio DMG
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-temple/55">
        © {new Date().getFullYear()} B. L. Barkey · Litiguh
      </div>
    </footer>
  );
}
