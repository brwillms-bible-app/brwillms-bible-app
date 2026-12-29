import { HomeScrollTop } from "@/components/HomeScrollTop";
import { HomeStoryFocus } from "@/components/HomeStoryFocus";
import { OtBookSynopses } from "@/components/OtBookSynopses";
import { NtBookSynopses } from "@/components/NtBookSynopses";
import { SetPalette } from "@/components/SetPalette";
import { DEFAULT_PALETTE } from "@/lib/palette";

export default function Home() {
  return (
    <div className="home">
      <HomeScrollTop />
      <SetPalette palette={DEFAULT_PALETTE} />
      {/* One quiet heading for screen readers; the top bar already carries the Emmaus name. */}
      <h1 className="sr-only">Emmaus, Your Journey with God</h1>
      <HomeStoryFocus>
      {/* Old and New Testament "at a glance" book lists; #books-at-a-glance is the Browse books / 404 Books target. */}
      <div id="books-at-a-glance" className="home-books-at-a-glance" data-testid="books-at-a-glance">
        {/* Older links used #browse-scenes for the removed all-scenes list; keep them landing here. */}
        <OtBookSynopses />
        <NtBookSynopses />
      </div>
      <span id="browse-scenes" aria-hidden="true" />
      <p className="fineprint home-source-note">
        The base text is the Berean Standard Bible, which is in the public domain.
      </p>
      </HomeStoryFocus>
    </div>
  );
}
