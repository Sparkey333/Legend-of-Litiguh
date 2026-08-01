import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import codex from "@/data/codex.json";
import book from "@/data/book.json";
import { SiteNav } from "@/components/SiteNav";

export const Route = createFileRoute("/repo")({
  head: () => ({
    meta: [
      { title: "Repo — Legend of Litiguh" },
      {
        name: "description",
        content:
          "The world codex, series bible, and craft notes, read straight out of the repository that generates this app.",
      },
    ],
  }),
  component: Repo,
});

function Repo() {
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState<string | null>(
    codex[0]?.docs[0]?.id ?? null,
  );

  const needle = q.trim().toLowerCase();
  const sections = useMemo(() => {
    if (needle.length < 2) return codex;
    return codex
      .map((s) => ({
        ...s,
        docs: s.docs.filter(
          (d) =>
            d.title.toLowerCase().includes(needle) ||
            d.html.toLowerCase().includes(needle),
        ),
      }))
      .filter((s) => s.docs.length);
  }, [needle]);

  const total = codex.reduce((n, s) => n + s.docs.length, 0);
  const shown = sections.reduce((n, s) => n + s.docs.length, 0);
  const open = codex.flatMap((s) => s.docs).find((d) => d.id === openId) ?? null;

  return (
    <main className="min-h-screen bg-background text-foreground">
      <SiteNav overlay={false} />

      <header className="border-b border-border">
        <div className="mx-auto max-w-6xl px-6 py-10">
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
            Sparkey333/Legend-of-Litiguh
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight md:text-5xl">
            The repository, readable.
          </h1>
          <p className="mt-4 max-w-3xl text-muted-foreground">
            {total} documents — world codex, series bible, and craft notes — generated
            straight out of the repo by <code className="rounded bg-muted px-1.5 py-0.5 text-sm">tools/build-app-data.py</code>.
            This app is the view; the repository is the source of truth.
          </p>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            type="search"
            placeholder="Search the codex…"
            aria-label="Search the codex"
            className="mt-6 h-11 w-full max-w-md rounded-md border border-border bg-card px-4 text-base outline-none focus:ring-2 focus:ring-ring"
          />
          {needle.length >= 2 ? (
            <p className="mt-2 text-sm text-muted-foreground">
              {shown} of {total} documents match “{q.trim()}”
            </p>
          ) : null}
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-10 md:grid-cols-[280px_1fr]">
        <nav aria-label="Codex documents" className="md:sticky md:top-6 md:self-start">
          {sections.map((s) => (
            <div key={s.name} className="mb-6">
              <h2 className="mb-2 px-1 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                {s.name}
              </h2>
              <ul className="space-y-0.5">
                {s.docs.map((d) => (
                  <li key={d.id}>
                    <button
                      onClick={() => setOpenId(d.id)}
                      aria-current={d.id === openId ? "true" : undefined}
                      className={`w-full rounded-md px-3 py-2 text-left text-sm transition ${
                        d.id === openId
                          ? "bg-accent text-foreground"
                          : "text-foreground/80 hover:bg-accent/60"
                      }`}
                    >
                      {d.title}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {!sections.length ? (
            <p className="px-1 text-sm text-muted-foreground">No document matches.</p>
          ) : null}
        </nav>

        <section className="min-w-0">
          {open ? (
            <>
              <div className="rounded-lg border border-border bg-card p-6">
                <div
                  className="snowflake-prose text-[15px] leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: open.html }}
                />
              </div>
              <p className="mt-4 text-xs text-muted-foreground">
                Source:{" "}
                <a
                  className="underline decoration-dotted"
                  href={`https://github.com/Sparkey333/Legend-of-Litiguh/blob/main/${open.path}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <code className="rounded bg-muted px-1.5 py-0.5">{open.path}</code>
                </a>
              </p>
            </>
          ) : (
            <p className="text-muted-foreground">Pick a document.</p>
          )}
        </section>
      </div>

      <section className="border-t border-border bg-muted/30">
        <div className="mx-auto max-w-6xl px-6 py-12">
          <h2 className="text-2xl font-semibold tracking-tight">Also in the repository</h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { t: "Manuscript", d: `${book.totals.chapters} chapters as Markdown, ready for Scrivener`, p: "books/book-01-stone-of-matter/manuscript/" },
              { t: "EPUB", d: "The novel for Apple Books and any e-reader", p: "dist/Stone-of-Matter.epub" },
              { t: "Offline codex", d: "The whole reference layer as one HTML file", p: "dist/LoL-Codex-Mobile.html" },
              { t: "Screenplay", d: "8-episode television adaptation, with a chapter map", p: "books/book-01-stone-of-matter/adaptations/" },
            ].map((x) => (
              <div key={x.t} className="rounded-lg border border-border bg-background p-4">
                <div className="font-medium">{x.t}</div>
                <p className="mt-1 text-sm text-muted-foreground">{x.d}</p>
                <code className="mt-3 block truncate rounded bg-muted px-1.5 py-1 text-[0.7rem] text-muted-foreground">
                  {x.p}
                </code>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
