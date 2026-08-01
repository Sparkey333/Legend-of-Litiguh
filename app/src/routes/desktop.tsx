import { createFileRoute } from "@tanstack/react-router";
import policy from "@/data/model-policy.json";
import { SiteNav } from "@/components/SiteNav";

export const Route = createFileRoute("/desktop")({
  head: () => ({
    meta: [
      { title: "Desktop & agents — Legend of Litiguh" },
      {
        name: "description",
        content:
          "The Tauri desktop build, and the local-first model policy that decides which LLM is allowed to touch which task.",
      },
    ],
  }),
  component: Desktop,
});

const TIER_LABEL: Record<string, string> = Object.fromEntries(
  policy.tiers.map((t) => [t.id, t.label]),
);

function Desktop() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <SiteNav overlay={false} />

      <header className="border-b border-border">
        <div className="mx-auto max-w-6xl px-6 py-10">
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
            Desktop · agents
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight md:text-5xl">
            Runs on your machine. Spends nothing by default.
          </h1>
          <p className="mt-4 max-w-3xl text-muted-foreground">
            A Tauri shell around the codex, and a policy that decides which model is allowed
            to touch which task — local-first, escalating only where the work genuinely needs
            it.
          </p>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-12">
        <h2 className="text-2xl font-semibold tracking-tight">The Mac build</h2>
        <p className="mt-3 max-w-3xl text-muted-foreground">
          The scaffold is at{" "}
          <code className="rounded bg-muted px-1.5 py-0.5 text-sm">app/src-tauri/</code> —
          Tauri v2, bundling <code className="rounded bg-muted px-1.5 py-0.5 text-sm">dmg</code>{" "}
          and <code className="rounded bg-muted px-1.5 py-0.5 text-sm">app</code>, pointed at
          the static output the site already builds.
        </p>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="text-sm font-medium uppercase tracking-wider text-muted-foreground">
              Build the DMG
            </h3>
            <pre className="mt-3 overflow-x-auto rounded-lg border border-border bg-card p-4 text-sm">
              <code>{`cd app
npm install
npm install -D @tauri-apps/cli
npx tauri build           # -> .dmg`}</code>
            </pre>
          </div>
          <div>
            <h3 className="text-sm font-medium uppercase tracking-wider text-muted-foreground">
              Develop against it
            </h3>
            <pre className="mt-3 overflow-x-auto rounded-lg border border-border bg-card p-4 text-sm">
              <code>{`cd app
npx tauri dev             # live reload in the shell`}</code>
            </pre>
          </div>
        </div>

        <div className="mt-6 rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
          <strong className="text-foreground">Two things to know.</strong> The DMG has to be
          built on a Mac — <code className="rounded bg-muted px-1.5 py-0.5">hdiutil</code> and
          code signing are macOS-only, so this cannot be produced in CI on Linux. And the
          Studio at <code className="rounded bg-muted px-1.5 py-0.5">studio/</code> still ships
          its own <strong>Electron</strong> shell; the two desktop builds are separate on
          purpose, because the Studio needs network and OAuth and this one deliberately does
          not.
        </div>
      </section>

      <section className="border-t border-border bg-muted/30">
        <div className="mx-auto max-w-6xl px-6 py-12">
          <h2 className="text-2xl font-semibold tracking-tight">Which model gets the job</h2>
          <p className="mt-3 max-w-3xl text-muted-foreground">{policy.note}</p>

          <div className="mt-8 overflow-x-auto rounded-lg border border-border">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="bg-background text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Task class</th>
                  <th className="px-4 py-3 font-medium">Floor</th>
                  <th className="px-4 py-3 font-medium">Ceiling</th>
                  <th className="px-4 py-3 font-medium">Why capped there</th>
                </tr>
              </thead>
              <tbody>
                {policy.classes.map((c) => {
                  const gated = c.min_tier.startsWith("byok");
                  return (
                    <tr key={c.id} className="border-t border-border bg-card/40">
                      <td className="px-4 py-3">
                        <div className="font-medium">{c.label}</div>
                        <div className="mt-0.5 text-xs text-muted-foreground">{c.what}</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`rounded-full px-2 py-1 text-[0.7rem] ${
                            gated
                              ? "bg-foreground text-background"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {TIER_LABEL[c.min_tier]}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                        {TIER_LABEL[c.max_tier]}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{c.why_capped}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <h3 className="mt-12 text-xl font-semibold tracking-tight">The tiers</h3>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {policy.tiers.map((t) => (
              <div key={t.id} className="rounded-lg border border-border bg-background p-4">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-medium">{t.label}</span>
                  <span className="text-[0.7rem] tabular-nums text-muted-foreground">
                    {t.cost_per_mtok === 0 ? "free" : `~$${t.cost_per_mtok}/Mtok`}
                  </span>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {t.examples.join(" · ")}
                  {"ram_gb" in t ? ` · ${(t as { ram_gb: number }).ram_gb} GB RAM` : ""}
                </p>
                <p className="mt-2 text-sm">{t.good_at}</p>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  <span className="font-medium text-foreground/70">Not for: </span>
                  {t.bad_at}
                </p>
              </div>
            ))}
          </div>

          <h3 className="mt-12 text-xl font-semibold tracking-tight">Routines</h3>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            What runs on a heartbeat without being asked. Everything on a free tier runs
            unattended; anything metered stops and asks first.
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {policy.routines.map((r) => (
              <div key={r.id} className="rounded-lg border border-border bg-background p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-medium">{r.label}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[0.7rem] ${
                      r.cost === "free"
                        ? "bg-muted text-muted-foreground"
                        : "bg-foreground text-background"
                    }`}
                  >
                    {r.cost}
                  </span>
                </div>
                <p className="mt-1 text-[0.7rem] uppercase tracking-wider text-muted-foreground">
                  {r.cadence} · {TIER_LABEL[r.tier]}
                </p>
                <p className="mt-2 text-sm text-muted-foreground">{r.what}</p>
              </div>
            ))}
          </div>

          <p className="mt-8 text-sm text-muted-foreground">
            None of these routines are wired to a scheduler yet — this file is the policy the
            runner will read, and it is deliberately data rather than code so it can be
            changed without a rebuild. Ollama is the assumed local runner; point it at{" "}
            <code className="rounded bg-muted px-1.5 py-0.5">http://localhost:11434</code>.
          </p>
        </div>
      </section>
    </main>
  );
}
