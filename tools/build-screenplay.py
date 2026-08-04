#!/usr/bin/env python3
"""Derive the screenplay's structure from the delivered episodes.

The eight episodes are the source. This reads the machine-extracted text and
recovers the structure a screenplay carries in its formatting — scene headings,
who speaks, how much of each scene is action versus dialogue — so the adaptation
can be reasoned about with the same rigour as the novel.

The extraction is lossy on formatting: PDF text loses indentation, which is
normally what separates dialogue from action. Two signals survive and are used
instead. Dialogue is wrapped narrow (~35 columns) while action runs wide (~60),
and dialogue only ever follows a character cue. Both are needed — either alone
misreads short action lines as dialogue.

The PDFs remain authoritative. This is for searching, diffing, and conversion.

    python3 tools/build-screenplay.py books/book-01-stone-of-matter app/src/data/screenplay.json
"""

from __future__ import annotations

import json
import re
import sys
from collections import Counter
from pathlib import Path

# "EXT: PROELUM - DAY", "INT. CUBE - DAY" — the delivery mixes ':' and '.'.
SLUG = re.compile(r"^(INT|EXT|INT\.?/EXT)[:.]?\s+(.+?)(?:\s+[-–]\s+([A-Z ]+))?\s*$")
# A cue is all-caps, optionally with (V.O.), (O.S.), (CONT'D) — repeated.
CUE = re.compile(r"^([A-Z][A-Z0-9 .'\-]{1,30}?)((?:\s*\([^)]+\))*)\s*$")
TRANSITION = re.compile(r"^(CUT TO|FADE IN|FADE OUT|FADE TO|DISSOLVE TO|SMASH CUT|MATCH CUT|BACK TO)[:.]?\s*$", re.I)

DIALOGUE_MAX_COL = 40  # dialogue wraps narrow; action does not
NOT_CHARACTERS = {"CUT TO", "FADE IN", "FADE OUT", "THE END", "CONTINUED", "MORE"}
# Times of day trail scene headings and survive extraction as bare all-caps
# lines, which reads exactly like a cue. Same for stray fragments.
TIME_WORDS = {
    "MORNING", "NIGHT", "DAY", "EVENING", "AFTERNOON", "DUSK", "DAWN",
    "CONTINUOUS", "LATER", "SAME", "MOMENTS LATER", "SUNSET", "SUNRISE",
}


def parse_episode(text: str) -> dict:
    lines = [ln.rstrip() for ln in text.split("\n")]
    scenes: list[dict] = []
    cur: dict | None = None
    speaking: str | None = None
    transitions = 0

    def open_scene(slug: str, int_ext: str, where: str, when: str) -> dict:
        s = {
            "slug": slug,
            "int_ext": int_ext,
            "location": where.strip(" .:-"),
            "time": (when or "").strip() or None,
            "action_lines": 0,
            "dialogue_lines": 0,
            "speakers": Counter(),
        }
        scenes.append(s)
        return s

    for raw in lines:
        line = raw.strip()
        if not line:
            speaking = None
            continue

        if TRANSITION.match(line):
            transitions += 1
            speaking = None
            continue

        m = SLUG.match(line)
        if m:
            cur = open_scene(line, m.group(1).rstrip(".:"), m.group(2), m.group(3) or "")
            speaking = None
            continue

        # A cue must be all-caps and must not be a slug or transition.
        c = CUE.match(line)
        if c and line.upper() == line and c.group(1).strip() not in NOT_CHARACTERS:
            name = c.group(1).strip()
            # Guard against all-caps action lines being read as cues.
            clean = name.rstrip(".,")
            if (
                1 < len(clean) <= 30
                and not clean.startswith(("INT", "EXT"))
                and clean not in TIME_WORDS
                and clean not in NOT_CHARACTERS
                and not name.endswith(".")   # "THE END." / "SPIRIT WOMAN." are not cues
                and any(ch.isalpha() for ch in clean)
                and "..." not in name
            ):
                name = clean
                speaking = name
                if cur:
                    cur["speakers"][name] += 1
                continue

        if cur is None:
            # Material before the first slug (title page, FADE IN) — ignore.
            continue

        # Dialogue only follows a cue, and only while the wrap stays narrow.
        if speaking and len(raw) <= DIALOGUE_MAX_COL:
            cur["dialogue_lines"] += 1
        else:
            speaking = None
            cur["action_lines"] += 1

    for s in scenes:
        s["characters"] = sorted(s["speakers"])
        del s["speakers"]

    return {"scenes": scenes, "transitions": transitions}


