#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
tmp=$(mktemp ./night-XXXXXX.md)
trap 'rm -f "$tmp"' EXIT
sed -e 's/^theme: mai08$/theme: mai08-night/' -e 's|assets/\([a-z]*\.png\)|dark/assets/\1|g' guide.md > "$tmp"
for ext in pdf pptx; do
  marp guide.md --theme mai.css --html --allow-local-files -o "guide.$ext" "$@"
  marp "$tmp" --html --allow-local-files -o "guide-dark.$ext" "$@" --theme-set mai.css night.css
done
if command -v pdftotext >/dev/null; then
  diff <(pdftotext -layout guide.pdf -) <(pdftotext -layout guide-dark.pdf -)
fi
