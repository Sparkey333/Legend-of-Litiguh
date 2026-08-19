#!/usr/bin/env python3
"""Compose shared/publishing/*.json into app/src/data/publishing.json.

Same split as everything else in this repo: the files under shared/publishing/
are policy — human decisions, hand-edited. This composes them, derives the
counts and rollups the app would otherwise have to recompute, and writes one
file the app imports.

    python3 tools/build-publishing.py [out_path]

It also validates, because a publishing record whose claims drift is worse than
no record. It exits non-zero when:

  * a source file is missing or is not valid JSON
  * a record carries an unknown `verified` value
  * a credential-shaped string appears anywhere (same rule as build-app-card.py:
    this dossier records that a secret exists, never what it is)
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "shared" / "publishing"
DEFAULT_OUT = ROOT / "app" / "src" / "data" / "publishing.json"

PARTS = ["editions", "listings", "rights", "revision-brief", "republish-options", "repos",
         "archive", "open-items"]

VERIFIED_VALUES = {"confirmed", "reported", "unverified", "disputed"}

# Anything that looks like a real credential rather than a reference to one.
SECRET_PATTERNS = [
    (re.compile(r"\beyJ[A-Za-z0-9_-]{20,}"), "a JWT"),
    (re.compile(r"\bsk-[A-Za-z0-9]{20,}"), "an API key"),
    (re.compile(r"\bghp_[A-Za-z0-9]{30,}"), "a GitHub token"),
    (re.compile(r"\bAIza[0-9A-Za-z_-]{30,}"), "a Google API key"),
    (re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----"), "a private key"),
    (re.compile(r"\b[a-z]{4}-[a-z]{4}-[a-z]{4}-[a-z]{4}\b"), "an Apple app-specific password"),
]

# The archive index deliberately records local paths, which contain a username.
# That is the point of it, and it never leaves this machine.
SECRET_EXEMPT = {"archive"}


def walk_strings(node, path="$"):
    if isinstance(node, dict):
        for k, v in node.items():
            yield from walk_strings(v, f"{path}.{k}")
    elif isinstance(node, list):
        for i, v in enumerate(node):
            yield from walk_strings(v, f"{path}[{i}]")
    elif isinstance(node, str):
        yield path, node


def load(name: str) -> dict:
    p = SRC / f"{name}.json"
    if not p.is_file():
        sys.exit(f"missing source file: {p.relative_to(ROOT)}")
    try:
        return json.loads(p.read_text())
    except json.JSONDecodeError as e:
        sys.exit(f"{p.relative_to(ROOT)} is not valid JSON: {e}")


def validate(name: str, data: dict) -> list[str]:
    problems = []
    for where, text in walk_strings(data):
        if where.endswith(".verified") and text not in VERIFIED_VALUES:
            problems.append(
                f"{name}{where[1:]}: unknown verified value {text!r} "
                f"(expected one of {', '.join(sorted(VERIFIED_VALUES))})"
            )
        if name not in SECRET_EXEMPT:
            for pattern, what in SECRET_PATTERNS:
                if pattern.search(text):
                    problems.append(
                        f"{name}{where[1:]}: looks like {what}. This dossier records "
                        f"that a credential exists and where to get it, never its value."
                    )
    return problems


def main() -> None:
    parts, problems = {}, []
    for name in PARTS:
        data = load(name)
        problems += validate(name, data)
        parts[name.replace("-", "_")] = data

    if problems:
        print("build-publishing: refusing to write —", file=sys.stderr)
        for p in problems:
            print(f"  {p}", file=sys.stderr)
        sys.exit(1)

    editions = parts["editions"]
    rights = parts["rights"]

    # Rollups the app would otherwise recompute on every render, and which are
    # the numbers a person actually wants on the /republish dashboard.
    books = editions.get("books", [])
    published = [b for b in books if b.get("status") == "published"]
    all_editions = [(b, e) for b in books for e in b.get("editions", [])]
    unresolved = [e for e in rights.get("encumbrances", []) if e.get("owner")]
    unverified_awards = [a for a in rights.get("awards", []) if a.get("verified") == "unverified"]
    open_items = [i for g in parts["open_items"].get("groups", []) for i in g.get("items", [])]

    out = {
        "$generated": "tools/build-publishing.py — do not hand-edit. Edit shared/publishing/*.json.",
        **parts,
        "summary": {
            "books_total": len(books),
            "books_published": len(published),
            "editions_total": len(all_editions),
            "formats": sorted({e.get("format", "?") for _, e in all_editions}),
            "in_print": sum(1 for _, e in all_editions if e.get("status") == "in-print"),
            "open_rights_questions": len(rights.get("open_questions", [])),
            "unresolved_encumbrances": len(unresolved),
            "unverified_award_claims": len(unverified_awards),
            "open_items": len(open_items),
            "blocking": [
                {
                    "id": e["id"],
                    "subject": e["subject"],
                    "blocks": e.get("blocks", []),
                    "owner": e.get("owner", "you"),
                }
                for e in unresolved
                if e.get("blocks")
            ],
        },
    }

    out_path = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_OUT
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(out, indent=2, ensure_ascii=False) + "\n")

    s = out["summary"]
    print(
        f"wrote {out_path.relative_to(ROOT)} — "
        f"{s['books_published']}/{s['books_total']} books published, "
        f"{s['editions_total']} editions, "
        f"{s['unresolved_encumbrances']} unresolved rights items, "
        f"{s['unverified_award_claims']} unverified award claim(s)"
    )


if __name__ == "__main__":
    main()