def main(book_dir: str, out_path: str) -> None:
    book = Path(book_dir)
    src = book / "adaptations" / "screenplay-8-episodes"
    text_dir = src / "text"
    if not text_dir.exists():
        sys.exit(f"no screenplay text at {text_dir}")

    # Titles and the chapter map are the analysis already recorded in the
    # adaptation README. Confidence is carried through rather than flattened.
    # Coverage comes from the scene-level conform in build-memory-index.py --
    # 54 strong lexical pairs -- not from titles or settings. The older
    # setting-based map put Episodes 5-7 about eight chapters too early, because
    # the Leviticum recurs across the whole season.
    META = {
        1: ("Pilot — Prologue → Dinner", "Prologue, Ch. I–VII", "conformed"),
        2: ("Darkness · Legend of Litiguh · Movie Night", "Ch. VIII–XII", "conformed"),
        3: ("Leviticum · Lumena", "Ch. XIII–XVI", "conformed"),
        4: ("Double Date · Whirlpool", "Ch. XVII–XXII", "conformed"),
        5: (None, "Ch. XXIII–XXIV", "conformed"),
        6: (None, "Ch. XXVI–XXIX", "conformed"),
        7: (None, "Ch. XXX–XXXIII", "conformed"),
        8: ("Tunnel · The Three · End", "Ch. XXXIV–XXXVI", "conformed"),
    }

    episodes = []
    for p in sorted(text_dir.glob("Ep-*.txt")):
        n = int(re.search(r"Ep-(\d+)", p.name).group(1))
        parsed = parse_episode(p.read_text(encoding="utf-8", errors="replace"))
        scenes = parsed["scenes"]
        title, covers, confidence = META.get(n, (None, None, "unknown"))
        speakers = Counter()
        for s in scenes:
            for name in s["characters"]:
                speakers[name] += 1
        action = sum(s["action_lines"] for s in scenes)
        dialogue = sum(s["dialogue_lines"] for s in scenes)
        episodes.append(
            {
                "n": n,
                "title": title,
                "untitled": title is None,
                "covers": covers,
                "confidence": confidence,
                "scenes": scenes,
                "scene_count": len(scenes),
                "transitions": parsed["transitions"],
                "action_lines": action,
                "dialogue_lines": dialogue,
                "dialogue_share": round(dialogue / (action + dialogue) * 100) if action + dialogue else 0,
                "characters": [{"name": k, "scenes": v} for k, v in speakers.most_common()],
                "locations": sorted({s["location"] for s in scenes if s["location"]}),
            }
        )

    all_speakers = Counter()
    all_locations = Counter()
    for e in episodes:
        for c in e["characters"]:
            all_speakers[c["name"]] += c["scenes"]
        for s in e["scenes"]:
            if s["location"]:
                all_locations[s["location"]] += 1

    out = {
        "title": "Stone of Matter — 8-episode television adaptation",
        "source": "books/book-01-stone-of-matter/adaptations/screenplay-8-episodes",
        "authoritative": "the PDFs; this is derived from lossy text extraction",
        "episodes": episodes,
        "totals": {
            "episodes": len(episodes),
            "scenes": sum(e["scene_count"] for e in episodes),
            "speaking_characters": len(all_speakers),
            "locations": len(all_locations),
        },
        "top_characters": [{"name": k, "scenes": v} for k, v in all_speakers.most_common(20)],
        "top_locations": [{"name": k, "scenes": v} for k, v in all_locations.most_common(20)],
    }

    dest = Path(out_path)
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(json.dumps(out, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    print(f"{out['totals']['episodes']} episodes, {out['totals']['scenes']} scenes -> {dest}")
    for e in episodes:
        flag = "" if e["title"] else "  (untitled)"
        print(f"  Ep {e['n']}  {e['scene_count']:3} scenes  {e['dialogue_share']:3}% dialogue{flag}")
    print(f"  {out['totals']['speaking_characters']} speaking characters, {out['totals']['locations']} locations")


if __name__ == "__main__":
    a = sys.argv[1:]
    main(a[0] if a else "books/book-01-stone-of-matter",
         a[1] if len(a) > 1 else "app/src/data/screenplay.json")
