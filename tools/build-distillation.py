#!/usr/bin/env python3
"""Read the state of both distillation ladders out of the step files themselves.

Status lives in the Markdown, not here, so the ledger cannot drift from the
documents it describes. A step is only as done as its own file claims to be.

    python3 tools/build-distillation.py books/book-01-stone-of-matter app/src/data/distillation.json
"""
from __future__ import annotations
import json, re, sys
from pathlib import Path

STATUS = re.compile(r"\*\*Status:\s*(.+?)\.?\*\*", re.S)
NEXT = re.compile(r"\*\*Next iteration\.\*\*\s*(.+?)(?=\n\n|\n#|\Z)", re.S)

# How done is done. Anything unrecognised is treated as open, never as complete.
def bucket(status: str) -> str:
    s = status.lower()
    # A tier that is deliberately not done yet is not the same as a gap.
    if "correctly so" in s or "by reference" in s and "complete" not in s:
        return "deferred"
    if "not attempted" in s:
        return "deferred" if "correctly" in s else "open"
    if "complete" in s or "published" in s:
        return "complete"
    if "absent" in s or "outstanding" in s:
        return "open"
    return "partial"


def find_status(text: str) -> str:
    """The canonical status is the one in the Status & refinement block. Older
    informal 'Status:' lines earlier in a file are superseded by it."""
    tail = text.split("## Status & refinement", 1)
    m = STATUS.search(tail[1]) if len(tail) > 1 else None
    if not m:
        m = STATUS.search(text)
    return m.group(1).strip() if m else "undeclared"


def read_steps(folder: Path, pattern: str) -> list[dict]:
    out = []
    for p in sorted(folder.glob(pattern)):
        text = p.read_text(encoding="utf-8")
        status = find_status(text)
        nxt = NEXT.search(text)
        num = re.search(r"step-(\d+)", p.name)
        out.append({
            "n": int(num.group(1)) if num else None,
            "file": str(p).replace("\\", "/"),
            "title": text.split("\n", 1)[0].lstrip("# ").strip(),
            "words": len(text.split()),
            "status": status,
            "bucket": bucket(status),
            "next": " ".join(nxt.group(1).split()) if nxt else None,
        })
    return out


def main(book_dir: str, out_path: str) -> None:
    book = Path(book_dir)
    sf = book / "story-design" / "snowflake"
    novel = read_steps(sf, "step-*.md")

    # The screenplay ladder is one document with a section per tier.
    spf = book / "story-design" / "screenplay-ladder" / "README.md"
    screen = []
    if spf.exists():
        text = spf.read_text(encoding="utf-8")
        for m in re.finditer(r"^### Tier (\d+) — (.+?)$(.*?)(?=^### |\Z)", text, re.M | re.S):
            body = m.group(3)
            st = STATUS.search(body)
            nx = NEXT.search(body)
            status = st.group(1).strip() if st else "undeclared"
            screen.append({
                "n": int(m.group(1)),
                "title": m.group(2).strip(),
                "status": status,
                "bucket": bucket(status),
                "next": " ".join(nx.group(1).split()) if nx else None,
            })

    def tally(rows):
        c = {"complete": 0, "partial": 0, "open": 0, "deferred": 0}
        for r in rows:
            c[r["bucket"]] += 1
        return c

    data = {
        "note": "Status is parsed out of each step's own Markdown. To change a status, edit the step, not this file.",
        "ladders": [
            {"id": "novel", "label": "Novel — Snowflake", "steps": novel, "tally": tally(novel)},
            {"id": "screenplay", "label": "Screenplay — 7 tiers", "steps": screen, "tally": tally(screen)},
        ],
    }
    dest = Path(out_path)
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    for l in data["ladders"]:
        t = l["tally"]
        print(f"{l['label']}: {t['complete']} complete, {t['partial']} partial, "
              f"{t['open']} open, {t['deferred']} deferred")
        for s in l["steps"]:
            print(f"  {s['n']:>2}  {s['bucket']:<8} {s['status'][:56]}")
    print(f"-> {dest}")


if __name__ == "__main__":
    a = sys.argv[1:]
    main(a[0] if a else "books/book-01-stone-of-matter",
         a[1] if len(a) > 1 else "app/src/data/distillation.json")
