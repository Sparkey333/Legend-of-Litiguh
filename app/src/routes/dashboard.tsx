import { createFileRoute, Link } from "@tanstack/react-router";
import sigil from "@/assets/litiguh-sigil.png.asset.json";
import cover from "@/assets/cover.jpg.asset.json";
import evvy from "@/assets/evvy-badge.png.asset.json";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Release Studio · Stone of Matter" },
      { name: "description", content: "Plan, generate, and release Stone of Matter shorts and trailers across every channel." },
      { property: "og:title", content: "Release Studio · Stone of Matter" },
      { property: "og:description", content: "Plan, generate, and release across every channel." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/dashboard" },
      { property: "og:image", content: cover.url },
      { name: "twitter:image", content: cover.url },
    ],
    links: [{ rel: "canonical", href: "/dashboard" }],
  }),
  component: Dashboard,
});

const channels = [
  { name: "YouTube (long + Shorts)", status: "ready to connect" },
  { name: "TikTok", status: "ready to connect" },
  { name: "Instagram / Facebook (Meta)", status: "ready to connect" },
  { name: "X / Twitter", status: "ready to connect" },
  { name: "Threads", status: "ready to connect" },
  { name: "Pinterest", status: "ready to connect" },
  { name: "LinkedIn (author brand)", status: "ready to connect" },
  { name: "Blog / Newsletter", status: "self-hosted" },
];

function Dashboard() {
  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="mx-auto max-w-6xl px-6 py-10">
          <Link to="/" className="text-xs uppercase tracking-[0.3em] text-muted-foreground hover:text-foreground">
            ← Home
          </Link>
          <div className="mt-6 flex items-start gap-5">
            <img
              src={cover.url}
              alt="Stone of Matter cover"
              width={160}
              height={247}
              className="hidden h-32 w-auto rounded border border-border md:block"
            />
            <div className="flex-1">
              <div className="flex items-center gap-3">
                <img src={sigil.url} alt="" width={32} height={32} className="h-8 w-auto" />
                <span className="text-[0.65rem] uppercase tracking-[0.3em] text-muted-foreground">
                  Legend of Litiguh · Book I
                </span>
              </div>
              <h1 className="mt-3 text-4xl font-semibold tracking-tight md:text-5xl">Release Studio</h1>
              <p className="mt-3 max-w-2xl text-muted-foreground">
                Every shot the fractal produces becomes a scheduled post. Plan the pentagram of releases,
                monitor performance, and roll everything up to the book.
              </p>
            </div>
          </div>
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl gap-6 px-6 py-12 md:grid-cols-2">
        <div className="rounded-lg border border-border bg-card p-6">
          <h2 className="text-xl font-semibold">Channels</h2>
          <ul className="mt-4 space-y-2">
            {channels.map((c) => (
              <li key={c.name} className="flex justify-between border-b border-border/60 py-2 text-sm">
                <span>{c.name}</span>
                <span className="text-muted-foreground">{c.status}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-muted-foreground">
            OAuth wiring for each channel (App User Connectors) lands in the next turn — the schema is
            already in place.
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card p-6">
          <h2 className="text-xl font-semibold">Coming next</h2>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
            <li>Save AI-proposed children back into the fractal tree.</li>
            <li>Generate cover art per scene with Lovable AI images.</li>
            <li>Voiceover + music via ElevenLabs, stored in the media library.</li>
            <li>Post scheduler + calendar view across every connected channel.</li>
            <li>Analytics roll-up: shot → scene → chapter → act → book.</li>
            <li>Auto-generated SEO pages, sitemap, and JSON-LD per cell.</li>
          </ol>
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-8 text-xs text-muted-foreground">
          <span>© B. L. Barkey · Legend of Litiguh</span>
          <img src={evvy.url} alt="CIPA EVVY Book Award" width={48} height={48} className="h-10 w-10" loading="lazy" />
        </div>
      </footer>
    </main>
  );
}
