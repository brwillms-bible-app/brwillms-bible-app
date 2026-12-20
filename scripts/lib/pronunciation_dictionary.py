"""Shared Emmaus Biblical Pronunciation Dictionary helpers for the Python recording scripts.

Makes NO network calls. Adds the uploaded pronunciation dictionary to an ElevenLabs TTS
request body when (and only when) its ids are known:

  1. env ELEVENLABS_PRONUNCIATION_DICTIONARY_ID (+ optional ELEVENLABS_PRONUNCIATION_DICTIONARY_VERSION_ID)
  2. data/elevenlabs-pronunciation-dictionary.json (written by scripts/upload-pronunciation-dictionary.mjs --upload)

Until the dictionary is uploaded the ids are empty and the body stays exactly {"text", "model_id"},
so nothing changes for any recording made before the upload.
"""
import json
import os
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
CONFIG_FILE = REPO_ROOT / "data" / "elevenlabs-pronunciation-dictionary.json"


def pronunciation_locators():
    """Return a list of locator dicts for pronunciation_dictionary_locators, or [] if not uploaded."""
    cfg = {}
    try:
        cfg = json.loads(CONFIG_FILE.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        cfg = {}
    dict_id = (os.environ.get("ELEVENLABS_PRONUNCIATION_DICTIONARY_ID") or cfg.get("pronunciation_dictionary_id") or "").strip()
    version = (os.environ.get("ELEVENLABS_PRONUNCIATION_DICTIONARY_VERSION_ID") or cfg.get("version_id") or "").strip()
    if not dict_id:
        return []
    loc = {"pronunciation_dictionary_id": dict_id}
    if version:
        loc["version_id"] = version
    return [loc]


def tts_body(text, model_id, **extra):
    """Build the ElevenLabs TTS JSON body, adding the pronunciation dictionary when available."""
    body = {"text": text, "model_id": model_id}
    body.update(extra)
    locators = pronunciation_locators()
    if locators:
        body["pronunciation_dictionary_locators"] = locators
    return body
