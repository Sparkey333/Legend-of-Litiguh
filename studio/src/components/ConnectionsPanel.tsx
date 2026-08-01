"use client";

import { useState } from "react";

type KeyStatus = {
  env: string;
  label: string;
  setupUrl: string;
  present: boolean;
  required?: boolean;
};

type ProviderStatus = {
  id: string;
  name: string;
  category: string;
  mode: string;
  summary: string;
  docsUrl: string;
  ready: boolean;
  keys: KeyStatus[];
  manualSteps: string[];
  baseUrl?: string | null;
};

export type StatusPayload = {
  providers: ProviderStatus[];
  google: {
    oauthConfigured: boolean;
    authenticated: boolean;
    folderId: string;
    prismFolderId: string;
    connectPath: string;
  };
};

function StepWithLinks({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s]+)/g);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith("http") ? (
          <a
            key={`${part}-${i}`}
            href={part.replace(/[),.;]+$/, "")}
            target="_blank"
            rel="noreferrer"
            className="break-all text-water-deep underline-offset-2 hover:underline"
          >
            {part.replace(/[),.;]+$/, "")}
          </a>
        ) : (
          <span key={`${part}-${i}`}>{part}</span>
        ),
      )}
    </>
  );
}

export function ConnectionsPanel({ initial }: { initial: StatusPayload }) {
  const [data, setData] = useState(initial);
  const [syncLog, setSyncLog] = useState<string>("");
  const [busy, setBusy] = useState(false);

  async function refresh() {
    const res = await fetch("/api/connections/status");
    const json = (await res.json()) as StatusPayload;
    setData(json);
  }

  async function runSync(folder: "prism" | "root") {
    setBusy(true);
    setSyncLog("Syncing from Google Drive…");
    try {
      const res = await fetch(
        `/api/connections/google/sync?mode=sync&folder=${folder}&max=200`,
      );
      const json = await res.json();
      setSyncLog(JSON.stringify(json, null, 2));
      await refresh();
    } catch (e) {
      setSyncLog(e instanceof Error ? e.message : "sync failed");
    } finally {
      setBusy(false);
    }
  }

  async function listFolder(folder: "prism" | "root") {
    setBusy(true);
    setSyncLog("Listing…");
    try {
      const res = await fetch(
        `/api/connections/google/sync?mode=list&folder=${folder}`,
      );
      const json = await res.json();
      setSyncLog(JSON.stringify(json, null, 2));
    } catch (e) {
      setSyncLog(e instanceof Error ? e.message : "list failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-10">
      <section className="rounded-xl border border-water/30 bg-water/5 p-6">
        <h2 className="font-display text-2xl text-ink">Google Drive</h2>
        <p className="mt-2 text-sm text-ink-soft">
          Connect OAuth, then list or download into{" "}
          <code>content/drive-mirror/</code>. When ready, set{" "}
          <code>GOOGLE_DRIVE_PRISM_FOLDER_ID</code> to point at Prism files.
        </p>
        <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-stone">OAuth client</dt>
            <dd>{data.google.oauthConfigured ? "configured" : "missing"}</dd>
          </div>
          <div>
            <dt className="text-stone">Authenticated</dt>
            <dd>{data.google.authenticated ? "yes" : "no"}</dd>
          </div>
          <div>
            <dt className="text-stone">Root folder</dt>
            <dd className="font-mono text-xs break-all">
              {data.google.folderId || "(default)"}
            </dd>
          </div>
          <div>
            <dt className="text-stone">Prism folder</dt>
            <dd className="font-mono text-xs break-all">
              {data.google.prismFolderId || "not set yet — paste ID when ready"}
            </dd>
          </div>
        </dl>
        <div className="mt-5 flex flex-wrap gap-2">
          <a
            href={data.google.connectPath}
            className="rounded-md bg-matter-deep px-4 py-2 text-sm text-temple"
          >
            Connect Google Drive
          </a>
          <a
            href="https://console.cloud.google.com/apis/credentials"
            target="_blank"
            rel="noreferrer"
            className="rounded-md border border-[var(--line)] px-4 py-2 text-sm"
          >
            Open credentials console
          </a>
          <a
            href="https://console.cloud.google.com/apis/library/drive.googleapis.com"
            target="_blank"
            rel="noreferrer"
            className="rounded-md border border-[var(--line)] px-4 py-2 text-sm"
          >
            Enable Drive API
          </a>
          <button
            type="button"
            disabled={busy || !data.google.authenticated}
            onClick={() => listFolder("root")}
            className="rounded-md border border-[var(--line)] px-4 py-2 text-sm disabled:opacity-50"
          >
            List root
          </button>
          <button
            type="button"
            disabled={busy || !data.google.authenticated}
            onClick={() => runSync("root")}
            className="rounded-md border border-water/40 px-4 py-2 text-sm disabled:opacity-50"
          >
            Sync root → repo
          </button>
          <button
            type="button"
            disabled={
              busy || !data.google.authenticated || !data.google.prismFolderId
            }
            onClick={() => listFolder("prism")}
            className="rounded-md border border-[var(--line)] px-4 py-2 text-sm disabled:opacity-50"
          >
            List Prism
          </button>
          <button
            type="button"
            disabled={
              busy || !data.google.authenticated || !data.google.prismFolderId
            }
            onClick={() => runSync("prism")}
            className="rounded-md bg-water px-4 py-2 text-sm text-temple disabled:opacity-50"
          >
            Sync Prism → repo
          </button>
        </div>
        {syncLog ? (
          <pre className="mt-4 max-h-80 overflow-auto rounded-lg bg-ink p-4 text-xs text-temple">
            {syncLog}
          </pre>
        ) : null}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        {data.providers.map((p) => (
          <article
            key={p.id}
            className="rounded-xl border border-[var(--line)] bg-foam/70 p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-wider text-stone">
                  {p.category} · {p.mode}
                </p>
                <h3 className="font-display text-xl text-ink">{p.name}</h3>
              </div>
              <span
                className={`shrink-0 rounded-full px-2 py-1 text-xs ${
                  p.ready
                    ? "bg-water/15 text-water-deep"
                    : "bg-sand text-stone"
                }`}
              >
                {p.ready ? "ready" : "needs setup"}
              </span>
            </div>
            <p className="mt-2 text-sm text-ink-soft">{p.summary}</p>
            <a
              href={p.docsUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-block text-xs text-water-deep underline-offset-2 hover:underline"
            >
              Docs / console →
            </a>
            <ul className="mt-4 space-y-2">
              {p.keys.map((k) => (
                <li
                  key={k.env}
                  className="rounded-md border border-[var(--line)] bg-foam px-3 py-2 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs text-ink">{k.env}</span>
                    <span className="text-xs text-stone">
                      {k.present ? "set" : "empty"}
                      {k.required ? " · required" : ""}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-ink-soft">{k.label}</p>
                  <a
                    href={k.setupUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-block break-all text-xs text-water-deep underline-offset-2 hover:underline"
                  >
                    {k.setupUrl}
                  </a>
                </li>
              ))}
            </ul>
            {p.baseUrl ? (
              <p className="mt-3 text-xs text-stone">Base URL: {p.baseUrl}</p>
            ) : null}
            <details className="mt-3" open={!p.ready}>
              <summary className="cursor-pointer text-xs text-stone">
                Manual setup steps
              </summary>
              <ol className="mt-2 list-decimal space-y-2 pl-5 text-xs text-ink-soft">
                {p.manualSteps.map((s) => (
                  <li key={s}>
                    <StepWithLinks text={s} />
                  </li>
                ))}
              </ol>
            </details>
          </article>
        ))}
      </section>
    </div>
  );
}
