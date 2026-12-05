#!/usr/bin/env python3
"""Extract the curated Verse of the Day pool from the official public-domain BSB text.

Source: https://bereanbible.com/bsb.txt
The Berean Standard Bible is dedicated to the public domain.
Verse text is copied verbatim (trailing CR/LF/tabs stripped only). Quote marks are kept.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

SOURCE_URL = "https://bereanbible.com/bsb.txt"
VENDOR = Path(__file__).resolve().parent / "vendor" / "bsb.txt"
OUT = Path(__file__).resolve().parent.parent / "src" / "data" / "votd-verses.json"

# Curated standalone verses (and a few short ranges that form one complete unit).
# Chosen to read well on their own: no genealogy lists, no mid-sentence fragments.
REFS = [
    # Genesis
    "Genesis 1:1", "Genesis 1:3", "Genesis 1:27", "Genesis 1:31", "Genesis 2:3",
    "Genesis 2:18", "Genesis 2:24", "Genesis 3:15", "Genesis 6:8", "Genesis 8:22",
    "Genesis 9:13", "Genesis 12:2", "Genesis 12:3", "Genesis 15:6", "Genesis 22:14",
    "Genesis 28:15", "Genesis 50:20",
    # Exodus
    "Exodus 3:14", "Exodus 14:14", "Exodus 15:2", "Exodus 15:11", "Exodus 15:13", "Exodus 20:3",
    "Exodus 19:5", "Exodus 20:2", "Exodus 33:14", "Exodus 34:6-7",
    # Leviticus
    "Leviticus 11:45", "Leviticus 19:2", "Leviticus 19:18", "Leviticus 20:26", "Leviticus 26:12",
    # Numbers
    "Numbers 6:24-26", "Numbers 23:19",
    # Deuteronomy
    "Deuteronomy 4:29", "Deuteronomy 6:4", "Deuteronomy 6:5", "Deuteronomy 6:6",
    "Deuteronomy 6:7", "Deuteronomy 7:9", "Deuteronomy 8:3", "Deuteronomy 10:12-13",
    "Deuteronomy 30:19-20", "Deuteronomy 31:6", "Deuteronomy 31:8", "Deuteronomy 33:27",
    # Joshua
    "Joshua 1:8", "Joshua 1:9", "Joshua 21:45", "Joshua 23:14", "Joshua 24:15",
    # Judges / Ruth
    "Judges 6:12", "Ruth 1:16", "Ruth 2:12",
    # 1–2 Samuel
    "1 Samuel 2:2", "1 Samuel 12:24", "1 Samuel 15:22", "1 Samuel 16:7", "1 Samuel 17:47",
    "2 Samuel 7:16", "2 Samuel 7:22", "2 Samuel 22:2", "2 Samuel 22:31",
    # 1–2 Kings
    "1 Kings 8:27", "1 Kings 8:56", "1 Kings 18:21", "1 Kings 18:39",
    "2 Kings 6:16", "2 Kings 19:15",
    # Chronicles, Ezra, Nehemiah, Esther
    "1 Chronicles 16:11", "1 Chronicles 16:34", "1 Chronicles 29:11",
    "2 Chronicles 7:15", "2 Chronicles 15:7", "2 Chronicles 16:9", "2 Chronicles 20:15",
    "Ezra 3:11", "Ezra 7:10",
    "Nehemiah 8:10", "Nehemiah 9:6", "Nehemiah 9:17",
    "Esther 4:14",
    # Job
    "Job 12:13", "Job 19:25", "Job 23:10", "Job 28:28", "Job 42:2",
    # Psalms
    "Psalm 1:1", "Psalm 1:2", "Psalm 8:1", "Psalm 9:1", "Psalm 16:8", "Psalm 16:11",
    "Psalm 18:2", "Psalm 19:1", "Psalm 19:14", "Psalm 23:1", "Psalm 23:4", "Psalm 24:1",
    "Psalm 25:4", "Psalm 27:1", "Psalm 27:14", "Psalm 29:2", "Psalm 30:5", "Psalm 31:24",
    "Psalm 32:1", "Psalm 33:4", "Psalm 34:8", "Psalm 34:18", "Psalm 36:5", "Psalm 37:4",
    "Psalm 37:5", "Psalm 40:1", "Psalm 42:1", "Psalm 46:1", "Psalm 46:10", "Psalm 51:10",
    "Psalm 55:22", "Psalm 56:3", "Psalm 62:1", "Psalm 63:1", "Psalm 67:1", "Psalm 73:26",
    "Psalm 84:11", "Psalm 86:5", "Psalm 90:2", "Psalm 90:12", "Psalm 91:1", "Psalm 91:2",
    "Psalm 91:4", "Psalm 95:1", "Psalm 96:1", "Psalm 100:1", "Psalm 100:4", "Psalm 100:5",
    "Psalm 103:1", "Psalm 103:8", "Psalm 103:12", "Psalm 107:1", "Psalm 111:10",
    "Psalm 118:1", "Psalm 118:24", "Psalm 119:11", "Psalm 119:105", "Psalm 121:1",
    "Psalm 121:2", "Psalm 121:7", "Psalm 121:8", "Psalm 126:3", "Psalm 126:5",
    "Psalm 127:1", "Psalm 130:5", "Psalm 133:1", "Psalm 136:1", "Psalm 139:14",
    "Psalm 139:23", "Psalm 145:3", "Psalm 145:8", "Psalm 145:18", "Psalm 147:3",
    "Psalm 150:6",
    # Proverbs / Ecclesiastes / Song
    "Proverbs 1:7", "Proverbs 3:5-6", "Proverbs 4:23", "Proverbs 9:10",
    "Proverbs 10:12", "Proverbs 11:25", "Proverbs 15:1", "Proverbs 16:3", "Proverbs 16:9",
    "Proverbs 17:17", "Proverbs 18:10", "Proverbs 18:21", "Proverbs 19:21", "Proverbs 22:6",
    "Proverbs 27:1", "Proverbs 27:17", "Proverbs 31:8", "Proverbs 31:30",
    "Ecclesiastes 3:1", "Ecclesiastes 3:11", "Ecclesiastes 4:12", "Ecclesiastes 12:13",
    "Song of Solomon 8:6", "Song of Solomon 8:7",
    # Isaiah
    "Isaiah 6:8", "Isaiah 7:14", "Isaiah 9:2", "Isaiah 9:6", "Isaiah 12:2", "Isaiah 26:3",
    "Isaiah 40:8", "Isaiah 40:28", "Isaiah 40:31", "Isaiah 41:10", "Isaiah 41:13",
    "Isaiah 43:1", "Isaiah 43:2", "Isaiah 43:19", "Isaiah 53:5", "Isaiah 53:6",
    "Isaiah 55:6", "Isaiah 55:8", "Isaiah 55:9", "Isaiah 55:10-11", "Isaiah 61:1",
    # Jeremiah / Lamentations
    "Jeremiah 1:5", "Jeremiah 6:16", "Jeremiah 9:24", "Jeremiah 17:7", "Jeremiah 29:11",
    "Jeremiah 29:13", "Jeremiah 31:3", "Jeremiah 31:33", "Jeremiah 32:17", "Jeremiah 33:3",
    "Lamentations 3:22", "Lamentations 3:23", "Lamentations 3:24",
    # Ezekiel / Daniel
    "Ezekiel 11:19-20", "Ezekiel 34:11", "Ezekiel 36:26",
    "Daniel 2:21", "Daniel 6:26", "Daniel 9:9",
    # Minor prophets
    "Hosea 6:6", "Hosea 14:9",
    "Joel 2:13", "Joel 2:32",
    "Amos 5:8", "Amos 5:24",
    "Obadiah 1:15",
    "Jonah 2:9",
    "Micah 5:2", "Micah 6:8", "Micah 7:18",
    "Nahum 1:7",
    "Habakkuk 2:4", "Habakkuk 2:14", "Habakkuk 3:19",
    "Zephaniah 3:17",
    "Haggai 2:9",
    "Zechariah 4:6", "Zechariah 9:9",
    "Malachi 3:6", "Malachi 3:10", "Malachi 4:2",
    # Matthew
    "Matthew 4:4", "Matthew 5:3", "Matthew 5:4", "Matthew 5:5", "Matthew 5:6",
    "Matthew 5:7", "Matthew 5:8", "Matthew 5:9", "Matthew 5:14", "Matthew 5:16",
    "Matthew 6:9-13", "Matthew 6:21", "Matthew 6:33", "Matthew 6:34", "Matthew 7:7",
    "Matthew 7:12", "Matthew 11:28", "Matthew 16:24", "Matthew 19:14", "Matthew 19:26",
    "Matthew 22:37", "Matthew 22:39", "Matthew 24:35", "Matthew 28:6", "Matthew 28:18",
    "Matthew 28:19-20",
    # Mark
    "Mark 1:15", "Mark 8:36", "Mark 9:23", "Mark 10:14", "Mark 10:27", "Mark 10:45",
    "Mark 11:24", "Mark 12:30", "Mark 12:31", "Mark 16:15",
    # Luke
    "Luke 1:37", "Luke 1:46-47", "Luke 2:10", "Luke 2:11", "Luke 2:14", "Luke 6:31",
    "Luke 6:36", "Luke 11:9", "Luke 12:32", "Luke 19:10", "Luke 24:6",
    # John
    "John 1:1", "John 1:4", "John 1:5", "John 1:12", "John 1:14", "John 3:16",
    "John 3:17", "John 4:24", "John 6:35", "John 8:12", "John 8:32", "John 10:10",
    "John 10:11", "John 11:25", "John 11:35", "John 13:34", "John 14:1", "John 14:6",
    "John 14:27", "John 15:5", "John 15:13", "John 16:33", "John 17:3", "John 20:29",
    "John 20:31",
    # Acts
    "Acts 1:8", "Acts 2:21", "Acts 4:12", "Acts 16:31", "Acts 17:28", "Acts 20:35",
    # Romans
    "Romans 1:16", "Romans 3:23-24", "Romans 5:1-2", "Romans 5:8", "Romans 6:23",
    "Romans 8:1", "Romans 8:18", "Romans 8:28", "Romans 8:31", "Romans 8:37",
    "Romans 8:38-39", "Romans 10:9-10", "Romans 10:13", "Romans 10:17",
    "Romans 12:2", "Romans 12:12", "Romans 12:21", "Romans 15:13",
    # Corinthians
    "1 Corinthians 1:18", "1 Corinthians 2:9", "1 Corinthians 10:13", "1 Corinthians 10:31",
    "1 Corinthians 13:4", "1 Corinthians 13:13", "1 Corinthians 15:57", "1 Corinthians 15:58",
    "1 Corinthians 16:14",
    "2 Corinthians 1:3-4", "2 Corinthians 3:17", "2 Corinthians 4:16", "2 Corinthians 4:18",
    "2 Corinthians 5:7", "2 Corinthians 5:17", "2 Corinthians 5:21", "2 Corinthians 9:7",
    "2 Corinthians 12:9",
    # Galatians – Colossians
    "Galatians 2:20", "Galatians 3:28", "Galatians 5:22-23", "Galatians 6:2",
    "Galatians 6:9",
    "Ephesians 2:8-9", "Ephesians 2:10", "Ephesians 3:20-21", "Ephesians 4:32",
    "Ephesians 6:10",
    "Philippians 1:21", "Philippians 2:3", "Philippians 4:4", "Philippians 4:6",
    "Philippians 4:7", "Philippians 4:8", "Philippians 4:13", "Philippians 4:19",
    "Colossians 3:2", "Colossians 3:16", "Colossians 3:17", "Colossians 3:23-24",
    # Thessalonians – Philemon
    "1 Thessalonians 5:16", "1 Thessalonians 5:17", "1 Thessalonians 5:18", "1 Thessalonians 5:24",
    "2 Thessalonians 3:3",
    "1 Timothy 1:15", "1 Timothy 2:5-6", "1 Timothy 4:12", "1 Timothy 6:12",
    "2 Timothy 1:7", "2 Timothy 2:15", "2 Timothy 3:16-17", "2 Timothy 4:7",
    "Titus 2:11", "Titus 3:5",
    "Philemon 1:6",
    # Hebrews – Jude
    "Hebrews 4:12", "Hebrews 4:16", "Hebrews 11:1", "Hebrews 11:6", "Hebrews 12:1",
    "Hebrews 12:2", "Hebrews 13:5", "Hebrews 13:8",
    "James 1:5", "James 1:17", "James 1:22", "James 1:27", "James 4:8", "James 5:16",
    "1 Peter 1:3", "1 Peter 2:9", "1 Peter 5:7",
    "2 Peter 1:3", "2 Peter 3:9", "2 Peter 3:18",
    "1 John 1:9", "1 John 3:1", "1 John 4:7", "1 John 4:8", "1 John 4:16", "1 John 4:19",
    "2 John 1:6", "3 John 1:4",
    "Jude 1:24-25",
    # Revelation
    "Revelation 1:8", "Revelation 3:20", "Revelation 4:11", "Revelation 21:3",
    "Revelation 21:4", "Revelation 21:5", "Revelation 22:13", "Revelation 22:17",
]

REF_RE = re.compile(
    r"^(?P<book>(?:[1-3] )?[A-Za-z][A-Za-z ]*?)\s+(?P<chapter>\d+):(?P<start>\d+)(?:-(?:(?P<end_ch>\d+):)?(?P<end>\d+))?$"
)


def parse_bsb(path: Path) -> dict[str, str]:
    table: dict[str, str] = {}
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.rstrip("\r\n")
        if "\t" not in line:
            continue
        ref, text = line.split("\t", 1)
        if re.match(r"^(?:[1-3] )?[A-Za-z]", ref) and ":" in ref:
            table[ref.strip()] = text  # keep internal spaces and punctuation verbatim
    return table


def expand(ref: str) -> list[str]:
    m = REF_RE.match(ref)
    if not m:
        raise SystemExit(f"Cannot parse curated ref: {ref}")
    book = m.group("book")
    ch = int(m.group("chapter"))
    start = int(m.group("start"))
    end_ch = int(m.group("end_ch")) if m.group("end_ch") else ch
    end = int(m.group("end")) if m.group("end") else start
    if end_ch != ch:
        # Only Matthew 6:9-13 style same-chapter or Book ch:v-v. Cross-chapter not used.
        raise SystemExit(f"Cross-chapter ref not supported in extractor: {ref}")
    return [f"{book} {ch}:{v}" for v in range(start, end + 1)]


def main() -> int:
    src = Path(sys.argv[1]) if len(sys.argv) > 1 else VENDOR
    if not src.is_file():
        print(f"Missing BSB source file: {src}", file=sys.stderr)
        return 1
    table = parse_bsb(src)
    verses = []
    seen = set()
    warnings = []
    for ref in REFS:
        if ref in seen:
            raise SystemExit(f"Duplicate curated ref: {ref}")
        seen.add(ref)
        parts = expand(ref)
        texts = []
        for part in parts:
            if part not in table:
                raise SystemExit(f"Ref not found in BSB source: {part}")
            text = table[part]
            if not text.strip():
                raise SystemExit(f"Empty verse text in BSB source: {part}")
            texts.append(text)
        joined = " ".join(texts)
        if joined[0].islower():
            warnings.append(f"Starts lowercase (may need context): {ref}")
        verses.append({"ref": ref, "text": joined})
    if len(verses) < 365:
        raise SystemExit(f"Pool too small: {len(verses)} (need at least 365)")
    # Book coverage
    books = {}
    for item in verses:
        m = REF_RE.match(item["ref"])
        books.setdefault(m.group("book"), 0)
        books[m.group("book")] += 1
    payload = {
        "_source": SOURCE_URL,
        "_note": (
            "Official Berean Standard Bible (BSB) text extracted verbatim from "
            f"{SOURCE_URL}, which is dedicated to the public domain. This is NOT ESV text. "
            "Only trailing line endings were stripped. Quote marks are unchanged. "
            "The pool is a curated set of verses that read well on their own."
        ),
        "translation": "BSB",
        "verses": verses,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {len(verses)} verses to {OUT}")
    print(f"Books represented: {len(books)}")
    missing_expected = []
    print("Counts:", ", ".join(f"{k} {v}" for k, v in books.items()))
    for w in warnings:
        print("WARN:", w)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
