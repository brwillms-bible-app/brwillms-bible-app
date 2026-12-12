#!/usr/bin/env python3
"""Builds speaker-segmented BSB narration scripts for Leviticus and Deuteronomy.

Output: src/data/narration-scripts/leviticus.json and deuteronomy.json (same shape as exodus.json).
Reads only src/data/bsb-<book>.json and src/data/ot-scenes/<book>.json. Never calls an API.

HARD RULE: wording is never changed. The only differences from the BSB are that the outer
curly quotes of a spoken line are removed (and re-added by readers via quoted/unclosed/continued)
and each line is tagged with a speaker. Nested quotations stay inside the segment of the speaker
who quotes them.

How the two books differ:
  * Leviticus: every speech is wrapped in outer quotes. A new paragraph of an unfinished speech
    opens with a fresh quote mark, so each paragraph becomes its own segment and the paragraph
    before it is marked unclosed: true, exactly like the BSB.
  * Deuteronomy: Moses's discourse (1:6-4:40, 5:1b-26:19 and the Song 32:1-43) has no outer quote
    marks in the BSB. It is tagged speaker "moses" with quoted: false (text is the BSB verbatim,
    nested quotes included). The narrator frames it, and any quote that Moses, the LORD or the
    Levites speak inside the narration (27-34) is extracted as a quoted segment.
"""
from __future__ import annotations

import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "src" / "data"
OPEN, CLOSE = "\u201c", "\u201d"

L, M, A = "the_lord", "moses", "aaron"

# Per scene, in ot-scenes order: outer quotes of the narration in order (one speaker each),
# how the scene starts, and where Deuteronomy's unquoted Moses zone starts or stops.
#   start: "narrator" (default) | "moses" | ("continued", speaker)
#   switches: (chapter, verse, phrase or None, mode); the mode applies right after phrase.
LEVITICUS = [
    dict(speakers=[L]),                                  # 1:1-17
    dict(speakers=[L]),                                  # 2:1-3:17
    dict(speakers=[L] * 8),                              # 4:1-7:38
    dict(speakers=[L, M, M]),                            # 8:1-36
    dict(speakers=[M, M, M]),                            # 9:1-24
    dict(speakers=[M, M, M, L, M, M, A]),                # 10:1-20
    dict(speakers=[L, L]),                               # 11:1-12:8
    dict(speakers=[L, L, L, L]),                         # 13:1-15:33
    dict(speakers=[L]),                                  # 16:1-34
    dict(speakers=[L]),                                  # 17:1-16
    dict(speakers=[L, L, L]),                            # 18:1-20:27
    dict(speakers=[L] * 5),                              # 21:1-22:33
    dict(speakers=[L] * 5),                              # 23:1-44
    dict(speakers=[L, L]),                               # 24:1-23
    dict(speakers=[L]),                                  # 25:1-55
    dict(speakers=[L, L]),                               # 26:1-27:34
]

MOSES_ZONE = dict(start="moses", speakers=[])
DEUTERONOMY = [
    dict(speakers=[], switches=[(1, 6, None, "moses")]),                       # 1:1-8
    MOSES_ZONE, MOSES_ZONE, MOSES_ZONE, MOSES_ZONE, MOSES_ZONE,                # 1:9-46 .. 4:25-40
    dict(speakers=[]),                                                         # 4:41-49 narration
    dict(speakers=[], switches=[(5, 1, "said to them: ", "moses")]),           # 5:1-33
    MOSES_ZONE, MOSES_ZONE, MOSES_ZONE, MOSES_ZONE, MOSES_ZONE, MOSES_ZONE,    # 6 .. 11
    MOSES_ZONE, MOSES_ZONE, MOSES_ZONE,                                        # 12, 13, 14:1-21
    MOSES_ZONE, MOSES_ZONE, MOSES_ZONE, MOSES_ZONE, MOSES_ZONE,                # 14:22-15:23 .. 19
    MOSES_ZONE, MOSES_ZONE, MOSES_ZONE, MOSES_ZONE, MOSES_ZONE,                # 20 .. 26
    dict(speakers=["moses_and_the_elders", "moses_and_the_levitical_priests", M]),   # 27:1-28:14
    dict(start=("continued", M), speakers=[]),                                 # 28:15-68
    dict(speakers=[M]),                                                        # 29:1-29
    dict(speakers=[M]),                                                        # 30:1-20
    dict(speakers=[M, M, M, L, L, L, M]),                                      # 31:1-29
    dict(speakers=[], switches=[(32, 1, None, "moses")]),                      # 31:30-32:25
    dict(start="moses", speakers=[M, L], switches=[(32, 44, None, "narrator")]),  # 32:26-52
    dict(speakers=[M] * 11),                                                   # 33:1-29
    dict(speakers=[L]),                                                        # 34:1-12
]
SPECS = {"leviticus": LEVITICUS, "deuteronomy": DEUTERONOMY}
BOOK_NAMES = {"leviticus": "Leviticus", "deuteronomy": "Deuteronomy"}


