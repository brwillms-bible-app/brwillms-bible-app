import Link from "next/link";
import { PageBack } from "@/components/PageBack";
import { SetPalette } from "@/components/SetPalette";
import { DEFAULT_PALETTE } from "@/lib/palette";
import { FeelingFinder } from "@/components/feelingFinder/FeelingFinder";
import { buildFeelingFinderData } from "@/lib/feelingFinder/server";

export const metadata = {
  title: "What's on your mind today?",
  description: "Honest feelings, met with Scripture in context and a narrated scene to listen to.",
};

/** "What's on your mind today?" feeling-finder with the 988/911 crisis handler. Works on a fresh first visit. */
export default function OnYourMindPage() {
  const data = buildFeelingFinderData();
  return (
    <div className="on-your-mind" data-testid="on-your-mind">
      <PageBack selfPath="/on-your-mind" />
      <SetPalette palette={DEFAULT_PALETTE} />
      <p className="home-hero-eyebrow">A quiet place to bring what you feel</p>
      <h1 className="ff-title">What&apos;s on your mind today?</h1>
      <p className="ff-intro">
        Whatever you are carrying, Scripture has words for it: grief, doubt, anger, fear, waiting, and also gratitude and
        joy. Choose what is true for you today.
      </p>
      <FeelingFinder states={data.states} crisisPassages={data.crisisPassages} crisisBridge={data.crisisBridge} />
      <p>
        <Link href="/" className="meet-jesus-intro-home">
          ← Back to Home
        </Link>
      </p>
    </div>
  );
}
