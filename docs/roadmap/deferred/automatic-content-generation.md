# Génération automatique de problèmes et de parties de Xiangqi

> **Statut : ajourné, non engagé.** Ces deux chantiers sont à envisager après la
> [feuille de route multi-plateforme](../current/multi-platform-roadmap.md), sans bloquer
> les jalons `G0` à `G4`.

## Générateur automatique de problèmes

- **Entrée :** rejouer des parties PGN dont la provenance est documentée, puis analyser les
  positions au moteur pour repérer des candidats. Les parties générées en IA contre IA peuvent
  alimenter ce pipeline, mais ne sont pas un prérequis : un corpus PGN existant suffit.
- **Premier périmètre :** produire des problèmes de mat forcé court. Réutiliser le cœur de
  règles pour valider les coups et vérifier que, dans la limite annoncée, un seul premier coup
  force le mat contre toutes les défenses légales. Écarter les candidats ambigus ou dont la
  vérification n'aboutit pas dans le budget de calcul.
- **Sortie :** pour chaque problème, conserver la FEN de départ (trait compris), l'objectif,
  les variantes de solution validées et la référence à la partie et au demi-coup d'origine.
  Dédupliquer les positions ; les thèmes pourront être ajoutés ensuite via la
  [détection de motifs](./pattern-detection-design.md), sans en dépendre au départ.

## Générateur automatique de parties (IA contre IA)

- **Entrée :** choisir le nombre de parties, le profil de chaque camp, le budget de calcul par
  coup et la position de départ (position initiale ou FEN validée).
- **Exécution :** faire jouer les deux camps à tour de rôle, valider chaque coup avec le cœur de
  règles et appliquer les règles de fin de partie existantes. Contrairement au mode spectateur
  `botVsBot`, le générateur enchaîne les parties sans intervention humaine ni plateau affiché.
  Prévoir un plafond de demi-coups et l'annulation ; une partie interrompue ne compte pas comme
  une partie nulle.
- **Sortie :** exporter des PGN réimportables, identifiés comme parties générées, avec position
  initiale, résultat et cause de fin (ou d'interruption). Conserver la version des moteurs, les
  réglages et, si un tirage aléatoire intervient, sa graine pour faciliter la reproduction du lot.

## Premier incrément

Privilégier un outil local lançant de petits lots, sans compte, base de données ni service
serveur requis. Vérifier qu'un PGN exporté se rejoue jusqu'à la même position finale, et que le
filtre de problèmes accepte les mats forcés à premier coup unique et rejette les cas ambigus.
Avant d'intégrer un corpus à l'application, documenter sa provenance et ses droits de
redistribution selon les [règles du projet](../../architecture/provenance.md). La publication
d'une [base de problèmes](./server-features-and-accounts.md#24-base-de-problèmes--puzzles) reste
un chantier distinct.
