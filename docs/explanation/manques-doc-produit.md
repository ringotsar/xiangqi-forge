# Analyse : ce qui manque à la documentation produit

*Note d'analyse — relevé du 23 novembre 2026 sur le dépôt au commit `1bc4620`. Constat daté, pas
un plan : **chacun des points listés ici mérite une revue humaine et un arbitrage**. Aucun n'est
retenu, ordonné ni écarté par ce document — voir §4.*

## 1. Objet et méthode

**La documentation produit** est celle que lit la personne qui *utilise* l'application : apprendre,
s'en servir, réparer ce qui bloque, comprendre ce que le site s'engage à faire. Elle se distingue
de la documentation d'ingénierie — celle qui décrit le code à celles et ceux qui le modifient, et
qui, dans ce dépôt, est déjà fournie (`reference/`, `explanation/`, `decisions/`). Elle se
distingue aussi des documents transitoires : **les feuilles de route sont hors périmètre de ce
relevé**, comme la charte le précise elle-même — un plan ne documente rien (charte §1).

**Méthode.** Inventaire de l'arborescence et de l'index de la charte
([`docs/README.md`](../README.md)), lecture du [`README.md`](../../README.md) racine et de la
[check-list de publication](../how-to/pre-publication-checklist.md), confrontation à la surface de
l'écran telle qu'elle existe dans le code (écrans, modales, réglages). C'est un relevé de lecture
du dépôt, **sans test utilisateur** : il dit ce qui n'existe pas dans le dépôt, pas ce qu'un
utilisateur chercherait en priorité.

**Ce que ce document n'est pas.** Ni un plan — les identifiants, les critères d'acceptation et les
statuts mesurés vivent dans la roadmap, et elle seule (charte §2) ; ni une décision — le registre
est [`decisions/`](../decisions/README.md) ; ni le propriétaire d'un fait. Chaque constat renvoie à
son propriétaire par un lien, conformément à la règle « un seul propriétaire par fait » (charte §2)
: ce document observe des vides, il ne recopie pas ce qui existe ailleurs.

## 2. Ce qui existe, et à qui le demander

Le constat d'ensemble : **la documentation du système est complète, la documentation du produit
n'existe qu'à l'état d'ébauche.** Ce qui répond déjà à un besoin utilisateur :

| Besoin de l'utilisateur | Où la réponse vit aujourd'hui |
|---|---|
| Apprendre à analyser une partie | [`tutorials/premiere-analyse.md`](../tutorials/premiere-analyse.md) — et elle seule |
| Comprendre un terme du jeu, chinois, anglais ou français | [`reference/glossary.md`](../reference/glossary.md) |
| Connaître une commande ou un raccourci *du point de vue du code* | [`reference/board-commands.md`](../reference/board-commands.md) |
| Savoir ce qu'est un réglage et où il vit | [`reference/settings-taxonomy.md`](../reference/settings-taxonomy.md) |
| État des pages légales, du changelog, du runbook | [`how-to/pre-publication-checklist.md`](../how-to/pre-publication-checklist.md) |
| Fonctionnalités, réglages moteur, prérequis, contrat d'API, guide des pièces — **en anglais** | [`README.md`](../../README.md) racine |

