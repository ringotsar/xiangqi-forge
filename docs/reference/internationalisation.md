# Langues et dictionnaires

L'interface prend en charge `fr`, `en`, `de`, `es`, `ru`, `zh-CN`, `zh-TW` et `vi`. Une
préférence enregistrée prime sur la détection. Sinon, l'application choisit la première langue
prise en charge déclarée par le navigateur, puis l'anglais en dernier recours. Une langue détectée
n'est pas enregistrée : au prochain chargement, une modification de la langue du navigateur est
donc suivie. `loadStoredLanguage()` renvoie `null` en l'absence de choix pour distinguer cette
situation d'un choix explicite de la langue de repli.

## Dictionnaires et chargement

Le paquet d'entrée contient uniquement `DEFAULT_DICTIONARY`, en anglais ; les sept autres
dictionnaires sont téléchargés à la demande par `packages/core/src/i18n/dictionary-loaders.ts`
et `src/modules/i18n/dictionary-loader.ts`. L'agrégat `TRANSLATIONS` n'est accessible que par
`@xiangqi-forge/core/i18n/dictionaries` et interdit dans `src/` hors tests : un contrôle de
frontière de modules le vérifie. Une fonction de `packages/core` reçoit le dictionnaire en
paramètre, comme `formatReviewExplanation` et `generateGameReview` ; elle ne résout pas une
langue en lisant l'agrégat, ce qui inclurait les huit dictionnaires dans le paquet d'entrée.

Lors d'un changement de langue, l'ancienne reste affichée jusqu'à l'arrivée de la nouvelle ; une
réponse périmée est ignorée et le choix n'est enregistré qu'une fois applicable. L'écran d'erreur
`board-ui/ErrorBoundary.tsx` lit le cache de manière synchrone : langue enregistrée si chargée,
anglais sinon, sans attente d'une promesse.

## Traductions et erreurs

`TRANSLATIONS` est typé `Record<SupportedLanguage, TranslationDictionary>` : TypeScript détecte
une clé manquante dans un dictionnaire, mais pas une mauvaise traduction. Chaque nouvelle clé doit
avoir une véritable traduction dans les huit langues. Les textes visibles, ainsi que les attributs
`aria-label`, `title` et `placeholder`, passent par la fonction de traduction ; les clés sont
déclarées dans les types et dictionnaires du module `i18n`.

Une clé absente ne se replie jamais sur une autre langue : en développement `t()` renvoie
`⚠<path>` et affiche un avertissement ; en production il renvoie le chemin brut. Le test
`i18n.test.ts` vérifie les deux cas avec `useI18n()` sans fournisseur.

Le catalogue historique intégré dans `game-database/memorable-games-data.ts` est une exception
éditoriale en français : ce contenu n'est pas une traduction d'interface et n'appartient pas à
`TranslationDictionary`. Sa localisation est un chantier distinct ; tout autre texte visible
passe par `t()`.
