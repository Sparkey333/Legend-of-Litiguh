import Link from "next/link";
import { ConnectionsPanel } from "@/components/ConnectionsPanel";
import { SetupGuide } from "@/components/SetupGuide";
import { getConnectionsStatus } from "@/lib/connections-status";

export const metadata = { title: "Connections" };

export default function ConnectionsPage() {
  const initial = getConnectionsStatus();

  return (
    <div className="section-shell py-14">
      <p className="text-sm uppercase tracking-[0.2em] text-stone">
        BYOK · OAuth · manual
      </p>
      <h1 className="mt-2 font-display text-4xl text-ink">Connections</h1>
      <p className="mt-3 max-w-2xl text-ink-soft">
        Every key has a working setup URL. Follow the numbered regen guide,
        paste values into <code>.env.local</code>, then use the live status
        cards below. HTML twin:{" "}
        <a className="text-water-deep underline-offset-2 hover:underline" href="/setup.html">
          /setup.html
        </a>
        .
      </p>
      <div className="mt-6 flex flex-wrap gap-3 text-sm">
        <Link
          href="/setup"
          className="rounded-md bg-matter-deep px-4 py-2 text-temple"
        >
          Full setup guide
        </Link>
        <a
          href="/setup.html"
          className="rounded-md border border-[var(--line)] px-4 py-2"
        >
          Open HTML guide
        </a>
        <Link
          href="/assets/forge"
          className="rounded-md border border-water/40 px-4 py-2 text-water-deep"
        >
          Asset forge
        </Link>
      </div>

      <div className="mt-10">
        <SetupGuide showMac />
      </div>

      <div className="mt-14">
        <h2 className="font-display text-2xl text-ink">Live provider status</h2>
        <p className="mt-2 text-sm text-ink-soft">
          Reflects env keys currently loaded by this process.
        </p>
        <div className="mt-6">
          <ConnectionsPanel initial={initial} />
        </div>
      </div>
    </div>
  );
}
