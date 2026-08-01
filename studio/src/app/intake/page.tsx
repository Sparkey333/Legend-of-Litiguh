import { intakeGuide } from "@/content/intake";

export const metadata = { title: "Intake" };

export default function IntakePage() {
  return (
    <div className="section-shell py-14">
      <p className="text-sm uppercase tracking-[0.2em] text-stone">
        Drive ↔ repo
      </p>
      <h1 className="mt-2 font-display text-4xl text-ink">Content intake</h1>
      <p className="mt-3 max-w-2xl text-ink-soft">{intakeGuide.driveStatus}</p>
      <div className="mt-4 flex flex-wrap gap-3 text-sm">
        <a
          href={intakeGuide.driveUrl}
          target="_blank"
          rel="noreferrer"
          className="text-water-deep underline-offset-4 hover:underline"
        >
          Open Google Drive folder →
        </a>
        <a
          href={intakeGuide.connectionsPath}
          className="rounded-md bg-matter-deep px-3 py-1.5 text-temple"
        >
          Open Connections
        </a>
        <code className="rounded bg-sand/70 px-2 py-1.5 text-xs">
          {intakeGuide.syncCommand}
        </code>
      </div>

      <section className="mt-10 rounded-lg border border-water/30 bg-water/5 p-6">
        <h2 className="font-display text-xl text-ink">How we download</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-ink-soft">
          {intakeGuide.howWeDownload.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>

      <section className="mt-12">
        <h2 className="font-display text-2xl text-ink">
          Upload here when it helps
        </h2>
        <div className="mt-4 overflow-x-auto rounded-lg border border-[var(--line)]">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-sand/60 text-xs uppercase tracking-wider text-stone">
              <tr>
                <th className="px-4 py-3">Path</th>
                <th className="px-4 py-3">Why</th>
              </tr>
            </thead>
            <tbody>
              {intakeGuide.preferUploadHere.map((row) => (
                <tr key={row.path} className="border-t border-[var(--line)]">
                  <td className="px-4 py-3 font-mono text-xs text-ink">
                    {row.path}
                  </td>
                  <td className="px-4 py-3 text-ink-soft">{row.why}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-10 grid gap-6 md:grid-cols-2">
        <div className="rounded-lg border border-[var(--line)] bg-foam/70 p-6">
          <h3 className="font-display text-xl text-ink">Drive is enough for</h3>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-ink-soft">
            {intakeGuide.driveIsFineFor.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-lg border border-water/30 bg-water/5 p-6">
          <h3 className="font-display text-xl text-ink">Benefits of uploading</h3>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-ink-soft">
            {intakeGuide.uploadBenefits.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
