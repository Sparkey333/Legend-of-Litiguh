#!/usr/bin/env python3
"""Guard: the desktop bundle must be a real static site.

This exists because of a failure that is invisible without it. Tauri's
`frontendDist` check only asks whether the *directory* exists — it never looks
for an entry document. So when the build emitted a Cloudflare Worker instead of
HTML, `tauri build` succeeded, produced a signed .dmg, and shipped an app whose
window was blank. CI passed the whole way: it only confirmed a .dmg existed.

Run this after `npm run build` and before `tauri build`.

    python3 tools/check-static-build.py [app_dir]

Exits non-zero with the reason. Checks, in order of how badly each one bites:

  1. `frontendDist` in tauri.conf.json resolves to a directory that exists.
  2. That directory holds an `index.html` — the document the window boots from.
  3. That index.html is a rendered page, not an empty shell or an error page.
  4. Every route in src/routes/ has a prerendered HTML file, so a direct load of
     a deep path is not a 404.
  5. No stale `.output/` (nitro/worker) build is lying around to be mistaken for
     the real one.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

# A prerendered page carries the app chrome. Below this, something rendered but
# produced nothing — an error boundary, or a shell that never hydrated content.
MIN_TEXT_CHARS = 400

# Routes that intentionally have no static HTML: layouts, dynamic params, and
# the root wrapper. A `$param` route cannot be prerendered without a path list.
ROUTE_SKIP = re.compile(r"(^__|\$|^-|\.test\.|README)")

FAIL = "\033[31m✗\033[0m" if sys.stdout.isatty() else "FAIL"
OK = "\033[32m✓\033[0m" if sys.stdout.isatty() else "ok"


def die(msg: str, fix: str) -> None:
    print(f"{FAIL} {msg}\n  fix: {fix}", file=sys.stderr)
    sys.exit(1)


def visible_text(html: str) -> str:
    """Strip tags, script and style, and collapse whitespace."""
    body = re.sub(r"<(script|style)\b.*?</\1>", " ", html, flags=re.S | re.I)
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", body)).strip()


def route_paths(routes_dir: Path) -> list[str]:
    """URL paths implied by the route files, TanStack file-router conventions."""
    paths = []
    for f in sorted(routes_dir.rglob("*.tsx")):
        stem = f.relative_to(routes_dir).with_suffix("").as_posix()
        if ROUTE_SKIP.search(stem) or ROUTE_SKIP.search(f.name):
            continue
        paths.append("/" if stem == "index" else "/" + stem.removesuffix("/index"))
    return paths


def main() -> None:
    app = Path(sys.argv[1] if len(sys.argv) > 1 else "app").resolve()
    conf_path = app / "src-tauri" / "tauri.conf.json"
    if not conf_path.is_file():
        die(f"no tauri.conf.json at {conf_path}", "pass the app directory as argv[1]")

    conf = json.loads(conf_path.read_text())
    rel = conf.get("build", {}).get("frontendDist")
    if not rel:
        die("tauri.conf.json has no build.frontendDist", "set it to ../dist/client")

    dist = (conf_path.parent / rel).resolve()
    if not dist.is_dir():
        die(
            f"frontendDist does not exist: {rel} -> {dist}",
            "run `npm run build` first, and check the path matches the build output",
        )

    index = dist / "index.html"
    if not index.is_file():
        emitted = sorted(p.name for p in dist.iterdir())[:12]
        die(
            f"no index.html in {rel} — the window would open blank.\n"
            f"  {rel} contains: {', '.join(emitted) or '(empty)'}",
            "enable prerender in vite.config.ts, and do not enable `spa` "
            "(its mask path is `/`, so it consumes the home route into _shell.html)",
        )

    text = visible_text(index.read_text(encoding="utf-8", errors="replace"))
    if len(text) < MIN_TEXT_CHARS:
        die(
            f"index.html rendered only {len(text)} chars of text — it is a shell "
            f"or an error page, not the home route.\n  got: {text[:160]!r}",
            "check the prerender step actually rendered `/` without throwing",
        )

    missing = [
        p
        for p in route_paths(app / "src" / "routes")
        if not (dist / "index.html" if p == "/" else dist / p.lstrip("/") / "index.html").is_file()
    ]
    if missing:
        die(
            f"{len(missing)} route(s) have no prerendered HTML: {', '.join(missing)}",
            "a direct load of those paths 404s in the packaged app — check the "
            "prerender crawl reached them, or add them to `pages` in vite.config.ts",
        )

    stale = app / ".output"
    if stale.is_dir():
        die(
            "a stale .output/ (nitro worker build) is present next to dist/",
            "rm -rf app/.output — nitro is off; it is only ever a leftover now",
        )

    n = sum(1 for _ in dist.rglob("*.html"))
    print(f"{OK} static build OK — {n} prerendered pages, index.html has {len(text)} chars of text")


if __name__ == "__main__":
    main()
