#!/usr/bin/env bash
# Opens the issue that tells the maintainer to drop the TypeScript ignore from dependabot.yml.
#
# Runs only when `.github/ci/probe-typescript-support.sh` has established that the published
# typescript-eslint accepts TypeScript 7. Idempotent: an open issue on the same subject stops it.
set -euo pipefail

title="TypeScript 7 est supporté — retirer l'ignore de dependabot.yml"

opened=$(gh issue list \
  --state open \
  --search 'TypeScript 7 est supporté in:title' \
  --json number \
  --jq 'length')

if [ "$opened" -gt 0 ]; then
  echo "An issue already tracks this; nothing to do."
  exit 0
fi

gh issue create --title "$title" --body "$(cat <<'BODY'
Le contrôle mensuel de `.github/workflows/dependency-watch.yml` vient d'installer TypeScript 7 à côté
de `typescript-eslint@latest`, et npm a accepté : la plage de compatibilité s'est élargie.

Il reste deux gestes, et cette issue les porte :

1. retirer le bloc `ignore` sur `typescript` dans `.github/dependabot.yml` (il porte un commentaire
   qui renvoie ici) ;
2. laisser Dependabot proposer la montée, puis fermer cette issue et l'issue qui a motivé le blocage.

Rien d'autre n'est à faire : le workflow ne se manifestera plus une fois le bloc retiré, puisque la
montée passera par Dependabot.
BODY
)"