def passage_range(passage, book):
    rest = passage[len(book) + 1:]
    head, _, tail = rest.partition("-")
    c1, v1 = (int(x) for x in head.split(":"))
    if not tail:
        return c1, v1, c1, v1
    if ":" in tail:
        c2, v2 = (int(x) for x in tail.split(":"))
    else:
        c2, v2 = c1, int(tail)
    return c1, v1, c2, v2


class Builder:
    def __init__(self, spec):
        self.spec = spec
        start = spec.get("start", "narrator")
        self.speakers = list(spec["speakers"])
        self.qi = 0
        self.pieces = []
        self.cur = None
        self.restarts = 0
        if isinstance(start, tuple):
            self.mode, self.state, self.qspk = "narrator", "quote", start[1]
            self.pending_continued = True
        else:
            self.mode, self.state, self.qspk = start, "text", None
            self.pending_continued = False

    def _new(self, ch, continued=False):
        if self.state == "quote":
            piece = dict(speaker=self.qspk, quoted=True, ch=ch, parts=[], unclosed=False, continued=continued)
        elif self.mode == "moses":
            piece = dict(speaker=M, quoted=False, ch=ch, parts=[], unclosed=False, continued=False)
        else:
            piece = dict(speaker="narrator", quoted=False, ch=ch, parts=[], unclosed=False, continued=False)
        self.pieces.append(piece)
        self.cur = piece

    def _finish(self, unclosed=False):
        if self.cur is not None:
            self.cur["unclosed"] = unclosed
        self.cur = None

    def add(self, ch, verse, c):
        if self.cur is not None and self.cur["ch"] != ch:
            was_quote = self.cur["quoted"]
            self._finish(unclosed=was_quote)
            self._new(ch, continued=was_quote)
            if was_quote:
                raise SystemExit(f"speech crosses a chapter boundary at {ch}:{verse} without a new quote mark")
        if self.cur is None:
            self._new(ch, continued=self.pending_continued)
            self.pending_continued = False
        parts = self.cur["parts"]
        if not parts or parts[-1][0] != verse:
            parts.append([verse, ""])
        parts[-1][1] += c

    def run_verse(self, ch, verse, text, switches):
        by_pos = {}
        for phrase, mode in switches:
            pos = 0 if phrase is None else text.index(phrase) + len(phrase)
            by_pos.setdefault(pos, []).append(mode)
        for i in range(len(text) + 1):
            for mode in by_pos.get(i, []):
                if self.state == "text":
                    self._finish()
                self.mode = mode
            if i == len(text):
                break
            c = text[i]
            if self.mode == "narrator" and c == OPEN:
                if self.state == "quote":
                    self.restarts += 1
                    self._finish(unclosed=True)
                    self._new(ch)
                else:
                    self._finish()
                    if self.qi >= len(self.speakers):
                        raise SystemExit(f"more outer quotes than speakers at {ch}:{verse}")
                    self.state, self.qspk = "quote", self.speakers[self.qi]
                    self.qi += 1
                    self._new(ch)
                continue
            if self.mode == "narrator" and c == CLOSE:
                if self.state != "quote":
                    raise SystemExit(f"unmatched close quote at {ch}:{verse}")
                self._finish(unclosed=False)
                self.state, self.qspk = "text", None
                continue
            self.add(ch, verse, c)

    def finish(self):
        if self.state == "quote" and self.cur is not None:
            self.cur["unclosed"] = True
        if self.qi != len(self.speakers):
            raise SystemExit(f"speakers listed {len(self.speakers)} but quotes found {self.qi}")
        out = []
        for p in self.pieces:
            texts = [(v, " ".join(t.split())) for v, t in p["parts"]]
            texts = [(v, t) for v, t in texts if t]
            if not texts:
                continue
            label = str(texts[0][0]) if texts[0][0] == texts[-1][0] else f"{texts[0][0]}-{texts[-1][0]}"
            seg = {
                "speaker": p["speaker"],
                "chapter": p["ch"],
                "verses": label,
                "quoted": p["quoted"],
                "text": " ".join(t for _, t in texts),
            }
            if p["quoted"] and p["unclosed"]:
                seg["unclosed"] = True
            if p["quoted"] and p["continued"]:
                seg["continued"] = True
            out.append(seg)
        return out


