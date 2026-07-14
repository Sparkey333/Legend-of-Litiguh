import Link from "next/link";
import { StoneMark } from "@/components/StoneMark";

const links = [
  { href: "/series", label: "Series" },
  { href: "/studio", label: "Studio" },
  { href: "/setup", label: "Setup" },
  { href: "/feedback", label: "Feedback" },
  { href: "/adaptations", label: "Adaptations" },
  { href: "/explore", label: "Explore" },
  { href: "/assets", label: "Assets" },
  { href: "/connections", label: "Connections" },
  { href: "/intake", label: "Intake" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[color-mix(in_oklab,var(--foam)_82%,transparent)] backdrop-blur-md">
      <div className="section-shell flex items-center justify-between gap-4 py-3">
        <Link href="/" className="flex items-center gap-3 group">
          <StoneMark className="h-9 w-9 transition-transform duration-500 group-hover:rotate-12" />
          <span className="font-display text-lg tracking-tight text-ink sm:text-xl">
            Legend of Litiguh
          </span>
        </Link>
        <nav className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-md px-3 py-2 text-sm text-ink-soft transition-colors hover:bg-sand/70 hover:text-ink"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <Link
          href="/books/stone-of-matter"
          className="rounded-md bg-matter-deep px-3 py-2 text-sm text-temple transition hover:bg-ink"
        >
          Enter Book 1
        </Link>
      </div>
      <div className="section-shell flex gap-2 overflow-x-auto pb-3 md:hidden">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="shrink-0 rounded-full border border-[var(--line)] bg-foam/70 px-3 py-1 text-xs text-ink-soft"
          >
            {link.label}
          </Link>
        ))}
      </div>
    </header>
  );
}
