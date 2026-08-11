import { Link } from "@tanstack/react-router";

/**
 * One nav for every route, ordered as the work actually moves rather than
 * alphabetically: the book exists, it gets distilled, the world it implies gets
 * recorded, it gets adapted to other media, and then it gets produced. The
 * group labels are the pipeline stages, so the nav teaches the workflow instead
 * of just listing pages.
 */
export const STAGES = [
  {
    id: "republish",
    label: "Republish",
    blurb: "The second edition",
    tabs: [{ to: "/republish", label: "Republish" }],
  },
  {
    id: "source",
    label: "Source",
    blurb: "What exists",
    tabs: [{ to: "/manuscript", label: "Manuscript" }],
  },
  {
    id: "distil",
    label: "Distil",
    blurb: "Structure recovered from it",
    tabs: [{ to: "/snowflake", label: "Snowflake" }],
  },
  {
    id: "world",
    label: "World",
    blurb: "Facts, held in one place",
    tabs: [
      { to: "/worlds", label: "Worlds" },
      { to: "/cephas", label: "Cephas" },
      { to: "/repo", label: "Codex" },
    ],
  },
  {
    id: "adapt",
    label: "Adapt",
    blurb: "The same story, other ladders",
    tabs: [{ to: "/adaptations", label: "Adaptations" }],
  },
  // The "Produce" stage held /studio and /desktop — build instructions for this
  // app, and a tour of a different unshipped one. Developer scaffolding in a
  // product surface. Removed with the routes.
] as const;

export function SiteNav({ overlay = true }: { overlay?: boolean }) {
  const inner = (
    <>
      <Link to="/" className="flex shrink-0 items-center gap-3">
        <img
          src="/art/app-icon.png"
          alt=""
          width={36}
          height={36}
          className="h-9 w-9 rounded-full ring-1 ring-border"
        />
        <span className="text-sm font-semibold uppercase tracking-[0.18em]">Legend of Litiguh</span>
      </Link>

      <div className="flex flex-wrap items-center gap-x-1 gap-y-1 text-sm">
        {STAGES.map((stage, i) => (
          <div key={stage.id} className="flex items-center gap-1">
            {i > 0 ? (
              <span aria-hidden className="px-1 text-border select-none">
                /
              </span>
            ) : null}
            {stage.tabs.map((t) => (
              <Link
                key={t.to}
                to={t.to}
                title={`${stage.label} — ${stage.blurb}`}
                className="rounded-md px-2.5 py-2 text-foreground/70 transition hover:bg-accent hover:text-foreground"
                activeProps={{
                  className: "rounded-md px-2.5 py-2 bg-accent text-foreground font-medium",
                }}
              >
                {t.label}
              </Link>
            ))}
          </div>
        ))}
      </div>
    </>
  );

  return overlay ? (
    <nav className="absolute inset-x-0 top-0 z-20 mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-6">
      {inner}
    </nav>
  ) : (
    <nav className="border-b border-border">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        {inner}
      </div>
    </nav>
  );
}
