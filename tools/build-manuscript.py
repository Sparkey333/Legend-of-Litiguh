#!/usr/bin/env python3
"""Split the manuscript into per-chapter JSON the app can load lazily.

The app could not do revision work because it had no prose: `book.json` carries
chapter names and word counts and nothing else. This emits the text.

    python3 tools/build-manuscript.py [book_dir] [out_dir]

Two things worth knowing before you change this:

**The output is deliberately gitignored.** The novel is a published, all-rights-
reserved work and this repository is public. The prose is generated into the app
at build time from the content tree and never committed. `LITIGUH_CONTENT` points
at that tree when it lives outside this repo; it defaults to the repo itself.

**One file per chapter, not one big blob.** 194,424 words is ~1.3 MB. Bundling
that as a single import puts all of it in the initial payload of a page that
shows one chapter at a time. Vite code-splits per-file imports instead.

Paragraph-level granularity is the point: revision happens per passage, not per
chapter, and a stable paragraph index is what lets a note stay attached to the
sentence it is about.
"""

from __future__ import annotations

import hashlib
import json
import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT = Path(os.environ.get("LITIGUH_CONTENT", ROOT))

# A scene break in this manuscript is a centred triple asterisk.
SCENE_BREAK = re.compile(r"^\s*(\*\s*){3,}\s*$")
HEADING = re.compile(r"^(#{1,6})\s+(.*)$")


def paragraphs(md: str) -> tuple[list[dict], str]:
    """Split chapter Markdown into addressable blocks, dropping the title heading."""
    blocks, epigraph = [], ""
    chunks = [c.strip() for c in re.split(r"\n\s*\n", md) if c.strip()]

    seen_heading = 0
    for chunk in chunks:
        if m := HEADING.match(chunk):
            # The first two headings are "# CHAPTER III" and "## Brothers" —
            # already in book.json. Anything deeper is real in-chapter structure.
            seen_heading += 1
            if seen_heading <= 2 and len(m.group(1)) <= 2:
                continue
            blocks.append({"kind": "heading", "text": m.group(2)})
            continue

        if SCENE_BREAK.match(chunk):
            blocks.append({"kind": "break"})
            continue

        # A leading all-italic line right after the title is the epigraph.
        if not blocks and chunk.startswith("*") and chunk.endswith("*") and "\n" not in chunk:
            epigraph = chunk.strip("*").strip()
            continue

        blocks.append({"kind": "p", "text": re.sub(r"\s*\n\s*", " ", chunk)})

    # Index only the prose, so inserting a scene break does not renumber every
    # note after it.
    n = 0
    for b in blocks:
        if b["kind"] == "p":
            b["i"] = n
            b["words"] = len(b["text"].split())
            n += 1
    return blocks, epigraph


def main() -> None:
    book_dir = Path(sys.argv[1]) if len(sys.argv) > 1 else CONTENT / "books" / "book-01-stone-of-matter"
    out_dir = Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / "app" / "src" / "data" / "chapters"

    manifest_path = book_dir / "metadata" / "chapter-manifest.json"
    if not manifest_path.is_file():
        sys.exit(
            f"no chapter manifest at {manifest_path}\n"
            f"  The manuscript is not in this tree. Set LITIGUH_CONTENT to the content "
            f"repo, or pass the book directory as argv[1]."
        )

    manifest = json.loads(manifest_path.read_text())
    entries = manifest if isinstance(manifest, list) else manifest.get("chapters", [])

    out_dir.mkdir(parents=True, exist_ok=True)
    for stale in out_dir.glob("*.json"):
        stale.unlink()

    index, total_words, total_blocks = [], 0, 0
    for e in entries:
        # The manifest keeps the Part folder and the filename in separate fields.
        name = e.get("file") or e.get("path")
        if not name:
            continue
        rel = f"{e['folder']}/{name}" if e.get("folder") else name
        src = book_dir / "manuscript" / rel
        if not src.is_file():
            print(f"  skip (missing): {rel}", file=sys.stderr)
            continue

        raw = src.read_text(encoding="utf-8")
        blocks, epigraph = paragraphs(raw)
        words = sum(b.get("words", 0) for b in blocks)
        num = e.get("num", 0)
        slug = f"{num:02d}" if e.get("kind") == "chapter" else re.sub(r"\W+", "-", rel.split("/")[-1][:-3]).lower()

        chapter = {
            "num": num,
            "kind": e.get("kind", "chapter"),
            "name": e.get("name", ""),
            "subtitle": e.get("subtitle", ""),
            "epigraph": e.get("epigraph") or epigraph,
            "part": e.get("part", ""),
            "part_title": e.get("part_title", ""),
            "file": rel,
            "words": words,
            "blocks": blocks,
            # The published text is the baseline a revision is measured against.
            # Hashing it means the app can tell "not yet revised" from "revised
            # back to the same words" without storing a second copy of the novel.
            "baseline_sha256": hashlib.sha256(raw.encode("utf-8")).hexdigest()[:16],
        }
        (out_dir / f"{slug}.json").write_text(json.dumps(chapter, ensure_ascii=False) + "\n")

        index.append(
            {
                k: chapter[k]
                for k in ("num", "kind", "name", "subtitle", "part", "part_title", "file", "words", "baseline_sha256")
            }
            | {"slug": slug, "blocks": sum(1 for b in blocks if b["kind"] == "p")}
        )
        total_words += words
        total_blocks += sum(1 for b in blocks if b["kind"] == "p")

    (out_dir / "index.json").write_text(
        json.dumps(
            {
                "$generated": "tools/build-manuscript.py — gitignored on purpose; the novel is not public.",
                "book": book_dir.name,
                "chapters": len(index),
                "words": total_words,
                "paragraphs": total_blocks,
                "items": index,
            },
            ensure_ascii=False,
            indent=2,
        )
        + "\n"
    )

    print(
        f"wrote {len(index)} chapters to {out_dir.relative_to(ROOT)} — "
        f"{total_words:,} words in {total_blocks:,} paragraphs"
    )


if __name__ == "__main__":
    main()
