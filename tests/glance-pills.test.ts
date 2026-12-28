import { describe, expect, it, afterEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { getRawBookIndex } from "@/lib/books";
import { FAVORITES_STORAGE_KEY, isFavorite, toggleFavorite } from "@/lib/favorites";
import { whoTarget, whereTarget, mapsForBook } from "@/lib/glanceTargets";
import { cardFrontVisual } from "@/lib/cards";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

const HUBS = ["genesis", "exodus", "leviticus", "ruth"] as const;

function installStorage() {
  const store = new Map<string, string>();
  const localStorage = {
    get length() { return store.size; },
    key(i: number) { return [...store.keys()][i] ?? null; },
    getItem(key: string) { return store.has(key) ? store.get(key)! : null; },
    setItem(key: string, value: string) { store.set(key, String(value)); },
    removeItem(key: string) { store.delete(key); },
    clear() { store.clear(); },
  };
  (globalThis as unknown as { window: unknown }).window = { localStorage, dispatchEvent() { /* no-op */ } };
  (globalThis as unknown as { localStorage: unknown }).localStorage = localStorage;
  return localStorage;
}

afterEach(() => {
  delete (globalThis as { window?: unknown }).window;
  delete (globalThis as { localStorage?: unknown }).localStorage;
});

describe("Book at a Glance pills open an overlay in place", () => {
  it("renders Who and Where names as dialog buttons, not links", () => {
    const glance = src("src/components/book/BookGlance.tsx");
    expect(glance).toContain('"use client"');
    expect(glance).toContain('aria-haspopup="dialog"');
    expect(glance).toContain("<GlanceOverlay");
    expect(glance).toContain("openWho");
    expect(glance).toContain("openWhere");
    expect(glance).not.toMatch(/glance-chip[^>]{0,80}href=/);
    const overlay = src("src/components/book/GlanceOverlay.tsx");
    expect(overlay).toContain('role="dialog"');
    expect(overlay).toContain('aria-modal="true"');
    expect(overlay).toContain("focusableElements");
    expect(overlay).toContain("document.body.style.overflow");
    expect(overlay).toContain('event.key === "Escape"');
    expect(overlay).toContain("previousFocus");
    expect(overlay).toContain('data-testid="glance-overlay-close"');
    expect(overlay).toContain("<TradingCard");
    expect(overlay).toContain("openPlaces={focusNames}");
    expect(overlay).not.toContain("useRouter");
    expect(overlay).not.toContain("router.push");
  });

  it("keeps the page URL unchanged because pills never navigate", () => {
    const glance = src("src/components/book/BookGlance.tsx");
    expect(glance).not.toContain("useRouter");
    expect(glance).not.toContain("router.push");
    expect(glance).not.toContain("router.replace");
    expect(glance).not.toMatch(/<Link[^>]+className="glance-chip"/);
  });

  it("favorite control sits below the key verse and uses the shared cross and storage", () => {
    const glance = src("src/components/book/BookGlance.tsx");
    expect(glance).toContain("glance-verse-head");
    const cite = glance.indexOf("{glance.keyVerse.ref} (BSB)");
    const verse = glance.indexOf("{glance.keyVerse.text}");
    const button = glance.indexOf('data-testid="glance-favorite"');
    expect(cite).toBeGreaterThan(-1);
    expect(verse).toBeGreaterThan(cite);
    expect(button).toBeGreaterThan(verse);
    expect(glance).toContain("favorite-btn-compact");
    expect(glance).toContain("<FavoriteCrossIcon saved={saved}");
    expect(glance).toContain('aria-pressed={saved}');
    expect(glance).toContain('aria-label={saved ? "Saved" : "Save to favorites"}');
    expect(glance).toContain('data-testid="glance-favorite"');
    expect(glance).toContain('toggleFavorite(glance.keyVerse.ref, "bsb")');
    expect(glance).toContain("Saved ${glance.keyVerse.ref} to Favorite verses.");
    expect(glance).toContain("Removed ${glance.keyVerse.ref} from Favorite verses.");
    expect(glance).toContain("Favorite verses");
    expect(glance).not.toMatch(/♥|♡|❤/);
    const css = src("src/app/globals.css");
    expect(css).toContain(".book-glance .glance-chip");
    expect(css).toContain("min-height: 44px");
    expect(css).toContain(".glance-overlay");
    expect(css).toContain("prefers-reduced-motion");
    expect(css).toContain("90dvh");
  });

  it("saves the key verse as a BSB pointer and never stores the wording", () => {
    const store = installStorage();
    const book = getRawBookIndex("genesis");
    const ref = book!.glance!.keyVerse.ref;
    const text = book!.glance!.keyVerse.text;
    expect(ref).toBe("Genesis 1:1");
    expect(text).toBe("In the beginning God created the heavens and the earth.");
    const saved = toggleFavorite(ref, "bsb", 10);
    expect(isFavorite(ref, saved)).toBe(true);
    const raw = store.getItem(FAVORITES_STORAGE_KEY);
    expect(raw).toBeTruthy();
    expect(raw).not.toContain(text);
    expect(JSON.parse(raw!)).toEqual([{ ref, translationId: "bsb", savedAt: 10 }]);
  });

  it("gives the close button its own header slot so it never covers the title", () => {
    const overlay = src("src/components/book/GlanceOverlay.tsx");
    const css = src("src/app/globals.css");
    expect(overlay).toContain('className="glance-overlay-header"');
    expect(overlay).toMatch(/glance-overlay-header[\s\S]*glance-overlay-kicker[\s\S]*glance-overlay-close/);
    expect(css).toMatch(/\.glance-overlay-header\s*\{[^}]*display:\s*flex/);
    expect(css).toMatch(/\.glance-overlay-kicker\s*\{[^}]*min-width:\s*0/);
    const closeRule = css.match(/\.glance-overlay-close\s*\{([^}]*)\}/);
    expect(closeRule).toBeTruthy();
    expect(closeRule![1]).toMatch(/position:\s*static/);
    expect(closeRule![1]).toMatch(/flex:\s*0 0 auto/);
    expect(closeRule![1]).not.toMatch(/position:\s*absolute/);
  });
});

