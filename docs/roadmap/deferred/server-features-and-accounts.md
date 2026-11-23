# Fonctionnalités serveur, comptes et monétisation — cadrage

> Document de travail, **non engagé**. Base d'analyse : commit `133cfaf` de `main`, état au
> 2026-11-18.
>
> **Objet** : corriger une ambiguïté d'`AGENTS.md` §1 — « pas de backend, pas de compte, pas de
> base de données » décrit **la v1**, pas une interdiction pour toujours. Ce document recense les
> directions envisagées (mode connecté éventuellement obligatoire, fonctions payantes, bases de
> données utilisateur, bases de problèmes), ce qu'elles impliquent, et les garde-fous à respecter
> **dès maintenant** pour ne pas se fermer de portes.
>
> Décision liée : [`ADR-018`](../current/multi-platform-roadmap.md#10-journal-des-décisions)
> (« ne pas figer le produit en client-only pour toujours »).
>
> Convention de statut : `⬜ Planifié` · `🔄 En cours` · `✅ Livré` · `❓ À décider`.
>
> ⚠️ Aucune de ces directions n'est un engagement de livraison. Les points juridiques et les
> règles de stores sont des pistes à faire confirmer par un professionnel.

---

## 0. Synthèse

| Direction | Intérêt produit | Ce qu'elle impose | Statut |
|---|---|---|---|
| **Compte utilisateur** (optionnel, puis peut-être obligatoire) | Synchronisation des parties, historique, réglages multi-appareils | Auth, API, base de données, RGPD, CGU | ❓ |
| **Fonctions payantes** | Financement du moteur, du stockage et du temps de développement | Paiement + facturation, CGV, TVA, règles App Store/Play | ❓ |
| **Base de données de parties utilisateur** | Sauvegarde, partage, reprise multi-appareils | Stockage, quotas, droits d'accès, export/suppression | ❓ |
| **Base de problèmes / puzzles** | Rétention, entraînement quotidien, SEO (pages indexables) | Modèle de données, droits sur les contenus, import | ❓ |
| **Analyse serveur** | Analyse longue, batch, sans télécharger le NNUE | Calcul, file d'attente, coûts, anti-abus | ❓ |

**Principe directeur : ne rien pré-câbler, mais ne rien s'interdire.** La v1 reste 100 %
client et hors-ligne ; toute brique serveur arrive par un chantier dédié, après `G4`.

---

## 1. Ce qui change dans les règles

| Avant (`AGENTS.md` §1) | Après |
|---|---|
| « No backend, no auth, no database, no SSR » présenté comme invariant absolu | Décrit comme **l'état de la v1** ; directions futures autorisées mais hors périmètre |
| « If the product genuinely needs a full-stack mode, that is a separate decision » (note vague en fin de liste) | **Règle explicite** : décision dédiée + mise à jour d'`AGENTS.md` dans la même PR + mise à jour légale |
| Aucune consigne de portabilité vers un futur backend | Trois garde-fous : cœur pur sans React/DOM/stockage, persistance centralisée, copy/URL sans promesse absolue |

---

## 2. Directions envisagées

### 2.1 Compte utilisateur (aujourd'hui optionnel, demain peut-être obligatoire)

- **Aujourd'hui** : jouer, analyser et importer un PGN ne demande aucun compte, tout vit dans
  `localStorage`.
- **Cible possible** : compte pour synchroniser parties, réglages, historique d'analyse, et
  éventuellement accès à des contenus ou fonctions réservés.
- **Conséquence clé** : si le compte devient **obligatoire**, le produit change de nature
  juridique et UX (consentement, mineurs, suppression de compte, portabilité des données, mode
  « invité » à décider explicitement). Cette bascule ne peut pas être improvisée : c'est un
  choix produit documenté, pas un effet de bord d'une fonctionnalité.

### 2.2 Fonctions payantes

- Modèles possibles : achat unique (déblocage de thèmes, bibliothèque de problèmes), abonnement
  (analyse cloud, synchronisation, statistiques), ou gratuité totale avec dons.
- **Contraintes incontournables** :
  - sur mobile, la vente de contenus numériques passe normalement par l'achat intégré
    App Store / Google Play (règles 3.1.1 / Play Billing) ; des évolutions réglementaires
    (DMA en Europe) permettent des liens externes sous conditions — **à vérifier au moment du
    chantier**, elles bougent vite ;
  - sur le web, un PSP (Stripe, Paddle, Mollie…) impose CGV, droit de rétractation, TVA/OSS,
    facturation et conservation comptable ;
  - un achat doit rester **cohérent entre web et mobile** (restauration d'achat, compte lié).
- Le moteur Fairy-Stockfish (GPLv3) ne doit jamais être conditionné à un paiement : la
  fonctionnalité payante doit porter sur un service ou un contenu, pas sur le droit d'utiliser
  le moteur (voir roadmap §7.2).

### 2.3 Bases de données utilisateur

- Données envisageables : parties enregistrées, arbre de coups, annotations personnelles,
  réglages, préférences, favoris.
- **Choix structurant** : offline-first avec synchronisation (file d'attente locale, résolution
  de conflits) plutôt qu'un modèle « serveur obligatoire ». C'est cohérent avec la promesse
  actuelle et évite de dégrader l'expérience en mobilité.
- Obligations : quotas, export complet, suppression réelle (compte + données), chiffrement en
  transit, politique de sauvegarde, sous-traitants listés.

### 2.4 Base de problèmes / puzzles

- Le plus fort levier **SEO et rétention** : chaque problème devient une page indexable
  (`/problemes/<id>`), avec titre, position, difficulté, solution. C'est aussi le contenu qui
  justifie les comptes (progression, séries, statistiques).
- Attention aux **droits** : les compositions (études, problèmes) sont des œuvres protégées.
  Reprendre les garde-fous de provenance déjà posés (`C-00`, §7.2 de la roadmap) : contenu
  *clean-room*, domaine public, MIT/CC0, ou autorisation écrite. Aucun import massif de bases
  existantes sans licence compatible.
- Fournit un socle naturel aux pages statiques évoquées dans la check-list de publication
  (`docs/roadmap/deferred/pre-publication-checklist.md`, SEO-07/SEO-08).

### 2.5 Analyse serveur (optionnelle)

- Permet une analyse profonde sans télécharger NNUE, utile sur mobile d'entrée de gamme.
- Implique file d'attente, quotas par utilisateur, anti-abus, coût variable : à ne considérer
  qu'après un modèle de monétisation ou un plafond gratuit explicite.

---

## 3. Architecture cible indicative (à trancher, pas à pré-câbler)

| Brique | Options | Remarques |
|---|---|---|
| Hébergement API | Cloudflare Workers + D1 / Postgres managé / Supabase / Firebase | Workers + D1 reste proche de l'hébergement actuel ; Supabase/Firebase accélèrent auth + stockage au prix d'une dépendance forte |
| Authentification | Magic link e-mail, passkeys, OAuth Google/Apple | Éviter les mots de passe maison ; Apple impose « Sign in with Apple » si un OAuth tiers est proposé sur iOS |
| Base de données | D1 (SQLite), Postgres | Un schéma simple suffit (utilisateurs, parties, problèmes, achats) |
| Paiement | Stripe / Paddle (web) + IAP (mobile) | Le webhook est un secret serveur : jamais dans le bundle |
| Synchronisation | Offline-first, résolution last-write-wins puis CRDT si besoin | Ne pas bloquer l'app sur le réseau |
| Analyse serveur | Worker + file (Queues) + stockage des résultats | Optionnel, dernier chantier |

**Interdit tant que la décision n'existe pas** : ajouter un adapter, un SDK, un schéma de base
ou un routeur dans une PR de fonctionnalité.

---

## 4. Garde-fous à respecter dès maintenant

Ce sont les seuls points qui concernent le code d'aujourd'hui. Ils évitent de payer plus tard
une migration inutile.

1. **Cœur pur.** `xiangqi-core`, `pgn-parser` et la façade moteur restent sans import React, DOM
   ou stockage (déjà vérifié par `src/tests/module-boundaries.test.ts`). Le même code doit
   pouvoir tourner dans un Worker serveur.
2. **Persistance centralisée.** Toute lecture/écriture passe par les modules existants
   (`i18n-context`, `audio-service`, `engine/settings`, `board-theme-context`). Pas de nouvel
   appel `localStorage` dispersé : demain, un backend remplace ces modules, pas les composants.
3. **Contrats Zod exportés.** Les schémas de réglages et de partie servent de contrat d'API
   futur. Les garder sérialisables et indépendants du DOM.
4. **Aucun secret côté client.** Aucune clé `VITE_*`, aucun webhook, aucun jeton de service dans
   le bundle (règle déjà posée pour le deploy hook).
5. **Copy et URL neutres.** Ne pas écrire « aucun compte, pour toujours », ni encoder
   `/sans-compte` dans une URL publique. « Aucun compte requis » reste vrai tant que c'est vrai.
6. **i18n complet.** Toute nouvelle surface (compte, paiement, problèmes) doit arriver dans les
   dictionnaires typés des 8 langues, avec la règle de repli documentée.
7. **Tests de contrat.** Un futur backend sera validé par des tests de contrat sur les schémas,
   pas par des mocks recopiés dans l'UI.

---

## 5. Impacts transverses

| Domaine | Impact |
|---|---|
| `AGENTS.md` | §1 réécrit (fait) ; toute nouvelle brique serveur met à jour le fichier dans la même PR |
| Roadmap | `ADR-018`, §0.4, §2.6 (fait) ; les chantiers futurs deviennent des phases 5+ |
| Légal | Comptes : base légale, durées, suppression, portabilité. Paiement : CGV, rétractation, TVA, factures. Puzzles : droits sur les œuvres |
| Checklist de publication | À enrichir (bandeau de consentement seulement si traceurs non essentiels, sous-traitants, DPA, registre) |
| CI/CD | Nouveaux besoins : secrets d'environnement, migrations, tests d'intégration, sauvegardes, rollback base |
| Mobile | Achats via IAP, restauration d'achat, suppression de compte exigée par les stores |
| Sécurité | Surface d'attaque nouvelle : rate limiting, anti-abus, validation serveur, journaux sans données personnelles superflues |

---

## 6. Séquence proposée

| Étape | Contenu | Prérequis |
|---|---|---|
| S0 | Décision produit écrite : quel modèle (compte optionnel/obligatoire, gratuit/payant), quel contenu payant | Après `G4` web/Android, ou déclenchée par un besoin commercial |
| S1 | Socle : auth + API + base + synchronisation offline-first des parties | S0 |
| S2 | Base de problèmes et pages indexables | S1 (ou indépendant si public sans compte) |
| S3 | Monétisation (web puis IAP mobile) | S1, CGV prêtes |
| S4 | Analyse serveur et quotas | S3 |

Chaque étape est un chantier propre : décision, PR dédiée, mise à jour d'`AGENTS.md`, mise à
jour légale, tests de contrat, CI adaptée.

---

## 7. Anti-objectifs

- Pré-câbler un « futur backend » dans une feature branch (adapters vides, SDK inutilisés,
  interfaces spéculatives).
- Ajouter une bibliothèque d'état global « en prévision » des comptes.
- Dupliquer les règles du jeu côté serveur : le cœur reste l'unique source de vérité, y compris
  pour une validation serveur.
- Stocker des parties d'utilisateurs sans export ni suppression réelle.
- Vendre un accès au moteur GPLv3 lui-même.
- Présenter dans la communication publique des garanties définitives (« jamais de compte ») que
  le produit pourrait ne plus tenir.

---

## 8. Journal

| Date | Événement |
|---|---|
| 2026-11-18 | Création du cadrage ; `AGENTS.md` §1, roadmap §0.4/§2.6 et `ADR-018` mis à jour pour distinguer « état de la v1 » et « directions ouvertes » |
