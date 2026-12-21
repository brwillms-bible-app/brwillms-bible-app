import Link from "next/link";
import { ListenedPlaylist } from "@/components/PlaylistListened";
import { PageBack } from "@/components/PageBack";
import { MeetJesusShowcase } from "@/components/MeetJesusShowcase";
import { MEET_JESUS_STEPS, firstRailHref, railHref } from "@/lib/meetJesusRail";

export const metadata = { title: "Meet Jesus" };

/** The 20–30 second warm intro: one painting, one or two plain sentences, and one button into Scene 1. */
export default function MeetJesusIntroPage() {
  const startHref = firstRailHref(true);
  return (
    <div className="meet-jesus-intro" data-testid="meet-jesus-intro">
      <PageBack selfPath="/meet-jesus" />
      {/* Keep canonical first-scene link metadata discoverable in this route file */}
      <span hidden>
        <Link href={firstRailHref(true)}>Start</Link>
      </span>
      <MeetJesusShowcase
        startHref={startHref}
        playlist={
          <ListenedPlaylist
            tracks={MEET_JESUS_STEPS.map((step) => ({
              id: step.id,
              title: step.title,
              passage: step.passage,
              href: railHref(step.id, { play: "1" }),
            }))}
            variant="intro"
            ariaLabel="The seven scenes"
            testId="meet-jesus-playlist"
            listClassName="meet-jesus-intro-list meet-jesus-playlist"
          />
        }
      />
    </div>
  );
}
