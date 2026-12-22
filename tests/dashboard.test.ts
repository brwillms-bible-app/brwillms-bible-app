import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { V1_SCENE_IDS } from "@/lib/v1Scope";
import { resolveContinueChoice } from "@/lib/continueProgress";
import { albumCardCounts, collectionCounts, visibleCardsForBook } from "@/lib/cards";
import {
  dashboardStats,
  dayPartForHour,
  greetingFor,
  minutesLabel,
  salutation,
  OPEN_SETTINGS_EVENT,
} from "@/lib/dashboard";
import {
  LISTENING_STORAGE_KEY,
  addListening,
  emptyListening,
  parseListening,
  summarizeListening,
} from "@/lib/listeningProgress";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");
const emptySummary = summarizeListening(emptyListening());

describe("dashboard greeting", () => {
  it("maps hours to a time-of-day salutation", () => {
    expect(dayPartForHour(6)).toBe("morning");
    expect(dayPartForHour(13)).toBe("afternoon");
    expect(dayPartForHour(19)).toBe("evening");
    expect(dayPartForHour(23)).toBe("night");
    expect(dayPartForHour(2)).toBe("night");
    expect(salutation("morning")).toBe("Good morning");
    expect(salutation(null)).toBe("Welcome");
  });

  it("greets a new visitor with Day One", () => {
    const choice = resolveContinueChoice({});
    const g = greetingFor({ kind: choice.kind, title: choice.title, scenesDone: 0, scenesTotal: 7, part: null });
    expect(choice.kind).toBe("start");
    expect(g.headline).toBe("Welcome to Emmaus");
    expect(g.body).toMatch(/Start at Day One/);
    expect(g.eyebrow).toBe("Welcome");
  });

  it("welcomes a returning reader back to the scene in progress", () => {
    const choice = resolveContinueChoice({ completedSceneIds: ["creation-light"], lastSceneId: "garden-of-eden" });
    const g = greetingFor({ kind: choice.kind, title: choice.title, scenesDone: 1, scenesTotal: 7, part: "evening" });
    expect(g.eyebrow).toBe("Good evening");
    expect(g.headline).toBe("Welcome back");
    expect(g.body).toContain(choice.title!);
  });

  it("names the next scene and how many are left between scenes", () => {
    const g = greetingFor({ kind: "up-next", title: "The Fall", scenesDone: 5, scenesTotal: 7, part: "morning" });
    expect(g.body).toBe("5 of 7 scenes finished, 2 to go. Up next: The Fall.");
  });

  it("celebrates completion and nudges toward a quiz", () => {
    const g = greetingFor({ kind: "finished", title: null, scenesDone: 7, scenesTotal: 7, part: "afternoon" });
    expect(g.headline).toBe("You finished Genesis 1–50");
    expect(g.body).toMatch(/quiz/);
  });
});

describe("dashboard stats", () => {
  it("counts in-scope scenes and cards (totals computed from data, Genesis 1–50)", () => {
    const none = dashboardStats({ completedSceneIds: [], listening: emptySummary });
    expect(none).toMatchObject({
      scenesDone: 0,
      scenesTotal: V1_SCENE_IDS.length,
      cardsEarned: 0,
      cardsTotal: albumCardCounts([]).total,
    });
    expect([none.scenesTotal, none.cardsTotal]).toEqual([V1_SCENE_IDS.length, albumCardCounts([]).total]);
    const all = dashboardStats({ completedSceneIds: [...V1_SCENE_IDS], listening: emptySummary });
    expect(all.scenesDone).toBe(V1_SCENE_IDS.length);
    // Matches My Collection: cards whose scene is still "coming-soon" in the book index are not earnable yet.
    const collectible = collectionCounts(visibleCardsForBook("genesis"), [...V1_SCENE_IDS]).earned;
    expect(all.cardsEarned).toBe(collectible);
    expect(all.cardsEarned).toBeGreaterThan(0);
    expect(all.cardsEarned).toBe(visibleCardsForBook("genesis").length);
  });

  it("ignores scenes outside v1 and earns cards per finished scene", () => {
    const some = dashboardStats({ completedSceneIds: ["creation-light", "word-was-god"], listening: emptySummary });
    expect(some.scenesDone).toBe(1);
    expect(some.cardsEarned).toBeGreaterThan(0);
    expect(some.cardsEarned).toBeLessThan(some.cardsTotal);
  });
});

