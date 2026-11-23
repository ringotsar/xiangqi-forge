# Lot ajouré — localiser le catalogue éditorial des parties historiques

> **Statut : ajouré, non engagé.** Aucune tâche n'est créée dans la feuille de route, aucun jalon
> n'en dépend. Décision porteuse : [`ADR-024`](../../decisions/ADR-024-editorial-catalogue-localisation.md).

## 1. Périmètre exact

| Contenu | Emplacement | Volume |
|---|---|---|
| 13 parties historiques (titres, contexte, annotations, résultat) | `src/modules/game-database/memorable-games-data.ts` | ~1 fichier, prose française |
| 6 libellés de catégorie | `packages/core/src/game-database/catalog.ts`, `getCategories()` | 6 chaînes |

Ces deux ensembles sont aujourd'hui **les seules chaînes visibles par l'utilisateur qui échappent
aux huit langues**. L'interface, les messages du moteur, les libellés de réglages et les thèmes sont
traduits ; pas ce contenu.

## 2. Pourquoi ce n'est pas un simple passage à `t()`

1. **Ce n'est pas de la copie d'interface.** Le catalogue est **de la donnée** : un titre de partie,
   une annotation de coup, une date. `TranslationDictionary` est typé pour des chaînes d'interface et
   sa clé unique par écran ne convient pas à 13 objets de contenu chacun porteur de dizaines
   d'annotations.
2. **Une clé manquante ne retombe sur rien.** La règle du dépôt interdit le repli d'une langue sur une
   autre : une traduction partielle afficherait un vide, pas du français. Le lot est donc tout-ou-rien
   par partie.
3. **La provenance n'est pas établie.** [`provenance.md`](../../reference/provenance.md) §4 note que
   les références des partitions et le statut des annotations ne sont pas suffisamment établis.
   Traduire un texte dont les droits sont flous élargit l'exposition : la provenance est un
   **prérequis** du lot, pas un chantier parallèle.
4. **Le vocabulaire est technique et historique.** `长将`, `屏风马`, noms de dynasties, titres
   d'études classiques : une traduction automatique altère des faits historiques. Le
   [`glossaire`](../../reference/glossary.md) fixe déjà la traduction de plusieurs de ces termes ; le lot doit
   s'y conformer.

## 3. Formes possibles, aucune tranchée

| Forme | Avantage | Coût / risque |
|---|---|---|
| Un fichier par langue à côté du fichier actuel | Séparation nette, chargement à la demande possible | 8 fichiers à garder cohérents ; toute correction se fait 8 fois |
| Un fichier unique, huit champs parallèles par partie | Une seule structure, ajout de langue localisé | Fichier très volumineux ; le typage ne garantit pas l'exhaustivité |
| Entrée dans la couche i18n existante | Un seul mécanisme de traduction, outillage déjà en place | Détourne `TranslationDictionary` de son rôle ; migration lourde |

## 4. Critères d'ouverture du lot

Le lot s'ouvre dès que **l'un** de ces faits est vrai :

- une neuvième langue rejoint `SUPPORTED_LANGUAGES` ;
- une fonctionnalité lit le catalogue pour autre chose qu'un titre de partie (recherche, filtre,
  vue « par pays ») et affiche donc du texte hors traduction ;
- la provenance des annotations est établie et documentée.

## 5. Définition de « fait »

- [ ] Provenance des annotations documentée dans un `PROVENANCE.md` adjacent.
- [ ] Les 13 parties et les 6 catégories rendues dans les huit langues, sans repli.
- [ ] Glossaire mis à jour pour tout terme technique nouvellement rencontré.
- [ ] Test de complétude : une langue manquante pour une partie fait échouer la CI, comme
      `check:jsx-literals` le fait pour les littéraux d'interface.
- [ ] `AGENTS.md` §5.3 mis à jour : l'exception éditoriale française disparaît.
