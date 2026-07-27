#!/usr/bin/env bash
# Build the portable master codex bundle for Book 1.
set -euo pipefail
cd "$(dirname "$0")/.."

OUT="dist/master-codex-LoL-1-SoM.zip"
STAGE="$(mktemp -d)/master-codex-LoL-1-SoM"
mkdir -p "$STAGE"

# Rebuild the mobile editions first so the bundle can never ship a stale one.
mkdir -p dist
python3 tools/build-epub.py books/book-01-stone-of-matter dist/Stone-of-Matter.epub
python3 tools/build-mobile-codex.py dist/LoL-Codex-Mobile.html

cp README.md "$STAGE/"
cp -r shared "$STAGE/"
cp -r tools "$STAGE/"
mkdir -p "$STAGE/books"
cp -r books/book-01-stone-of-matter "$STAGE/books/"

# The mobile editions travel with the bundle: it is the thing people hand to a phone.
mkdir -p "$STAGE/mobile"
cp dist/Stone-of-Matter.epub dist/LoL-Codex-Mobile.html "$STAGE/mobile/"

mkdir -p dist
rm -f "$OUT"
( cd "$(dirname "$STAGE")" && zip -qr "$OLDPWD/$OUT" master-codex-LoL-1-SoM -x '*.DS_Store' '__MACOSX/*' )
rm -rf "$(dirname "$STAGE")"

echo "built $OUT"
du -h "$OUT"
unzip -l "$OUT" | tail -1
