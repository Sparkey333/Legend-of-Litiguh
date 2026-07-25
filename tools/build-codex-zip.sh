#!/usr/bin/env bash
# Build the portable master codex bundle for Book 1.
set -euo pipefail
cd "$(dirname "$0")/.."

OUT="dist/master-codex-LoL-1-SoM.zip"
STAGE="$(mktemp -d)/master-codex-LoL-1-SoM"
mkdir -p "$STAGE"

cp README.md "$STAGE/"
cp -r shared "$STAGE/"
cp -r tools "$STAGE/"
mkdir -p "$STAGE/books"
cp -r books/book-01-stone-of-matter "$STAGE/books/"

mkdir -p dist
rm -f "$OUT"
( cd "$(dirname "$STAGE")" && zip -qr "$OLDPWD/$OUT" master-codex-LoL-1-SoM -x '*.DS_Store' '__MACOSX/*' )
rm -rf "$(dirname "$STAGE")"

echo "built $OUT"
du -h "$OUT"
unzip -l "$OUT" | tail -1
