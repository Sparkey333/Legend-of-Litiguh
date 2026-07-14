import { ConnectionsPanel } from "@/components/ConnectionsPanel";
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
        Profile standard: every key has a working setup URL and short manual
        steps. Add Google + LLM/asset providers in{" "}
        <code>.env.local</code> (from <code>.env.example</code>), connect Drive,
        then point <code>GOOGLE_DRIVE_PRISM_FOLDER_ID</code> at Prism and sync.
      </p>
      <div className="mt-10">
        <ConnectionsPanel initial={initial} />
      </div>
    </div>
  );
}
