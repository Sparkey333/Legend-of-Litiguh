#!/usr/bin/env bash
# Build slim Legend of Litiguh Studio for macOS (.app + .dmg) from Linux CI.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

VERSION="$(node -p "require('./package.json').version")"
DMG_BASENAME="Legend-of-Litiguh-Studio-macOS"
OUT_DIR="$ROOT/releases/mac"
PACK_ROOT="$OUT_DIR/pack-src"
SERVER_DIST="$OUT_DIR/server-dist"
DOWNLOADS_DIR="$ROOT/Downloads"
PUBLIC_DIR="$ROOT/public/downloads"
ARTIFACT_DIR="/opt/cursor/artifacts/litiguh-dmg"

echo "==> Cleaning prior release outputs"
rm -rf "$OUT_DIR"
rm -f "$DOWNLOADS_DIR"/*.dmg "$DOWNLOADS_DIR"/*.zip \
  "$PUBLIC_DIR"/*.dmg "$PUBLIC_DIR"/*.zip \
  "$ARTIFACT_DIR"/*.dmg "$ARTIFACT_DIR"/*.zip 2>/dev/null || true
mkdir -p "$OUT_DIR" "$DOWNLOADS_DIR" "$PUBLIC_DIR" "$ARTIFACT_DIR"

echo "==> Building Next.js standalone"
npm run build

STANDALONE="$ROOT/.next/standalone"
STATIC_SRC="$ROOT/.next/static"
PUBLIC_SRC="$ROOT/public"

if [[ ! -f "$STANDALONE/server.js" ]]; then
  echo "Standalone server missing"
  exit 1
fi

echo "==> Pruning standalone into server-dist (no Downloads/releases)"
rm -rf "$SERVER_DIST"
mkdir -p "$SERVER_DIST"
# Copy only what the Next server needs
cp -a "$STANDALONE/server.js" "$SERVER_DIST/"
cp -a "$STANDALONE/package.json" "$SERVER_DIST/" 2>/dev/null || true
[[ -f "$STANDALONE/package-lock.json" ]] && cp -a "$STANDALONE/package-lock.json" "$SERVER_DIST/" || true
[[ -d "$STANDALONE/node_modules" ]] && cp -a "$STANDALONE/node_modules" "$SERVER_DIST/"
mkdir -p "$SERVER_DIST/.next"
cp -a "$STATIC_SRC" "$SERVER_DIST/.next/static"
# Public assets without mac binaries
  mkdir -p "$SERVER_DIST/public/downloads"
  shopt -s dotglob nullglob
  for item in "$PUBLIC_SRC"/*; do
    base="$(basename "$item")"
    if [[ "$base" == "downloads" ]]; then
      mkdir -p "$SERVER_DIST/public/downloads"
      # copy non-binary download helpers only
      [[ -f "$PUBLIC_SRC/downloads/.gitkeep" ]] && cp -a "$PUBLIC_SRC/downloads/.gitkeep" "$SERVER_DIST/public/downloads/"
      continue
    fi
    cp -a "$item" "$SERVER_DIST/public/"
  done
  shopt -u dotglob nullglob
  rm -rf "$SERVER_DIST/Downloads" "$SERVER_DIST/releases" "$SERVER_DIST/content/drive-mirror" 2>/dev/null || true

echo "server-dist size: $(du -sh "$SERVER_DIST" | awk '{print $1}')"

echo "==> Preparing slim Electron pack source"
mkdir -p "$PACK_ROOT/desktop"
cp "$ROOT/desktop/main.cjs" "$ROOT/desktop/preload.cjs" "$PACK_ROOT/desktop/"
# Packaged app resolves standalone beside Resources via process.resourcesPath/standalone
# Point electron main at the same relative layout.
cat > "$PACK_ROOT/package.json" <<EOF
{
  "name": "legend-of-litiguh-studio",
  "version": "${VERSION}",
  "private": true,
  "main": "desktop/main.cjs",
  "productName": "Legend of Litiguh Studio"
}
EOF

ELECTRON_VERSION="$(node -p "require('electron/package.json').version")"

echo "==> Packaging Electron macOS apps (electron@${ELECTRON_VERSION})"
npx --yes electron-packager@17.1.2 "$PACK_ROOT" "Legend of Litiguh Studio" \
  --platform=darwin \
  --arch=x64,arm64 \
  --out="$OUT_DIR" \
  --overwrite \
  --asar \
  --electron-version="$ELECTRON_VERSION" \
  --extra-resource="$SERVER_DIST" \
  --app-bundle-id="com.blbarkey.legendoflitiguh" \
  --app-category-type="public.app-category.entertainment" \
  --app-version="$VERSION" \
  --build-version="$VERSION" \
  --darwin-dark-mode-support

# electron-packager names extra-resource by folder basename → server-dist
# Rename to standalone expected by desktop/main.cjs
for ARCH in x64 arm64; do
  APP_DIR="$OUT_DIR/Legend of Litiguh Studio-darwin-${ARCH}/Legend of Litiguh Studio.app"
  RES_DIR="$APP_DIR/Contents/Resources"
  if [[ -d "$RES_DIR/server-dist" && ! -d "$RES_DIR/standalone" ]]; then
    mv "$RES_DIR/server-dist" "$RES_DIR/standalone"
  fi
  if [[ ! -f "$RES_DIR/standalone/server.js" ]]; then
    echo "Missing bundled server for $ARCH"
    ls -la "$RES_DIR" || true
    exit 1
  fi
  APP_SIZE=$(du -sm "$APP_DIR" | awk '{print $1}')
  echo "App $ARCH size: ${APP_SIZE}M"
  if [[ "$APP_SIZE" -gt 500 ]]; then
    echo "ERROR: app unexpectedly large (${APP_SIZE}M). Aborting before DMG."
    du -sh "$RES_DIR"/* | sort -hr | head
    exit 1
  fi
done

make_dmg() {
  local ARCH="$1"
  local APP_PARENT="$OUT_DIR/Legend of Litiguh Studio-darwin-${ARCH}"
  local STAGE="$OUT_DIR/dmg-stage-${ARCH}"
  local DMG_PATH="$OUT_DIR/${DMG_BASENAME}-${ARCH}.dmg"

  rm -rf "$STAGE"
  mkdir -p "$STAGE"
  cp -a "$APP_PARENT/Legend of Litiguh Studio.app" "$STAGE/"
  ln -s /Applications "$STAGE/Applications"
  cat > "$STAGE/README.txt" <<EOF
Legend of Litiguh Studio (macOS ${ARCH})
Version ${VERSION}

1. Drag "Legend of Litiguh Studio" into Applications.
2. Open it from Applications (right-click → Open if Gatekeeper blocks unsigned builds).
3. The studio runs locally in a desktop window.

Author: B. L. Barkey
EOF

  rm -f "$DMG_PATH"
  genisoimage \
    -V "Litiguh Studio" \
    -D -R -apple -no-pad \
    -o "$DMG_PATH" \
    "$STAGE"

  DMG_SIZE=$(du -sm "$DMG_PATH" | awk '{print $1}')
  echo "Created $DMG_PATH (${DMG_SIZE}M)"
  if [[ "$DMG_SIZE" -gt 600 ]]; then
    echo "ERROR: DMG unexpectedly large (${DMG_SIZE}M)"
    exit 1
  fi
}

echo "==> Creating DMG images"
make_dmg x64
make_dmg arm64

cp -f "$OUT_DIR/${DMG_BASENAME}-arm64.dmg" "$OUT_DIR/${DMG_BASENAME}.dmg"

for ARCH in x64 arm64; do
  (
    cd "$OUT_DIR/Legend of Litiguh Studio-darwin-${ARCH}"
    zip -qry "$OUT_DIR/${DMG_BASENAME}-${ARCH}.zip" "Legend of Litiguh Studio.app"
  )
done

echo "==> Publishing to Downloads/, public/downloads/, artifacts"
cp -f "$OUT_DIR/${DMG_BASENAME}.dmg" "$DOWNLOADS_DIR/"
cp -f "$OUT_DIR/${DMG_BASENAME}-arm64.dmg" "$DOWNLOADS_DIR/"
cp -f "$OUT_DIR/${DMG_BASENAME}-x64.dmg" "$DOWNLOADS_DIR/"
cp -f "$OUT_DIR/${DMG_BASENAME}-arm64.zip" "$DOWNLOADS_DIR/"
cp -f "$OUT_DIR/${DMG_BASENAME}-x64.zip" "$DOWNLOADS_DIR/"

cp -f "$OUT_DIR/${DMG_BASENAME}.dmg" "$PUBLIC_DIR/"
cp -f "$OUT_DIR/${DMG_BASENAME}-arm64.dmg" "$PUBLIC_DIR/"
cp -f "$OUT_DIR/${DMG_BASENAME}-x64.dmg" "$PUBLIC_DIR/"

cp -f "$OUT_DIR/${DMG_BASENAME}.dmg" "$ARTIFACT_DIR/"
cp -f "$OUT_DIR/${DMG_BASENAME}-arm64.dmg" "$ARTIFACT_DIR/"
cp -f "$OUT_DIR/${DMG_BASENAME}-x64.dmg" "$ARTIFACT_DIR/"
cp -f "$OUT_DIR/${DMG_BASENAME}-arm64.zip" "$ARTIFACT_DIR/"
cp -f "$OUT_DIR/${DMG_BASENAME}-x64.zip" "$ARTIFACT_DIR/"

cat > "$DOWNLOADS_DIR/README.md" <<EOF
# Legend of Litiguh Studio — macOS downloads

| File | Arch |
| --- | --- |
| \`${DMG_BASENAME}.dmg\` | Apple Silicon (arm64) default |
| \`${DMG_BASENAME}-arm64.dmg\` | Apple Silicon |
| \`${DMG_BASENAME}-x64.dmg\` | Intel Mac |

Landing page: **/downloads/${DMG_BASENAME}.dmg**

Rebuild: \`npm run build:mac-dmg\`

**Gatekeeper:** unsigned — Right-click → Open on first launch.

Cloud agents cannot write your Mac \`~/Downloads\`. Copy from this folder, the site link, or Cursor artifacts.
EOF

cp -f "$DOWNLOADS_DIR/README.md" "$ARTIFACT_DIR/README.md"

echo "==> Done"
ls -lh "$DOWNLOADS_DIR"/*.dmg "$PUBLIC_DIR"/*.dmg