Le reste du dépôt (`reference/` d'ingénierie, `explanation/`, `decisions/`, `screenshots/`) sert à qui
travaille dans le dépôt. Rien de tout cela n'est à refaire ; les manques portent sur ce qui
manque *à côté*.

## 3. Manques constatés — chacun à arbitrer

Chaque point est posé comme une **question ouverte**. La liste n'a pas d'ordre : l'ordre est un
arbitrage, pas une propriété du relevé.

### 3.1 Un seul parcours d'apprentissage

**Constat.** `tutorials/` ne contient qu'une leçon, centrée sur l'analyse d'une partie de la
bibliothèque. Aucune leçon pour *jouer* : première partie contre le bot, partie à deux, laboratoire.
La charte reconnaît par ailleurs que cette leçon n'a jamais été éprouvée sur un lecteur neuf —
faiblesse connue, consignée au §1 de [la charte](../README.md).

**À arbitrer :** faut-il d'autres leçons (jouer, importer sa propre partie) ? Faut-il d'abord
éprouver celle qui existe sur un lecteur qui n'a jamais vu l'application ?

### 3.2 Aucun guide pratique utilisateur

**Constat.** Tous les documents de `how-to/` sont internes : plans de test, check-list de
publication, relevé de préparation. Aucun « comment faire X » pour l'utilisateur : importer un
PGN, exporter une partie, définir une cadence, changer de langue ou d'habillage, régler le moteur,
activer les aides d'analyse. Le seul tutoriel ne couvre ni l'import ni l'export.

**À arbitrer :** ouvrir une ligne de `how-to/` pour l'utilisateur ? Les gestes listés ci-dessus,
lesquels méritent un guide, et lequel en premier ?

### 3.3 Aucune référence utilisateur

**Constat**, point par point :

- **Raccourcis** : la seule table vit dans un document rédigé pour les développeurs
  ([`reference/board-commands.md`](../reference/board-commands.md)) ; aucune fiche « touches »
  n'existe pour le joueur.
- **Réglages** : le seul tableau détaillé est en anglais dans le
  [README racine](../../README.md). Aucun document français ne dit ce que chaque réglage fait
  *pour l'utilisateur* — les valeurs et les clés, elles, vivent dans le code
  ([`src/modules/preferences/registry.ts`](../../src/modules/preferences/registry.ts)) et ne sont
  jamais recopiées (charte §2) : la fiche reste à écrire sans elles.
- **Formats** : rien n'écrit ce que l'import PGN/FEN accepte ou rejette ; le comportement
  appartient au [parseur](../../packages/core/src/pgn-parser/parser.ts), qui n'est pas une
  documentation.
- **Prérequis navigateurs** : une seule ligne, dans le README anglais.
- **Règles du jeu** : le guide des pièces n'existe qu'en anglais dans le README ; le glossaire
  glose les termes, il n'apprend pas à jouer.

**À arbitrer :** quelle fiche utilisateur écrire en premier — raccourcis, réglages, formats, ou
règles ? Et la référence vit-elle dans `docs/` ou dans l'application ?

### 3.4 Aucun dépannage

**Constat.** Ni FAQ, ni guide de panne dans `docs/`, ni surface d'aide générale dans l'application
(relevé du 23 novembre 2026 : aucune page, modale ou vue d'aide trouvée). Les explications
existent mais sont datées et adressées aux ingénieurs —
[`explanation/memoire-moteurs-wasm.md`](./memoire-moteurs-wasm.md) parle de mémoire d'onglet, pas
de « mon moteur ne démarre pas ». Pannes documentées nulle part côté utilisateur : moteur qui ne
démarre pas, NNUE qui ne se télécharge pas, son absent, import refusé, onglet mobile qui plante.

**À arbitrer :** une FAQ dans `docs/how-to/` ? Une aide intégrée dans l'application ? Les deux —
et dans quel ordre ?

### 3.5 Pages produit absentes

**Constat.** Aucune page légale, aucune page « à propos », aucune déclaration d'accessibilité,
aucun crédit, aucun pied de page de liens — ni dans le dépôt, ni dans l'application (relevé du
23 novembre 2026).

**Propriétaire de l'état** : les sections B, F et G de la
[check-list de publication](../how-to/pre-publication-checklist.md). Ce document n'en recopie ni
les statuts ni les identifiants : le suivi reste là-bas.

**À arbitrer :** parmi ces pages, lesquelles sont bloquantes pour l'annonce officielle, et qui les
rédige ?

### 3.6 Ni changelog ni version lisible

**Constat.** Pas de `CHANGELOG.md` dans le dépôt (relevé du 23 novembre 2026), ni de notes de
version.

**Propriétaire** : le point `OPS-06` de la [check-list](../how-to/pre-publication-checklist.md),
qui porte déjà le critère d'acceptation.

**À arbitrer :** introduction d'un changelog et de versions — au plus tôt, ou jamais ?

### 3.7 La vitrine ne mène pas à la documentation

**Constat.** Au 23 novembre 2026, le README racine ne relie ni l'index de la charte, ni le
tutoriel, ni le glossaire : il ne relie qu'au déploiement, aux plans de test et à la provenance.
Le seul tutoriel du projet est donc inaccessible depuis la première page que voit un visiteur.

**À arbitrer :** quels liens ajouter au README, et lequel en tête ?

### 3.8 Une seule langue pour la documentation produit

**Constat.** `docs/**` est en français (charte §3), le README racine en anglais ; l'application,
elle, est traduite — la liste des langues vit dans le README (section i18n) et dans le code i18n,
elle n'est pas recopiée ici. Aucune page produit, aucun tutoriel, aucun guide n'existe dans les
autres langues de l'interface.

La charte §3 fait déjà de la traduction une **décision** ouverte (aucun lot sans second lecteur
réel) : la question n'est pas ignorée, elle n'est pas tranchée non plus pour la documentation
produit.

**À arbitrer :** la documentation produit doit-elle suivre l'interface ? Si oui, quel document
traduire en premier, et avec quel second lecteur ?

### 3.9 Côté exploitant : un runbook annoncé mais absent, un contrat API hors grille

**Constat.**

- `docs/reference/runbook.md` est annoncé comme cible par le point `OPS-09` de la
  [check-list](../how-to/pre-publication-checklist.md) ; le fichier n'existe pas (relevé du
  23 novembre 2026). Déploiement, rollback, incidents, contacts : sans runbook, ce savoir n'a
  d'owner nulle part dans la grille.
