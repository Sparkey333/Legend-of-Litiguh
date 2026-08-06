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

echo "==> Guards"
python3 tools/check-canon.py

echo "==> Installing dependencies"
cd app
npm install
npm ls @tauri-apps/cli >/dev/null 2>&1 || npm install -D @tauri-apps/cli

echo "==> Building (first run compiles the Rust tree — expect several minutes)"
npx tauri build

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
