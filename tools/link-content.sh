#!/usr/bin/env bash
# Attach the private content repo to this checkout.
#
#   bash tools/link-content.sh [/path/to/Legend-of-Litiguh-Content]
#
# This repo is the SOFTWARE. The novel, the world codex, the screenplays and the
# publishing dossier live in Sparkey333/Legend-of-Litiguh-Content, which is
# private — see NOTICE. Every builder in tools/ expects to find them at books/,
# shared/ and dist/ relative to the repo root, so this symlinks them there
# rather than threading a content-root argument through ten scripts.
#
# The links are gitignored. Nothing about the split depends on remembering not
# to commit them.
set -euo pipefail

cd "$(dirname "$0")/.."
ROOT="$PWD"

CONTENT="${1:-${LITIGUH_CONTENT:-$ROOT/../Legend-of-Litiguh-Content}}"
CONTENT="$(cd "$CONTENT" 2>/dev/null && pwd)" || {
  cat >&2 <<EOF
✗ No content repo at: ${1:-${LITIGUH_CONTENT:-../Legend-of-Litiguh-Content}}

  git clone https://github.com/Sparkey333/Legend-of-Litiguh-Content.git \\
      "$ROOT/../Legend-of-Litiguh-Content"

  Or pass the path:  bash tools/link-content.sh /path/to/content
  Or set LITIGUH_CONTENT.
EOF
  exit 1
}

[ -d "$CONTENT/books" ] || { echo "✗ $CONTENT has no books/ — is that the content repo?" >&2; exit 1; }

for d in books shared dist; do
  # Replace an existing link, but never silently delete a real directory —
  # that would be someone's un-pushed work.
  if [ -e "$ROOT/$d" ] && [ ! -L "$ROOT/$d" ]; then
    echo "✗ $d/ exists and is a real directory, not a link. Move it aside first." >&2
    exit 1
  fi
  rm -f "$ROOT/$d"
  ln -s "$CONTENT/$d" "$ROOT/$d"
  printf '  %-8s -> %s\n' "$d" "$CONTENT/$d"
done

echo
echo "✓ content attached. Now regenerate what the app reads:"
echo "    python3 tools/build-app-data.py && python3 tools/build-manuscript.py"