describe("listening progress (pba.listening.v1)", () => {
  it("uses its own storage key", () => {
    expect(LISTENING_STORAGE_KEY).toBe("pba.listening.v1");
  });

  it("accumulates seconds per scene and keeps completion sticky", () => {
    let p = emptyListening();
    p = addListening(p, "creation-light", 40, false, 1);
    p = addListening(p, "creation-light", 50, true, 2);
    p = addListening(p, "creation-light", 5, false, 3);
    p = addListening(p, "garden-of-eden", 20, false, 4);
    expect(p.scenes["creation-light"]).toEqual({ seconds: 95, completed: true, at: 3 });
    const s = summarizeListening(p);
    expect(s).toMatchObject({ scenesHeard: 2, scenesCompleted: 1, totalSeconds: 115, minutes: 2 });
  });

  it("ignores empty or invalid input and non-v1 scenes in the summary", () => {
    expect(addListening(emptyListening(), "creation-light", 0)).toEqual(emptyListening());
    expect(addListening(emptyListening(), "", 30)).toEqual(emptyListening());
    expect(parseListening(null)).toEqual(emptyListening());
    expect(parseListening({ scenes: [] })).toEqual(emptyListening());
    const parsed = parseListening({ scenes: { "creation-light": { seconds: "x", completed: true }, "word-was-god": { seconds: 90 } } });
    expect(parsed.scenes["creation-light"]).toEqual({ seconds: 0, completed: true, at: 0 });
    // Minutes include all narration; scenes heard counts v1 scenes only.
    expect(summarizeListening(parsed).totalSeconds).toBe(90);
    expect(summarizeListening(parsed).scenesHeard).toBe(1);
    const chapter = summarizeListening(addListening(emptyListening(), "chapter:genesis-3", 300, true));
    expect(chapter).toMatchObject({ scenesHeard: 0, totalSeconds: 300, minutes: 5 });
  });

  it("labels under a minute honestly", () => {
    const stats = dashboardStats({
      completedSceneIds: [],
      listening: summarizeListening(addListening(emptyListening(), "creation-light", 12)),
    });
    expect(minutesLabel(stats)).toBe("<1 min");
    expect(minutesLabel({ minutesListened: 0, listenedUnderAMinute: false })).toBe("0 min");
  });
});

describe("home dashboard wiring", () => {
  it("renders the dashboard on home around the Continue card", () => {
    const home = src("src/app/page.tsx") + src("src/components/HomeStoryFocus.tsx");
    expect(home).toContain("<HomeDashboard");
    expect(home).toContain("<HomeContinueCard");
    // Dec 19 2026: the all-scenes wall is gone; the OT/NT "at a glance" lists close Home.
    expect(home).not.toContain('id="home-scenes"');
    expect(home).toContain('id="books-at-a-glance"');
  });

  it("keeps progress on Home (lower on the page) and moves quick settings and the Go to panel out", () => {
    const dash = src("src/components/dashboard/HomeDashboard.tsx");
    // H1 (council review, Dec 21, 2026): one Progress card with the Progress page's chapters and the album's cards.
    expect(dash).toContain("<BibleProgressCard");
    expect(dash).not.toContain('data-testid="dash-progress"');
    const card = src("src/components/progress/BibleProgressCard.tsx");
    for (const id of ["bp-card-cards", "bp-card-audio", "bible-progress-card-meter"]) {
      expect(card).toContain(id);
    }
    expect(card).toContain("<BibleProgressMeter");
    // Text size, Narration and Night mode are Settings switches; Home no longer repeats them.
    for (const gone of ["dash-quick-settings", "dash-all-settings", "ToggleSwitch", "Text size", "dash-goto", "dash-greeting"]) {
      expect(dash, gone).not.toContain(gone);
    }
    const settings = src("src/components/SettingsMenu.tsx");
    expect(settings).toContain("<legend>Text size</legend>");
    expect(settings).toContain('label="Narration"');
    expect(settings).toContain('label="Night mode"');
    // The quiet link row replaces the Go to panel.
    const links = src("src/components/HomeQuickLinks.tsx");
    for (const label of ["Timeline", "Browse books", "Reading plans"]) expect(links).toContain(label);
    // H4: My Album is no longer a phone Home pill; it stays in the header.
    expect(src("src/lib/navSections.ts")).toContain("/collection");
    expect(links).toContain('href="/timeline"');
    expect(links).toContain('href="/plans"');
    expect(links).toContain('href="#books-at-a-glance"');
    expect(dash).not.toContain('href="/quizzes"');
  });

  it("opens the header Settings panel from the dashboard and clears listening on reset", () => {
    const menu = src("src/components/SettingsMenu.tsx");
    expect(OPEN_SETTINGS_EVENT).toBe("pba:open-settings");
    expect(menu).toContain("OPEN_SETTINGS_EVENT");
    expect(menu).toContain("softResetProgress");
    expect(src("src/lib/resetProgress.ts")).toContain("clearListening");
  });

  it("records narration time from both scene audio players", () => {
    const player = src("src/components/ScenePlayer.tsx");
    expect(player).toContain("useListeningTracker(sceneId)");
    expect(player).toMatch(/passageListen\.onEnded\(\)/);
    expect(player).toMatch(/speechListen\.onEnded\(\)/);
  });

  it("tracks chapter narration and keeps translation-aware chapter text", () => {
    expect(src("src/components/ChapterNarration.tsx")).toContain("useListeningTracker(`chapter:${book.toLowerCase()}-${chapter}`)");
    const chapter = src("src/components/ChapterScripture.tsx");
    expect(chapter).toContain("<ChapterNarration");
    expect(chapter).toContain("<ScripturePane");
    expect(chapter).toContain('settings.translation === "bsb"');
    expect(src("src/app/book/[slug]/[chapter]/page.tsx")).toContain("<ChapterScripture");
  });

  it("supports night mode", () => {
    expect(src("src/app/globals.css")).toMatch(/html\[data-theme="night"\] \.dash-panel/);
  });
});
