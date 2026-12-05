import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { buildMapLegendSpeech } from "@/lib/mapLegendSpeech";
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

describe("map legends have no computer-voice speaker", () => {
  it("MapLegend no longer renders the speaker button", () => {
    const legend = src("src/components/MapLegend.tsx");
    expect(legend).not.toContain("<MapLegendListenButton");
    expect(legend).not.toContain("map-legend-listen");
  });

  it("no map legend code uses the browser speech synthesis voice", () => {
    for (const rel of ["src/components/MapLegend.tsx", "src/components/MapLegendListenButton.tsx", "src/lib/mapLegendSpeech.ts"]) {
      expect(src(rel), rel).not.toMatch(/speechSynthesis|SpeechSynthesisUtterance/);
    }
    // The placeholder renders nothing until a recorded (Roger) legend exists.
    expect(src("src/components/MapLegendListenButton.tsx")).toContain("return null");
    expect(src("src/components/MapLegendListenButton.tsx")).not.toContain('data-testid="map-legend-listen"');
  });

  it("keeps the shared legend on the overview, panel, journey, nations, and place-pill maps", () => {
    expect(src("src/components/book/JourneyOverviewMap.tsx")).toContain("<MapLegend");
    expect(src("src/components/MapPanel.tsx")).toContain("<MapLegend");
    expect(src("src/components/RouteMapCard.tsx")).toContain("<MapLegend");
    expect(src("src/components/scene/NationsMap.tsx")).toContain("<MapLegend");
    expect(src("src/components/book/GlanceOverlay.tsx")).toContain("<MapLegend");
  });

  it("adds the pin-tap note under the heading on every pin map, including the Table of Nations", () => {
    const legend = src("src/components/MapLegend.tsx");
    expect(legend).toContain("showTapNote = true");
    expect(legend).toContain("Tap a pin to learn more about that place.");
    expect(legend).toContain('data-testid="map-legend-note"');
    // The Table of Nations is an interactive pin map now, so it shows the note too.
    expect(src("src/components/scene/NationsMap.tsx")).not.toContain("showTapNote={false}");
    for (const rel of [
      "src/components/scene/NationsMap.tsx",
      "src/components/book/JourneyOverviewMap.tsx",
      "src/components/MapPanel.tsx",
      "src/components/RouteMapCard.tsx",
      "src/components/book/GlanceOverlay.tsx",
    ]) {
      expect(src(rel), rel).not.toContain("showTapNote={false}");
    }
  });
});