describe("Who and Where targets", () => {
  it("opens character cards for named people, and a scene overlay when no card exists", () => {
    const noah = whoTarget("genesis", "Noah");
    expect(noah.kind).toBe("card");
    if (noah.kind === "card") expect(noah.card.id).toBe("char-noah");
    const adamEve = whoTarget("genesis", "Adam and Eve");
    expect(adamEve.kind).toBe("card");
    if (adamEve.kind === "card") expect(adamEve.cards.map((card) => card.id)).toEqual(["char-adam", "char-eve"]);

    const abraham = whoTarget("genesis", "Abraham and Sarah");
    expect(abraham.kind).toBe("card");
    if (abraham.kind === "card") expect(abraham.cards.map((card) => card.id)).toEqual(["char-abram", "char-sarai"]);

    const isaac = whoTarget("genesis", "Isaac and Rebekah");
    expect(isaac.kind).toBe("card");
    if (isaac.kind === "card") expect(isaac.cards.map((card) => card.id)).toEqual(["char-isaac", "char-rebekah"]);

    const peter = whoTarget("john", "Peter");
    expect(peter.kind).toBe("card");
    if (peter.kind === "card") expect(peter.card.id).toBe("char-peter");

    const nathanael = whoTarget("john", "Nathanael");
    expect(nathanael.kind).toBe("card");
    if (nathanael.kind === "card") expect(nathanael.card.id).toBe("char-nathanael");

    const samaritan = whoTarget("john", "The Samaritan woman");
    expect(samaritan.kind).toBe("card");
    if (samaritan.kind === "card") expect(samaritan.card.id).toBe("char-samaritan-woman");

    const martha = whoTarget("john", "Martha, Mary, and Lazarus");
    expect(martha.kind).toBe("card");
    if (martha.kind === "card") {
      expect(martha.cards.map((card) => card.id)).toEqual(["char-martha", "char-mary-of-bethany", "char-lazarus"]);
    }

    const jethro = whoTarget("exodus", "Jethro and Zipporah");
    expect(jethro.kind).toBe("card");
    if (jethro.kind === "card") expect(jethro.cards.map((card) => card.id)).toEqual(["char-jethro", "char-zipporah"]);

    const elimelech = whoTarget("ruth", "Elimelech");
    expect(elimelech.kind).toBe("card");
    if (elimelech.kind === "card") expect(elimelech.card.id).toBe("char-elimelech");
    const orpah = whoTarget("ruth", "Orpah");
    expect(orpah.kind).toBe("card");
    if (orpah.kind === "card") expect(orpah.card.id).toBe("char-orpah");
    const obed = whoTarget("ruth", "Obed");
    expect(obed.kind).toBe("card");
    if (obed.kind === "card") expect(obed.card.id).toBe("char-obed");
    expect(whoTarget("ruth", "Ruth").kind).toBe("card");

    const zechariah = whoTarget("luke", "Zechariah and Elizabeth");
    expect(zechariah.kind).toBe("card");
    if (zechariah.kind === "card") {
      expect(zechariah.cards.map((card) => card.id)).toEqual(["char-zechariah-father-of-john", "char-elizabeth"]);
    }
    expect(whoTarget("luke", "Jesus").kind).toBe("card");
    expect(whoTarget("luke", "Mary").kind).toBe("card");
    const mary = whoTarget("luke", "Mary");
    if (mary.kind === "card") {
      expect(mary.card.id).toBe("char-mary-luke");
    }
  });

  it("opens the matching map pin at the closest depth, or a scene list when the place is not on the map", () => {
    const ur = whereTarget("genesis", "Ur and Haran");
    expect(ur.kind).toBe("map");
    if (ur.kind === "map") {
      expect(ur.mapId).toBe("ancient-near-east");
      expect(ur.placeNames).toEqual(expect.arrayContaining(["Ur", "Haran"]));
      expect(ur.placeNames).toHaveLength(2);
    }

    const canaan = whereTarget("genesis", "Canaan (Bethel, Hebron, Beersheba)");
    expect(canaan.kind).toBe("map");
    if (canaan.kind === "map") {
      expect(["canaan", "ancient-near-east"]).toContain(canaan.mapId);
      // Close-up wins when the cities live on the higher-zoom Canaan map.
      expect(canaan.mapId).toBe("canaan");
      expect(canaan.placeNames).toEqual(expect.arrayContaining(["Bethel", "Hebron / Mamre", "Beersheba"]));
    }

    const egypt = whereTarget("genesis", "Egypt");
    expect(egypt.kind).toBe("map");
    if (egypt.kind === "map") {
      expect(egypt.mapId).toBe("egypt");
      expect(egypt.mapTitle).toMatch(/Egypt in the Time of Joseph/i);
      expect((egypt.placeNames ?? []).length).toBeGreaterThanOrEqual(3);
    }

    const eden = whereTarget("genesis", "Eden");
    expect(eden.kind).toBe("map");
    if (eden.kind === "map") {
      expect(eden.mapId).toBe("primeval-near-east");
      expect(eden.placeName).toMatch(/Eden/i);
      expect(eden.scenes.map((s) => s.id)).toEqual(expect.arrayContaining(["garden-of-eden", "east-of-eden"]));
    }
    const ararat = whereTarget("genesis", "Ararat");
    expect(ararat.kind).toBe("map");
    if (ararat.kind === "map") {
      expect(ararat.mapId).toBe("primeval-near-east");
      expect(ararat.placeName).toMatch(/Ararat/i);
      expect(ararat.scenes.some((s) => s.id === "the-flood")).toBe(true);
    }

    const goshen = whereTarget("exodus", "Goshen (eastern Delta)");
    expect(goshen.kind).toBe("map");
    if (goshen.kind === "map") {
      expect(goshen.mapId).toBe("exodus-egypt");
      expect(goshen.placeName).toBe("Goshen (eastern Delta)");
    }
    const sinai = whereTarget("exodus", "Mount Sinai");
    expect(sinai.kind).toBe("map");
    if (sinai.kind === "map") expect(sinai.mapId).toBe("exodus-sinai");

    const camp = whereTarget("leviticus", "The camp of Israel");
    expect(camp.kind).toBe("map");
    if (camp.kind === "map") {
      expect(camp.mapId).toBe("leviticus-sinai-camp");
      expect(camp.placeName).toBe("The camp of Israel");
    }

    const moab = whereTarget("ruth", "The fields of Moab");
    expect(moab.kind).toBe("map");
    if (moab.kind === "map") {
      expect(moab.mapId).toBe("ruth-moab-bethlehem");
      expect(moab.placeName).toBe("Fields of Moab");
    }
    const gate = whereTarget("ruth", "The town gate");
    expect(gate.kind).toBe("map");
    if (gate.kind === "map") {
      expect(gate.mapId).toBe("ruth-bethlehem");
      expect(gate.placeName).toBe("Town gate");
    }
  });

  it("covers every glance pill on the live hubs and keeps MapCanvas able to open a pin", () => {
    const fallbackWho: string[] = [];
    const fallbackWhere: string[] = [];
    for (const slug of HUBS) {
      const glance = getRawBookIndex(slug)?.glance;
      expect(glance, slug).toBeTruthy();
      expect(mapsForBook(slug).length, slug).toBeGreaterThan(0);
      for (const name of glance!.who) {
        const target = whoTarget(slug, name);
        if (target.kind !== "card") fallbackWho.push(`${slug}:${name}:${target.kind}`);
      }
      for (const place of glance!.where) {
        const target = whereTarget(slug, place);
        if (target.kind !== "map") fallbackWhere.push(`${slug}:${place}`);
      }
    }
    expect(fallbackWho).toEqual([]);
    expect(fallbackWhere).toEqual([]);
    const canvas = src("src/components/MapCanvas.tsx");
    expect(canvas).toContain("openPlace?: string");
    expect(canvas).toContain("openPlaces?: string[]");
    expect(canvas).toContain("togglePopup");
  });
});

