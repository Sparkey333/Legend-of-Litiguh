#!/usr/bin/env python3
"""Guard: no unsubstantiated claim may appear in anything a customer sees.

The CIPA EVVY Book Award was printed on the app's home page, the public landing
page and the dashboard. Nothing in this repo or any public source substantiates
it, and the award that IS documented — a Wishing Shelf Red Ribbon — appeared
nowhere in the product. An award claim you cannot produce is an App Review
Guideline 2.3 problem, it is FTC-actionable in marketing copy, and the EVVY seal
is CIPA's mark.

It was struck from six places on 2026-08-11. This is what stops it coming back
the next time someone regenerates the landing page from memory.

    python3 tools/check-claims.py

Claims live in shared/publishing/rights.json. Anything marked `unverified` there
is banned from shipped surfaces until its evidence exists — at which point you
flip it to `confirmed` and the ban lifts on its own.
"""
from __future__ import annotations
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# Scan BUILT OUTPUT, not source. The first version of this guard read .tsx and
# .py and produced 18 hits, every one of them a comment explaining why the claim
# was removed, or the dossier legitimately discussing it. Rendered text has no
# comments and no metadata — it is exactly, and only, what a customer sees.
# Scoped to surfaces that ASSERT things to an audience. /republish and the rest
# of the app are the author's private workbench — the Decisions tab has to be
# able to ask "can you produce the EVVY?" without the guard mistaking the
# question for the claim. Scanning the whole app made exactly that error.
SHIPPED = [
    "app/dist/client/index.html",   # the app's front page — where the badge was
    "dist/LoL-Landing.html",        # the public landing page
    "dist/LoL-Codex-Mobile.html",   # the offline codex, distributed to readers
]


def banned_terms() -> list[tuple[str, str]]:
    rights = json.loads((ROOT / "shared/publishing/rights.json").read_text())
    out = []
    for a in rights.get("awards", []):
        if a.get("verified") in {"unverified", "disputed"}:
            name = a["name"]
            out.append((name, name))
            # The badge said "EVVY" alone, which no full-name search would find.
            for word in re.findall(r"\b[A-Z]{3,}\b", name):
                out.append((word, name))
    return out


def main() -> None:
    terms = banned_terms()
    if not terms:
        print("ok no unverified claims to police")
        return

    hits, scanned = [], 0
    for target in SHIPPED:
        p = ROOT / target
        files = [p] if p.is_file() else sorted(p.rglob("*.html")) if p.is_dir() else []
        for f in files:
            if not f.is_file():
                continue
            scanned += 1
            html = f.read_text(encoding="utf-8", errors="replace")
            # Strip script, style and comments, then tags — leaving visible text.
            body = re.sub(r"<(script|style)\b.*?</\1>", " ", html, flags=re.S | re.I)
            body = re.sub(r"<!--.*?-->", " ", body, flags=re.S)
            text = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", body))
            for term, claim in terms:
                if re.search(rf"\b{re.escape(term)}\b", text):
                    i = re.search(rf"\b{re.escape(term)}\b", text).start()
                    hits.append((f.relative_to(ROOT), 0, term, claim, text[max(0, i - 40):i + 60].strip()))

    if not scanned:
        print("· nothing built yet — run `npm run build` and the landing builder first, then re-run")
        return

    if hits:
        print(f"✗ {len(hits)} unsubstantiated claim(s) in shipped surfaces:\n", file=sys.stderr)
        for f, _n, term, claim, line in hits:
            print(f"  {f}  '{term}'  ({claim})\n      …{line}…", file=sys.stderr)
        print(
            "\n  Either produce the evidence and set verified=confirmed in "
            "shared/publishing/rights.json,\n  or take the claim out of the product.",
            file=sys.stderr,
        )
        sys.exit(1)

    print(f"ok no unsubstantiated claims in {scanned} rendered page(s) ({len(terms)} term(s) policed)")


if __name__ == "__main__":
    main()
