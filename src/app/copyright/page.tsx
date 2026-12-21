import { EsvNotice } from "@/components/EsvNotice";
import { getActiveProvider } from "@/lib/scripture/registry";
import { PageBack } from "@/components/PageBack";

export default function CopyrightPage() {
  const esvOn = getActiveProvider().id === "esv";
  return (
    <div className="card prose">
      <PageBack selfPath="/copyright" />
      <h1>Copyright &amp; Terms</h1>
      <p>© 2026 Barry Williams</p>

      <h2>Scripture</h2>
      <p>
        This site uses the <strong>Berean Standard Bible (BSB)</strong>, which has been dedicated to the public domain
        (BereanBible.com). The official BSB text is included for every book open today: Genesis, Exodus, Leviticus,
        Deuteronomy, Joshua, Ruth, Luke, and John.
      </p>
      <p>
        The King James Version (KJV), World English Bible (WEB), and American Standard Version (ASV) are also public
        domain. Bundled copies of these translations are included for Genesis 1–50 and John 1–21. They are not offered
        in Settings yet.
      </p>

      <h2>English Standard Version (ESV)</h2>
      {esvOn ? (
        <>
          <EsvNotice />
          <p>
            Scripture quotations are from the ESV® Bible (The Holy Bible, English Standard Version®), © 2001 by Crossway, a
            publishing ministry of Good News Publishers. Used by permission. All rights reserved. The ESV text may not be
            quoted in any publication made available to the public by a Creative Commons license. The ESV may not be
            translated into any other language.
          </p>
          <p>
            Users may not copy or download more than 500 verses of the ESV Bible or more than one half of any book of the
            ESV Bible.
          </p>
          <p>
            Scripture text and audio are requested live from the{" "}
            <a href="https://api.esv.org" target="_blank" rel="noopener noreferrer">
              ESV API
            </a>{" "}
            each time you open a scene, and are never stored by this site. Each request is limited to fewer than 500 verses
            and less than half of any book.
          </p>
        </>
      ) : (
        <p>
          The ESV is an optional scripture source and is not turned on in this app right now. If it is ever enabled,
          Crossway&rsquo;s required copyright notice will appear here and on every page.
        </p>
      )}

      <h2>Subject Guide sources</h2>
      <p data-testid="copyright-subject-sources">
        The Subject Guide&rsquo;s &ldquo;Key verses&rdquo; are drawn from the{" "}
        <a href="https://www.openbible.info/topics/" target="_blank" rel="noopener noreferrer">
          OpenBible.info Topical Bible
        </a>
        , licensed under{" "}
        <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="license noopener noreferrer">
          CC BY 4.0
        </a>{" "}
        (filtered and adapted). Its subject index comes from{" "}
        <a href="https://github.com/BradyStephenson/bible-data" target="_blank" rel="noopener noreferrer">
          Brady Stephenson&rsquo;s BibleData
        </a>
        , licensed under{" "}
        <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="license noopener noreferrer">
          CC BY 4.0
        </a>
        , and from Orville J. Nave, <em>Nave&rsquo;s Topical Bible</em> (1896, public domain). All verse wording shown is
        from the Berean Standard Bible.
      </p>

      <h2>Artwork, intros, and maps</h2>
      <p>
        Illustrations, character portraits, book introductions, map panels, and timing cues are original works made for
        this project. The illustrations and portraits are AI-assisted original artwork, created and reviewed for Emmaus.
      </p>

      <h2>Narration</h2>
      <p>
        The narration you hear when you tap Listen, including chapter readings, scene narration, and the short Old
        Testament book introductions, uses voices from ElevenLabs. Recordings are made ahead of time and saved with the
        app.
      </p>

      <h2>Ambient sounds</h2>
      <p>
        Optional looping atmosphere beds on scene pages are adapted from recordings released under
        Creative Commons Zero (CC0, public domain dedication). Attribution is not required, but we
        record the sources here. Each file was taken from the public Freesound HQ preview (the
        original WAV/FLAC download requires a Freesound account) and transcoded to a short mono AAC
        loop for this app. License verified on the Freesound page on 22 November 2026:
      </p>
      <ul>
        <li>
          Desert and wilderness: &ldquo;Looping Gentle Wind Ambience on an Open Desert Plain&rdquo; by{" "}
          <a href="https://freesound.org/people/dhallcomposer/sounds/697217/" target="_blank" rel="noopener noreferrer">
            dhallcomposer
          </a>{" "}
          — <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0</a>
        </li>
        <li>
          Sea: &ldquo;Calm ocean waves&rdquo; by{" "}
          <a href="https://freesound.org/people/SamsterBirdies/sounds/578524/" target="_blank" rel="noopener noreferrer">
            SamsterBirdies
          </a>{" "}
          — <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0</a>
        </li>
        <li>
          City: &ldquo;Seamless City Loop&rdquo; by{" "}
          <a href="https://freesound.org/people/qubodup/sounds/223093/" target="_blank" rel="noopener noreferrer">
            qubodup
          </a>
          , based on a CC0 window recording by jmbphilmes —{" "}
          <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0</a>
        </li>
        <li>
          Garden: &ldquo;Perfect SongBirds (Seamlessly Loopable)&rdquo; by{" "}
          <a href="https://freesound.org/people/DreamSavvyr/sounds/781115/" target="_blank" rel="noopener noreferrer">
            DreamSavvyr
          </a>{" "}
          — <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0</a>
        </li>
        <li>
          Night: &ldquo;Outdoors_Night_CricketsLoop&rdquo; by{" "}
          <a href="https://freesound.org/people/MrFossy/sounds/521843/" target="_blank" rel="noopener noreferrer">
            MrFossy
          </a>{" "}
          — <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0</a>
        </li>
        <li>
          River: &ldquo;Relaxing river stream running water seamless loop&rdquo; by{" "}
          <a href="https://freesound.org/people/steaq/sounds/548767/" target="_blank" rel="noopener noreferrer">
            steaq
          </a>{" "}
          — <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0</a>
        </li>
      </ul>
      <p>
        Atmosphere audio is off until you tap Listen, or turn Ambient sounds on
        in Settings (iPhones and iPads block sound that starts by itself). It never uses ElevenLabs.
      </p>

      <h2>Terms of use</h2>
      <p>Emmaus is free for personal use, with no ads. We may offer plans for churches and groups in the future.</p>
      <p>
        The app is provided as is, with no warranty. We work hard to keep it accurate and dependable, but we can&rsquo;t
        promise it will always be error-free or available.
      </p>
      <p>
        Emmaus is a companion for reading Scripture. It isn&rsquo;t a substitute for pastoral care or professional advice.
      </p>
      <p>
        Your notes, reflections, album, favorites, reading progress, and settings are saved only in your browser&rsquo;s
        storage on your own device. They are not sent to our servers, and they don&rsquo;t sync between devices. Clearing
        your browser data, or using a different browser or device, means they won&rsquo;t be there.
      </p>
    </div>
  );
}
