# Campagne de validation `PREF-07` — refonte des paramètres

**Nature :** exécution automatisée (CI) de la refonte stabilisée. **Ce document ne vaut pas validation sur appareil physique** : ni `G0-Android`, ni `G0-Safari`, ni l'écoute au casque ne peuvent être remplacés par Playwright.

## Ce qui a été exécuté

| Volet | Commande / workflow | Résultat |
| --- | --- | --- |
| Types | `bun run typecheck` (`tsc --noEmit` sur l'app et `packages/core`) | vert |
| Lint | `bun run lint` (`eslint . --max-warnings=0`) | vert |
| Format | `bun run format` (oxlint/oxfmt via `bun`), sans diff résiduel | vert |
| Unitaires & intégration | `bun run test` (Vitest, 86 fichiers) | **1216 tests** verts |
| Build | `bun run build` | vert |
| E2E bureau (`chromium-ui`) | workflow *End-to-End Tests (ui)* | vert, dont `desktop-formats.spec.ts` |
| E2E mobile (`mobile-chrome` + `mobile-safari`) | workflow *End-to-End Mobile Tests* | vert, dont le balayage cinq modes × trois formats |
| E2E moteur (`chromium-engine`) | workflow *End-to-End Tests (engine)* | vert |
| Analyse statique | SonarCloud + Gitleaks/OSV | vert |

## Ce que la campagne a ajouté comme garde-fous

- **`e2e/mobile-layout.spec.ts`** — un test par format et par mode (`portrait 320×568`, `portrait 390×844`, `paysage 844×390` × les cinq modes) : plateau et pendules à l'écran, barre d'actions du mode présente, aucun défilement de page, aucun plateau sur la préparation. Trois parcours : aller-retour d'un panneau (ouverture, `Échap`, le plateau sélectionne encore), retour/avance navigateur, et l'invariant `PREF-03` §3 — **explorer l'historique ne recentre pas la frise** (`mobile-move-strip-track`, position de défilement mesurée avant et après deux pas).
- **`e2e/desktop-formats.spec.ts`** — `1280×600`, `1024×700`, `1440×900` sur les deux modes joués à la main : plateau et les deux pendules visibles, seule la colonne latérale défile, et aucune commande de relecture pendant un match en cours alors que l'Analyse la garde.

## Constats

**1. Le retour navigateur sort de l'application.** Aucun `pushState`/`popstate` dans le code : le retour arrière quitte la page unique, l'avance rebascule l'application sur l'accueil. Aucun écran n'est corrompu, mais le geste « retour » ne ramène pas au `setup` ni à l'accueil, contrairement à ce qu'un joueur attend d'un parcours `accueil → préparation → plateau`. **Ce n'est pas une régression de la refonte** — le comportement est antérieur — mais c'est un écart de navigation à arbitrer (écrire l'historique à chaque transition, ou assumer la sortie). Le test E2E documente le contrat actuel pour qu'il ne change pas par accident.

**2. Rien de bloquant côté jeu ou espace.** Les cinq modes tiennent sur les trois formats mobiles de référence, comme sur les trois formats bureau : le plateau et les horloges restent visibles, seule la colonne latérale ou le panneau défilent, et la coque ne défile pas. Aucune régression critique de jeu ou d'espace n'a été trouvée, donc rien ne bloque la livraison.

**3. Les cases `Validation` restent ouvertes** — et doivent le rester tant qu'elles n'ont pas été faites pour de vrai :
- écoute du niveau sonore fixe sur haut-parleur puis écouteurs (`PREF-02`) ;
- parcours clavier complet et restitution du focus sur navigateur réel (`PREF-02`) ;
- cohérence des commandes entre les trois formats sur navigateur réel, notamment en bureau peu haut (`PREF-03`) ;
- parcours solo complet, gestes et clavier sur appareil (`PREF-03`, `PREF-04`), rechargement avec onglet suspendu (`PREF-04`), simulation longue avec NNUE réel (`PREF-05`, `PREF-06`), pause et consultation d'historique sur appareil (`PREF-06`) ;
- retest physique Galaxy S26 / `G0-Android`, et `G0-Safari` toujours bloqué faute d'appareil.

## Ce que Playwright ne prouve pas

L'émulation ne rend ni les zones sûres réelles (encoche, barre gestuelle), ni le clavier logiciel, ni une interruption audio, ni la pression mémoire d'un téléphone, ni la fluidité perçue. Les baselines visuelles `W-13` et le retest `G0-Android` restent la campagne de `PREF-08` et des suites physiques.