def build_book(slug):
    book = BOOK_NAMES[slug]
    bsb = json.loads((DATA / f"bsb-{slug}.json").read_text())
    by = {c["chapter"]: {v["verse"]: v["text"] for v in c["verses"]} for c in bsb["chapters"]}
    scenes = json.loads((DATA / "ot-scenes" / f"{slug}.json").read_text())["scenes"]
    specs = SPECS[slug]
    if len(specs) != len(scenes):
        raise SystemExit(f"{slug}: {len(specs)} specs for {len(scenes)} scenes")
    out_scenes = []
    stats = []
    for row, spec in zip(scenes, specs):
        c1, v1, c2, v2 = passage_range(row["passage"], book)
        b = Builder(spec)
        switches = {}
        for ch, v, phrase, mode in spec.get("switches", []):
            switches.setdefault((ch, v), []).append((phrase, mode))
        for c in range(c1, c2 + 1):
            lo = v1 if c == c1 else 1
            hi = v2 if c == c2 else max(by[c])
            for v in range(lo, hi + 1):
                b.run_verse(c, v, by[c][v], switches.get((c, v), []))
        segs = b.finish()
        out_scenes.append({"sceneId": row["id"], "passage": row["passage"], "segments": segs})
        stats.append((row["id"], row["passage"], len(segs), sum(len(s["text"]) for s in segs), b.restarts))
    return out_scenes, stats


NOTES = {
    "leviticus": (
        "Speaker-marked BSB narration scripts for Leviticus (1–27), built by "
        "scripts/build-narration-scripts-lev-deut.py from the official BSB text (public domain, "
        "BereanBible.com). Wording is word-for-word BSB: only outer quotation marks are removed and "
        "speakers tagged. Each paragraph of the LORD's long speeches is its own segment; unclosed: true "
        "marks a BSB paragraph that ends mid-speech without a closing mark (the speech goes on in the "
        "next paragraph or scene). The LORD appears only as a voice (the_lord). Draft for Barry's "
        "review: not wired to audio.json and never sent to ElevenLabs until Barry approves the cast "
        "and the character counts."
    ),
    "deuteronomy": (
        "Speaker-marked BSB narration scripts for Deuteronomy (1–34), built by "
        "scripts/build-narration-scripts-lev-deut.py from the official BSB text (public domain, "
        "BereanBible.com). Wording is word-for-word BSB. Moses's discourse is unquoted in the BSB, so "
        "it is tagged speaker moses with quoted: false and the text unchanged, nested quotations "
        "included (they stay with Moses, who quotes them). Outer quotes inside the narration "
        "(chapters 27–34) are extracted as quoted segments: unclosed: true marks a paragraph that "
        "ends mid-speech, continued: true marks a scene that begins mid-speech (Deuteronomy 28:15-68). "
        "The LORD appears only as a voice (the_lord). Draft for Barry's review: not wired to "
        "audio.json and never sent to ElevenLabs until Barry approves the cast and the character counts."
    ),
}


def main():
    for slug in ("leviticus", "deuteronomy"):
        scenes, stats = build_book(slug)
        data = {"_note": NOTES[slug], "translation": "bsb", "scenes": scenes}
        path = DATA / "narration-scripts" / f"{slug}.json"
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
        print(f"{slug}: {len(scenes)} scenes, {sum(s[2] for s in stats)} segments, {sum(s[3] for s in stats):,} chars")
        for sid, passage, n, chars, restarts in stats:
            print(f"  {passage:28} {n:3} segs {chars:6} chars paragraph-restarts={restarts}")


if __name__ == "__main__":
    main()
