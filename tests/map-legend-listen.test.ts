import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { buildMapLegendSpeech, pickEnglishVoice } from "@/lib/mapLegendSpeech";
import { maps, routes } from "@/lib/content";
import { GENESIS_10_REGIONS } from "@/lib/scenes/genesisExtras";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("buildMapLegendSpeech", () => {
  it("speaks the title, what the journey shows, each legend key, and place notes in order", () => {
    const spoken = buildMapLegendSpeech({
      title: "The Ancient Near East",
      context: "Later chapters follow Abraham's family across the Fertile Crescent, from Ur to Canaan to Egypt.",
      journeys: [
        {
          title: "Terah's Journey: Ur to Haran",
          context: "Terah takes his family from Ur toward Canaan and settles in Haran.",
          stops: ["Ur", "Haran"],
        },
      ],
      keys: [
        {
          label: "Hill Country of Canaan",
          detail: "The hill country where Abram settled after the LORD promised the land to his offspring (Genesis 12:5-7)",
        },
      ],
      places: [
        { name: "Ur", note: "Where Terah's family sets out toward Canaan (Genesis 11:31)" },
        { name: "Haran", note: "Where Terah's family settles, and Abram later leaves for Canaan (Genesis 11:31-12:5)" },
      ],
    });
    expect(spoken.startsWith("The Ancient Near East.")).toBe(true);
    expect(spoken).toContain("Later chapters follow Abraham's family across the Fertile Crescent, from Ur to Canaan to Egypt.");
    expect(spoken).toContain("Terah's Journey: Ur to Haran.");
    expect(spoken).toContain("The route goes Ur to Haran.");
    expect(spoken).toContain("Terah takes his family from Ur toward Canaan and settles in Haran.");
    expect(spoken).toContain("Hill Country of Canaan.");
    expect(spoken).toContain("The hill country where Abram settled after the LORD promised the land to his offspring (Genesis 12:5-7)");
    expect(spoken).toContain("Ur. Where Terah's family sets out toward Canaan (Genesis 11:31)");
    expect(spoken.indexOf("Ur. Where Terah")).toBeLessThan(spoken.indexOf("Haran. Where Terah's family settles"));
  });

  it("puts the focused place note first and skips places that have no note", () => {
    const spoken = buildMapLegendSpeech({
      title: "Egypt in the Time of Joseph",
      places: [
        { name: "On (Heliopolis, traditional site)", note: "Pharaoh gave Joseph Asenath as his wife (Genesis 41:45)" },
        { name: "Memphis (traditional site)", note: "Joseph was sold to Potiphar (Genesis 39:1)" },
        { name: "Unknown well" },
      ],
      focusPlace: "Memphis (traditional site)",
    });
    expect(spoken.indexOf("Memphis (traditional site).")).toBeLessThan(spoken.indexOf("On (Heliopolis, traditional site)."));
    expect(spoken).not.toContain("Unknown well");
  });

  it("does not invent teaching text when a map only has a title", () => {
    expect(buildMapLegendSpeech({ title: "A Quiet Map" })).toBe("A Quiet Map.");
    expect(buildMapLegendSpeech({})).toBe("");
  });

  it("builds a full script for every Genesis catalog map from existing notes", () => {
    for (const id of ["ancient-near-east", "canaan", "egypt", "table-of-nations"] as const) {
      const map = maps[id];
      expect(map, id).toBeTruthy();
      const spoken = buildMapLegendSpeech({
        title: map.title,
        context: map.context,
        keys: (map.regions ?? []).filter((region) => region.note).map((region) => ({ label: region.name, detail: region.note })),
        places: map.places,
      });
      expect(spoken, id).toContain(map.title);
      expect(spoken, id).toContain(map.context.split(".")[0]);
      expect(map.places.some((place) => place.note), id).toBe(true);
      const firstNoted = map.places.find((place) => place.note)!;
      expect(spoken, id).toContain(firstNoted.name);
    }
  });

  it("includes journey stop names and context for Abram's route", () => {
    const route = routes["haran-to-shechem"];
    expect(route).toBeTruthy();
    const spoken = buildMapLegendSpeech({
      title: route.title,
      context: route.context,
      journeys: [{ title: route.title, context: route.context, stops: route.stops.map((stop) => stop.name) }],
      places: route.stops,
    });
    expect(spoken).toContain("Haran");
    expect(spoken).toContain("Shechem (Canaan)");
    expect(spoken).toContain(route.context.split(".")[0]);
  });

  it("uses the Table of Nations legend summaries for Japheth, Ham, and Shem", () => {
    const spoken = buildMapLegendSpeech({
      title: "Where Noah's families spread",
      context: "Map of the lands of Japheth to the north, Ham to the south and west, and Shem to the east.",
      keys: GENESIS_10_REGIONS.map((region) => ({
        label: region.son,
        detail: [region.summary, region.peoples.map((p) => p.name).join(", "), region.refs].filter(Boolean).join(" "),
      })),
    });
    expect(spoken).toContain("Japheth");
    expect(spoken).toContain("To the north and west");
    expect(spoken).toContain("Ham");
    expect(spoken).toContain("Shem");
    expect(spoken).toContain("Genesis 10:2-5");
  });
});

describe("pickEnglishVoice", () => {
  it("prefers a local en-US voice", () => {
    const picked = pickEnglishVoice([
      { lang: "fr-FR", name: "French", localService: true },
      { lang: "en-GB", name: "British", localService: true },
      { lang: "en-US", name: "Samantha", localService: true },
    ]);
    expect(picked?.name).toBe("Samantha");
  });
});

describe("map legend Listen button is wired on every Genesis map surface", () => {
  it("keeps the shared button behind the required aria-label and 44px target", () => {
    const button = src("src/components/MapLegendListenButton.tsx");
    const css = src("src/app/globals.css");
    expect(button).toContain('aria-label="Listen to map legend"');
    expect(button).toContain('data-testid="map-legend-listen"');
    expect(button).toContain("speechSynthesis");
    expect(button).not.toContain("/api/speech");
    expect(css).toMatch(/\.map-legend-listen\s*\{[^}]*min-width:\s*44px/);
    expect(css).toMatch(/\.map-legend-listen\s*\{[^}]*min-height:\s*44px/);
  });

  it("pauses other audio and stops when the map unmounts", () => {
    const exclusive = src("src/lib/speech/audioExclusive.ts");
    const button = src("src/components/MapLegendListenButton.tsx");
    expect(exclusive).toContain('"legend"');
    expect(button).toContain('onOtherAudioStart("legend"');
    expect(button).toContain('announceAudioStart("legend")');
    expect(button).toContain("speechSynthesis.cancel");
  });

  it("places the button on the overview, panel, journey, nations, and place-pill maps", () => {
    expect(src("src/components/book/JourneyOverviewMap.tsx")).toContain("<MapLegend");
    expect(src("src/components/MapPanel.tsx")).toContain("<MapLegend");
    expect(src("src/components/RouteMapCard.tsx")).toContain("<MapLegend");
    expect(src("src/components/scene/NationsMap.tsx")).toContain("<MapLegend");
    expect(src("src/components/book/GlanceOverlay.tsx")).toContain("<MapLegend");
  });
});
