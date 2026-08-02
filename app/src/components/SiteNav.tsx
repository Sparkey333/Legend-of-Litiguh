import { Link } from "@tanstack/react-router";

/**
 * One nav for every route. The imported build inlined its nav into the landing
 * page only, so the other routes had no way back.
 */
const TABS = [
  { to: "/cephas", label: "Cephas" },
  { to: "/snowflake", label: "Snowflake" },
  { to: "/manuscript", label: "Manuscript" },
  { to: "/adaptations", label: "Adaptations" },
  { to: "/repo", label: "Repo" },
  { to: "/studio", label: "Studio" },
  { to: "/desktop", label: "Desktop" },
] as const;

export function SiteNav({ overlay = true }: { overlay?: boolean }) {
  return (
    <nav
      className={
        overlay
          ? "absolute inset-x-0 top-0 z-20 mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-6"
          : "border-b border-border"
      }
    >
      <div
        className={
          overlay
            ? "contents"
            : "mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4"
        }
      >
        <Link to="/" className="flex items-center gap-3">
          <img
            src="/art/app-icon.png"
            alt=""
            width={36}
            height={36}
            className="h-9 w-9 rounded-full ring-1 ring-border"
          />
          <span className="text-sm font-semibold uppercase tracking-[0.18em]">
            Legend of Litiguh
          </span>
        </Link>

        <div className="flex items-center gap-1 text-sm">
          {TABS.map((t) => (
            <Link
              key={t.to}
              to={t.to}
              className="rounded-md px-3 py-2 text-foreground/75 transition hover:bg-accent hover:text-foreground"
              activeProps={{ className: "rounded-md px-3 py-2 bg-accent text-foreground" }}
            >
              {t.label}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
}
