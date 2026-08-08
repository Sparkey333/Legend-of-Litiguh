#!/usr/bin/env python3
"""Verify that every cross-reference in the codex resolves, and map the graph.

The repo's whole method is "cite, never duplicate" — which only works if the
citations are real. This walks every Markdown file, resolves both link forms the
codex actually uses, and reports what is broken and what is unreachable.

Two forms are checked:
  [text](relative/path.md)     ordinary Markdown links
  `path/to/file.md`            inline-code paths, which the codex uses constantly

Backtick paths are only treated as references when they look like repo paths
(contain a slash and a known extension), so prose like `**Status:**` is ignored.

    python3 tools/check-links.py
"""
from __future__ import annotations
import re, subprocess, sys
from collections import defaultdict
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKIP = {".git", "node_modules", "dist", ".output", "target", "__MACOSX", ".nitro"}
EXTS = (".md", ".json", ".py", ".docx", ".pdf", ".epub", ".html", ".txt", ".sh", ".tsx", ".ts")

MD_LINK = re.compile(r"\[[^\]]*\]\(([^)\s#]+)(?:#[^)]*)?\)")
CODE_PATH = re.compile(r"`([^`\n]+?)`")


def walk():
    for p in ROOT.rglob("*.md"):
        if any(part in SKIP for part in p.parts):
            continue
        yield p


def candidates(text: str):
    for m in MD_LINK.finditer(text):
        yield m.group(1), "link"
    for m in CODE_PATH.finditer(text):
        v = m.group(1).strip()
        if "/" in v and v.endswith(EXTS) and " " not in v:
            yield v, "code"


@lru_cache(maxsize=None)
def ignored(raw: str) -> bool:
    """Is this path one .gitignore deliberately excludes? `git check-ignore` answers for
    the real ignore rules rather than a second copy of them kept here."""
    try:
        return subprocess.run(["git", "check-ignore", "-q", raw], cwd=ROOT,
                              capture_output=True, timeout=10).returncode == 0
    except Exception:
        return False


def main() -> int:
    files = sorted(walk())
    known = {p.resolve() for p in files}
    out_edges = defaultdict(set)
    in_edges = defaultdict(set)
    broken: list[tuple[Path, str, str]] = []
    checked = 0

    for f in files:
        text = f.read_text(encoding="utf-8", errors="replace")
        for raw, kind in candidates(text):
            if raw.startswith(("http://", "https://", "mailto:")):
                continue
            # Globs and template placeholders describe a shape, not a file.
            if any(ch in raw for ch in "*${}<>…") or "0N" in raw:
                continue
            checked += 1
            # Relative to the citing file first, then to the repo root — the
            # codex uses both, and both are legitimate.
            target = (f.parent / raw).resolve()
            if not target.exists():
                alt = (ROOT / raw).resolve()
                target = alt if alt.exists() else target
            if target.exists():
                if target.suffix == ".md" and target in known:
                    out_edges[f.resolve()].add(target)
                    in_edges[target].add(f.resolve())
            elif ignored(raw):
                # A path the repo deliberately refuses to track is absent on purpose.
                # Documenting where such a file goes is the opposite of a dead reference.
                checked -= 1
            else:
                broken.append((f, raw, kind))

    rel = lambda p: str(Path(p).relative_to(ROOT))

    print(f"{len(files)} Markdown files · {checked} references checked\n")

    if broken:
        print(f"DEAD REFERENCES ({len(broken)})")
        for f, raw, kind in broken:
            print(f"  {rel(f)}")
            print(f"      -> {raw}   [{kind}]")
    else:
        print("DEAD REFERENCES: none")

    orphans = [
        f for f in files
        if not in_edges.get(f.resolve())
        and f.name != "README.md"
        and "/manuscript/" not in f.as_posix()   # reached via chapter-manifest.json
    ]
    print(f"\nUNREFERENCED ({len(orphans)}) — reachable only by knowing the path")
    for f in orphans:
        print(f"  {rel(f)}")

    hubs = sorted(in_edges.items(), key=lambda kv: -len(kv[1]))[:8]
    print("\nMOST-CITED")
    for t, srcs in hubs:
        print(f"  {len(srcs):>2}  {rel(t)}")

    return 1 if broken else 0


if __name__ == "__main__":
    sys.exit(main())
