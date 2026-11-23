#!/usr/bin/env bash
# Restore a CI artifact into the requested directory and print its content digest.
set -euo pipefail
src=$1
dest=$2
root=$src
if [ -d "$src/dist" ]; then
  root="$src/dist"
fi
if [ -f "$src/dist.sha256" ]; then
  (cd "$src" && sha256sum --check --quiet dist.sha256)
else
  echo '::warning::Artefact ancien sans manifeste SHA-256.' >&2
fi
test -f "$root/index.html"
# Relative sorted paths bind all files, including hidden files, to the release.
digest=$(cd "$root" && find . -type f -print0 | LC_ALL=C sort -z | xargs -0 -r sha256sum | sha256sum | cut -d ' ' -f 1)
test ! -e "$dest"
mv "$root" "$dest"
printf '%s\n' "$digest"
