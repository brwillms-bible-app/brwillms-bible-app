"""Recording gate (Barry, Dec 12, 2026): run the automated speaker check on a book's narration script before any
audio is recorded. Every flag must be fixed first, so this uses --strict (the scheduled-fix baseline does NOT apply).

Use from a recording script, before the first ElevenLabs call:

    sys.path.insert(0, "/workspace/emmaus-next-bundle/scripts")   # or this repo's scripts/ folder
    from speaker_gate import require_clean
    if not require_clean("luke", log=log):
        sys.exit(1)

The report is printed through log(). Pass root= to check scripts and BSB text in another worktree.
Rules and settings: scripts/lib/speakerCheck.mjs and scripts/lib/speakerCheckConfig.mjs.
"""
from __future__ import annotations

import subprocess
from pathlib import Path

_HERE = Path(__file__).resolve().parent


def require_clean(book: str, log=print, root: str | None = None, examples: int = 4) -> bool:
    cmd = ["node", str(_HERE / "speaker-check.mjs"), "--strict", "--book", book, "--examples", str(examples)]
    if root:
        cmd += ["--root", root]
    out = subprocess.run(cmd, capture_output=True, text=True)
    if out.returncode == 0:
        log(f"speaker check: {book} is clean, recording may start")
        return True
    log(f"speaker check FAILED for {book}. Fix every flag before recording (Barry's standing rule).")
    for line in (out.stdout + out.stderr).splitlines():
        log("  " + line)
    return False
