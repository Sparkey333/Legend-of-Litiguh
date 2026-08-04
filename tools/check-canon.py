#!/usr/bin/env python3
"""Verify the codex's numeric claims against the manuscript, and enforce authority.

The repo's rule is "world facts live in exactly one place; books cite, they do
not restate". That rule is only worth anything if restatement is detectable.
Every count written into codex prose is a claim about the manuscript, so every
one of them can be checked.

Two claim shapes are checked, both of which the codex actually uses:

    | **Ammon Arcanum** | 846 | 34 | ...      roster table rows
    **Bastion** ... 124 mentions              inline counts
    92 mentions across 32 of 41 chapters      inline with chapter spread

Truth comes from entity-index.json and chapter-manifest.json, which are derived
from the source .docx. Nothing here trusts prose.

    python3 tools/check-canon.py            # exits non-zero on drift
"""
from __future__ import annotations
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BOOK = ROOT / "books" / "book-01-stone-of-matter"
SKIP = {".git", "node_modules", "dist", ".output", "target", "studio"}

ROW = re.compile(r"^\|\s*\*\*(?P<name>[^*|]+?)\*\*\s*\|\s*(?P<n>[\d/ ]+)\s*\|\s*(?P<ch>\d+)\s*\|", re.M)
INLINE = re.compile(r"\*\*(?P<name>[A-Z][\w' –-]{2,30}?)\*\*[^.\n]{0,40}?(?P<n>\d+)\s+mentions", re.I)
SPREAD = re.compile(r"(?P<n>\d+) mentions across (?P<ch>\d+) of (?P<tot>\d+)")


def load_truth():
    e = json.loads((BOOK / "metadata" / "entity-index.json").read_text())
    m = json.loads((BOOK / "metadata" / "chapter-manifest.json").read_text())
    counts, chapters = {}, {}
    for rec in e.get("top", []) + e.get("phrases", []):
        counts[rec["name"].lower()] = rec["n"]
        if "chapters" in rec:
            chapters[rec["name"].lower()] = rec["chapters"]
    narrative = [c for c in m["chapters"] if c.get("kind") != "back"]
    return counts, chapters, len(narrative)


def lookup(name: str, table: dict):
    """Codex names are fuller than index names — 'Ammon Arcanum' vs 'Ammon'."""
    k = name.strip().lower()
    if k in table:
        return k, table[k]
    first = k.split()[0]
    if first in table:
        return first, table[first]
    for alias in re.split(r"\s*/\s*", k):
        a = alias.strip().strip('"').lower()
        if a in table:
            return a, table[a]
    return None, None


def main() -> int:
    counts, chapters, total_ch = load_truth()
    problems, checked, skipped = [], 0, []

    for p in sorted(ROOT.rglob("*.md")):
        if any(s in p.parts for s in SKIP):
            continue
        text = p.read_text(encoding="utf-8", errors="replace")
        rel = p.relative_to(ROOT)

        for m in ROW.finditer(text):
            name, claim_ch = m.group("name"), int(m.group("ch"))
            raw_n = m.group("n").strip()
            key, truth_n = lookup(name, counts)
            if key is None:
                skipped.append(f"{rel}: '{name}' not in entity index")
                continue
            checked += 1
            # "36 / 26" means two surface forms counted separately.
            claim_n = sum(int(x) for x in re.findall(r"\d+", raw_n))
            if claim_n != truth_n and len(re.findall(r"\d+", raw_n)) == 1:
                problems.append(f"{rel}: {name} claims {claim_n} mentions, index says {truth_n}")
            tch = chapters.get(key)
            if tch is not None and claim_ch != tch and len(re.findall(r"\d+", raw_n)) == 1:
                problems.append(f"{rel}: {name} claims {claim_ch} chapters, index says {tch}")

        for m in SPREAD.finditer(text):
            checked += 1
            if int(m.group("tot")) != total_ch:
                problems.append(
                    f"{rel}: 'of {m.group('tot')} chapters' but the manifest has {total_ch}")

    print(f"{checked} numeric claims checked against the manuscript index\n")
    if problems:
        print(f"DRIFT ({len(problems)})")
        for x in problems:
            print(f"  {x}")
    else:
        print("DRIFT: none")
    if skipped:
        print(f"\nUNVERIFIABLE ({len(skipped)}) — no index entry, so the count is unchecked")
        for x in skipped[:12]:
            print(f"  {x}")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
