# Arbitrage — Corriger l'interface mobile web avant de poursuivre la roadmap

**Date :** 2026-11-18  
**Base :** commit `9fa785c` de `main` (après fusion de `C-01` + `C-02` et du durcissement E2E `W-12`)  
**Référence unique des tâches et jalons :** [`docs/roadmap/current/multi-platform-roadmap.md`](../roadmap/current/multi-platform-roadmap.md) (`D1`, `D11`, `D20`, `G0`, `W-13`, `C-03`, `C-09`/`C-10`)

> Ce document consigne un arbitrage d'ordonnancement et de cadrage UX pour référence future ;
> il ne remplace pas la feuille de route multi-plateforme et ne crée pas de backlog parallèle.

---

## 1. Question posée

L'interface mobile web actuelle présente encore de nombreux problèmes d'usage. Faut-il corriger
l'ensemble des problèmes constatés avant de poursuivre le reste de la feuille de route
multi-plateforme ?

## 2. Décision recommandée

**Oui, pour l'essentiel — c'est le bon moment pour assainir l'ergonomie mobile web avant d'aller
plus loin**, en appliquant un tri clair afin de n'introduire ni double travail ni blocage sans fin.

### Pourquoi traiter ces problèmes maintenant

1. **La Phase 0 a réglé la conformité technique, pas encore la vraie ergonomie mobile.**  
   Les chantiers `W-01` à `W-12` ont corrigé les défauts « mécaniques » (débordement horizontal,
   unités `100dvh`, cibles tactiles ≥ 44 px, safe areas, tiroir latéral, stabilité E2E mobile). En
   revanche, `src/App.tsx` empile encore toute la colonne desktop sous le plateau (barre d'outils,
   configuration de partie, bannière moteur, graphe d'évaluation, historique des coups, contrôles de
   lecture), ce qui impose des allers-retours permanents au défilement. Cela correspond directement
   à la décision **`D11`** (*architecture d'information mobile : onglets, accordéons, panneaux
   compacts*), encore ouverte dans la roadmap.
2. **Le web mobile reste la référence produit (`D1` — « le web d'abord »).**  
   Il est déjà servi aux utilisateurs sur Chrome Android **et** sur Safari iOS/iPadOS — point
   d'autant plus structurant que l'application iOS native reste optionnelle.
3. **Les arbitrages UX faits sur le web profitent directement à la Phase 2 (Android natif).**  
   Même si les composants React Native sont distincts du DOM, les choix d'architecture d'écran (ce
   qui reste visible autour du plateau, comment lancer/abandonner une partie sans défiler, où ranger
   l'analyse, l'historique et les réglages, ainsi que les clés i18n associées) serviront de modèle
   direct à `apps/mobile`. Itérer en React + Tailwind coûte nettement moins cher qu'en natif.
4. **Éviter du travail jetable sur `W-13` et `G0-Android`.**  
   Figer des captures de référence (`W-13`) ou dérouler une campagne manuelle complète sur Android
   (`G0-Android`) sur une interface appelée à être remaniée obligerait à tout recommencer ensuite.  
   *(À l'inverse, l'extraction de `@xiangqi-forge/core` livrée en `C-01`/`C-02` reste intégralement
   acquise, car `packages/core` ne contient aucune interface utilisateur.)*

---

## 3. Grille de tri (pour ne pas tout bloquer)

| Catégorie | Traitement recommandé |
|---|---|
| **P0 — Bloquant / cassé** (débordement résiduel, contrôle inaccessible ou tronqué, geste tactile pénible, modale inutilisable, lisibilité du plateau, des horloges ou des pièces prises) | **Corriger maintenant**, avant de reprendre la Phase 1 |
| **P1 — Ergonomie & structure d'écran (`D11`)** (excès de défilement vertical, parcours confus pour démarrer/jouer/abandonner, encombrement autour du plateau, mode paysage, hiérarchie entre jeu et analyse) | **Corriger maintenant** — c'est ce qui transforme réellement l'expérience mobile web |
| **P2 — Détails cosmétiques mineurs** ou **comportements propres à Safari iOS non reproductibles faute d'iPhone physique** (`D20` / `G0-Safari`) | **Consigner** dans la roadmap ou le [plan Safari](../test-plans/web-safari-test-plan.md) sans bloquer la suite |
| **Refactor interne du dessin des pièces et des thèmes** (`PieceIcon.tsx`, `themes.ts`) | Ne corriger maintenant que les défauts visibles ; laisser la restructuration interne à `C-09`/`C-10` pour éviter de la faire deux fois |

---

## 4. Démarche d'exécution retenue

1. **Collecte des constats utilisateur** (liste brute et/ou captures d'écran, avec précision de
   l'orientation portrait/paysage, de l'appareil et du navigateur).
2. **Recoupement avec un audit ciblé de l'UI mobile actuelle** et regroupement en **lots courts et
   cohérents** (correctifs ponctuels P0 vs refonte de la disposition mobile `D11`).
3. **Validation du design cible** sur les vrais choix d'interface (notamment `D11`), puis livraison
   par petites PR testées (Vitest + Playwright mobile + vérification sur preview Cloudflare /
   appareil disponible).
4. **Clôture propre avant reprise de la Phase 1** : une fois l'interface mobile web jugée
   satisfaisante, génération et relecture des captures de référence Linux (`W-13`), exécution de la
   campagne réelle Android (`G0-Android`, [plan Android](../test-plans/web-android-test-plan.md)) —
   `G0-Safari` restant honnêtement `BLOQUÉ` / `NON EXÉCUTÉ` tant qu'aucun iPhone n'est disponible
   (`D20`) —, puis reprise de `C-03` (`KeyValueStorage`) et de la suite de la Phase 1.
