import { createFileRoute } from "@tanstack/react-router";
import { SiteNav } from "@/components/SiteNav";

export const Route = createFileRoute("/studio")({
  head: () => ({
    meta: [
      { title: "Studio — Legend of Litiguh" },
      {
        name: "description",
        content:
          "The Litiguh Studio production app — asset forge, scene explorer, connections, and the macOS desktop build.",
      },
    ],
  }),
  component: Studio,
});

/**
 * Mirrors `studio/src/app/*` — the Next.js production app that was built on the
 * `cursor/litiguh-app-landing-9a06` branch and is now vendored under `studio/`.
 * It is a separate application, deliberately: it owns Google Drive OAuth, the
 * image-generation providers, and the desktop packaging, none of which belong in
 * this marketing/codex surface.
 */
const SCREENS = [
  { path: "/", name: "Landing", what: "The Studio's own front door" },
  { path: "/series", name: "Series", what: "All books across the three trilogies" },
  { path: "/books/[slug]", name: "Book", what: "A single book, its parts and chapters" },
  { path: "/explore", name: "Explore", what: "Scene explorer over the manuscript" },
  { path: "/assets", name: "Assets", what: "The art library — covers, scenes, characters, stones" },
  { path: "/assets/forge", name: "Asset forge", what: "Generate new art across providers" },
  { path: "/adaptations", name: "Adaptations", what: "Screenplay and other adaptations" },
  { path: "/connections", name: "Connections", what: "Google Drive OAuth and bring-your-own-key setup" },
  { path: "/intake", name: "Intake", what: "Pull new source material in" },
  { path: "/feedback", name: "Feedback", what: "Reader and reviewer notes" },
  { path: "/setup", name: "Setup", what: "First-run guide, including the Mac flow" },
  { path: "/studio", name: "Studio", what: "The production dashboard" },
];

function Studio() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <SiteNav overlay={false} />

      <header className="border-b border-border">
        <div className="mx-auto max-w-6xl px-6 py-10">
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
            Litiguh Studio · production app
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight md:text-5xl">
            The Studio is its own app.
          </h1>
          <p className="mt-4 max-w-3xl text-muted-foreground">
            A Next.js application vendored at <code className="rounded bg-muted px-1.5 py-0.5 text-sm">studio/</code>{" "}
            — 152 files, twelve screens, an asset library of real art, Google Drive OAuth,
            multi-provider image generation, and a macOS desktop build. It is kept separate
            on purpose: none of that belongs in this codex surface.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href="https://github.com/Sparkey333/Legend-of-Litiguh/tree/main/studio"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center rounded-md bg-foreground px-5 py-2.5 text-sm font-medium text-background transition hover:opacity-90"
            >
              Browse the source
            </a>
            <span className="inline-flex items-center rounded-md border border-border px-5 py-2.5 text-sm text-muted-foreground">
              Runs on <code className="mx-1.5 rounded bg-muted px-1.5 py-0.5">localhost:6063</code>
            </span>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-12">
        <h2 className="text-2xl font-semibold tracking-tight">Screens</h2>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SCREENS.map((s) => (
            <div key={s.path} className="rounded-lg border border-border bg-card p-4">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-medium">{s.name}</span>
                <code className="truncate text-[0.7rem] text-muted-foreground">{s.path}</code>
              </div>
              <p className="mt-1.5 text-sm text-muted-foreground">{s.what}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-border bg-muted/30">
        <div className="mx-auto max-w-6xl px-6 py-12">
          <h2 className="text-2xl font-semibold tracking-tight">Running it</h2>
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <div>
              <h3 className="text-sm font-medium uppercase tracking-wider text-muted-foreground">
                Web
              </h3>
              <pre className="mt-3 overflow-x-auto rounded-lg border border-border bg-background p-4 text-sm">
                <code>{`cd studio
npm install
npm run dev      # localhost:6063`}</code>
              </pre>
            </div>
            <div>
              <h3 className="text-sm font-medium uppercase tracking-wider text-muted-foreground">
                macOS desktop
              </h3>
              <pre className="mt-3 overflow-x-auto rounded-lg border border-border bg-background p-4 text-sm">
                <code>{`cd studio
npm run build
npm run build:mac-dmg`}</code>
              </pre>
              <p className="mt-3 text-sm text-muted-foreground">
                The desktop shell is <strong>Electron</strong>, not Tauri — see{" "}
                <code className="rounded bg-muted px-1.5 py-0.5 text-xs">studio/desktop/</code> and{" "}
                <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                  studio/scripts/build-mac-dmg.sh
                </code>
                . The DMG has to be built on a Mac; <code className="rounded bg-muted px-1.5 py-0.5 text-xs">hdiutil</code>{" "}
                and code signing are macOS-only.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
