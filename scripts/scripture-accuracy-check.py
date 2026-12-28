#!/usr/bin/env python3
"""Compare Emmaus Bible-app scripture data against the official Berean Standard Bible.

Usage:
  python3 check.py --repo /path/to/checkout --bsb /workspace/bsb-source/bsb.txt
  python3 check.py --repo PATH [--repo PATH ...] [--json out.json] [--md out.md]

The official BSB text is the source of truth. The app's own bsb-*.json files are
checked against it and must not be used as the reference.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import unicodedata
from collections import Counter, defaultdict
from dataclasses import dataclass, field, asdict
from pathlib import Path
from typing import Any, Iterable, Iterator

OFFICIAL_BSB_URL = "https://bereanbible.com/bsb.txt"
DEFAULT_BSB = Path("/workspace/bsb-source/bsb.txt")

CANONICAL_BOOKS = [
    "Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy", "Joshua", "Judges", "Ruth",
    "1 Samuel", "2 Samuel", "1 Kings", "2 Kings", "1 Chronicles", "2 Chronicles", "Ezra",
    "Nehemiah", "Esther", "Job", "Psalm", "Proverbs", "Ecclesiastes", "Song of Solomon",
    "Isaiah", "Jeremiah", "Lamentations", "Ezekiel", "Daniel", "Hosea", "Joel", "Amos",
    "Obadiah", "Jonah", "Micah", "Nahum", "Habakkuk", "Zephaniah", "Haggai", "Zechariah",
    "Malachi", "Matthew", "Mark", "Luke", "John", "Acts", "Romans", "1 Corinthians",
    "2 Corinthians", "Galatians", "Ephesians", "Philippians", "Colossians",
    "1 Thessalonians", "2 Thessalonians", "1 Timothy", "2 Timothy", "Titus", "Philemon",
    "Hebrews", "James", "1 Peter", "2 Peter", "1 John", "2 John", "3 John", "Jude",
    "Revelation",
]

_ALIAS_PAIRS = {
    "psalms": "Psalm", "psalm": "Psalm", "ps": "Psalm", "pss": "Psalm",
    "song of songs": "Song of Solomon", "song of solomon": "Song of Solomon",
    "songs": "Song of Solomon", "canticles": "Song of Solomon",
    "song of sol": "Song of Solomon", "sos": "Song of Solomon",
    "canticle of canticles": "Song of Solomon",
    "genesis": "Genesis", "gen": "Genesis", "ge": "Genesis", "gn": "Genesis",
    "exodus": "Exodus", "exod": "Exodus", "exo": "Exodus", "ex": "Exodus",
    "leviticus": "Leviticus", "lev": "Leviticus", "le": "Leviticus", "lv": "Leviticus",
    "numbers": "Numbers", "num": "Numbers", "nu": "Numbers", "nm": "Numbers",
    "deuteronomy": "Deuteronomy", "deut": "Deuteronomy", "deu": "Deuteronomy", "dt": "Deuteronomy",
    "joshua": "Joshua", "josh": "Joshua", "jos": "Joshua",
    "judges": "Judges", "judg": "Judges", "jdg": "Judges",
    "ruth": "Ruth", "ru": "Ruth",
    "1 samuel": "1 Samuel", "2 samuel": "2 Samuel", "1 sam": "1 Samuel", "2 sam": "2 Samuel",
    "1 sa": "1 Samuel", "2 sa": "2 Samuel", "i samuel": "1 Samuel", "ii samuel": "2 Samuel",
    "1 kings": "1 Kings", "2 kings": "2 Kings", "1 kgs": "1 Kings", "2 kgs": "2 Kings",
    "1 ki": "1 Kings", "2 ki": "2 Kings", "i kings": "1 Kings", "ii kings": "2 Kings",
    "1 chronicles": "1 Chronicles", "2 chronicles": "2 Chronicles",
    "1 chron": "1 Chronicles", "2 chron": "2 Chronicles",
    "1 chr": "1 Chronicles", "2 chr": "2 Chronicles",
    "i chronicles": "1 Chronicles", "ii chronicles": "2 Chronicles",
    "ezra": "Ezra", "ezr": "Ezra", "nehemiah": "Nehemiah", "neh": "Nehemiah",
    "esther": "Esther", "est": "Esther", "esth": "Esther",
    "job": "Job", "jb": "Job",
    "proverbs": "Proverbs", "prov": "Proverbs", "pr": "Proverbs", "prv": "Proverbs",
    "ecclesiastes": "Ecclesiastes", "eccl": "Ecclesiastes", "ecc": "Ecclesiastes", "qoh": "Ecclesiastes",
    "isaiah": "Isaiah", "isa": "Isaiah", "is": "Isaiah",
    "jeremiah": "Jeremiah", "jer": "Jeremiah",
    "lamentations": "Lamentations", "lam": "Lamentations",
    "ezekiel": "Ezekiel", "ezek": "Ezekiel", "eze": "Ezekiel",
    "daniel": "Daniel", "dan": "Daniel", "da": "Daniel",
    "hosea": "Hosea", "hos": "Hosea", "joel": "Joel", "jl": "Joel",
    "amos": "Amos", "am": "Amos", "obadiah": "Obadiah", "obad": "Obadiah", "ob": "Obadiah",
    "jonah": "Jonah", "jon": "Jonah", "micah": "Micah", "mic": "Micah",
    "nahum": "Nahum", "nah": "Nahum", "habakkuk": "Habakkuk", "hab": "Habakkuk",
    "zephaniah": "Zephaniah", "zeph": "Zephaniah", "zep": "Zephaniah",
    "haggai": "Haggai", "hag": "Haggai",
    "zechariah": "Zechariah", "zech": "Zechariah", "zec": "Zechariah",
    "malachi": "Malachi", "mal": "Malachi",
    "matthew": "Matthew", "matt": "Matthew", "mt": "Matthew",
    "mark": "Mark", "mk": "Mark", "mr": "Mark",
    "luke": "Luke", "lk": "Luke", "lu": "Luke",
    "john": "John", "jn": "John", "joh": "John",
    "acts": "Acts", "ac": "Acts",
    "romans": "Romans", "rom": "Romans", "ro": "Romans",
    "1 corinthians": "1 Corinthians", "2 corinthians": "2 Corinthians",
    "1 cor": "1 Corinthians", "2 cor": "2 Corinthians",
    "1 co": "1 Corinthians", "2 co": "2 Corinthians",
    "i corinthians": "1 Corinthians", "ii corinthians": "2 Corinthians",
    "galatians": "Galatians", "gal": "Galatians",
    "ephesians": "Ephesians", "eph": "Ephesians",
    "philippians": "Philippians", "phil": "Philippians", "php": "Philippians",
    "colossians": "Colossians", "col": "Colossians",
    "1 thessalonians": "1 Thessalonians", "2 thessalonians": "2 Thessalonians",
    "1 thess": "1 Thessalonians", "2 thess": "2 Thessalonians",
    "1 th": "1 Thessalonians", "2 th": "2 Thessalonians",
    "i thessalonians": "1 Thessalonians", "ii thessalonians": "2 Thessalonians",
    "1 timothy": "1 Timothy", "2 timothy": "2 Timothy",
    "1 tim": "1 Timothy", "2 tim": "2 Timothy",
    "1 ti": "1 Timothy", "2 ti": "2 Timothy",
    "i timothy": "1 Timothy", "ii timothy": "2 Timothy",
    "titus": "Titus", "tit": "Titus",
    "philemon": "Philemon", "phlm": "Philemon", "phm": "Philemon",
    "hebrews": "Hebrews", "heb": "Hebrews",
    "james": "James", "jas": "James", "jm": "James",
    "1 peter": "1 Peter", "2 peter": "2 Peter",
    "1 pet": "1 Peter", "2 pet": "2 Peter",
    "1 pe": "1 Peter", "2 pe": "2 Peter",
    "i peter": "1 Peter", "ii peter": "2 Peter",
    "1 john": "1 John", "2 john": "2 John", "3 john": "3 John",
    "1 jn": "1 John", "2 jn": "2 John", "3 jn": "3 John",
    "i john": "1 John", "ii john": "2 John", "iii john": "3 John",
    "1 joh": "1 John", "2 joh": "2 John", "3 joh": "3 John",
    "jude": "Jude", "jd": "Jude",
    "revelation": "Revelation", "rev": "Revelation", "re": "Revelation",
    "apocalypse": "Revelation",
}
for _b in CANONICAL_BOOKS:
    _ALIAS_PAIRS[_b.lower()] = _b

_ALIAS_NAMES = sorted(_ALIAS_PAIRS.keys(), key=len, reverse=True)
_BOOK_ALT = "|".join(re.escape(n) for n in _ALIAS_NAMES)
BOOK_RE = re.compile(rf"(?<![\w.])({_BOOK_ALT})(?![\w])", re.IGNORECASE)

REF_CORE = re.compile(
    rf"(?<![\w.])({_BOOK_ALT})"
    r"(?:\s+(\d+)"
    r"(?:\s*:\s*(\d+)"
    r"(?:\s*[-–—]\s*(?:(\d+)\s*:\s*)?(\d+))?"
    r")?"
    r"(?:\s*[-–—]\s*(\d+))?"
    r")?"
    r"(?!\w)",
    re.IGNORECASE,
)
COMMA_REF = re.compile(
    r"^\s*,\s*(?:(\d+)\s*:\s*)?(\d+)(?:\s*[-–—]\s*(?:(\d+)\s*:\s*)?(\d+))?"
)

OPEN_Q = "\u201c"
CLOSE_Q = "\u201d"
CURLY_SPAN = re.compile(r"\u201c(.*?)\u201d", re.DOTALL)

SAY_VERBS = (
    r"(?:said|answered|replied|asked|told|cried(?:\s+out)?|declared|commanded|"
    r"called(?:\s+out)?|shouted|spoke|continued|added|answered(?:\s+and\s+said)?|"
    r"said(?:\s+to\s+\w+(?:\s+\w+){0,4})?)"
)
ATTRIB_BEFORE = re.compile(
    rf"(?:^|[\s,;])(?:And |Then |But |So |Yet |Now |Again )?"
    rf"(?P<name>the LORD God|the Lord GOD|the LORD|the Lord|the Lord Jesus|"
    rf"Jesus|God|Yahweh|"
    rf"[A-Z][\w’'-]+(?:\s+[A-Z][\w’'-]+){{0,3}})"
    rf"\s+(?:also\s+)?{SAY_VERBS}\b",
)

PUNCT_TABLE = dict.fromkeys(
    map(ord, ".,;:!?…·•*()[]{}<>/\\|#~^@&+_=`\"'“”‘’«»‹›—–‐-−"),
    None,
)
HARD_SEVERITIES = ("wording", "reference", "attribution")

@dataclass
class VerseRange:
    book: str
    start_chapter: int
    start_verse: int
    end_chapter: int
    end_verse: int

    def display(self) -> str:
        if self.start_chapter == self.end_chapter:
            if self.start_verse == self.end_verse:
                return f"{self.book} {self.start_chapter}:{self.start_verse}"
            return f"{self.book} {self.start_chapter}:{self.start_verse}-{self.end_verse}"
        return (
            f"{self.book} {self.start_chapter}:{self.start_verse}"
            f"-{self.end_chapter}:{self.end_verse}"
        )

    def verses(self, bible: "Bible") -> list[tuple[int, int]]:
        out: list[tuple[int, int]] = []
        ch = self.start_chapter
        while ch <= self.end_chapter:
            chapter = bible.chapters(self.book).get(ch) or {}
            if not chapter:
                ch += 1
                continue
            first = self.start_verse if ch == self.start_chapter else 1
            last = self.end_verse if ch == self.end_chapter else max(chapter)
            for v in range(first, last + 1):
                out.append((ch, v))
            ch += 1
        return out


@dataclass
class Finding:
    severity: str
    book: str
    ref: str
    file: str
    field: str
    app: str
    bsb: str
    message: str
    repo: str = ""
    branch: str = ""
    commit: str = ""

    def as_dict(self) -> dict[str, str]:
        return asdict(self)


@dataclass
class BookStats:
    book: str
    references: int = 0
    quoted_verses: int = 0
    quoted_fragments: int = 0
    attributions: int = 0
    bundled_verses: int = 0
    stub: bool = False


@dataclass
class RepoMeta:
    path: Path
    branch: str
    commit: str
    subject: str


class Bible:
    """Official BSB, keyed by official book name -> chapter -> verse -> text."""

    def __init__(self, verses: dict[str, dict[int, dict[int, str]]], source: Path, sha256: str):
        self._verses = verses
        self.source = source
        self.sha256 = sha256
        self.url = OFFICIAL_BSB_URL

    def has_book(self, book: str) -> bool:
        return book in self._verses

    def chapters(self, book: str) -> dict[int, dict[int, str]]:
        return self._verses.get(book, {})

    def verse(self, book: str, chapter: int, verse: int) -> str | None:
        return self._verses.get(book, {}).get(chapter, {}).get(verse)

    def verse_count(self, book: str, chapter: int) -> int:
        ch = self._verses.get(book, {}).get(chapter, {})
        return max(ch) if ch else 0

    def total_verses(self, book: str | None = None) -> int:
        if book:
            return sum(len(ch) for ch in self._verses.get(book, {}).values())
        return sum(self.total_verses(b) for b in self._verses)

    def official_text(self, rng: VerseRange) -> str | None:
        parts: list[str] = []
        for ch, vs in rng.verses(self):
            t = self.verse(rng.book, ch, vs)
            if t is None:
                return None
            parts.append(t)
        return " ".join(parts)

    def counts_for(self, book: str) -> list[int]:
        chs = self.chapters(book)
        if not chs:
            return []
        return [len(chs[c]) for c in range(1, max(chs) + 1)]


def load_bible(path: Path) -> Bible:
    raw = path.read_bytes()
    digest = hashlib.sha256(raw).hexdigest()
    text = raw.decode("utf-8-sig")
    pat = re.compile(r"^(.+?)\s+(\d+):(\d+)\t(.*)$")
    verses: dict[str, dict[int, dict[int, str]]] = {}
    for line in text.splitlines():
        if not line.strip() or line.startswith(("The Holy", "This text", "Verse")):
            continue
        m = pat.match(line)
        if not m:
            continue
        book, ch, vs, body = m.group(1), int(m.group(2)), int(m.group(3)), m.group(4)
        verses.setdefault(book, {}).setdefault(ch, {})[vs] = body
    if len(verses) != 66:
        raise SystemExit(f"Official BSB at {path} has {len(verses)} books, expected 66")
    return Bible(verses, path, digest)


def canonical_book(name: str | None) -> str | None:
    if not name:
        return None
    key = re.sub(r"\s+", " ", name.strip().lower()).replace(".", "")
    return _ALIAS_PAIRS.get(key)


def git_meta(repo: Path) -> RepoMeta:
    def run(args: list[str]) -> str:
        try:
            return subprocess.check_output(
                ["git", "-C", str(repo), *args], text=True, stderr=subprocess.DEVNULL
            ).strip()
        except Exception:
            return ""

    return RepoMeta(
        path=repo,
        branch=run(["branch", "--show-current"]) or run(["log", "-1", "--format=%D"]),
        commit=run(["rev-parse", "--short=9", "HEAD"]),
        subject=run(["log", "-1", "--format=%s"]),
    )


def nfc(s: str) -> str:
    return unicodedata.normalize("NFC", s).replace("\u00a0", " ").replace("\u202f", " ")


def words_only(s: str) -> str:
    s = nfc(s)
    s = s.replace("\u201c", "").replace("\u201d", "").replace("\u2018", "").replace("\u2019", "'")
    # Dashes separate words in BSB ("LORD—I", "potter”—this"); treat them as spaces so a
    # segment join that adds a space beside an em dash is not a wording difference.
    s = re.sub(r"[—–‒―]", " ", s)
    s = s.translate(PUNCT_TABLE).replace("'", "")
    return re.sub(r"\s+", " ", s).strip().lower()


def classify_diff(app: str, official: str) -> str | None:
    """Return None if equal, else 'punctuation' or 'wording'."""
    a, b = nfc(app).strip(), nfc(official).strip()
    if a == b:
        return None
    if re.sub(r"[ \t]+", " ", a) == re.sub(r"[ \t]+", " ", b):
        return "punctuation"
    if words_only(a) == words_only(b):
        return "punctuation"
    return "wording"


ELLIPSIS_SPLIT = re.compile(r"\s*(?:…|\.{3})\s*")


def is_substring_match(fragment: str, haystack: str) -> str | None:
    """None if fragment appears in haystack (exact or punctuation-only). Else severity."""
    frag, hay = nfc(fragment).strip(), nfc(haystack)
    if not frag:
        return "wording"
    if ELLIPSIS_SPLIT.search(frag):
        parts = [p for p in ELLIPSIS_SPLIT.split(frag) if words_only(p)]
        if len(parts) > 1:
            # Each piece between ellipses must appear, in order, in the passage.
            results = []
            pos_exact = 0
            pos_words = 0
            hw = words_only(hay)
            worst = None
            for part in parts:
                p = part.strip()
                i = hay.find(p, pos_exact)
                if i != -1:
                    pos_exact = i + len(p)
                    results.append(None)
                    continue
                pw = words_only(p)
                j = hw.find(pw, pos_words)
                if pw and j != -1:
                    pos_words = j + len(pw)
                    results.append("punctuation")
                    continue
                results.append("wording")
            if "wording" in results:
                return "wording"
            return "punctuation" if "punctuation" in results else None
    if frag in hay:
        return None
    fw, hw = words_only(frag), words_only(hay)
    if fw and fw in hw:
        return "punctuation"
    return "wording"


@dataclass
class ParsedRef:
    ranges: list[VerseRange]
    raw: str
    ok: bool
    error: str = ""


def _chapter_end(bible: Bible, book: str, chapter: int) -> int:
    return bible.verse_count(book, chapter)


def parse_reference(raw: str, bible: Bible) -> ParsedRef:
    """Parse a structured reference field (passage, passageRef, firstAppearance, votd ref).

    Semicolon-separated multi-references ("1 Chronicles 11:6; 19:13; 21:3") are parsed
    part by part; a later part without a book name inherits the book of the part before it.
    """
    text = (raw or "").strip()
    if ";" in text:
        parts = [p.strip() for p in text.split(";") if p.strip()]
        if len(parts) > 1:
            ranges: list[VerseRange] = []
            book: str | None = None
            for part in parts:
                if book and not REF_CORE.match(part) and re.match(r"^\d", part):
                    part = f"{book} {part}"
                parsed = _parse_reference_single(part, bible)
                if not parsed.ok:
                    return ParsedRef(ranges + parsed.ranges, raw, False, parsed.error)
                ranges.extend(parsed.ranges)
                if parsed.ranges:
                    book = parsed.ranges[-1].book
            return ParsedRef(ranges, raw, True)
    return _parse_reference_single(text, bible)


def _parse_reference_single(raw: str, bible: Bible) -> ParsedRef:
    """Parse one reference (no semicolons)."""
    text = (raw or "").strip()
    if not text:
        return ParsedRef([], raw, False, "empty reference")
    m = REF_CORE.search(text)
    if not m:
        return ParsedRef([], raw, False, "could not parse reference")
    book = canonical_book(m.group(1))
    if not book:
        return ParsedRef([], raw, False, f"unknown book {m.group(1)!r}")
    if m.group(2) is None:
        return ParsedRef([], raw, False, "book name with no chapter")
    start_ch = int(m.group(2))
    start_vs = int(m.group(3)) if m.group(3) else None
    end_ch_explicit = int(m.group(4)) if m.group(4) else None
    end_vs = int(m.group(5)) if m.group(5) else None
    trailing = int(m.group(6)) if m.group(6) else None

    single_chapter = _chapter_end(bible, book, 2) == 0 and _chapter_end(bible, book, 1) > 0
    ranges: list[VerseRange] = []

    # Single-chapter books (Obadiah, Philemon, Jude, 2 John, 3 John):
    # "Jude 3-5" and "Jude 3" are verses in chapter 1. "Jude 1" is the whole book
    # (same convention as the app's parseReference). A colon keeps the usual shape.
    if single_chapter and start_vs is None and end_ch_explicit is None:
        last_ch_verse = _chapter_end(bible, book, 1)
        if trailing is not None:
            ranges.append(VerseRange(book, 1, start_ch, 1, trailing))
        elif start_ch == 1:
            ranges.append(VerseRange(book, 1, 1, 1, last_ch_verse))
        else:
            ranges.append(VerseRange(book, 1, start_ch, 1, start_ch))
    elif start_vs is None:
        last_ch = trailing if trailing is not None else start_ch
        if last_ch < start_ch:
            return ParsedRef([], raw, False, "chapter range ends before it starts")
        for ch in range(start_ch, last_ch + 1):
            last = _chapter_end(bible, book, ch)
            if last == 0:
                return ParsedRef([], raw, False, f"{book} has no chapter {ch} in official BSB")
            ranges.append(VerseRange(book, ch, 1, ch, last))
    else:
        if end_vs is None and trailing is None and end_ch_explicit is None:
            ranges.append(VerseRange(book, start_ch, start_vs, start_ch, start_vs))
        elif end_ch_explicit is not None and end_vs is not None:
            ranges.append(VerseRange(book, start_ch, start_vs, end_ch_explicit, end_vs))
        elif end_vs is not None:
            ranges.append(VerseRange(book, start_ch, start_vs, start_ch, end_vs))
        elif trailing is not None:
            ranges.append(VerseRange(book, start_ch, start_vs, start_ch, trailing))
        else:
            return ParsedRef([], raw, False, "unrecognized reference shape")

    rest = text[m.end():]
    cur_ch = ranges[-1].end_chapter
    # "Psalms 50, 73-83" / "Jeremiah 1, 7, 18, 32": a reference with no colon lists whole
    # chapters, so comma-separated numbers are chapters, never verses of the first chapter.
    chapter_list = start_vs is None and not single_chapter
    while True:
        cm = COMMA_REF.match(rest)
        if not cm:
            break
        if chapter_list and not cm.group(1):
            ch_a = int(cm.group(2))
            ch_b = int(cm.group(4)) if cm.group(4) and not cm.group(3) else ch_a
            if ch_b < ch_a:
                return ParsedRef(ranges, raw, False, "chapter range ends before it starts")
            for ch in range(ch_a, ch_b + 1):
                last = _chapter_end(bible, book, ch)
                if last == 0:
                    return ParsedRef(ranges, raw, False, f"{book} has no chapter {ch} in official BSB")
                ranges.append(VerseRange(book, ch, 1, ch, last))
            cur_ch = ch_b
            rest = rest[cm.end():]
            continue
        if cm.group(1):
            cur_ch = int(cm.group(1))
        vs = int(cm.group(2))
        if cm.group(4):
            end_ch = int(cm.group(3)) if cm.group(3) else cur_ch
            ranges.append(VerseRange(book, cur_ch, vs, end_ch, int(cm.group(4))))
            cur_ch = end_ch
        else:
            ranges.append(VerseRange(book, cur_ch, vs, cur_ch, vs))
        rest = rest[cm.end():]

    for rng in ranges:
        if not bible.has_book(rng.book):
            return ParsedRef(ranges, raw, False, f"unknown book {rng.book}")
        for ch in range(rng.start_chapter, rng.end_chapter + 1):
            last = _chapter_end(bible, rng.book, ch)
            if last == 0:
                return ParsedRef(ranges, raw, False, f"{rng.book} has no chapter {ch} in official BSB")
            first_vs = rng.start_verse if ch == rng.start_chapter else 1
            last_vs = rng.end_verse if ch == rng.end_chapter else last
            for vs in range(first_vs, last_vs + 1):
                if vs < 1 or vs > last or bible.verse(rng.book, ch, vs) is None:
                    return ParsedRef(
                        ranges, raw, False,
                        f"{rng.book} {ch}:{vs} does not exist in official BSB (chapter has {last} verses)",
                    )
        if rng.start_chapter == rng.end_chapter and rng.end_verse < rng.start_verse:
            return ParsedRef(ranges, raw, False, "verse range ends before it starts")
        if rng.end_chapter < rng.start_chapter:
            return ParsedRef(ranges, raw, False, "chapter range ends before it starts")
    return ParsedRef(ranges, raw, True)


# Short aliases ("is", "am", "ex") are fine in structured fields but cause false
# hits in prose ("is 1", "I am 2"). Free-text extraction uses longer names only.
_PROSE_ALIAS_NAMES = [n for n in _ALIAS_NAMES if len(n) >= 3 or n[:1].isdigit()]
_PROSE_BOOK_ALT = "|".join(re.escape(n) for n in _PROSE_ALIAS_NAMES)
REF_CORE_PROSE = re.compile(
    rf"(?<![\w.])({_PROSE_BOOK_ALT})"
    r"(?:\s+(\d+)"
    r"(?:\s*:\s*(\d+)"
    r"(?:\s*[-–—]\s*(?:(\d+)\s*:\s*)?(\d+))?"
    r")?"
    r"(?:\s*[-–—]\s*(\d+))?"
    r")"
    r"(?!\w)",
    re.IGNORECASE,
)


# Early Christian writings cited by church father, e.g. "Polycarp of Smyrna, Letter to the
# Philippians 7:1" or "Ignatius, Ephesians 1". These are not Bible references.
PATRISTIC_BEFORE = re.compile(
    r'(?:Polycarp|Ignatius|Clement)[^"]{0,80}?(?:Letter|Epistle|Epistles|letters)?\s*(?:to\s+the\s+)?$',
    re.IGNORECASE,
)


def _is_patristic_citation(text: str, start: int) -> bool:
    before = text[max(0, start - 120):start]
    return bool(PATRISTIC_BEFORE.search(before))


def extract_references(text: str, bible: Bible) -> list[ParsedRef]:
    found: list[ParsedRef] = []
    used: set[tuple[int, int]] = set()
    for m in REF_CORE_PROSE.finditer(text or ""):
        if m.group(2) is None:
            continue
        if _is_patristic_citation(text, m.start()):
            continue
        span = (m.start(), m.end())
        if any(span[0] < u1 and span[1] > u0 for u0, u1 in used):
            continue
        end = m.end()
        rest = text[end:]
        while True:
            cm = COMMA_REF.match(rest)
            if not cm:
                break
            end += cm.end()
            rest = text[end:]
        chunk = text[m.start():end]
        parsed = parse_reference(chunk, bible)
        found.append(parsed)
        used.add((m.start(), end))
    return found


_CANON_ABBR = {
    "GEN": "Genesis", "EXO": "Exodus", "LEV": "Leviticus", "NUM": "Numbers", "DEU": "Deuteronomy",
    "JOS": "Joshua", "JDG": "Judges", "RUT": "Ruth", "1SA": "1 Samuel", "2SA": "2 Samuel",
    "1KI": "1 Kings", "2KI": "2 Kings", "1CH": "1 Chronicles", "2CH": "2 Chronicles",
    "EZR": "Ezra", "NEH": "Nehemiah", "EST": "Esther", "JOB": "Job", "PSA": "Psalm",
    "PRO": "Proverbs", "ECC": "Ecclesiastes", "SNG": "Song of Solomon", "ISA": "Isaiah",
    "JER": "Jeremiah", "LAM": "Lamentations", "EZK": "Ezekiel", "DAN": "Daniel",
    "HOS": "Hosea", "JOL": "Joel", "AMO": "Amos", "OBA": "Obadiah", "JON": "Jonah",
    "MIC": "Micah", "NAM": "Nahum", "HAB": "Habakkuk", "ZEP": "Zephaniah", "HAG": "Haggai",
    "ZEC": "Zechariah", "MAL": "Malachi", "MAT": "Matthew", "MRK": "Mark", "LUK": "Luke",
    "JHN": "John", "ACT": "Acts", "ROM": "Romans", "1CO": "1 Corinthians", "2CO": "2 Corinthians",
    "GAL": "Galatians", "EPH": "Ephesians", "PHP": "Philippians", "COL": "Colossians",
    "1TH": "1 Thessalonians", "2TH": "2 Thessalonians", "1TI": "1 Timothy", "2TI": "2 Timothy",
    "TIT": "Titus", "PHM": "Philemon", "HEB": "Hebrews", "JAS": "James", "1PE": "1 Peter",
    "2PE": "2 Peter", "1JN": "1 John", "2JN": "2 John", "3JN": "3 John", "JUD": "Jude",
    "REV": "Revelation",
}


def parse_canonical_ref(raw: str, bible: Bible) -> ParsedRef | None:
    text = (raw or "").strip()
    m = re.fullmatch(
        r"([A-Z0-9]{2,3})\.(\d+)\.(\d+)(?:-([A-Z0-9]{2,3})\.(\d+)\.(\d+))?",
        text,
    )
    if not m:
        return None
    b1 = _CANON_ABBR.get(m.group(1).upper())
    if not b1:
        return ParsedRef([], raw, False, f"unknown canonical book abbreviation {m.group(1)}")
    sc, sv = int(m.group(2)), int(m.group(3))
    if m.group(4):
        b2 = _CANON_ABBR.get(m.group(4).upper())
        if b2 != b1:
            return ParsedRef([], raw, False, "canonical range crosses books")
        ec, ev = int(m.group(5)), int(m.group(6))
    else:
        ec, ev = sc, sv
    return parse_reference(VerseRange(b1, sc, sv, ec, ev).display(), bible)


def segment_source_text(seg: dict[str, Any]) -> str:
    text = seg.get("text") or ""
    if not seg.get("quoted"):
        return text
    closing = "" if seg.get("unclosed") else CLOSE_Q
    return f"{OPEN_Q}{text}{closing}"


def reconstruct_bsb(segments: list[dict[str, Any]]) -> str:
    """Join segments with a space, except where BSB has no space: an em/en dash directly
    followed by an opening quotation mark (e.g. Joshua 17:17 'Manasseh-“You have...').
    Segment texts drop only the outer quote marks, so the join would otherwise add a space
    that the BSB does not have. Words are never changed."""
    out = ""
    for s in segments:
        piece = segment_source_text(s)
        if out and piece:
            if out[-1] in "—–" and piece[0] == OPEN_Q:
                out += piece
                continue
            out += " "
        out += piece
    return out


def parse_verse_token(token: str) -> list[int]:
    out: list[int] = []
    for part in (token or "").split(","):
        part = part.strip()
        if not part:
            continue
        if "-" in part:
            a, b = part.split("-", 1)
            try:
                start, end = int(a), int(b)
            except ValueError:
                continue
            out.extend(range(start, end + 1))
        else:
            try:
                out.append(int(part))
            except ValueError:
                continue
    return out


GOSPELS = {"Matthew", "Mark", "Luke", "John"}
NEW_TESTAMENT = {
    "Matthew", "Mark", "Luke", "John", "Acts", "Romans", "1 Corinthians", "2 Corinthians",
    "Galatians", "Ephesians", "Philippians", "Colossians", "1 Thessalonians", "2 Thessalonians",
    "1 Timothy", "2 Timothy", "Titus", "Philemon", "Hebrews", "James", "1 Peter", "2 Peter",
    "1 John", "2 John", "3 John", "Jude", "Revelation",
}

COMMON_SPEAKER_NAMES: dict[str, str] = {
    "jesus": "jesus", "the lord jesus": "jesus", "christ": "jesus",
    "the lord": "the_lord", "lord": "the_lord", "the lord god": "the_lord",
    "god": "the_lord", "yahweh": "the_lord",
    "the angel of the lord": "messenger",
    "satan": "satan", "the serpent": "satan", "serpent": "satan",
    "pilate": "pilate", "pontius pilate": "pilate",
    "peter": "peter", "simon peter": "peter", "simon": "peter",
    "john": "john_baptist", "john the baptist": "john_baptist", "the baptist": "john_baptist",
    "the woman": "eve", "the man": "adam", "the serpent": "satan",
    "the king of sodom": "king_of_sodom", "king of sodom": "king_of_sodom",
    "the angel of the lord": "messenger", "angel of the lord": "messenger",
    "the angel": "messenger",
}


def norm_id(s: str) -> str:
    s = (s or "").strip().lower().replace("’", "'")
    s = re.sub(r"[^a-z0-9]+", "_", s)
    return s.strip("_")


def speaker_aliases_from_cast(cast: list[dict[str, Any]]) -> dict[str, str]:
    out: dict[str, str] = dict(COMMON_SPEAKER_NAMES)
    for person in cast:
        pid = person.get("id") or ""
        if not pid:
            continue
        out[norm_id(pid)] = pid
        for label in [person.get("name"), *(person.get("alsoCalled") or [])]:
            if label:
                out[norm_id(str(label))] = pid
    return out


def resolve_attrib_name(name: str, aliases: dict[str, str], book: str) -> str | None:
    """Map a speech-introduction name to a speaker id. Unknown names return None
    (we do not flag those — the name regex is not reliable enough)."""
    key = norm_id(name)
    if not key:
        return None
    if key in aliases:
        return aliases[key]
    if key.startswith("the_") and key[4:] in aliases:
        return aliases[key[4:]]
    return None


def expected_speaker_before(official: str, quote_at: int, aliases: dict[str, str], book: str) -> str | None:
    """Use only the clause that introduces THIS quote.

    BSB often tags the previous line after the close-quote: “Hello,” Jesus said. “And more.”
    That trailing “Jesus said.” must not be treated as the speaker of the next quote.
    Leading introductions end with a comma or colon: And God said, “Let there be light.”
    """
    prefix = official[:quote_at]
    last_close = max(prefix.rfind(CLOSE_Q), prefix.rfind('"'))
    if last_close != -1:
        prefix = prefix[last_close + 1:]
    # Only the last sentence (after a period) can introduce the upcoming quote.
    last_period = prefix.rfind(".")
    if last_period != -1:
        prefix = prefix[last_period + 1:]
    prefix = prefix.strip()
    if not prefix or not re.search(r"[,:]$", prefix):
        return None
    # "presented him to Samuel, who said," — the relative pronoun points back to the nearest name.
    last = None
    for m in ATTRIB_BEFORE.finditer(prefix):
        last = m
    rel = RELATIVE_SPEAKER.search(prefix)
    # Only correct a name the old heuristic already picked (e.g. "Jesse ... Samuel, who said");
    # a relative clause the checker previously left unattributed stays unattributed.
    if rel and last:
        _LAST_ATTRIB_CLAUSE[0] = prefix
        return resolve_attrib_name(rel.group("name"), aliases, book)
    if not last:
        return None
    name = last.group("name")
    # "the man of God said" / "the angel of the LORD said": God/LORD inside a title is not the speaker.
    if norm_id(name) in {"god", "the_lord", "lord", "the_lord_god"} and TITLE_BEFORE_DIVINE.search(prefix[:last.start("name")]):
        return None
    _LAST_ATTRIB_CLAUSE[0] = prefix
    return resolve_attrib_name(name, aliases, book)


RELATIVE_SPEAKER = re.compile(
    r"(?P<name>[A-Z][\w’'-]+(?:\s+[A-Z][\w’'-]+){0,2})\s*,\s*(?:who|which)\s+(?:also\s+)?" + SAY_VERBS + r"\s*[,:]\s*$",
)
TITLE_BEFORE_DIVINE = re.compile(r"(?:man|woman|angel|servant|prophet|son|messenger)\s+of\s+(?:the\s+)?$", re.IGNORECASE)
_LAST_ATTRIB_CLAUSE: list[str] = [""]


def speakers_compatible(assigned: str, expected: str, book: str) -> bool:
    a, e = norm_id(assigned), norm_id(expected)
    if not e or not a or a == e:
        return True
    if a == "the_" + e or e == "the_" + a:
        return True
    def _canon(s: str) -> str:
        s = s.replace("_the_", "_")
        return s[4:] if s.startswith("the_") else s
    ca, ce = _canon(a), _canon(e)
    if ca == ce:
        return True
    # Compound / suffixed ids: pharaoh vs pharaoh-joseph, leah vs rachel_and_leah
    if len(ca) >= 4 and (ca in ce or (len(ce) >= 4 and ce in ca)):
        return True
    pairs = [
        frozenset({"jesus", "the_lord"}),
        frozenset({"the_lord", "god", "lord", "yahweh", "the_lord_god"}),
        frozenset({"john", "john_baptist"}),
        frozenset({"peter", "simon", "simon_peter"}),
        frozenset({"abraham", "abram"}),
        frozenset({"sarah", "sarai"}),
        frozenset({"jacob", "israel"}),
        frozenset({"joseph", "young_joseph", "governor_joseph"}),
        frozenset({"pharaoh", "genesis_pharaoh"}),
        frozenset({"lamech", "lamech_of_cain"}),
        frozenset({"eve", "the_woman", "woman"}),
        frozenset({"adam", "the_man", "man"}),
        frozenset({"satan", "the_serpent", "serpent"}),
        frozenset({"king_of_sodom", "the_king_of_sodom"}),
        frozenset({"the_lord", "messenger", "angel", "the_angel", "angel_of_the_lord", "the_angel_of_the_lord"}),
    ]
    for p in pairs:
        if a in p and e in p:
            if p == frozenset({"jesus", "the_lord"}) and book not in NEW_TESTAMENT:
                return False
            return True
    return False


def is_named_person(expected: str) -> bool:
    e = norm_id(expected)
    if e in {"he", "she", "they", "him", "them", "one", "another", "someone", "a_voice", "voice", "man", "woman"}:
        return False
    return bool(e)


def resolve_segment_pairs(book: str, passage_ranges: list[VerseRange], bible: Bible,
                           chapter: int | None, vnums: list[int], cursor: int,
                           ordered: list[tuple[int, int]]) -> tuple[list[tuple[int, int]], int]:
    """Map a segment's verse numbers onto the official passage, advancing a cursor.

    Multi-chapter scenes often omit a `chapter` field on later segments (verse 1 after
    verse 46 is the next chapter, not a repeat of the opening chapter).
    """
    if not vnums:
        return [], cursor
    if chapter is not None:
        pairs = [(int(chapter), v) for v in vnums]
        # Advance cursor if these pairs appear later in the passage.
        if ordered:
            try:
                start = ordered.index(pairs[0], cursor)
            except ValueError:
                try:
                    start = ordered.index(pairs[0])
                except ValueError:
                    start = cursor
            return pairs, max(cursor, start + len(pairs))
        return pairs, cursor
    if not ordered:
        return [], cursor
    # Find the first unused official verse whose verse number equals vnums[0],
    # then take a run that matches vnums (chapter may increment when verses reset).
    start = None
    for i in range(cursor, len(ordered)):
        if ordered[i][1] == vnums[0]:
            start = i
            break
    if start is None:
        for i, pair in enumerate(ordered):
            if pair[1] == vnums[0]:
                start = i
                break
    if start is None:
        return [], cursor
    pairs: list[tuple[int, int]] = []
    i = start
    for vs in vnums:
        while i < len(ordered) and ordered[i][1] != vs:
            i += 1
        if i >= len(ordered):
            break
        pairs.append(ordered[i])
        i += 1
    if len(pairs) != len(vnums):
        return [], cursor
    return pairs, i


SKIP_DIR_NAMES = {".git", "node_modules", ".next", "public", "screenshots", "dist", "coverage"}


def iter_json_files(root: Path) -> Iterator[Path]:
    data = root / "src" / "data"
    if not data.is_dir():
        return
    for dirpath, dirnames, filenames in os.walk(data):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIR_NAMES]
        for fn in filenames:
            if fn.endswith(".json"):
                yield Path(dirpath) / fn


def rel(repo: Path, path: Path) -> str:
    try:
        return str(path.relative_to(repo))
    except ValueError:
        return str(path)


def load_json(path: Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def book_from_filename(name: str) -> str | None:
    stem = re.sub(r"\.json$", "", name)
    stem = re.sub(r"^(bsb|asv|kjv|web|ot-scenes)-", "", stem)
    stem = re.sub(r"-(?:\d+-\d+|\d+)$", "", stem)
    stem = stem.replace("-", " ")
    return canonical_book(stem)


class Checker:
    def __init__(self, repo: Path, bible: Bible, meta: RepoMeta):
        self.repo = repo
        self.bible = bible
        self.meta = meta
        self.findings: list[Finding] = []
        self.stats: dict[str, BookStats] = {}
        self.cast_aliases: dict[str, dict[str, str]] = {}
        self._bundled_cache: dict[str, dict[int, dict[int, str]]] = defaultdict(dict)

    def stats_for(self, book: str) -> BookStats:
        if book not in self.stats:
            self.stats[book] = BookStats(book=book)
        return self.stats[book]

    def add(self, *, severity: str, book: str, ref: str, file: str, field: str,
            app: str = "", bsb: str = "", message: str) -> None:
        self.findings.append(Finding(
            severity=severity,
            book=book or "Unknown",
            ref=ref,
            file=file,
            field=field,
            app=app,
            bsb=bsb,
            message=message,
            repo=str(self.repo),
            branch=self.meta.branch,
            commit=self.meta.commit,
        ))

    def check_structured_ref(self, raw: str, book_hint: str, file: str, field: str) -> list[VerseRange]:
        parsed = parse_reference(raw, self.bible)
        book = book_hint
        if parsed.ok and parsed.ranges:
            book = parsed.ranges[0].book
        self.stats_for(book or book_hint or "Unknown").references += 1
        if not parsed.ok:
            self.add(
                severity="reference",
                book=book or book_hint or "Unknown",
                ref=raw,
                file=file,
                field=field,
                app=raw,
                message=parsed.error or "invalid reference",
            )
            return []
        return parsed.ranges

    def check_free_text_refs(self, text: str, book_hint: str, file: str, field: str) -> None:
        if not text:
            return
        for parsed in extract_references(text, self.bible):
            book = parsed.ranges[0].book if parsed.ranges else book_hint
            self.stats_for(book or book_hint or "Unknown").references += 1
            if not parsed.ok:
                self.add(
                    severity="reference",
                    book=book or book_hint or "Unknown",
                    ref=parsed.raw,
                    file=file,
                    field=field,
                    app=parsed.raw,
                    message=parsed.error or "invalid reference in prose",
                )

    def compare_verse(self, book: str, ch: int, vs: int, app_text: str, file: str, field: str) -> None:
        official = self.bible.verse(book, ch, vs)
        self.stats_for(book).quoted_verses += 1
        ref = f"{book} {ch}:{vs}"
        if official is None:
            self.add(
                severity="reference", book=book, ref=ref, file=file, field=field,
                app=app_text, message=f"{ref} is not in the official BSB",
            )
            return
        kind = classify_diff(app_text, official)
        if kind:
            self.add(
                severity=kind, book=book, ref=ref, file=file, field=field,
                app=app_text, bsb=official,
                message=(
                    "Punctuation/quote-mark differs from official BSB"
                    if kind == "punctuation"
                    else "Wording differs from official BSB"
                ),
            )

    def compare_fragment(self, fragment: str, ranges: list[VerseRange], book_hint: str,
                         file: str, field: str, raw_ref: str = "") -> None:
        book = ranges[0].book if ranges else book_hint
        self.stats_for(book or "Unknown").quoted_fragments += 1
        hay = " ".join(filter(None, (self.bible.official_text(r) for r in ranges))) if ranges else ""
        result = is_substring_match(fragment, hay) if hay else "wording"
        if result == "wording":
            search_books = [book] if book else list(CANONICAL_BOOKS)
            found_book = None
            whole_hit: str | None = "wording"
            for bname in search_books:
                if not bname:
                    continue
                whole = " ".join(
                    self.bible.verse(bname, ch, vs) or ""
                    for ch, verses in self.bible.chapters(bname).items()
                    for vs in verses
                )
                hit = is_substring_match(fragment, whole)
                if hit is None or hit == "punctuation":
                    found_book = bname
                    whole_hit = hit
                    break
            if found_book is not None:
                if ranges:
                    self.add(
                        severity="reference" if whole_hit is None else "punctuation",
                        book=found_book,
                        ref=raw_ref or (ranges[0].display() if ranges else ""),
                        file=file, field=field, app=fragment, bsb=hay[:400],
                        message="Curly-quoted text is official BSB but not from the cited reference",
                    )
                elif whole_hit == "punctuation":
                    self.add(
                        severity="punctuation",
                        book=found_book,
                        ref=raw_ref,
                        file=file, field=field, app=fragment,
                        message="Curly-quoted text matches BSB words but punctuation/quote marks differ",
                    )
                return
        if result:
            self.add(
                severity=result,
                book=book or "Unknown",
                ref=raw_ref or (ranges[0].display() if ranges else ""),
                file=file, field=field, app=fragment, bsb=hay[:400],
                message=(
                    "Curly-quoted text is not word-for-word official BSB"
                    if result == "wording"
                    else "Curly-quoted text matches BSB words but punctuation/quote marks differ"
                ),
            )

    def check_curly_quotes(self, text: str, ranges: list[VerseRange], book_hint: str,
                           file: str, field: str, raw_ref: str = "") -> None:
        if not text:
            return
        for m in CURLY_SPAN.finditer(text):
            self.compare_fragment(m.group(1), ranges, book_hint, file, field, raw_ref)

    def record_bundled(self, book: str, chapter: int, verse: int, text: str, file: str, field: str) -> None:
        self._bundled_cache[book].setdefault(chapter, {})[verse] = text
        self.stats_for(book).bundled_verses += 1
        self.compare_verse(book, chapter, verse, text, file, field)

    def check_bsb_json(self, path: Path, data: dict[str, Any]) -> None:
        book = canonical_book(data.get("book") or book_from_filename(path.name)) or "Unknown"
        chapters = data.get("chapters") or []
        if not chapters:
            note = str(data.get("_note") or "")
            if "STUB" in note.upper() or data.get("chapters") == []:
                self.stats_for(book).stub = True
            return
        seen: set[tuple[int, int]] = set()
        for ch in chapters:
            cnum = int(ch.get("chapter"))
            for v in ch.get("verses") or []:
                vnum = int(v.get("verse") if v.get("verse") is not None else v.get("number"))
                text = v.get("text") or ""
                seen.add((cnum, vnum))
                self.record_bundled(book, cnum, vnum, text, rel(self.repo, path), f"chapter {cnum} verse {vnum}")
        official_chs = self.bible.chapters(book)
        covered_chapters = {c for c, _ in seen}
        for cnum in sorted(covered_chapters):
            official = official_chs.get(cnum) or {}
            app_vs = {v for c, v in seen if c == cnum}
            official_vs = set(official)
            missing = official_vs - app_vs
            extra = app_vs - official_vs
            if missing:
                preview = ", ".join(f"{cnum}:{v}" for v in sorted(missing)[:12])
                more = f" (+{len(missing)-12} more)" if len(missing) > 12 else ""
                self.add(
                    severity="reference", book=book, ref=f"{book} {cnum}",
                    file=rel(self.repo, path), field="chapters",
                    message=f"Bundled chapter is missing official BSB verse(s) {preview}{more}",
                )
            if extra:
                preview = ", ".join(f"{cnum}:{v}" for v in sorted(extra)[:12])
                self.add(
                    severity="reference", book=book, ref=f"{book} {cnum}",
                    file=rel(self.repo, path), field="chapters", app=preview,
                    message=f"Bundled chapter has verse(s) not in official BSB: {preview}",
                )

    def check_votd(self, path: Path, data: dict[str, Any]) -> None:
        for i, item in enumerate(data.get("verses") or []):
            raw = item.get("ref") or ""
            text = item.get("text") or ""
            ranges = self.check_structured_ref(raw, "", rel(self.repo, path), f"verses[{i}].ref")
            if not ranges:
                continue
            official = self.bible.official_text(ranges[0]) if len(ranges) == 1 else " ".join(
                filter(None, (self.bible.official_text(r) for r in ranges))
            )
            book = ranges[0].book
            self.stats_for(book).quoted_verses += 1
            if official is None:
                self.add(
                    severity="reference", book=book, ref=raw,
                    file=rel(self.repo, path), field=f"verses[{i}].text", app=text,
                    message="Verse-of-the-day range is not fully present in official BSB",
                )
                continue
            kind = classify_diff(text, official)
            if kind:
                self.add(
                    severity=kind, book=book, ref=raw,
                    file=rel(self.repo, path), field=f"verses[{i}].text",
                    app=text, bsb=official,
                    message="Verse-of-the-day text differs from official BSB",
                )

    def hidden_nav_scene_ids(self) -> set[str]:
        """Placeholder scenes hidden from nav should not count as overlapping ranges."""
        ids: set[str] = set()
        scope = self.repo / "src/lib/v1Scope.ts"
        text = scope.read_text(encoding="utf-8") if scope.exists() else ""
        match = re.search(r"V1_HIDDEN_NAV_SCENE_IDS\s*=\s*\[([^\]]+)\]", text)
        if match:
            ids |= set(re.findall(r'"([^"]+)"', match.group(1)))
        elif re.search(r"V1_HIDDEN_NAV_SCENE_IDS\s*=\s*HIDDEN_SCENE_IDS\b", text):
            # Dec 12, 2026: the list moved to src/lib/hiddenScenes.ts (word-was-god, shepherds-angels).
            hidden_file = self.repo / "src/lib/hiddenScenes.ts"
            if hidden_file.exists():
                m2 = re.search(r"HIDDEN_SCENE_IDS\s*=\s*\[([^\]]+)\]", hidden_file.read_text(encoding="utf-8"))
                if m2:
                    ids |= set(re.findall(r'"([^"]+)"', m2.group(1)))
        return ids

    def book_is_enabled(self, book: str) -> bool:
        """Registered OT books carry "enabled"; Genesis, John and Luke have no flag and are open."""
        slug = (book or "").strip().lower().replace(" ", "-")
        path = self.repo / "src/data/books" / f"{slug}.json"
        if not path.exists():
            return True
        try:
            data = load_json(path)
        except Exception:
            return True
        return not (isinstance(data, dict) and data.get("enabled") is False)

    def check_scene_rows(self, path: Path, scenes: list[dict[str, Any]], book_hint: str = "") -> None:
        hidden = self.hidden_nav_scene_ids()
        by_book: dict[str, list[tuple[str, list[VerseRange]]]] = defaultdict(list)
        for i, scene in enumerate(scenes or []):
            if not isinstance(scene, dict):
                continue
            book = canonical_book(scene.get("book") or book_hint) or book_hint
            raw = scene.get("passage") or scene.get("reference") or ""
            sid = scene.get("id") or f"scene[{i}]"
            file = rel(self.repo, path)
            if raw:
                ranges = self.check_structured_ref(raw, book or "", file, f"{sid}.passage")
                if ranges:
                    book = ranges[0].book
                    if sid not in hidden:
                        by_book[book].append((sid, ranges))
                    other = scene.get("reference") if scene.get("passage") else None
                    if other and other != raw:
                        other_ranges = self.check_structured_ref(other, book, file, f"{sid}.reference")
                        if other_ranges:
                            a = [(x.book, x.start_chapter, x.start_verse, x.end_chapter, x.end_verse) for x in ranges]
                            b = [(x.book, x.start_chapter, x.start_verse, x.end_chapter, x.end_verse) for x in other_ranges]
                            if a != b:
                                self.add(
                                    severity="reference", book=book, ref=raw, file=file,
                                    field=f"{sid}.reference", app=other, bsb=raw,
                                    message="Scene passage and reference do not describe the same verses",
                                )
            canon = scene.get("canonicalRef")
            if canon:
                parsed = parse_canonical_ref(canon, self.bible)
                if parsed is not None and not parsed.ok:
                    self.add(
                        severity="reference", book=book or "Unknown", ref=canon, file=file,
                        field=f"{sid}.canonicalRef", app=canon,
                        message=parsed.error or "invalid canonicalRef",
                    )
        for book, rows in by_book.items():
            covered: set[tuple[int, int]] = set()
            overlap_notes = []
            for sid, ranges in rows:
                for rng in ranges:
                    for ch, vs in rng.verses(self.bible):
                        if (ch, vs) in covered:
                            overlap_notes.append((sid, f"{book} {ch}:{vs}"))
                        covered.add((ch, vs))
            if len(overlap_notes) >= 3:
                preview = ", ".join(f"{sid}@{ref}" for sid, ref in overlap_notes[:8])
                self.add(
                    severity="reference", book=book, ref=book, file=rel(self.repo, path),
                    field="scenes",
                    message=f"Scene ranges overlap on {len(overlap_notes)} verse(s): {preview}",
                )
            official_total = self.bible.total_verses(book)
            # Books that are registered but not enabled are unfinished text-only scaffolds that readers
            # cannot open (Judges, 1-2 Samuel, 1 Kings); their partial scene lists are not reference bugs.
            if official_total and self.book_is_enabled(book) and len(covered) >= max(10, int(official_total * 0.8)):
                missing = []
                for ch, verses in self.bible.chapters(book).items():
                    for vs in verses:
                        if (ch, vs) not in covered:
                            missing.append(f"{ch}:{vs}")
                if missing:
                    preview = ", ".join(missing[:20])
                    more = f" (+{len(missing)-20} more)" if len(missing) > 20 else ""
                    self.add(
                        severity="reference", book=book, ref=book, file=rel(self.repo, path),
                        field="scenes",
                        message=(
                            f"Scenes look like they cover the book ({len(covered)}/{official_total} verses) "
                            f"but skip {len(missing)} official verse(s): {preview}{more}"
                        ),
                    )

    def check_cards_or_cast(self, path: Path, data: dict[str, Any], kind: str) -> None:
        book = canonical_book(
            data.get("bookName") or data.get("book") or data.get("bookId") or book_from_filename(path.name)
        ) or ""
        people = data.get("cards") or data.get("people") or []
        if kind == "cast":
            key = book or (canonical_book(book_from_filename(path.name)) or "")
            self.cast_aliases[key] = speaker_aliases_from_cast(people)
        file = rel(self.repo, path)
        for i, item in enumerate(people):
            if not isinstance(item, dict):
                continue
            raw = item.get("passageRef") or item.get("firstAppearance") or ""
            ranges: list[VerseRange] = []
            if raw:
                ranges = self.check_structured_ref(raw, book, file, f"{item.get('id', i)}.ref")
                if ranges:
                    book = book or ranges[0].book
            for field_name in ("blurb", "keyMoment", "role", "title", "prompt", "text"):
                text = item.get(field_name)
                if isinstance(text, str) and text:
                    self.check_curly_quotes(text, ranges, book, file, f"{item.get('id', i)}.{field_name}", raw)
                    self.check_free_text_refs(text, book, file, f"{item.get('id', i)}.{field_name}")

    def check_book_index(self, path: Path, data: dict[str, Any]) -> None:
        book = canonical_book(data.get("name") or data.get("id") or book_from_filename(path.name)) or ""
        file = rel(self.repo, path)
        scenes = []
        for s in data.get("scenes") or []:
            if isinstance(s, dict):
                row = dict(s)
                row.setdefault("book", book)
                scenes.append(row)
        if scenes:
            self.check_scene_rows(path, scenes, book)
        glance = data.get("glance") or {}
        if isinstance(glance, dict):
            kv = glance.get("keyVerse") or {}
            if isinstance(kv, dict) and (kv.get("ref") or kv.get("text")):
                raw = kv.get("ref") or ""
                ranges = self.check_structured_ref(raw, book, file, "glance.keyVerse.ref") if raw else []
                if kv.get("text") and ranges:
                    official = self.bible.official_text(ranges[0]) if len(ranges) == 1 else " ".join(
                        filter(None, (self.bible.official_text(r) for r in ranges))
                    )
                    self.stats_for(ranges[0].book).quoted_verses += 1
                    if official is None:
                        self.add(
                            severity="reference", book=ranges[0].book, ref=raw, file=file,
                            field="glance.keyVerse.text", app=kv.get("text") or "",
                            message="Key verse range is not fully present in official BSB",
                        )
                    else:
                        kind = classify_diff(kv.get("text") or "", official)
                        if kind:
                            self.add(
                                severity=kind, book=ranges[0].book, ref=raw, file=file,
                                field="glance.keyVerse.text", app=kv.get("text") or "",
                                bsb=official, message="Key verse text differs from official BSB",
                            )
            for field_name, val in glance.items():
                if isinstance(val, str):
                    self.check_curly_quotes(val, [], book, file, f"glance.{field_name}")
                    self.check_free_text_refs(val, book, file, f"glance.{field_name}")
        intro = data.get("intro")
        if isinstance(intro, str):
            self.check_curly_quotes(intro, [], book, file, "intro")
            self.check_free_text_refs(intro, book, file, "intro")
        for i, d in enumerate(data.get("discussions") or []):
            if not isinstance(d, dict):
                continue
            raw = d.get("passageRef") or d.get("reference") or ""
            ranges = self.check_structured_ref(raw, book, file, f"discussions[{i}].ref") if raw else []
            prompt = d.get("prompt") or ""
            if prompt:
                self.check_curly_quotes(prompt, ranges, book, file, f"discussions[{i}].prompt", raw)
                self.check_free_text_refs(prompt, book, file, f"discussions[{i}].prompt")

    def check_maps(self, path: Path, data: dict[str, Any], book_hint: str = "") -> None:
        file = rel(self.repo, path)
        maps = data.get("maps") or {}
        if isinstance(maps, dict):
            for mid, m in maps.items():
                if not isinstance(m, dict):
                    continue
                for field_name in ("title", "context"):
                    if m.get(field_name):
                        self.check_free_text_refs(m[field_name], book_hint, file, f"maps.{mid}.{field_name}")
                        self.check_curly_quotes(m[field_name], [], book_hint, file, f"maps.{mid}.{field_name}")
                for i, place in enumerate(m.get("places") or []):
                    if not isinstance(place, dict):
                        continue
                    note = place.get("note") or place.get("context") or ""
                    raw = place.get("passage") or place.get("passageRef") or place.get("ref") or ""
                    ranges = self.check_structured_ref(raw, book_hint, file, f"maps.{mid}.places[{i}].ref") if raw else []
                    if note:
                        self.check_free_text_refs(note, book_hint, file, f"maps.{mid}.places[{i}].note")
                        self.check_curly_quotes(note, ranges, book_hint, file, f"maps.{mid}.places[{i}].note", raw)
        routes = data.get("routes") or {}
        if isinstance(routes, dict):
            for rid, r in routes.items():
                if not isinstance(r, dict):
                    continue
                for field_name in ("title", "context"):
                    if r.get(field_name):
                        self.check_free_text_refs(r[field_name], book_hint, file, f"routes.{rid}.{field_name}")

    def check_reflections(self, path: Path, data: dict[str, Any]) -> None:
        book = canonical_book(data.get("bookId") or book_from_filename(path.name)) or ""
        file = rel(self.repo, path)
        for i, p in enumerate(data.get("prompts") or []):
            if not isinstance(p, dict):
                continue
            raw = p.get("passageRef") or p.get("reference") or ""
            ranges = self.check_structured_ref(raw, book, file, f"prompts[{i}].passageRef") if raw else []
            if p.get("prompt"):
                self.check_curly_quotes(p["prompt"], ranges, book, file, f"prompts[{i}].prompt", raw)

    def check_segments(self, segments: list[dict[str, Any]], passage: str, file: str,
                       field: str, book_hint: str = "", default_chapter: int | None = None) -> None:
        if not segments:
            return
        parsed = parse_reference(passage, self.bible) if passage else ParsedRef([], passage, False, "missing passage")
        book = parsed.ranges[0].book if parsed.ok and parsed.ranges else (book_hint or "")
        if passage:
            self.check_structured_ref(passage, book, file, f"{field}.passage")
        if not parsed.ok:
            return
        official = " ".join(filter(None, (self.bible.official_text(r) for r in parsed.ranges)))
        reconstructed = reconstruct_bsb(segments)
        self.stats_for(book).quoted_verses += 1
        kind = classify_diff(reconstructed, official or "")
        if official and kind:
            self.add(
                severity=kind, book=book, ref=passage, file=file, field=f"{field}.segments",
                app=reconstructed[:500], bsb=(official or "")[:500],
                message="Narration/audio segments do not reconstruct to official BSB for this passage",
            )
        aliases = self.cast_aliases.get(book) or speaker_aliases_from_cast([])
        ordered: list[tuple[int, int]] = []
        for rng in parsed.ranges:
            ordered.extend(rng.verses(self.bible))
        cursor = 0
        for i, seg in enumerate(segments):
            speaker = seg.get("speaker") or ""
            if speaker:
                self.stats_for(book).attributions += 1
            verses_tok = str(seg.get("verses") or "")
            vnums = parse_verse_token(verses_tok)
            explicit_ch = seg.get("chapter")
            pairs, cursor = resolve_segment_pairs(
                book, parsed.ranges, self.bible, explicit_ch, vnums, cursor, ordered,
            )
            if not pairs and vnums:
                # Fall back to the passage start chapter (or default) so we still report a miss.
                ch = explicit_ch or default_chapter or (parsed.ranges[0].start_chapter if parsed.ranges else None)
                if ch:
                    pairs = [(int(ch), v) for v in vnums]
            if pairs:
                for ch, vs in pairs:
                    if self.bible.verse(book, int(ch), vs) is None:
                        self.add(
                            severity="reference", book=book, ref=f"{book} {ch}:{vs}",
                            file=file, field=f"{field}.segments[{i}].verses", app=verses_tok,
                            message=f"Segment points at {book} {ch}:{vs}, which is not in official BSB",
                        )
                official_seg = " ".join(
                    filter(None, (self.bible.verse(book, int(ch), vs) for ch, vs in pairs))
                )
                ch, vnums = pairs[0][0], [vs for _, vs in pairs]
                verses_tok = ",".join(
                    f"{ch}:{vs}" if False else str(vs) for ch, vs in pairs
                )
                # Prefer a compact "start-end" token when contiguous in one chapter.
                if len(pairs) >= 1 and all(c == pairs[0][0] for c, _ in pairs):
                    verses_tok = f"{pairs[0][1]}-{pairs[-1][1]}" if len(pairs) > 1 else str(pairs[0][1])
                    ch = pairs[0][0]
                src = segment_source_text(seg)
                if official_seg and src.strip():
                    hit = is_substring_match(src, official_seg)
                    if hit == "wording" and not seg.get("quoted"):
                        if official_seg.startswith(nfc(src).strip()) or nfc(src).strip() in nfc(official_seg):
                            hit = None
                        elif words_only(src) and words_only(src) in words_only(official_seg):
                            hit = "punctuation"
                    if hit == "wording":
                        self.add(
                            severity="wording", book=book, ref=f"{book} {ch}:{verses_tok}",
                            file=file, field=f"{field}.segments[{i}].text",
                            app=src, bsb=official_seg,
                            message="Segment text is not found in the official BSB verses it names",
                        )
                    elif hit == "punctuation":
                        self.add(
                            severity="punctuation", book=book, ref=f"{book} {ch}:{verses_tok}",
                            file=file, field=f"{field}.segments[{i}].text",
                            app=src, bsb=official_seg,
                            message="Segment text matches BSB words but punctuation/quote marks differ",
                        )
                if seg.get("quoted") and speaker and official_seg:
                    restored = segment_source_text(seg)
                    prev = self.bible.verse(book, int(ch), vnums[0] - 1) if vnums and vnums[0] > 1 else ""
                    window = " ".join(p for p in (prev, official_seg) if p)
                    hay = nfc(window)
                    needle = nfc(restored).strip()
                    idx = hay.find(needle)
                    if idx == -1:
                        idx = hay.find(nfc(seg.get("text") or "").strip())
                    if idx != -1:
                        expected = expected_speaker_before(hay, idx, aliases, book)
                        if (
                            expected and is_named_person(expected)
                            and not speakers_compatible(speaker, expected, book)
                            and not self.group_subject_includes(hay, idx, speaker, expected)
                            and not self.clause_names_speaker(speaker, expected, book, aliases, f"{book} {ch}")
                        ):
                            serious = {norm_id(speaker), norm_id(expected)} & {"jesus", "the_lord", "god"}
                            if serious or (norm_id(expected) not in {"crowd", "people", "them", "they"}):
                                self.add(
                                    severity="attribution", book=book, ref=f"{book} {ch}:{verses_tok}",
                                    file=file, field=f"{field}.segments[{i}].speaker",
                                    app=speaker, bsb=expected,
                                    message=(
                                        f"Segment speaker is {speaker!r}, but official BSB introduces "
                                        f"this quote as {expected!r}"
                                    ),
                                )
                        if expected and speaker in {"", "narrator"}:
                            exp = norm_id(expected)
                            if exp in {"jesus", "the_lord"}:
                                self.add(
                                    severity="attribution", book=book, ref=f"{book} {ch}:{verses_tok}",
                                    file=file, field=f"{field}.segments[{i}].speaker",
                                    app=speaker or "narrator", bsb=expected,
                                    message=(
                                        f"Official BSB introduces this as {expected!r} speech, "
                                        f"but the segment is assigned to {speaker or 'narrator'!r} "
                                        f"(Jesus/LORD words should be marked for bold-blue styling)"
                                    ),
                                )

    def group_subject_includes(self, hay: str, idx: int, speaker: str, expected: str) -> bool:
        """A group speaker id (eastern_tribes, ...) may voice a quote introduced by a compound subject
        such as "Then the Reubenites, the Gadites, and the half-tribe of Manasseh answered ...:".
        The name regex keeps only the last member ("Manasseh"); if the assigned group id names that
        kind of group and the clause lists several parties joined by "and", it is not a mismatch."""
        sid = norm_id(speaker)
        if not re.search(r"(^|_)(tribes|people|israelites|spies|elders|leaders|messengers|group)(_|$)", sid):
            return False
        prefix = hay[:idx]
        last_close = max(prefix.rfind(CLOSE_Q), prefix.rfind('"'))
        if last_close != -1:
            prefix = prefix[last_close + 1:]
        last_period = prefix.rfind(".")
        if last_period != -1:
            prefix = prefix[last_period + 1:]
        if " and " not in prefix or "," not in prefix:
            return False
        return norm_id(expected) in {norm_id(w) for w in re.findall(r"[A-Z][\w'-]+", prefix)}

    def clause_names_speaker(self, speaker: str, expected: str, book: str, aliases: dict[str, str], where: str) -> bool:
        """Co-speakers and disambiguated names.

        - Compound subjects ("Peter and John replied", "Paul and Barnabas answered", "Peter, James,
          John, and Andrew asked"): any named co-speaker, or a group label such as 'disciples', fits.
        - "John" in Acts is John the apostle, not John the Baptist; "Simon" in Acts 8 is Simon the
          sorcerer, not Simon Peter.
        """
        clause = _LAST_ATTRIB_CLAUSE[0] or ""
        sid = norm_id(speaker)
        names = re.findall(r"[A-Z][\w’'-]+", clause)
        compound = (" and " in clause) or (clause.count(",") >= 1 and " and " in clause)
        if book == "Acts" and expected == "john_baptist" and re.search(r"\bJohn\b", clause) and "Baptist" not in clause:
            if sid in {"john", "john_apostle", "beloved_disciple", "peter", "disciples", "the_disciples", "apostles"}:
                return True
        m = re.search(r"Acts (\d+)", where)
        if book == "Acts" and m and m.group(1) == "8" and expected == "peter" and re.search(r"\bSimon\b", clause) and "Peter" not in clause:
            if sid in {"simon", "simon_magus", "simon_the_sorcerer"}:
                return True
        if not compound:
            return False
        resolved = set()
        for n in names:
            r = resolve_attrib_name(n, aliases, book)
            if r:
                resolved.add(norm_id(r))
            resolved.add(norm_id(n))
        if sid in resolved:
            return True
        # group labels for a compound subject
        if re.search(r"(^|_)(disciples|apostles|companions|brothers)(_|$)", sid):
            return True
        # assigned id lists several people: peter_and_john
        parts = [x for x in sid.split("_") if x and x != "and"]
        if any(part in resolved for part in parts) and "and" in sid.split("_"):
            return True
        return False

    def check_trivia_file(self, path: Path, data: Any) -> None:
        """Quiz files, checked string by string (never on the serialized blob, where a BSB quote that
        ends a verse without a closing quote mark, e.g. John 7:37 / 21:17, would run on into the next
        JSON fields).

        - References in any string are checked as before.
        - proof.quote is compared with the official BSB verses it cites (hard wording error if not found).
        - Curly-quoted fragments are checked against the BSB, except wrong answer options (distractors),
          which are deliberately not Scripture, and one-word scare quotes in explanations (e.g. "chance").
        """
        file = rel(self.repo, path)
        hint = canonical_book(book_from_filename(path.name)) or ""
        slug = path.stem

        def walk(node: Any, where: str) -> Iterator[tuple[str, str]]:
            if isinstance(node, dict):
                for k, v in node.items():
                    yield from walk(v, f"{where}.{k}" if where else str(k))
            elif isinstance(node, list):
                for i, v in enumerate(node):
                    yield from walk(v, f"{where}[{i}]")
            elif isinstance(node, str):
                yield where, node

        for where, text in walk(data, ""):
            self.check_free_text_refs(text, hint, file, where or "json")

        def check_questions(questions: Any, base: str) -> None:
            if not isinstance(questions, list):
                return
            for qi, q in enumerate(questions):
                if not isinstance(q, dict):
                    continue
                qid = q.get("id") or f"{base}[{qi}]"
                ref = q.get("reference") or ""
                ranges = parse_reference(ref, self.bible).ranges if ref else []
                proof = q.get("proof")
                if isinstance(proof, dict) and isinstance(proof.get("quote"), str) and ranges:
                    book = ranges[0].book
                    try:
                        ch = int(proof.get("chapter"))
                        a = int(proof.get("verseStart"))
                        b = int(proof.get("verseEnd", a))
                    except (TypeError, ValueError):
                        ch = a = b = None
                    if ch is not None:
                        official = " ".join(filter(None, (self.bible.verse(book, ch, v) for v in range(a, b + 1))))
                        self.stats_for(book).quoted_verses += 1
                        hit = is_substring_match(proof["quote"], official) if official else "wording"
                        if hit == "wording":
                            self.add(
                                severity="wording", book=book, ref=f"{book} {ch}:{a}" + (f"-{b}" if b != a else ""),
                                file=file, field=f"{qid}.proof.quote", app=proof["quote"], bsb=official,
                                message="Quiz proof quote is not word-for-word official BSB for the verses it cites",
                            )
                options = q.get("options") if isinstance(q.get("options"), list) else []
                answer = q.get("answer")
                for oi, opt in enumerate(options):
                    if not isinstance(opt, str):
                        continue
                    if isinstance(answer, int) and oi != answer:
                        continue  # distractor: intentionally not Scripture
                    for m in CURLY_SPAN.finditer(opt):
                        self.compare_fragment(m.group(1), ranges, hint, file, f"{qid}.options[{oi}]", ref)
                for key in ("question", "why", "explanation"):
                    val = q.get(key)
                    if not isinstance(val, str):
                        continue
                    for m in CURLY_SPAN.finditer(val):
                        frag = m.group(1)
                        if key != "question" and len(words_only(frag).split()) <= 1:
                            self.stats_for(hint or "Unknown").quoted_fragments += 1
                            continue  # scare quotes around a single ordinary word
                        # Explanations often quote a neighbouring verse on purpose ("..." (49:5));
                        # check the words against the BSB without requiring the question's own verse.
                        self.compare_fragment(frag, [], hint, file, f"{qid}.{key}")

        if isinstance(data, dict):
            check_questions(data.get("questions"), "questions")
            for ci, cp in enumerate(data.get("checkpoints") or []):
                if isinstance(cp, dict):
                    check_questions(cp.get("questions"), f"checkpoints[{ci}].questions")
            # Any other strings (titles, intros) keep the plain curly-quote check.
            for where, text in walk({k: v for k, v in data.items() if k not in {"questions", "checkpoints"}}, ""):
                self.check_curly_quotes(text, [], hint, file, where or "json")

    def check_narration_file(self, path: Path, data: dict[str, Any]) -> None:
        book_hint = canonical_book(data.get("book") or book_from_filename(path.name)) or ""
        scenes = data.get("scenes") or []
        if not scenes:
            return
        file = rel(self.repo, path)
        for i, scene in enumerate(scenes):
            if not isinstance(scene, dict):
                continue
            passage = scene.get("passage") or ""
            segs = scene.get("segments") or []
            sid = scene.get("sceneId") or scene.get("id") or f"scenes[{i}]"
            default_ch = None
            parsed = parse_reference(passage, self.bible) if passage else None
            if parsed and parsed.ok:
                default_ch = parsed.ranges[0].start_chapter
                book_hint = parsed.ranges[0].book
            self.check_segments(segs, passage, file, sid, book_hint, default_ch)

    def check_audio_file(self, path: Path, data: dict[str, Any]) -> None:
        file = rel(self.repo, path)
        for bucket in ("entries", "chapters", "scenes"):
            rows = data.get(bucket) or []
            if not isinstance(rows, list):
                continue
            for i, row in enumerate(rows):
                if not isinstance(row, dict) or not row.get("segments"):
                    continue
                trans = (row.get("translation") or "bsb").lower()
                if trans not in {"bsb", "berean", "berean standard bible", ""}:
                    continue
                passage = row.get("passage") or ""
                field = row.get("id") or f"{bucket}[{i}]"
                book_hint = ""
                default_ch = None
                if passage:
                    parsed = parse_reference(passage, self.bible)
                    if parsed.ok:
                        book_hint = parsed.ranges[0].book
                        default_ch = parsed.ranges[0].start_chapter
                self.check_segments(row["segments"], passage, file, field, book_hint, default_ch)

    def check_books_catalog(self, path: Path, data: dict[str, Any]) -> None:
        file = rel(self.repo, path)
        books = data.get("books") or {}
        if not isinstance(books, dict):
            return
        for name, payload in books.items():
            book = canonical_book(name)
            if not book:
                self.add(
                    severity="reference", book=name, ref=name, file=file, field="books",
                    app=name, message=f"Catalog book name {name!r} is not an official BSB book",
                )
                continue
            self.stats_for(book).references += 1
            if isinstance(payload, dict):
                for field_name, val in payload.items():
                    if isinstance(val, str):
                        self.check_curly_quotes(val, [], book, file, f"books.{name}.{field_name}")
                        self.check_free_text_refs(val, book, file, f"books.{name}.{field_name}")
                    elif isinstance(val, list):
                        for i, item in enumerate(val):
                            if isinstance(item, str):
                                self.check_curly_quotes(item, [], book, file, f"books.{name}.{field_name}[{i}]")
                                self.check_free_text_refs(item, book, file, f"books.{name}.{field_name}[{i}]")

    def check_objectives(self, path: Path, data: dict[str, Any]) -> None:
        file = rel(self.repo, path)
        objs = data.get("objectives") or {}
        if not isinstance(objs, dict):
            return
        for oid, obj in objs.items():
            if not isinstance(obj, dict):
                continue
            raw = obj.get("passage") or obj.get("passageRef") or obj.get("reference") or ""
            ranges = self.check_structured_ref(raw, "", file, f"objectives.{oid}.ref") if raw else []
            for field_name, val in obj.items():
                if isinstance(val, str):
                    self.check_curly_quotes(val, ranges, "", file, f"objectives.{oid}.{field_name}", raw)
                    self.check_free_text_refs(val, "", file, f"objectives.{oid}.{field_name}")

    def check_versification_table(self) -> None:
        path = self.repo / "src" / "lib" / "bible" / "books.ts"
        if not path.exists():
            return
        text = path.read_text(encoding="utf-8")
        for m in re.finditer(
            r'name:\s*"([^"]+)"\s*,\s*aliases:\s*\[.*?\]\s*,\s*chapterVerses:\s*\[([^\]]+)\]',
            text,
            re.S,
        ):
            name, nums = m.group(1), m.group(2)
            book = canonical_book(name)
            counts = [int(x) for x in nums.split(",") if x.strip()]
            if not book:
                self.add(
                    severity="reference", book=name, ref=name, file=rel(self.repo, path),
                    field="BOOKS", app=name,
                    message=f"Verse-count table uses book name {name!r}, which is not official BSB",
                )
                continue
            official = self.bible.counts_for(book)
            if counts != official:
                diffs = []
                for i in range(max(len(counts), len(official))):
                    a = counts[i] if i < len(counts) else None
                    b = official[i] if i < len(official) else None
                    if a != b:
                        diffs.append(f"ch {i+1}: app={a} BSB={b}")
                self.add(
                    severity="reference", book=book, ref=book, file=rel(self.repo, path),
                    field="chapterVerses",
                    app=",".join(map(str, counts)),
                    bsb=",".join(map(str, official)),
                    message=(
                        "App verse-count table (ESV versification comment) differs from official BSB: "
                        + "; ".join(diffs[:12])
                        + (f" (+{len(diffs)-12} more)" if len(diffs) > 12 else "")
                    ),
                )

    def check_reading_plan(self) -> None:
        for rel_path in ("src/lib/readingPlan.ts", "src/lib/readingPlanStorage.ts"):
            path = self.repo / rel_path
            if not path.exists():
                continue
            text = path.read_text(encoding="utf-8")
            self.check_free_text_refs(text, "", rel(self.repo, path), "source")
            for m in re.finditer(r'["\']([1-3] )?([A-Z][a-z]+(?: [A-Z][a-z]+){0,3})["\']', text):
                name = (m.group(1) or "") + m.group(2)
                book = canonical_book(name)
                if book:
                    self.stats_for(book).references += 1

    def run(self) -> None:
        data_root = self.repo / "src" / "data"
        if not data_root.is_dir():
            return
        for path in sorted(iter_json_files(self.repo)):
            name = path.name
            rel_path = rel(self.repo, path)
            if path.parent.name == "translations" or re.match(r"^(kjv|web|asv)-", name):
                continue
            try:
                data = load_json(path)
            except Exception as exc:
                self.add(
                    severity="reference", book="Unknown", ref="", file=rel_path, field="json",
                    message=f"Could not parse JSON: {exc}",
                )
                continue
            if name.startswith("bsb-") or path.parent.name == "bsb-stub":
                if isinstance(data, dict):
                    self.check_bsb_json(path, data)
            elif name == "votd-verses.json":
                if isinstance(data, dict):
                    self.check_votd(path, data)
            elif name == "scenes.json" or path.parent.name == "ot-scenes":
                scenes = data.get("scenes") if isinstance(data, dict) else data
                if isinstance(scenes, list):
                    hint = book_from_filename(path.name) or ""
                    self.check_scene_rows(path, scenes, hint or "")
            elif path.parent.name in {"cards", "cast"}:
                if isinstance(data, dict):
                    self.check_cards_or_cast(path, data, path.parent.name)
            elif path.parent.name == "books" and name.endswith(".json"):
                if isinstance(data, dict):
                    self.check_book_index(path, data)
            elif name == "books.json":
                if isinstance(data, dict):
                    self.check_books_catalog(path, data)
            elif name == "maps.json" or path.parent.name == "maps":
                if isinstance(data, dict):
                    self.check_maps(path, data, book_from_filename(path.name) or "")
            elif path.parent.name == "reflections":
                if isinstance(data, dict):
                    self.check_reflections(path, data)
            elif path.parent.name == "narration-scripts":
                if isinstance(data, dict):
                    self.check_narration_file(path, data)
            elif name in {"audio.json", "ot-book-audio.json", "john-segment-audio.json", "john-jesus-audio.json"}:
                if isinstance(data, dict):
                    self.check_audio_file(path, data)
            elif name == "objectives.json":
                if isinstance(data, dict):
                    self.check_objectives(path, data)
            elif path.parent.name == "trivia":
                if isinstance(data, (dict, list)):
                    self.check_trivia_file(path, data)
            else:
                if isinstance(data, (dict, list)):
                    blob = json.dumps(data, ensure_ascii=False)
                    hint = book_from_filename(path.name) or ""
                    self.check_free_text_refs(blob, hint, rel_path, "json")
                    for m in CURLY_SPAN.finditer(blob):
                        # Archaeological inscription titles (Tel Dan Stele "House of David") are not Scripture quotes.
                        if name == "in-history.json" and words_only(m.group(1)) == "house of david":
                            continue
                        self.compare_fragment(m.group(1), [], hint, rel_path, "json")
        self.check_versification_table()
        self.check_reading_plan()
        for st in self.stats.values():
            if st.bundled_verses > 0:
                st.stub = False
        seen: set[tuple[str, ...]] = set()
        unique: list[Finding] = []
        for f in self.findings:
            key = (f.severity, f.book, f.ref, f.file, f.app, f.bsb, f.message)
            if key in seen:
                continue
            seen.add(key)
            unique.append(f)
        self.findings = unique


def findings_by_book(findings: list[Finding]) -> dict[str, list[Finding]]:
    out: dict[str, list[Finding]] = defaultdict(list)
    for f in findings:
        out[f.book].append(f)
    return out


def severity_counts(findings: list[Finding]) -> dict[str, int]:
    c = Counter(f.severity for f in findings)
    return {k: c.get(k, 0) for k in ("wording", "reference", "attribution", "punctuation")}


def render_md(bible: Bible, runs: list[tuple[RepoMeta, Checker]], generated: str) -> str:
    lines: list[str] = []
    lines.append("# Emmaus scripture-accuracy report")
    lines.append("")
    lines.append(f"Generated: {generated}")
    lines.append("")
    lines.append("## Official BSB source of truth")
    lines.append("")
    lines.append(f"- URL: {OFFICIAL_BSB_URL}")
    lines.append(f"- Local cache: `{bible.source}`")
    lines.append(f"- SHA-256: `{bible.sha256}`")
    lines.append(f"- Books: {len(CANONICAL_BOOKS)} · Verses: {bible.total_verses()}")
    lines.append("- The app’s own `src/data/bsb-*.json` files were compared against this copy and were not used as the reference.")
    lines.append("")
    all_findings = [f for _, ck in runs for f in ck.findings]
    counts = severity_counts(all_findings)
    lines.append("## Totals")
    lines.append("")
    lines.append(
        f"- Hard mismatches: **{counts['wording']} wording**, **{counts['reference']} reference**, "
        f"**{counts['attribution']} attribution**"
    )
    lines.append(f"- Punctuation / quote-mark only: **{counts['punctuation']}**")
    lines.append(f"- Findings overall: **{len(all_findings)}**")
    lines.append("")
    lines.append(
        "Severity key: `wording` = BSB wording was altered or does not match; "
        "`reference` = book/chapter/verse is wrong, missing, or does not exist; "
        "`attribution` = speaker / Jesus-or-LORD marking looks wrong; "
        "`punctuation` = words match official BSB, only punctuation or quotation marks differ."
    )
    lines.append("")

    # Cross-checkout unique findings (same issue often repeats on shared Genesis/John data).
    uniq: dict[tuple[str, ...], Finding] = {}
    seen_in: dict[tuple[str, ...], list[str]] = {}
    for meta, ck in runs:
        label = f"{meta.branch}@{meta.commit}"
        for f in ck.findings:
            key = (f.severity, f.book, f.ref, f.file, f.app, f.bsb, f.message)
            uniq.setdefault(key, f)
            seen_in.setdefault(key, [])
            if label not in seen_in[key]:
                seen_in[key].append(label)
    unique_findings = list(uniq.values())
    lines.append("## Unique findings (deduped across checkouts)")
    lines.append("")
    uc = severity_counts(unique_findings)
    lines.append(
        f"- **{uc['wording']} wording**, **{uc['reference']} reference**, "
        f"**{uc['attribution']} attribution**, **{uc['punctuation']} punctuation-only** "
        f"({len(unique_findings)} unique issues)."
    )
    lines.append("")
    for f in unique_findings:
        key = (f.severity, f.book, f.ref, f.file, f.app, f.bsb, f.message)
        where = ", ".join(seen_in[key][:6])
        if len(seen_in[key]) > 6:
            where += f" (+{len(seen_in[key])-6} more)"
        lines.append(f"- **[{f.severity}]** {f.book} {f.ref} — `{f.file}` · {f.field}")
        lines.append(f"  - {f.message}")
        if f.app:
            app_show = f.app if len(f.app) <= 400 else f.app[:400] + "…"
            lines.append(f"  - App: {app_show}")
        if f.bsb:
            bsb_show = f.bsb if len(f.bsb) <= 400 else f.bsb[:400] + "…"
            lines.append(f"  - BSB: {bsb_show}")
        lines.append(f"  - Seen in: {where}")
    lines.append("")

    for meta, ck in runs:
        lines.append(f"## Checkout `{meta.path}`")
        lines.append("")
        lines.append(f"- Branch: `{meta.branch}`")
        lines.append(f"- Commit: `{meta.commit}` — {meta.subject}")
        lines.append("")
        books = sorted(
            ck.stats.values(),
            key=lambda s: (s.stub, CANONICAL_BOOKS.index(s.book) if s.book in CANONICAL_BOOKS else 99, s.book),
        )
        if not books:
            lines.append("_No scripture data found in `src/data`._")
            lines.append("")
            continue
        by_book = findings_by_book(ck.findings)
        for st in books:
            tag = " (stub — registered but no bundled chapters yet)" if st.stub else ""
            lines.append(f"### {st.book}{tag}")
            lines.append("")
            lines.append(
                f"Checked: **{st.references}** references, **{st.quoted_verses}** quoted verses/passages, "
                f"**{st.quoted_fragments}** curly-quoted fragments, **{st.attributions}** speaker attributions, "
                f"**{st.bundled_verses}** bundled BSB verses."
            )
            hits = by_book.get(st.book, [])
            if not hits:
                lines.append("")
                lines.append("No mismatches.")
                lines.append("")
                continue
            sc = severity_counts(hits)
            lines.append(
                f"Mismatches: {sc['wording']} wording, {sc['reference']} reference, "
                f"{sc['attribution']} attribution, {sc['punctuation']} punctuation-only."
            )
            lines.append("")
            for f in hits:
                lines.append(f"- **[{f.severity}]** {f.ref or st.book} — `{f.file}` · {f.field}")
                lines.append(f"  - {f.message}")
                if f.app:
                    app_show = f.app if len(f.app) <= 400 else f.app[:400] + "…"
                    lines.append(f"  - App: {app_show}")
                if f.bsb:
                    bsb_show = f.bsb if len(f.bsb) <= 400 else f.bsb[:400] + "…"
                    lines.append(f"  - BSB: {bsb_show}")
            lines.append("")
        extras = [f for f in ck.findings if f.book not in ck.stats]
        if extras:
            lines.append("### Other")
            lines.append("")
            for f in extras:
                lines.append(f"- **[{f.severity}]** {f.book} {f.ref} — `{f.file}` · {f.message}")
            lines.append("")
    return "\n".join(lines) + "\n"


def run_one(repo: Path, bible: Bible) -> Checker:
    meta = git_meta(repo)
    ck = Checker(repo, bible, meta)
    ck.run()
    return ck


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description="Check Emmaus scripture data against official BSB")
    p.add_argument("--repo", action="append", dest="repos", metavar="PATH",
                   help="App checkout to check (repeatable)")
    p.add_argument("--bsb", default=str(DEFAULT_BSB), help="Path to official bsb.txt")
    p.add_argument("--json", help="Write JSON report to this path (or '-' for stdout)")
    p.add_argument("--md", help="Write Markdown report to this path")
    p.add_argument("--fail-on-hard", action="store_true",
                   help="Exit 1 if any wording/reference/attribution findings exist")
    args = p.parse_args(argv)

    repos = [Path(r).resolve() for r in (args.repos or ["."])]
    bsb_path = Path(args.bsb)
    if not bsb_path.is_file():
        print(
            f"Official BSB not found at {bsb_path}. Fetch it with:\n"
            f"  curl -fsSL -o {bsb_path} {OFFICIAL_BSB_URL}",
            file=sys.stderr,
        )
        return 2
    bible = load_bible(bsb_path)

    runs: list[tuple[RepoMeta, Checker]] = []
    for repo in repos:
        if not repo.is_dir():
            print(f"Skipping missing repo {repo}", file=sys.stderr)
            continue
        ck = run_one(repo, bible)
        runs.append((ck.meta, ck))

    import datetime
    generated = datetime.datetime.now().strftime("%Y-%m-%d %I:%M %p America/Chicago")

    report = {
        "generated": generated,
        "bsb": {
            "url": OFFICIAL_BSB_URL,
            "path": str(bible.source),
            "sha256": bible.sha256,
            "books": 66,
            "verses": bible.total_verses(),
        },
        "repos": [
            {
                "path": str(meta.path),
                "branch": meta.branch,
                "commit": meta.commit,
                "subject": meta.subject,
                "stats": {k: asdict(v) for k, v in ck.stats.items()},
                "findings": [f.as_dict() for f in ck.findings],
            }
            for meta, ck in runs
        ],
        "findings": [f.as_dict() for _, ck in runs for f in ck.findings],
        "totals": severity_counts([f for _, ck in runs for f in ck.findings]),
    }

    md = render_md(bible, runs, generated)

    if args.json:
        payload = json.dumps(report, ensure_ascii=False, indent=2)
        if args.json == "-":
            sys.stdout.write(payload if payload.endswith("\n") else payload + "\n")
        else:
            Path(args.json).write_text(payload + "\n", encoding="utf-8")

    if args.md:
        Path(args.md).write_text(md, encoding="utf-8")
    elif not args.json:
        sys.stdout.write(md)

    hard = report["totals"]["wording"] + report["totals"]["reference"] + report["totals"]["attribution"]
    if args.fail_on_hard and hard:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
