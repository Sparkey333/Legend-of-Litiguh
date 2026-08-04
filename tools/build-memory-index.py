#!/usr/bin/env python3
"""Build one retrieval index across every medium, and propose the scene conform.

Two jobs, because they are the same job.

1. INDEX. Novel scenes, screenplay scenes, and codex documents become one
   searchable corpus with a medium tag on each record. This is the "story bible
   as structured memory" that commercial tools extract with an LLM -- built here
   deterministically instead, so a retrieved fact is a real fact.

2. CONFORM. The novel has 96 scenes and the screenplay 100. Aligning them is the
   join that makes cross-medium reference possible at all. Alignment is proposed
   by lexical evidence -- shared proper nouns, shared locations, chapter-order
   prior -- and every pair carries a score and is marked PROPOSED, never canon.
   A human confirms; the file records which pairs are confirmed.

No embeddings and no network: BM25-style scoring over the terms that actually
discriminate in this corpus, which are names and places.

    python3 tools/build-memory-index.py books/book-01-stone-of-matter app/src/data/memory.json
"""
from __future__ import annotations
import json, math, re, sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PROPER = re.compile(r"\b[A-Z][a-z]{2,}\b")
STOP = {
    "The","And","But","She","Her","His","Him","They","Them","That","This","With","From",
    "What","When","Where","Then","There","Here","Chapter","Part","Chapel","Would","Could",
    "Should","Their","Been","Have","Were","Into","Over","After","Before","Ammon","Mikael",
}


def tokens(text: str) -> Counter:
    """Proper nouns carry nearly all the discriminating signal in a fantasy
    corpus; common words align everything with everything."""
    return Counter(w for w in PROPER.findall(text) if w not in STOP)


def build_idf(docs: list[Counter]) -> dict[str, float]:
    n = len(docs)
    df = Counter()
    for d in docs:
        df.update(d.keys())
    return {t: math.log(1 + (n - c + 0.5) / (c + 0.5)) for t, c in df.items()}


def score(a: Counter, b: Counter, idf: dict[str, float]) -> float:
    shared = set(a) & set(b)
    if not shared:
        return 0.0
    num = sum(idf.get(t, 0) * min(a[t], b[t]) for t in shared)
    norm = math.sqrt(sum(idf.get(t, 0) * a[t] for t in a) * sum(idf.get(t, 0) * b[t] for t in b))
    return num / norm if norm else 0.0


