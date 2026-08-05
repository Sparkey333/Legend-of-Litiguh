#!/usr/bin/env python3
"""Build the world graph — realms, the places inside them, and what connects them.

Book 1 runs in five realms at once, and the story crosses between them constantly.
A flat list of places cannot show that; a graph can. Nodes are realms and the
named places inside them, edges are the crossings the prose actually states.

Edges carry their evidence. An edge with no quotation is an edge that should not
be drawn.

    python3 tools/build-worlds.py            # -> app/src/data/worlds.json
"""
from __future__ import annotations
import json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "app" / "src" / "data"

REALMS = [
    {"id": "island", "name": "Cephas Island", "kind": "waking",
     "gloss": "The home ground. 27% of the novel exists to make it worth losing.",
     "hue": "oklch(0.72 0.14 145)"},
    {"id": "dream", "name": "The Dream Realms", "kind": "crossing",
     "gloss": "Layered and built. Conqueror performs architectural surgeries on them.",
     "hue": "oklch(0.70 0.14 300)"},
    {"id": "memory", "name": "Memory", "kind": "crossing",
     "gloss": "Water holds it; Conqueror stores two of Venetia's in a heart of stone.",
     "hue": "oklch(0.74 0.10 220)"},
    {"id": "celestial", "name": "The Celestial Tier", "kind": "watching",
     "gloss": "A courtyard of solidified light on the Sun. Forbidden to intervene.",
     "hue": "oklch(0.86 0.11 95)"},
    {"id": "outer-darkness", "name": "The Outer Darkness", "kind": "dark",
     "gloss": "Titans see only by borrowed glisten from the Morningstar.",
     "hue": "oklch(0.45 0.09 300)"},
    {"id": "beyond", "name": "Beyond the Island", "kind": "waking",
     "gloss": "Monoruin and the other Horizon Islands.",
     "hue": "oklch(0.68 0.08 60)"},
]

# Every edge needs a line from the book. No quotation, no edge.
EDGES = [
    {"from": "celestial", "to": "island", "label": "watches, cannot act",
     "kind": "forbidden",
     "evidence": "Interference would disintegrate the world, and defeat the purpose of mortal life."},
    {"from": "celestial", "to": "outer-darkness", "label": "released the Morningstar",
     "kind": "origin",
     "evidence": "At Torin's word Gwendolyn releases Jinn, the Grand Wielder of Darkness — 'but it is the way.'"},
    {"from": "outer-darkness", "to": "dream", "label": "builds and captures",
     "kind": "hostile",
     "evidence": "Conqueror had captured it in another layer of dream realm, dragging it here and performing its architectural surgeries."},
    {"from": "outer-darkness", "to": "island", "label": "temptation, never siege",
     "kind": "hostile",
     "evidence": "Her people resisted the urges placed in their hearts until they didn't."},
    {"from": "dream", "to": "island", "label": "crossed while sleeping",
     "kind": "crossing",
     "evidence": "She even walked between the realms of dreams. Ch. XII is titled Sleepwalker."},
    {"from": "memory", "to": "island", "label": "held in water",
     "kind": "crossing", "evidence": "This water had memories."},
    {"from": "memory", "to": "outer-darkness", "label": "carried out",
     "kind": "crossing",
     "evidence": "He took two of the memories of Venetia and placed them in his heart of stone."},
    {"from": "beyond", "to": "island", "label": "drifted apart",
     "kind": "origin",
     "evidence": "The Wind Caves were said to have been on Cephas Island since it had drifted from Monoruin."},
]

# Optional, hidden, or unexplained encounters — the things standing off the
# critical path that the book never resolves. Every one is CANON; what is OPEN
# is what they are for.
SECRETS = [
    {"id": "three-fish", "realm": "island", "at": "Mirror Lake",
     "name": "The three great fish",
     "why": "Guardians of the water, each heavier than two full-grown humans. No origin tale survives; rumour says they were born from pure energy, carried by rain clouds from worlds long forgotten.",
     "status": "CANON, origin OPEN"},
    {"id": "drowning", "realm": "outer-darkness", "at": "unlocated",
     "name": "Drowning, the Prison of Phases",
     "why": "Holds the essence of reshaping truth, and is 'nowhere to be seen' when the dark tier assembles. Named, powerful, and absent.",
     "status": "CANON, whereabouts OPEN"},
    {"id": "titans", "realm": "outer-darkness", "at": "the void",
     "name": "The lingering titans",
     "why": "They see solely through borrowed glisten from the Morningstar. They have no light of their own and are never explained.",
     "status": "CANON, nature OPEN"},
    {"id": "stone-of-light", "realm": "beyond", "at": "unnamed island",
     "name": "The Stone of Light",
     "why": "Named exactly once, with no wielder, island or property attached. The only one of the seven left completely unfurnished.",
     "status": "OPEN by design"},
    {"id": "venetia-referent", "realm": "beyond", "at": "unknown",
     "name": "The thing officially named Venetia",
     "why": "'Its official name was Venetia, though it was rarely referred to by that name.' Something is named after the Prison of Voids, and the book never says what.",
     "status": "OPEN"},
]


def main(out_path: str = "app/src/data/worlds.json") -> None:
    atlas = json.loads((DATA / "atlas.json").read_text())
    footage = json.loads((DATA / "footage.json").read_text())
    stones = ["Matter", "Voids", "Energy", "Dominion", "Water", "Light", "Phases"]

    # Places hang off realms. The atlas covers the waking world; the other realms
    # are carried by the footage manifest, which already tags each clip.
    by_realm: dict[str, list] = {r["id"]: [] for r in REALMS}
    for p in atlas["places"]:
        rid = "beyond" if p["region"] == "beyond" else "island"
        by_realm[rid].append({"id": p["id"], "name": p["name"], "mentions": p["mentions"],
                              "kind": p["kind"]})
    seen = {p["id"] for v in by_realm.values() for p in v}
    for c in footage["clips"]:
        rid = c.get("realm", "island")
        if rid in by_realm and c["place"] not in seen:
            by_realm[rid].append({"id": c["place"], "name": c["title"].split(" (")[0],
                                  "mentions": None, "kind": "scene"})
            seen.add(c["place"])

    clips = {}
    for c in footage["clips"]:
        clips.setdefault(c["place"], c["url"])

    data = {
        "note": "The world as a graph rather than a list. Nodes are realms and the places "
                "inside them; edges are crossings the prose states, each carrying its "
                "evidence. An edge without a quotation should not be drawn. Secrets are the "
                "canon things the book deliberately leaves unresolved.",
        "realms": [{**r, "places": by_realm[r["id"]]} for r in REALMS],
        "edges": EDGES,
        "secrets": SECRETS,
        "stones": stones,
        "clips": clips,
        "totals": {
            "realms": len(REALMS),
            "places": sum(len(v) for v in by_realm.values()),
            "crossings": len(EDGES),
            "secrets": len(SECRETS),
        },
    }
    dest = ROOT / out_path
    dest.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    t = data["totals"]
    print(f"{t['realms']} realms · {t['places']} places · {t['crossings']} crossings · "
          f"{t['secrets']} secrets -> {dest.relative_to(ROOT)}")
    for r in data["realms"]:
        print(f"  {len(r['places']):>2}  {r['name']}")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "app/src/data/worlds.json")