describe("Glance intro portraits", () => {
  const books = ["genesis", "exodus", "leviticus", "ruth", "john", "luke"] as const;

  it("gives every person in a combined Who label their own card, shown side by side in the overlay", () => {
    const cases: [string, string, string[]][] = [
      ["genesis", "Adam and Eve", ["char-adam", "char-eve"]],
      ["genesis", "Abraham and Sarah", ["char-abram", "char-sarai"]],
      ["genesis", "Isaac and Rebekah", ["char-isaac", "char-rebekah"]],
      ["exodus", "Jethro and Zipporah", ["char-jethro", "char-zipporah"]],
      ["john", "Martha, Mary, and Lazarus", ["char-martha", "char-mary-of-bethany", "char-lazarus"]],
      ["luke", "Zechariah and Elizabeth", ["char-zechariah-father-of-john", "char-elizabeth"]],
    ];
    for (const [slug, name, ids] of cases) {
      const target = whoTarget(slug, name);
      expect(target.kind, `${slug}:${name}`).toBe("card");
      if (target.kind === "card") expect(target.cards.map((card) => card.id), `${slug}:${name}`).toEqual(ids);
    }
    const overlay = src("src/components/book/GlanceOverlay.tsx");
    expect(overlay).toContain("target.cards");
    expect(overlay).toContain('data-count={cards.length}');
    expect(overlay).toContain('state="unlocked"');
  });

  it("gives every live glance Who person a real portrait file, with no initials fallback", () => {
    for (const slug of books) {
      const glance = getRawBookIndex(slug)?.glance;
      expect(glance, slug).toBeTruthy();
      for (const name of glance!.who) {
        const target = whoTarget(slug, name);
        expect(target.kind, `${slug}:${name}`).toBe("card");
        if (target.kind !== "card") continue;
        expect(target.cards.length, `${slug}:${name}`).toBeGreaterThan(0);
        for (const card of target.cards) {
          const visual = cardFrontVisual(card);
          expect(visual.kind, `${slug}:${name}:${card.id}`).toBe("photo");
          if (visual.kind === "photo") {
            const rel = path.join(root, "public", visual.src.replace(/^\//, ""));
            expect(fs.existsSync(rel), visual.src).toBe(true);
          }
        }
      }
    }
    const tree = src("src/components/book/GlanceOverlay.tsx");
    expect(tree).not.toMatch(/familyInitials|lineage-initial/);
  });

  it("resolves Jesus and John the Baptist to their own cards, not the empty overlay case", () => {
    const jesus = whoTarget("john", "Jesus");
    expect(jesus.kind).toBe("card");
    if (jesus.kind === "card") {
      expect(jesus.card.id).toBe("char-jesus");
      expect(jesus.cards.some((c) => c.id === "char-jesus")).toBe(true);
    }
    const baptist = whoTarget("john", "John the Baptist");
    expect(baptist.kind).toBe("card");
    if (baptist.kind === "card") {
      expect(baptist.card.id).toMatch(/baptist|john/i);
    }
    const beloved = whoTarget("john", "The disciple whom Jesus loved");
    expect(beloved.kind).toBe("card");
    if (beloved.kind === "card") {
      expect(beloved.card.id).not.toBe("char-jesus");
    }
  });

  it("links the Sychar pin to The Woman at the Well", () => {
    const well = whereTarget("john", "Sychar and Jacob's well");
    expect(well.scenes.map((s) => s.id)).toContain("the-woman-at-the-well");
    const curly = whereTarget("john", "Sychar and Jacob’s well");
    expect(curly.scenes.map((s) => s.id)).toContain("the-woman-at-the-well");
  });
});
