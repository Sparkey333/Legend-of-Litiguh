import { SetupGuide } from "@/components/SetupGuide";

export const metadata = {
  title: "Setup & regen keys",
  description:
    "Clear steps and URLs for Higgsfield, Google Drive, OpenAI, fal, Replicate, and the Mac DMG.",
};

export default function SetupPage() {
  return (
    <div className="section-shell py-14">
      <p className="text-sm uppercase tracking-[0.2em] text-stone">
        Keys · Drive · forge · Mac DMG
      </p>
      <h1 className="mt-2 font-display text-4xl text-ink">Setup & regen guide</h1>
      <p className="mt-3 max-w-2xl text-ink-soft">
        Follow these steps to load provider keys, sync manuscripts, regenerate
        assets, and open the refreshed Mac Studio. A printable HTML twin lives
        at <a className="text-water-deep underline-offset-2 hover:underline" href="/setup.html">/setup.html</a>.
      </p>
      <div className="mt-10">
        <SetupGuide />
      </div>
    </div>
  );
}
