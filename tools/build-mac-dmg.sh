#!/usr/bin/env bash
# Build the Legend of Litiguh desktop app and its .dmg. macOS only.
#
# Tauri shells out to hdiutil and codesign to make a .dmg, and both are macOS-only,
# so this cannot run in CI on Linux. Everything it depends on is already verified:
# `cargo check` passes and the icon is RGBA.
#
#   bash tools/build-mac-dmg.sh
set -euo pipefail

cd "$(dirname "$0")/.."

if [[ "$(uname -s)" != "Darwin" ]]; then
  echo "This must run on macOS. hdiutil and codesign do not exist elsewhere." >&2
  exit 1
fi

command -v cargo >/dev/null || {
  echo "Rust is missing. Install it:  curl https://sh.rustup.rs -sSf | sh" >&2; exit 1; }
command -v node >/dev/null || { echo "Node is missing." >&2; exit 1; }

echo "==> Regenerating app data from the manuscript"
python3 tools/build-atlas.py       books/book-01-stone-of-matter app/src/data/atlas.json
python3 tools/build-screenplay.py  books/book-01-stone-of-matter app/src/data/screenplay.json
python3 tools/build-memory-index.py books/book-01-stone-of-matter app/src/data/memory.json
python3 tools/build-distillation.py books/book-01-stone-of-matter app/src/data/distillation.json
python3 tools/build-worlds.py
# The only producer of book.json, codex.json and snowflake.json. It was wired
# into neither build path, so a .dmg built from a clean tree silently shipped a
# stale codex.
python3 tools/build-app-data.py
python3 tools/build-publishing.py
# The novel itself. Gitignored, so it must be generated on every build or the
# revision surface has nothing to work on.
python3 tools/build-manuscript.py

echo "==> Guards"
python3 tools/check-canon.py

# A failed dmg run leaves its read-write scratch image ATTACHED. The next run
# then fails too, because hdiutil will not re-attach an image that is already
# mounted — so one transient failure poisons every build after it until someone
# notices. Detach and delete any leftovers before starting.
echo "==> Clearing stale disk images"
BUNDLE_MACOS="app/src-tauri/target/release/bundle/macos"
hdiutil info 2>/dev/null | awk '/^image-path.*[Ll]itiguh/{found=1} /^\/dev\/disk/{if(found){print $1; found=0}}' |
  sort -u | while read -r dev; do
    echo "    detaching stale image at $dev"
    hdiutil detach "$dev" -force >/dev/null 2>&1 || true
  done
# The (N) qualifier matters: without it zsh aborts the script on no-match, and
# under `set -e` that silently kills the whole build.
rm -f "$BUNDLE_MACOS"/rw.*.dmg 2>/dev/null || true

echo "==> Installing dependencies"
cd app
npm ci || npm install

echo "==> Building the frontend"
npm run build

# The guard for the failure that has no symptom: Tauri only checks that
# frontendDist is a directory, so a build with no index.html still produces a
# .dmg — one that opens a blank window.
echo "==> Verifying the frontend is a real static site"
python3 ../tools/check-static-build.py .

echo "==> Checking no unsubstantiated claim reaches a shipped surface"
cd .. && python3 tools/check-claims.py && cd app

echo "==> Building (first run compiles the Rust tree — expect several minutes)"
npm run tauri -- build

DMG=$(find src-tauri/target/release/bundle/dmg -name '*.dmg' 2>/dev/null | head -1)
if [[ -n "$DMG" ]]; then
  echo
  echo "Built: $(cd .. && pwd)/app/$DMG"
  open -R "$DMG" 2>/dev/null || true
else
  echo "No .dmg found. Check the tauri output above." >&2
  exit 1
fi

cat <<'NOTE'

Note: this build is UNSIGNED. Fine on your own machine — Gatekeeper will warn
anyone else. To open it the first time: right-click the app, choose Open.
Signing needs an Apple Developer ID.
NOTE
