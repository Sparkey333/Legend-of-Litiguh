"use client";

import { useState } from "react";
import {
  DMG_PATHS,
  KEY_SITES,
  quickStartOrder,
  setupPhases,
  type GuideLink,
  type GuidePhase,
} from "@/content/setup-guide";

function LinkRow({ links }: { links?: GuideLink[] }) {
  if (!links?.length) return null;
  return (
    <ul className="mt-2 flex flex-wrap gap-2">
      {links.map((l) => (
        <li key={l.href + l.label}>
          <a
            href={l.href}
            target={l.href.startsWith("http") ? "_blank" : undefined}
            rel="noreferrer"
            download={l.href.endsWith(".dmg") ? true : undefined}
            className="inline-block rounded-md border border-water/30 bg-water/10 px-2.5 py-1 text-xs text-water-deep underline-offset-2 hover:underline"
          >
            {l.label}
          </a>
        </li>
      ))}
    </ul>
  );
}

function PhaseBlock({ phase }: { phase: GuidePhase }) {
  return (
    <article className="rounded-xl border border-[var(--line)] bg-foam/80 p-5">
      <h3 className="font-display text-xl text-ink">{phase.title}</h3>
      <p className="mt-1 text-sm text-ink-soft">{phase.summary}</p>
      <ol className="mt-4 space-y-4">
        {phase.steps.map((s) => (
          <li key={`${phase.id}-${s.n}`} className="text-sm">
            <p className="font-medium text-ink">
              <span className="mr-2 font-mono text-xs text-stone">{s.n}.</span>
              {s.title}
            </p>
            <p className="mt-1 text-ink-soft">{s.detail}</p>
            <LinkRow links={s.links} />
            {s.command ? (
              <pre className="mt-2 overflow-x-auto rounded-md bg-ink px-3 py-2 text-xs text-temple">
                {s.command}
              </pre>
            ) : null}
          </li>
        ))}
      </ol>
    </article>
  );
}

/** Triggers DMG download, opens it in a new tab, and shows open-on-Mac steps. */
export function MacDownloadPanel({
  compact = false,
}: {
  compact?: boolean;
}) {
  const [phase, setPhase] = useState<"idle" | "downloading" | "ready">("idle");

  function downloadAndOpen(href: string, filename: string) {
    setPhase("downloading");
    const a = document.createElement("a");
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    // Second pass: open URL so the browser also surfaces the file (macOS often
    // offers Open/Save). Then show Gatekeeper steps.
    window.setTimeout(() => {
      window.open(href, "_blank", "noopener,noreferrer");
      setPhase("ready");
    }, 450);
  }

  return (
    <div
      className={
        compact
          ? "rounded-lg border border-ink/15 bg-foam/80 p-4"
          : "rounded-xl border border-ink/20 bg-matter-deep p-6 text-temple"
      }
    >
      <p
        className={
          compact
            ? "text-xs uppercase tracking-[0.18em] text-stone"
            : "text-xs uppercase tracking-[0.18em] text-sun-soft"
        }
      >
        Mac Studio · refreshed DMG
      </p>
      <h3
        className={
          compact
            ? "mt-1 font-display text-xl text-ink"
            : "mt-1 font-display text-2xl"
        }
      >
        Download, then open
      </h3>
      <p
        className={
          compact ? "mt-2 text-sm text-ink-soft" : "mt-2 text-sm text-temple/80"
        }
      >
        Clicking starts the download and opens the DMG URL. On macOS: in Finder,
        Control-click the file → Open (unsigned build Gatekeeper path).
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() =>
            downloadAndOpen(DMG_PATHS.default, DMG_PATHS.filename)
          }
          className={
            compact
              ? "rounded-md bg-ink px-4 py-2 text-sm text-temple"
              : "rounded-md bg-sun px-4 py-2 text-sm font-medium text-ink"
          }
        >
          {phase === "downloading"
            ? "Downloading…"
            : phase === "ready"
              ? "Download again / re-open"
              : "Download & open Mac DMG"}
        </button>
        <button
          type="button"
          onClick={() =>
            downloadAndOpen(
              DMG_PATHS.x64,
              "Legend-of-Litiguh-Studio-macOS-x64.dmg",
            )
          }
          className={
            compact
              ? "rounded-md border border-[var(--line)] px-4 py-2 text-sm"
              : "rounded-md border border-white/25 px-4 py-2 text-sm"
          }
        >
          Intel x64 DMG
        </button>
        <a
          href="/setup.html"
          className={
            compact
              ? "rounded-md border border-water/40 px-4 py-2 text-sm text-water-deep"
              : "rounded-md border border-water/40 px-4 py-2 text-sm text-sun-soft"
          }
        >
          HTML setup guide
        </a>
      </div>
      {phase === "ready" ? (
        <ol
          className={
            compact
              ? "mt-4 list-decimal space-y-1 pl-5 text-sm text-ink-soft"
              : "mt-4 list-decimal space-y-1 pl-5 text-sm text-temple/85"
          }
        >
          <li>Find <code>{DMG_PATHS.filename}</code> in Downloads.</li>
          <li>Control-click (Right-click) → Open → Open.</li>
          <li>Mount the volume, then open Legend of Litiguh Studio.app the same way if prompted.</li>
          <li>Optional: drag the app into Applications.</li>
        </ol>
      ) : null}
    </div>
  );
}

export function SetupGuide({
  showMac = true,
  showKeyStrip = true,
}: {
  showMac?: boolean;
  showKeyStrip?: boolean;
}) {
  return (
    <div className="space-y-8">
      {showKeyStrip ? (
        <section className="rounded-xl border border-[var(--line)] bg-foam/70 p-5">
          <p className="text-xs uppercase tracking-[0.18em] text-stone">
            Key sites · click to open
          </p>
          <h2 className="mt-1 font-display text-2xl text-ink">
            Regen prerequisites
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-ink-soft">
            Grab keys from these working consoles, paste into{" "}
            <code>.env.local</code>, then return to Connections or the forge.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {KEY_SITES.map((l) => (
              <a
                key={l.href}
                href={l.href}
                target="_blank"
                rel="noreferrer"
                className="rounded-md border border-[var(--line)] bg-foam px-3 py-1.5 text-xs text-water-deep underline-offset-2 hover:border-water/40 hover:underline"
              >
                {l.label}
              </a>
            ))}
          </div>
          <p className="mt-4 text-xs text-stone">Quick path</p>
          <ol className="mt-2 flex flex-wrap gap-2">
            {quickStartOrder.map((l) => (
              <li key={l.label}>
                <a
                  href={l.href}
                  target={l.href.startsWith("http") ? "_blank" : undefined}
                  rel="noreferrer"
                  download={l.href.endsWith(".dmg") ? true : undefined}
                  className="inline-block rounded-full border border-matter/30 bg-matter/10 px-3 py-1 text-xs text-matter-deep"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {showMac ? <MacDownloadPanel /> : null}

      <div className="grid gap-4 lg:grid-cols-2">
        {setupPhases.map((phase) => (
          <PhaseBlock key={phase.id} phase={phase} />
        ))}
      </div>
    </div>
  );
}