- Le contrat de l'API d'analyse distante (`custom-api`) n'est décrit que dans le
  [README anglais](../../README.md), hors de l'arborescence `docs/` : un fait produit sans
  propriétaire dans la grille.

**À arbitrer :** ouvrir le runbook ? Déplacer le contrat d'API dans `reference/` — ce qui, pour ce
dernier, reprend la question de langue du §3.8 ?

## 4. Statut : tous les points sont à arbitrer

- **Rien n'est décidé ici.** Chaque point attend une **revue humaine** et un **arbitrage** :
  retenir, écarter, ou reprendre plus tard. Aucun ordre, aucune priorité, aucun statut de
  réalisation n'est donné — ces trois choses appartiennent à la roadmap, pas à une analyse
  (charte §2). Le tableau du §5 ne pose des questions, il n'ouvre aucune tâche.
- **Si un point est retenu**, il devient une ligne de plan dans la roadmap, puis un document qui
  entre dans l'arborescence **et** l'index de la charte dans le même changement (charte §4).
  **Si un point est écarté**, il disparaît : une prochaine note ne le répétera pas.
- **Cette note est datée et close** (charte §1) : on ne la met pas à jour au fil des arbitrages.
  Si le dépôt change, on écrit un nouveau relevé ; celui-ci reste comme trace de l'état au
  23 novembre 2026.
- **Lecteur identifiable** : la personne qui décide quoi documenter pour l'utilisateur. Sans cet
  arbitrage, le document n'a pas de suite — et un document sans lecteur est, à terme, un document
  à supprimer (charte §4).

## 5. Synthèse — liste d'arbitrage

| # | Point | Question posée | Statut |
|---|---|---|---|
| 1 | Tutoriel unique | Faut-il d'autres leçons (jouer, importer) et éprouver celle qui existe ? | À arbitrer |
| 2 | Guides pratiques | Ouvrir une ligne `how-to/` utilisateur ? Quels gestes en premier ? | À arbitrer |
| 3 | Référence utilisateur | Raccourcis, réglages, formats, règles : que documenter en premier, et où ? | À arbitrer |
| 4 | Dépannage | FAQ dans `docs/`, aide intégrée dans l'application, ou les deux ? | À arbitrer |
| 5 | Pages produit | Lesquelles sont bloquantes pour l'annonce, et qui les rédige ? | À arbitrer |
| 6 | Changelog & version | Introduire les deux — à quel rythme ? | À arbitrer |
| 7 | Découvrabilité du README | Quels liens vers `docs/` ajouter, et lequel en tête ? | À arbitrer |
| 8 | Langue | La documentation produit suit-elle l'interface ? Quel document traduire en premier ? | À arbitrer |
| 9 | Exploitant | Ouvrir le runbook ? Déplacer le contrat d'API dans `reference/` ? | À arbitrer |

*Aucune ligne de ce tableau n'est une tâche ouverte : c'est une question posée. Toutes attendent
une revue humaine et un arbitrage.*
