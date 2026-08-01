#!/usr/bin/env python3
"""Derive the Cephas Island atlas from the manuscript.

The place list comes from shared/world-codex/locations/cephas-island.md, which is
the CANON gazetteer. Everything measurable about each place — how often it is
named, which chapters carry it, where it first appears, and what the prose
actually says about it — is read back out of the manuscript here rather than
being retyped. Same rule as the rest of the repo: derived, never hand-edited.

    python3 tools/build-atlas.py books/book-01-stone-of-matter app/src/data/atlas.json
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

# The gazetteer, grouped the way the island reads. `terms` are the surface forms
# to count; the first is the display name. Regions carry the walk order used by
# the explorer — coast inward and upward, which is how the novel moves.
PLACES = [
    {
        "id": "cloud-mountain",
        "name": "Cloud Mountain",
        "terms": ["Cloud Mountain"],
        "region": "highland",
        "kind": "peak",
        "blurb": "The island's vertical axis and Ammon's proving ground. Ammon runs it in two hours, hikes it in five.",
    },
    {
        "id": "mirror-lake",
        "name": "Mirror Lake",
        "terms": ["Mirror Lake"],
        "region": "highland",
        "kind": "water",
        "blurb": "At the peak. Glass-smooth, extremely deep, and home to three great fish that guard the water. Ammon's still place.",
    },
    {
        "id": "high-forest",
        "name": "High Forest",
        "terms": ["High Forest"],
        "region": "highland",
        "kind": "forest",
        "blurb": "Where forest pine and ocean breeze collide. The circle's ground — Bastion, Jonah, Tobias, Sadie, Krystal, and Nala all first appear here.",
    },
    {
        "id": "wind-caves",
        "name": "The Wind Caves",
        "terms": ["Wind Caves", "Wind Cave"],
        "region": "highland",
        "kind": "cave",
        "blurb": "Namesake of Part I. Where Chalice and Maison enter the story.",
    },
    {
        "id": "north-hills",
        "name": "North Hills",
        "terms": ["North Hills"],
        "region": "highland",
        "kind": "hills",
        "blurb": "The island's northern upland.",
    },
    {
        "id": "emerald-whirlpool",
        "name": "Emerald Whirlpool",
        "terms": ["Emerald Whirlpool"],
        "region": "coast",
        "kind": "water",
        "blurb": "A named marine feature and a Trial-adjacent site.",
    },
    {
        "id": "the-corals",
        "name": "The Corals",
        "terms": ["Corals"],
        "region": "coast",
        "kind": "water",
        "blurb": "The reef ground off the island.",
    },
    {
        "id": "guardian-isle",
        "name": "Guardian Isle",
        "terms": ["Guardian Isle"],
        "region": "coast",
        "kind": "island",
        "blurb": "The Guardians' own ground, set off the main island.",
    },
    {
        "id": "the-temple",
        "name": "The Temple",
        "terms": ["Temple"],
        "region": "settlement",
        "kind": "structure",
        "blurb": "The island's sacred structure.",
    },
    {
        "id": "the-gardens",
        "name": "The Gardens",
        "terms": ["Gardens"],
        "region": "settlement",
        "kind": "structure",
        "blurb": "Cultivated ground within the settled island.",
    },
    {
        "id": "leviticum",
        "name": "The Leviticum",
        "terms": ["Leviticum"],
        "region": "settlement",
        "kind": "institution",
        "blurb": "The island's institution and the heart of Part II — schooling and formation for the young. Sited as the heart of our land and people.",
    },
    {
        "id": "monoruin",
        "name": "Monoruin",
        "terms": ["Monoruin"],
        "region": "beyond",
        "kind": "landmass",
        "blurb": "A separate landmass, not part of Cephas. The Wind Caves are said to have been on Cephas since it drifted from Monoruin; Mikael spends much of his time there researching new animal species.",
    },
]

REGIONS = {
    "highland": "The highland — mountain, lake, forest, and cave",
    "coast": "The coast — reef, whirlpool, and the water beyond",
    "settlement": "The settled island — temple, gardens, and the Leviticum",
    "beyond": "Beyond the island",
}

# A sentence that merely uses a place name is not a description of it. Passages
# are ranked so the explorer shows prose that characterises the place.
DESCRIPTIVE = re.compile(
    r"\b(rises?|rising|stood|stands|standing|lay|lies|lying|stretch\w*|spread\w*|"
    r"break\w*|shear\w*|plung\w*|deep|vast|crystal\w*|smooth|steep|granite|"
    r"scent|smell\w*|air|water|stone|light|shadow|wind|beauty|beautiful)\b",
    re.I,
)


def sentences(text: str) -> list[str]:
    text = re.sub(r"\s+", " ", text)
    return [s.strip() for s in re.split(r"(?<=[.!?])\s+(?=[A-Z“])", text) if s.strip()]


def main(book_dir: str, out_path: str) -> None:
    book = Path(book_dir)
    manifest = json.loads((book / "metadata" / "chapter-manifest.json").read_text())
    chapters = manifest["chapters"]
    ms = book / "manuscript"

    # Load every chapter once.
    loaded = []
    for ch in chapters:
        p = ms / ch["folder"] / ch["file"] if ch.get("folder") else ms / ch["file"]
        if not p.exists():
            continue
        loaded.append((ch, p.read_text(encoding="utf-8")))

    places = []
    for spec in PLACES:
        pattern = re.compile(
            r"\b(?:" + "|".join(re.escape(t) for t in spec["terms"]) + r")\b"
        )
        mentions = 0
        in_chapters: list[dict] = []
        passages: list[dict] = []

        for ch, text in loaded:
            hits = pattern.findall(text)
            if not hits:
                continue
            mentions += len(hits)
            in_chapters.append(
                {"num": ch["num"], "name": ch["name"], "part": ch["part"], "hits": len(hits)}
            )
            for s in sentences(text):
                if not pattern.search(s) or not (60 <= len(s) <= 320):
                    continue
                passages.append(
                    {
                        "text": s,
                        "chapter": ch["name"],
                        "part": ch["part"],
                        "score": len(DESCRIPTIVE.findall(s)),
                    }
                )

        if not mentions:
            print(f"  !  no mentions found for {spec['name']}", file=sys.stderr)

        passages.sort(key=lambda p: (-p["score"], len(p["text"])))
        seen: set[str] = set()
        best = []
        for p in passages:
            key = p["text"][:60].lower()
            if key in seen:
                continue
            seen.add(key)
            best.append({k: p[k] for k in ("text", "chapter", "part")})
            if len(best) == 4:
                break

        first = in_chapters[0] if in_chapters else None
        places.append(
            {
                **{k: spec[k] for k in ("id", "name", "region", "kind", "blurb")},
                "mentions": mentions,
                "chapters": len(in_chapters),
                "first_seen": {"num": first["num"], "name": first["name"], "part": first["part"]}
                if first
                else None,
                "spread": [c["num"] for c in in_chapters],
                "passages": best,
            }
        )

    places.sort(key=lambda p: -p["mentions"])
    atlas = {
        "island": "Cephas Island",
        "book": manifest.get("title", "Stone of Matter"),
        "regions": REGIONS,
        "total_chapters": len(loaded),
        "places": places,
    }

    out = Path(out_path)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(atlas, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"{len(places)} places across {len(loaded)} chapters -> {out}")
    for p in places:
        print(f"  {p['mentions']:4}  {p['chapters']:3} ch  {p['name']}")


if __name__ == "__main__":
    args = sys.argv[1:]
    main(args[0] if args else "books/book-01-stone-of-matter",
         args[1] if len(args) > 1 else "app/src/data/atlas.json")
