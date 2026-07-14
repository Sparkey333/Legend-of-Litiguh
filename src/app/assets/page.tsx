import Image from "next/image";
import Link from "next/link";
import { assets, higgsfieldQueue } from "@/content/assets";

export const metadata = { title: "Assets" };

export default function AssetsPage() {
  const covers = assets.filter((a) => a.kind === "cover");
  const scenes = assets.filter((a) => a.kind === "scene");
  const stones = assets.filter((a) => a.kind === "stone");
  const chapters = assets.filter((a) => a.kind === "chapter");
  const ui = assets.filter((a) => a.kind === "ui");

  return (
    <div className="section-shell py-14">
      <p className="text-sm uppercase tracking-[0.2em] text-stone">
        Library · Higgsfield queue
      </p>
      <h1 className="mt-2 font-display text-4xl text-ink">Asset forge</h1>
      <p className="mt-3 max-w-2xl text-ink-soft">
        Generated Litiguh covers, scenes, and stones are stored under{" "}
        <code>public/art/</code> and mirrored in <code>Downloads/assets/</code>.
        Higgsfield batch: set <code>HIGGSFIELD_API_KEY</code> then{" "}
        <code>npm run assets:higgs</code>.
      </p>

      <div className="mt-6 flex flex-wrap gap-3 text-sm">
        <Link
          href="/connections"
          className="rounded-md bg-matter-deep px-4 py-2 text-temple"
        >
          Add Higgsfield key
        </Link>
        <a
          href="https://cloud.higgsfield.ai"
          target="_blank"
          rel="noreferrer"
          className="rounded-md border border-[var(--line)] px-4 py-2"
        >
          Higgsfield console
        </a>
        <Link
          href="/downloads/Legend-of-Litiguh-Studio-macOS.dmg"
          className="rounded-md border border-water/40 px-4 py-2 text-water-deep"
          download
        >
          Refresh Mac DMG
        </Link>
      </div>

      <Section title="Covers" items={covers} />
      <Section title="Explore scenes" items={scenes} />
      <Section title="Creation Stones" items={stones} />
      <Section title="Chapter art" items={chapters} />
      <Section title="UI" items={ui} />

      <section className="mt-14">
        <h2 className="font-display text-2xl text-ink">Higgsfield queue</h2>
        <p className="mt-2 text-sm text-ink-soft">
          {higgsfieldQueue.length} prompts ready. Runs store into{" "}
          <code>public/art/</code> and{" "}
          <code>content/assets/manifests/higgsfield-run.json</code>.
        </p>
        <ul className="mt-4 space-y-2">
          {higgsfieldQueue.map((q) => (
            <li
              key={q.id}
              className="rounded-lg border border-[var(--line)] bg-foam/70 px-4 py-3 text-sm"
            >
              <p className="font-mono text-xs text-stone">{q.id}</p>
              <p className="mt-1 text-ink-soft">{q.prompt}</p>
              <p className="mt-1 text-xs text-water">→ {q.outPath}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Client forge still available */}
      <section className="mt-14 rounded-xl border border-[var(--line)] p-6">
        <h2 className="font-display text-xl text-ink">Live prompt forge</h2>
        <p className="mt-2 text-sm text-ink-soft">
          Use the interactive panel to test a single prompt against the API route.
        </p>
        <Link
          href="/assets/forge"
          className="mt-4 inline-block text-sm text-water-deep underline-offset-4 hover:underline"
        >
          Open live forge →
        </Link>
      </section>
    </div>
  );
}

function Section({
  title,
  items,
}: {
  title: string;
  items: { id: string; title: string; src: string; source: string }[];
}) {
  return (
    <section className="mt-12">
      <h2 className="font-display text-2xl text-ink">{title}</h2>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((a) => (
          <figure
            key={a.id}
            className="overflow-hidden rounded-xl border border-[var(--line)] bg-foam/70"
          >
            <div className="relative aspect-[4/3] bg-sand/50">
              <Image
                src={a.src}
                alt={a.title}
                fill
                className="object-cover"
                sizes="(max-width:768px) 100vw, 33vw"
              />
            </div>
            <figcaption className="p-4">
              <p className="font-display text-lg text-ink">{a.title}</p>
              <p className="mt-1 text-xs text-stone">
                {a.source} · {a.src}
              </p>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
