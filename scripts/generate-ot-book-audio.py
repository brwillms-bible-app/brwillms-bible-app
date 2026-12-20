#!/usr/bin/env python3
"""Generate Roger narration clips for OT book synopses. Never prints the API key."""
from __future__ import annotations

import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "public" / "audio" / "ot-books"
USAGE_PATH = ROOT / "public" / "audio" / "ot-books-usage.json"
AUDIO_META = ROOT / "src" / "data" / "ot-book-audio.json"
MODEL = "eleven_multilingual_v2"
VOICE_ID = "CwhRBWXzGAHq8TQ4Fs17"  # Roger (public default)
# Keep the key in memory only; never print it.
KEY = os.environ.get("ELEVENLABS_API_KEY", "").strip()

# Synopses are copied from src/lib/otBooks.ts so this script has no TS build step.
# If you change the TypeScript source of truth, update these strings to match.
BOOKS = [
  ("genesis", "The LORD makes a good world and makes people in His image. When they break trust with Him, He still begins a rescue plan through one family, and He keeps every promise He makes."),
  ("exodus", "The LORD hears His people crying in Egypt and sets them free with a mighty hand. He leads them through the sea, gives them His good commands, and comes to dwell with them."),
  ("leviticus", "The LORD is holy, and He shows His people how to live close to Him. He provides a way for sins to be forgiven and teaches them to treat one another with justice and care."),
  ("numbers", "The LORD leads Israel through the wilderness and stays with them even when they grumble and turn away. He remains faithful, and a new generation is made ready to enter the land."),
  ("deuteronomy", "Before Israel enters the land, Moses reminds them of all the LORD has done. He calls them to love the LORD with all their heart and to walk in His ways, so they will live and be blessed."),
  ("joshua", "The LORD keeps His promise and brings Israel into the land He swore to give them. Joshua leads the people to trust the LORD, and they learn that victory comes from Him, not from their own strength."),
  ("judges", "When Israel forgets the LORD, trouble follows. Again and again He raises up judges to rescue them, showing both how quickly people wander and how patiently the LORD still comes to help."),
  ("ruth", "In hard times, faithful Ruth stays with Naomi and finds shelter under the wings of the LORD. God kindly provides a family and a future, and Ruth becomes part of the line of King David."),
  ("1-samuel", "Israel asks for a king, and the LORD gives them Saul, then chooses David, a shepherd after His heart. The LORD looks at the heart, and He begins to shape a king who will trust Him."),
  ("2-samuel", "David becomes king, and the LORD promises that a lasting kingdom will come from his family. David sins and is forgiven, and we see that the LORD's mercy and His promises are stronger than failure."),
  ("1-kings", "Solomon asks the LORD for wisdom and builds a beautiful temple. Later kings turn to other gods, the kingdom splits, and the LORD still sends prophets to call His people back to Him."),
  ("2-kings", "Many kings refuse to listen, and at last both Israel and Judah are carried away. Even in loss the LORD keeps a remnant, proving that His word is true and His mercy has not come to an end."),
  ("1-chronicles", "These records retell David's story and the family lines of Israel, showing that the LORD has not forgotten His people. The heart of the book is worship: the LORD is worthy of a devoted king and a holy house."),
  ("2-chronicles", "The story of Judah's temple and kings is told again, with a call to seek the LORD. When the people humble themselves, He hears and restores; even after exile, hope of return is already in view."),
  ("ezra", "The LORD moves a king's heart so that exiles may go home and rebuild the temple. Ezra helps the people return to God's Word, and they learn to start again by trusting the LORD and obeying Him."),
  ("nehemiah", "Nehemiah weeps for Jerusalem and, with the LORD's help, leads the people to rebuild its walls. Together they work, pray, and listen to Scripture, and God gives them strength to make a new start."),
  ("esther", "In a foreign palace, Esther is placed where she can help her people. Though God's name is not spoken, His quiet care is clear: the LORD watches over His own and turns danger into deliverance."),
  ("job", "Job suffers though he has honored the LORD, and his friends give easy answers that do not help. In the end the LORD Himself speaks; Job learns to trust God's wisdom even when he cannot see the whole story."),
  ("psalms", "These songs give words for every kind of day: praise, thanks, sorrow, and hope. They teach us to bring our whole hearts to the LORD, who is our shepherd, our refuge, and our joy."),
  ("proverbs", "These wise sayings show that the fear of the LORD is the beginning of wisdom. They help us practice honesty, kindness, self-control, and careful words in the ordinary choices of each day."),
  ("ecclesiastes", "A wise teacher searches for meaning in work, pleasure, and knowledge, and finds that life under the sun is empty without God. The good path is to fear the LORD and receive each day as His gift."),
  ("song-of-songs", "This joyful poem celebrates faithful love between a bride and bridegroom. It also hints at the LORD's deep delight in His people, a love that is loyal, precious, and glad."),
  ("isaiah", "Isaiah warns that sin brings judgment, yet he also comforts God's people with great promises. The LORD is holy and saving; He will send a servant-king and make all things new for those who trust Him."),
  ("jeremiah", "Jeremiah faithfully speaks the LORD's word when almost no one will listen. He warns of coming exile, but he also promises a new covenant, when God will write His law on His people's hearts."),
  ("lamentations", "These sad poems weep over Jerusalem after it falls. Even in grief the writer remembers that the LORD's mercies are new every morning, and that His faithfulness is a solid hope."),
  ("ezekiel", "By a far-off river, Ezekiel sees visions of the LORD's glory. God judges sin, yet He also promises a new heart, living water, and a restored people who will know that He is the LORD."),
  ("daniel", "In exile, Daniel and his friends stay faithful to the LORD, even when it costs them. God rules over every kingdom, keeps His people, and shows that His everlasting kingdom will never be shaken."),
  ("hosea", "The LORD tells Hosea to keep loving even when love is not returned, as a picture of God's own heart. Though His people have been unfaithful, the LORD still calls them home with steadfast love."),
  ("joel", "A locust swarm becomes a warning and a call to return to the LORD with all your heart. God promises to pour out His Spirit and to be a refuge for everyone who calls on His name."),
  ("amos", "Amos speaks for the LORD against empty worship and unkindness to the poor. God wants justice to roll like a river, and He still holds out hope for a restored people who will live by what is right."),
  ("obadiah", "Obadiah warns a proud neighbor that the LORD sees how they treated His people. God will set things right, and His kingdom will stand when every proud plan has come to nothing."),
  ("jonah", "Jonah runs from the LORD rather than warn his enemies, but God pursues him in mercy. The LORD cares for every nation, and He is ready to forgive all who turn to Him."),
  ("micah", "Micah tells the truth about injustice, yet he also shines with hope: the LORD will send a ruler from Bethlehem. What God wants is this: to do justice, love mercy, and walk humbly with Him."),
  ("nahum", "Nahum says that the LORD is slow to anger, but He will not let cruel empires go on forever. He is a stronghold for those who trust Him, and His justice brings the end of a violent city."),
  ("habakkuk", "Habakkuk asks the LORD why wrongdoing seems to win, and God answers in His time. The prophet learns to wait and to rejoice in the LORD, even when the fields are empty and the night feels long."),
  ("zephaniah", "Zephaniah warns of a coming day of the LORD, and he also sings of joy. God will gather a humble people, live among them, and quiet them with His love."),
  ("haggai", "The returned exiles have built their own houses but left the LORD's house in ruins. Haggai calls them to put God first, and the LORD promises to be with them and to fill His house with glory."),
  ("zechariah", "Zechariah encourages the people with visions of the LORD's care and of a coming humble king. God will cleanse His people, dwell in their city, and finish the work He has begun."),
  ("malachi", "Malachi calls the people to honor the LORD with true worship and faithful lives. God promises to send a messenger to prepare the way, and to those who fear His name the sun of righteousness will rise."),
]