def main(book_dir: str, out_path: str) -> None:
    book = Path(book_dir)
    manifest = json.loads((book / "metadata" / "chapter-manifest.json").read_text())
    ms = book / "manuscript"

    # --- Novel side. Scene granularity is approximated by chapter, then split on
    # the scene break the extractor preserves. ---
    novel = []
    for ch in manifest["chapters"]:
        if ch["kind"] == "back":
            continue
        p = ms / ch["folder"] / ch["file"] if ch.get("folder") else ms / ch["file"]
        if not p.exists():
            continue
        text = p.read_text(encoding="utf-8", errors="replace")
        parts = [s for s in re.split(r"\n\s*(?:\*\s*\*\s*\*|---)\s*\n", text) if s.strip()]
        for i, seg in enumerate(parts, 1):
            novel.append({
                "medium": "novel", "chapter": ch["name"], "part": ch["part"],
                "chapter_num": ch["num"], "scene_in_chapter": i,
                "words": len(seg.split()), "terms": tokens(seg),
                "excerpt": " ".join(seg.split())[:160],
            })

    # --- Screenplay side, from the already-derived structure. ---
    # The scene's own text is the signal. A slug line and a cast list are far
    # too few tokens to align against a 2,000-word novel scene, and matching on
    # them alone produced almost nothing.
    sp_dir = book / "adaptations" / "screenplay-8-episodes" / "text"
    SLUGLINE = re.compile(r"^(?:INT|EXT|INT\.?/EXT)[:.]?\s+.+$", re.M)
    screen = []
    for f in sorted(sp_dir.glob("Ep-*.txt")):
        ep = int(re.search(r"Ep-(\d+)", f.name).group(1))
        text = f.read_text(encoding="utf-8", errors="replace")
        hits = list(SLUGLINE.finditer(text))
        for i, m in enumerate(hits, 1):
            body = text[m.start(): hits[i].start() if i < len(hits) else len(text)]
            screen.append({
                "medium": "screenplay", "episode": ep, "scene_in_episode": i,
                "slug": m.group(0).strip(), "words": len(body.split()),
                "terms": tokens(body),
                "excerpt": " ".join(body.split())[:160],
            })

    # --- Codex documents. ---
    codex = []
    for d in ("shared/world-codex", "books/book-01-stone-of-matter/story-design"):
        for p in sorted((ROOT / d).rglob("*.md")):
            t = p.read_text(encoding="utf-8", errors="replace")
            codex.append({
                "medium": "codex", "path": str(p.relative_to(ROOT)),
                "title": t.split("\n", 1)[0].lstrip("# ").strip(),
                "words": len(t.split()), "terms": tokens(t),
            })

    idf = build_idf([r["terms"] for r in novel + screen + codex])

    # --- Propose the conform. Chapter order is a prior, not a constraint: the
    # delivery is known to interleave Part II. ---
    pairs = []
    for si, s in enumerate(screen):
        best = []
        for ni, n in enumerate(novel):
            sc = score(s["terms"], n["terms"], idf)
            if sc > 0:
                best.append((sc, ni))
        best.sort(reverse=True)
        top = best[:3]
        if not top:
            pairs.append({"screen": si, "novel": None, "score": 0.0,
                          "confidence": "none", "status": "PROPOSED"})
            continue
        s0, n0 = top[0]
        runner = top[1][0] if len(top) > 1 else 0.0
        margin = s0 - runner
        conf = "strong" if s0 >= .35 and margin >= .08 else "weak" if s0 >= .18 else "none"
        pairs.append({
            "screen": si, "novel": n0, "score": round(s0, 3),
            "margin": round(margin, 3), "confidence": conf, "status": "PROPOSED",
            "alternates": [{"novel": i, "score": round(v, 3)} for v, i in top[1:]],
        })

    strip = lambda rows: [{k: v for k, v in r.items() if k != "terms"} for r in rows]
    data = {
        "note": "One index across mediums, plus a PROPOSED novel-to-screenplay scene conform. "
                "Alignment is lexical evidence, not judgement: every pair carries a score and "
                "a confidence, and nothing here is canon until a human marks it CONFIRMED.",
        "novel_scenes": strip(novel),
        "screenplay_scenes": strip(screen),
        "codex_docs": strip(codex),
        "conform": pairs,
        "totals": {
            "novel_scenes": len(novel), "screenplay_scenes": len(screen),
            "codex_docs": len(codex), "vocabulary": len(idf),
            "strong": sum(1 for p in pairs if p["confidence"] == "strong"),
            "weak": sum(1 for p in pairs if p["confidence"] == "weak"),
            "unmatched": sum(1 for p in pairs if p["confidence"] == "none"),
        },
    }
    dest = Path(out_path)
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    t = data["totals"]
    print(f"indexed: {t['novel_scenes']} novel scenes, {t['screenplay_scenes']} screenplay "
          f"scenes, {t['codex_docs']} codex docs, {t['vocabulary']} distinct proper nouns")
    print(f"conform: {t['strong']} strong, {t['weak']} weak, {t['unmatched']} unmatched "
          f"(all PROPOSED)")
    print(f"-> {dest}")


if __name__ == "__main__":
    a = sys.argv[1:]
    main(a[0] if a else "books/book-01-stone-of-matter",
         a[1] if len(a) > 1 else "app/src/data/memory.json")
