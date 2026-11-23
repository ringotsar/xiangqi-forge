#!/usr/bin/env bash
# Publish context and snapshot approval history before GitHub presents the gate.
set -euo pipefail
: "${TARGET:?}" "${PREVIOUS_VERSION:?}" "${PREVIOUS_DEPLOYMENT:?}" "${NEW_VERSION:?}" "${NEW_DEPLOYMENT:?}" "${PREVIOUS_INDEX_HASH:?}" "${GITHUB_OUTPUT:?}" "${GITHUB_STEP_SUMMARY:?}" "${GITHUB_REPOSITORY:?}" "${GITHUB_RUN_ID:?}" "${GITHUB_RUN_ATTEMPT:?}"
case "$TARGET" in alpha|beta|production) ;; *) exit 1 ;; esac
for value in "$PREVIOUS_VERSION" "$PREVIOUS_DEPLOYMENT" "$NEW_VERSION" "$NEW_DEPLOYMENT"; do
  [[ "$value" =~ ^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$ ]] || exit 1
done
[[ "$PREVIOUS_INDEX_HASH" =~ ^[0-9a-f]{64}$ ]] || exit 1
[ "$PREVIOUS_DEPLOYMENT" != "$NEW_DEPLOYMENT" ] || exit 1
[ "$PREVIOUS_VERSION" != "$NEW_VERSION" ] || exit 1
reviews=$(gh api "repos/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID/approvals")
previous_sha=${PREVIOUS_SHA:-}
new_sha=${NEW_SHA:-}
if [[ ! "$previous_sha" =~ ^[0-9a-f]{40}$ ]]; then previous_sha='non disponible'; fi
if [[ ! "$new_sha" =~ ^[0-9a-f]{40}$ ]]; then new_sha='non disponible'; fi
environment="$TARGET-rollback"
count=$(jq -er --arg env "$environment" '[.[] | select(.state == "approved" and .user.type == "User" and any(.environments[]; .name == $env))] | length' <<< "$reviews")
{
  echo "approval_count=$count"
  echo "attempt=$GITHUB_RUN_ATTEMPT"
} >> "$GITHUB_OUTPUT"
{
  echo "## Retour arrière proposé : $TARGET"
  echo
  echo "La vérification a échoué. Aucune modification supplémentaire n'a encore été faite."
  echo "- Commit publié : \`$new_sha\` ; commit précédent : \`$previous_sha\` (si disponible)"
  echo "- Version publiée : \`$NEW_VERSION\` (déploiement \`$NEW_DEPLOYMENT\`)"
  echo "- Version à restaurer : \`$PREVIOUS_VERSION\` (déploiement \`$PREVIOUS_DEPLOYMENT\`)"
  echo "- Empreinte de la page précédente : \`$PREVIOUS_INDEX_HASH\`"
  echo "- Consultez le job de vérification en échec pour le détail."
  echo "- Pour autoriser ce retour : Review deployments → $environment → Approve and deploy. Ce bouton remet la version précédente."
  echo "- Reject laisse la version publiée en place. Le retour est refusé si le site a été redéployé entre-temps."
} >> "$GITHUB_STEP_SUMMARY"