sys.path.insert(0, str(Path(__file__).resolve().parent / "lib"))
from pronunciation_dictionary import tts_body  # shared biblical pronunciation dictionary (no network)

def eleven_tts(text: str, dest_mp3: Path) -> tuple[int, str | None]:
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE_ID}"
    body = json.dumps(tts_body(text, MODEL)).encode("utf-8")  # adds pronunciation_dictionary_locators once the shared dictionary is uploaded
    last_err = None
    for attempt in range(5):
        req = urllib.request.Request(
            url,
            data=body,
            method="POST",
            headers={
                "xi-api-key": KEY,
                "Accept": "audio/mpeg",
                "Content-Type": "application/json",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=180) as resp:
                data = resp.read()
                headers = {k.lower(): v for k, v in resp.headers.items()}
            if not data or len(data) < 100:
                raise RuntimeError(f"short audio payload ({len(data)} bytes)")
            dest_mp3.parent.mkdir(parents=True, exist_ok=True)
            dest_mp3.write_bytes(data)
            cost = headers.get("character-cost") or headers.get("x-character-count")
            remaining = headers.get("x-character-quota-remaining") or headers.get("character-quota-remaining")
            try:
                cost_n = int(cost) if cost else len(text)
            except ValueError:
                cost_n = len(text)
            return cost_n, remaining
        except urllib.error.HTTPError as e:
            last_err = f"HTTP {e.code}"
            if e.code in (429, 500, 502, 503) and attempt < 4:
                time.sleep(2 ** attempt)
                continue
            raise RuntimeError(last_err) from None
        except Exception as e:
            last_err = type(e).__name__
            if attempt < 4:
                time.sleep(2 ** attempt)
                continue
            raise
    raise RuntimeError(last_err or "tts failed")


def encode_m4a(mp3: Path, m4a: Path) -> dict:
    wav = m4a.with_suffix(".wav")
    subprocess.check_call(
        ["ffmpeg", "-y", "-i", str(mp3), "-ac", "1", "-ar", "44100", "-c:a", "pcm_s16le", str(wav)],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    with wave.open(str(wav), "rb") as w:
        nframes = w.getnframes()
        rate = w.getframerate()
    frames = int(round(nframes / 1152))
    duration = nframes / rate
    subprocess.check_call(
        [
            "ffmpeg", "-y", "-i", str(wav),
            "-c:a", "aac", "-b:a", "64k", "-ac", "1", "-ar", "44100",
            "-movflags", "+faststart", str(m4a),
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    wav.unlink(missing_ok=True)
    mp3.unlink(missing_ok=True)
    return {"frames": frames, "sampleRate": 44100, "duration": duration}


def main() -> int:
    if not KEY:
        sys.stderr.write("ELEVENLABS_API_KEY is not set\n")
        return 1
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    usage = {
        "chars_sent": 0,
        "character_cost_sum": 0,
        "remaining": "not visible",
        "succeeded": 0,
        "failed": 0,
        "duration_sum": 0.0,
        "calls": [],
        "errors": [],
    }
    meta = {"sampleRate": 44100, "books": []}
    work = Path("/tmp/ot-book-tts")
    work.mkdir(exist_ok=True)

    for slug, text in BOOKS:
        m4a = OUT_DIR / f"{slug}.m4a"
        entry = {"slug": slug, "chars": len(text), "file": f"/audio/ot-books/{slug}.m4a"}
        if m4a.exists() and m4a.stat().st_size > 1000:
            # Already generated once — do not spend credits again.
            probe = json.loads(
                subprocess.check_output(
                    ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "json", str(m4a)]
                )
            )
            duration = float(probe.get("format", {}).get("duration") or 0)
            entry.update({"skipped": True, "character_cost": 0, "duration": duration, "frames": int(round(duration * 44100 / 1152))})
            usage["calls"].append(entry)
            usage["succeeded"] += 1
            usage["duration_sum"] += duration
            meta["books"].append({"slug": slug, "file": entry["file"], "measuredTimings": {"sampleRate": 44100, "frames": [entry["frames"]]}, "characters": len(text)})
            print(f"skip {slug} (already exists)", flush=True)
            continue
        try:
            mp3 = work / f"{slug}.mp3"
            cost, remaining = eleven_tts(text, mp3)
            info = encode_m4a(mp3, m4a)
            usage["chars_sent"] += len(text)
            usage["character_cost_sum"] += cost
            if remaining:
                usage["remaining"] = remaining
            usage["succeeded"] += 1
            usage["duration_sum"] += info["duration"]
            entry.update({"character_cost": cost, "duration": info["duration"], "frames": info["frames"]})
            usage["calls"].append(entry)
            meta["books"].append({
                "slug": slug,
                "file": entry["file"],
                "measuredTimings": {"sampleRate": 44100, "frames": [info["frames"]]},
                "characters": len(text),
            })
            print(f"ok {slug} chars={len(text)} cost={cost} dur={info['duration']:.2f}s", flush=True)
        except Exception as e:
            usage["failed"] += 1
            usage["errors"].append({"slug": slug, "error": str(e)})
            print(f"FAIL {slug} {e}", flush=True)

    USAGE_PATH.write_text(json.dumps(usage, indent=2) + "\n")
    AUDIO_META.write_text(json.dumps(meta, indent=2) + "\n")
    print(
        json.dumps(
            {
                "chars_sent": usage["chars_sent"],
                "character_cost_sum": usage["character_cost_sum"],
                "remaining": usage["remaining"],
                "succeeded": usage["succeeded"],
                "failed": usage["failed"],
                "duration_sum": round(usage["duration_sum"], 2),
            }
        ),
        flush=True,
    )
    return 0 if usage["failed"] == 0 and usage["succeeded"] == 39 else 1


if __name__ == "__main__":
    raise SystemExit(main())
