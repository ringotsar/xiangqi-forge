# Check-list avant mise en ligne publique — Xiangqi Forge

> Document de travail. Base d'analyse : commit `579fb22` de `main`, état au 2026-11-18.
> Site déjà accessible en production : **[https://xiangqiforge.com/](https://xiangqiforge.com/)**.
>
> **Objet** : recenser tout ce qui reste à faire pour passer d'un site « en ligne » à un site
> **publié officiellement** (annonce publique, référencement, conformité, sécurité, exploitation).
> Le site étant déjà accessible, cette liste sert de **plan de mise en conformité avant annonce**
> et de **porte de sortie de la v1 web**. Elle ne remplace pas les contrôles de publication
> mobiles/stores (voir [`multi-platform-roadmap.md`](../roadmap/current/multi-platform-roadmap.md) §7.3,
> porte G4, qui traite Play Store, fiches store et conformité native).
>
> Convention de statut : `✅ En place (vérifié dans le dépôt)` · `❌ Absent (vérifié)` ·
> `⬜ À faire` · `🔄 En cours` · `❓ À décider`.
>
> ⚠️ Les points juridiques de ce document sont des **pistes de travail**, pas un avis juridique.
> Les mentions légales, la politique de confidentialité et la conformité GPLv3 doivent être
> relues par un professionnel avant diffusion large.

---

## 0. Synthèse

| Domaine | Points bloquants avant annonce | Points recommandés | Effort indicatif |
|---|---|---|---|
| A. SEO & indexation | 9 | 4 | 1–2 j |
| B. Légal & conformité | 7 | 6 | 2–4 j (+ relecture juridique) |
| C. Sécurité & en-têtes | 5 | 6 | 1–2 j |
| D. Performance & qualité | 2 | 3 | 0,5–1 j |
| E. Exploitation & fiabilité | 3 | 6 | 1 j |
| F. Contenu & confiance | 3 | 4 | 1–2 j |
| G. Accessibilité | 1 | 2 | 1–3 j (voir aussi chantier 14 des plans d'architecture) |
| **Total** | **30** | **31** | **≈ 8–14 j-hors ligne** |

**Trois constats structurants à trancher en premier**

1. **Le site est une SPA sans routeur** (`AGENTS.md` : pas de routeur, pas de SSR). Aujourd'hui
   `index.html` ne contient qu'un `<title>`, aucun texte descriptif : les crawlers qui n'exécutent
   pas JavaScript (et la plupart des aperçus sociaux) ne voient qu'une page quasi vide.
   Il faut **décider** la stratégie : coquille statique enrichie (recommandé, sans SSR) ou
   pages d'atterrissage localisées générées au build.
2. **Aucune page légale n'existe** : pas de mentions légales, pas de politique de confidentialité,
   pas de `LICENSE` à la racine. C'est le blocage le plus « coûteux en risque » pour un site
   francophone qui diffuse un binaire GPLv3 (Fairy-Stockfish WASM).
3. **Vérifier le premier déploiement Workers réel**, notamment les domaines, les en-têtes et le rollback.

---

## 1. État vérifié du dépôt (2026-11-18)

| Élément | État | Détail |
|---|---|---|
| `<title>` localisé FR | ✅ | `index.html` : « Xiangqi Forge - Analyseur de parties de Xiangqi (象棋) » |
| Favicons / apple-touch-icon / `theme-color` | ✅ | `public/favicon.png` (32×32), `public/apple-touch-icon.png`, `public/images/logo_circle.svg` (logo en SVG seul, PNG et `.ico` supprimés) |
| Pré-chargement du thème (anti-flash) | ✅ | Script inline dans `index.html`, `localStorage` uniquement |
| `meta description`, Open Graph, Twitter Card, canonical, JSON-LD | ❌ | Aucun de ces éléments dans `index.html` |
| `robots.txt`, `sitemap.xml`, `manifest.webmanifest`, image OG | ❌ | Absents de `public/` |
| `lang` du document | ✅ / ❌ | `lang="fr"` statique, mis à jour à l'exécution par `i18n-context.tsx` (l. 167) — invisible pour un crawler sans JS |
| i18n 8 langues, défaut FR | ✅ | `DEFAULT_LANGUAGE = 'fr'`, persistance `xiangqi-forge_language` |
| Pages légales, CGU, mentions légales, confidentialité | ❌ | Aucune route ni modale |
| `LICENSE` racine | ❌ | Aucun fichier de licence projet |
| Notice + offre de sources GPLv3 | ✅ (partiel) | `LicenseModal.tsx` → `/engine/fairy-stockfish-nnue-src.zip` + lien GitHub ; correspondance binaire/sources **non vérifiée en CI** |
| COOP / COEP | ✅ | `public/_headers` (`same-origin` / `require-corp`), dupliqué dans `vite.config.ts` pour dev/preview |
| CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` | ❌ | Non configurés |
| Cache HTTP des assets | ✅ (partiel) | `public/_headers` configure `/fonts/*.woff2` (`1 an, immutable`, URL versionnées `?v=...`) et `/fonts/fonts.css` (`24 h`, `stale-while-revalidate=7 j`, également versionné `?v=...` dans les deux `index.html`) ; `/assets/*` hachés (`1 an, immutable`), `/engine/*.wasm` et `/engine/*.js`, `/images/*`, `/favicon.png`, `/apple-touch-icon.png` (`24 h` + `stale-while-revalidate=7 j`) — les fichiers moteur gardant des noms **non hachés** (`/engine/stockfish-nnue.wasm`), le couple `.js`/`.wasm` reste sous une même règle courte pour ne pas servir un ancien binaire après mise à jour et limiter la désynchronisation entre les deux fichiers (risque résiduel assumé : la SWR peut encore servir l'un des deux fichiers périmé pendant la revalidation de l'autre) ; `design-dist/_headers` n'extrait de `public/_headers` que les deux règles `/fonts/*` (sans COOP/COEP), les autres règles ci-dessus ne s'appliquent qu'à l'app |
| Analytics / traceurs / cookies | ✅ (par absence) | Aucun script tiers de mesure ; 0 cookie ; les clés `localStorage` fonctionnelles sont celles de [`preferences/registry.ts`](../../src/modules/preferences/registry.ts) (voir la note sous ce tableau) |
| Requêtes tierces | ✅ (par absence) | Polices auto-hébergées dans `public/fonts/` (fiche `assets-src/fonts/PROVENANCE.md`, zéro requête vers Google Fonts) |
| Backend / base de données | ✅ (par absence) | 100 % client, aucune donnée utilisateur transmise |
| CI sécurité | ✅ | `.github/workflows/ci.yml` : Gitleaks, OSV-Scanner, `bun lint`, `bun check`, `bun test`, E2E, deploy |
| Déploiement | ✅ | [Workers static assets](../reference/cloudflare-deployment.md) : workflows configurés, activation et recette à effectuer |
| Sourcemaps / `console` en prod | ✅ | `vite.config.ts` : `sourcemap: false`, `dropConsole`/`dropDebugger` |
| Version visible | ✅ (partiel) | Hash de commit en pied de sidebar ; pas de version sémantique ni de changelog |
| Accessibilité automatisée | ✅ (partiel) | `e2e/accessibility.spec.ts` (axe) sur un sous-ensemble d'écrans |
| Soft 404 | ❌ | `wrangler.json` : `not_found_handling: single-page-application` → toute URL inconnue répond `200` |

> **Où vivent les clés `localStorage`.** Ce document en donnait une liste nominative et un total.
> Le registre a changé sous lui : trois clés manquaient (disposition desktop, bannière d'analyse,
> et la clé d'ancienne disposition `xiangqi_sidebar_collapsed`, désormais migrée et non plus
> écrite), et une ancienne clé y figurait encore. La liste vit donc à un seul endroit —
> [`src/modules/preferences/registry.ts`](../../src/modules/preferences/registry.ts) pour les
> préférences (dont la bannière d'analyse), `src/modules/preferences/sound-settings.ts` pour le
> son, `packages/core/src/engine/settings.ts` pour les réglages moteur et
> [`src/modules/solo-game/human-vs-bot-match-storage.ts`](../../src/modules/solo-game/human-vs-bot-match-storage.ts)
> pour les parties suspendues `humanVsBot`, hors registre (revue PR #338, M6).
> `src/tests/docs-integrity.test.ts` échoue si ce document réintroduit une clé absente du registre
> ou un total faux.

---

## A. SEO & indexation

| ID | Élément | Détail | Critère d'acceptation | État |
|---|---|---|---|---|
| SEO-01 | Balises sociales et description | Ajouter dans `index.html` : `description` (≈ 155 car.), `og:type`, `og:title`, `og:description`, `og:url`, `og:image` (1200×630), `og:locale` + `og:locale:alternate` (8 langues), `twitter:card=summary_large_image`. Créer `public/og-image.png`. | Aperçus corrects sur LinkedIn / X / Facebook / Slack / Discord (valider avec les *debuggers* officiels) | ⬜ |
| SEO-02 | URL canonique | Décider apex vs `www` (redirection 301 unique), normaliser la barre finale, publier `<link rel="canonical" href="https://xiangqiforge.com/">`. | Une seule URL indexable par contenu ; `curl -I https://www.xiangqiforge.com/` → 301 vers l'apex | ⬜ |
| SEO-03 | `robots.txt` | Fichier `public/robots.txt` : `User-agent: *`, `Allow: /`, `Sitemap: https://xiangqiforge.com/sitemap.xml`. Décider explicitement le sort des crawlers IA (`GPTBot`, `CCBot`, `Google-Extended`) et le documenter. | `https://xiangqiforge.com/robots.txt` répond 200 avec le sitemap | ❌ |
| SEO-04 | `sitemap.xml` | Générer au build (script Node ou plugin Vite) plutôt qu'à la main. Une URL aujourd'hui ; autant d'URL que de pages d'atterrissage retenues en SEO-07. | `https://xiangqiforge.com/sitemap.xml` valide, soumis à Search Console et Bing | ❌ |
| SEO-05 | Données structurées | JSON-LD `WebApplication` / `SoftwareApplication` : `name`, `url`, `applicationCategory: GameApplication`, `operatingSystem: Web`, `inLanguage`, `isAccessibleForFree: true`, `offers.price: 0`, `screenshot`, `author`/`publisher`. | Test des résultats enrichis sans erreur | ⬜ |
| SEO-06 | Contenu crawlable | Sans JS, la page ne contient aucun texte utile. Options : (a) **coquille statique enrichie** dans `index.html` (H1, paragraphe de présentation, liste de fonctionnalités, lien vers les pages légales) masquée côté app — recommandé, compatible « pas de SSR » ; (b) pré-rendu statique de la coquille au build ; (c) accepter le rendu JS seul (déconseillé). Ajouter aussi un `<noscript>` utile. | `curl -s https://xiangqiforge.com/ \| grep -c "<h1"` ≥ 1 et texte de ≥ 300 mots présents dans le HTML brut | ⬜ |
| SEO-07 | Stratégie multilingue | Décider : (a) index FR uniquement + sélecteur runtime (statu quo) ; (b) pages d'atterrissage statiques par langue `/en/`, `/de/`, `/es/`, `/ru/`, `/zh-hans/`, `/zh-hant/`, `/vi/` avec `hreflang` réciproques — recommandé si l'international est un objectif ; (c) sous-domaines (écarté : coût SEO). Tracer la décision ici. | Décision écrite ; si (b), `hreflang` valides et `html lang` corrects par page | ❓ |
| SEO-08 | Titres et structure sémantique | Un seul `<h1>` visible (nom du produit), `<h2>` par zone fonctionnelle, `<title>` traduit par langue si SEO-07 (b). Vérifier que le titre ne répète pas « Xiangqi » 3 fois. | Audit Lighthouse SEO ≥ 95 et hiérarchie de titres valide | ⬜ |
| SEO-09 | Soft 404 | Toute URL inconnue renvoie 200 (fallback SPA). Options : page 404 Cloudflare dédiée pour les chemins hors app, ou acceptation documentée + `canonical` vers `/`. | Décision tracée ; `curl -o /dev/null -w "%{http_code}" https://xiangqiforge.com/xyz` conforme à la décision | ❌ |
| SEO-10 | Search Console / Bing | Vérifier la propriété (DNS TXT), soumettre le sitemap, activer IndexNow, surveiller Couverture / Pages exclues / Core Web Vitals. | Propriétés vérifiées, sitemap « Réussi », alertes e-mail activées | ⬜ |
| SEO-11 | Performance comme signal | Voir D (PERF-01) : LCP mobile < 2,5 s sur 4G simulée. Le moteur WASM ne doit pas être téléchargé avant interaction. | Lighthouse mobile : Performance ≥ 85, LCP < 2,5 s | ⬜ |
| SEO-12 | Maillage interne | Liens vers les pages légales / à propos depuis un pied de page réel (voir F). Aucune page orpheline. | Toutes les pages atteignables en 1 clic depuis `/` | ⬜ |
| SEO-13 | Environnements non publics | Si un domaine de préproduction existe : `X-Robots-Tag: noindex` + `robots.txt` bloquant + protection d'accès. | Preprod non indexable | ❓ |

---

## B. Légal & conformité

| ID | Élément | Détail | Critère d'acceptation | État |
|---|---|---|---|---|
| LEG-01 | Mentions légales | Page dédiée (URL stable `/mentions-legales`) accessible depuis le pied de page. Contenu minimal (LCEN art. 6 III) : identité de l'éditeur (nom, prénom, contact ; l'adresse postale peut être remplacée par celle de l'hébergeur pour un éditeur non professionnel), responsable de la publication, hébergeur (Cloudflare, Inc. — nom, adresse, téléphone), contact de signalement. | Page en ligne, liens depuis toutes les pages, informations exactes | ❌ |
| LEG-02 | Politique de confidentialité | Traitements réels à décrire : journaux de connexion Cloudflare (IP, user-agent) avec finalité sécurité et durée de conservation, absence de comptes/cookies publicitaires, stockage local des préférences, éventuel outil de mesure d'audience, éventuel outil de remontée d'erreurs, polices (voir LEG-04). Ajouter : bases légales, destinataires/sous-traitants, transferts hors UE (DPF / clauses contractuelles types), droits RGPD, réclamation CNIL, date de dernière mise à jour, contact. | Page en ligne, cohérente avec les pratiques constatées (aucun écart) | ❌ |
| LEG-03 | Cookies & traceurs | Inventaire documenté : 0 cookie ; les clés `localStorage` sont celles du registre de préférences, seul propriétaire de ces identifiants (voir la note sous ce tableau — la liste n'est pas recopiée ici, elle a déjà divergé une fois). Les préférences d'affichage demandées par l'utilisateur (thème, langue, son, réglages) relèvent des traceurs fonctionnels dispensés de consentement selon la doctrine CNIL : le documenter, et faire confirmer la qualification. **Ne pas** ajouter de bandeau si aucun traceur non essentiel n'est déployé. Toute mesure d'audience doit être sans cookie (Cloudflare Web Analytics, Plausible, Umami). | Tableau des traceurs + décision « pas de bandeau » justifiée, revue après ajout de tout script | ❌ |
| LEG-04 | Auto-hébergement des polices | `Cinzel`, `Inter`, `JetBrains Mono`, `Outfit` et un sous-ensemble CJK de `Noto Serif SC` sont servis depuis `public/fonts/` (`fonts.css` + 15 fichiers WOFF2, OFL-1.1 ; provenance dans `assets-src/fonts/PROVENANCE.md`). | Zéro requête hors origine (`same-origin`), dont Google Fonts (contrôlé dans `e2e/home.spec.ts` et `e2e/design-system.spec.ts`) | ✅ |
| LEG-05 | Conditions d'utilisation | CGU courtes : objet du service, gratuité, absence de garantie sur les analyses du moteur, usage loyal, propriété intellectuelle, données importées (PGN) traitées localement, droit applicable. | Page en ligne, liée depuis le pied de page | ⬜ |
| LEG-06 | `LICENSE` du projet | Poser une licence explicite à la racine (MIT / Apache-2.0 / propriétaire — décision à prendre, cohérente avec le point `C-00` de la feuille de route multi-plateforme). Ajouter `THIRD-PARTY-NOTICES.md` généré (ou maintenu) : Fairy-Stockfish GPLv3, NNUE, React, Vite, Tailwind, Lucide, Zod. | `LICENSE` + notices présents et cohérents avec `package.json` | ❌ |
| LEG-07 | Conformité GPLv3 du moteur | Le WASM Fairy-Stockfish est distribué au navigateur : vérifier que `public/engine/fairy-stockfish-nnue-src.zip` correspond **exactement** au binaire déployé (version du commit, options de compilation, fichier `.nnue` inclus), depuis une URL HTTPS pérenne, et que l'offre de sources reste valable (art. 6). Automatiser un contrôle CI (hash du `.wasm` publié vs archive). | Preuve de correspondance archivée ; contrôle CI vert | ⬜ |
| LEG-08 | Propriété intellectuelle du contenu | Documenter la provenance des parties historiques et des annotations (`game-database`, `memorable-games-data`) : les coups sont des faits, les commentaires et traductions sont protégés. Identifier auteur/licence de chaque commentaire, du logo et des visuels. | Fichier `docs/reference/content-provenance.md` + mention « Sources & crédits » en ligne | ⬜ |
| LEG-09 | Accessibilité (déclaration) | Publier une déclaration d'accessibilité (modèle RGAA adapté) : niveau visé WCAG 2.2 AA, état de conformité, moyens de signalement. Vérifier le périmètre de l'*European Accessibility Act* (applicable depuis le 28/06/2025 à des services consommateurs listés — un site gratuit hors secteurs listés semble hors champ, **à confirmer**). | Déclaration publiée et cohérente avec l'audit G | ⬜ |
| LEG-10 | Mineurs / âge | Aucun compte, aucun chat, aucune donnée personnelle collectée : risque faible. Le mentionner dans la politique de confidentialité plutôt que d'ajouter un contrôle d'âge. | Mention explicite | ⬜ |
| LEG-11 | Contact & signalement | Adresse de contact pérenne (ex. `contact@xiangqiforge.com`) + procédure de signalement pour ayants droit. Voir OPS-01 (SPF/DKIM/DMARC si l'adresse reçoit du courrier). | Adresse opérationnelle, réponse testée | ⬜ |
| LEG-12 | Registre des traitements | Registre RGPD minimal (art. 30) même pour un traitement unique : finalité, base légale, catégories de données, durée, destinataires. | Document interne dans `docs/` | ⬜ |
| LEG-13 | Marque et nom de domaine | Recherche d'antériorité « Xiangqi Forge » (marque, nom de domaine proche) ; le nom mêle un terme générique et un terme anglais, risque modéré. Décider s'il faut déposer. | Note de décision | ❓ |

> **Évolutions prévues.** Si un mode connecté, des fonctions payantes ou des bases de données
> utilisateur voient le jour (directions ouvertes, voir
> [`server-features-and-accounts.md`](../roadmap/deferred/server-features-and-accounts.md)), cette section devra
> être reprise : CGV et droit de rétractation, TVA, consentement, durées de conservation,
> sous-traitants, procédure de suppression de compte et portabilité des données.

---

## C. Sécurité & en-têtes

| ID | Élément | Détail | Critère d'acceptation | État |
|---|---|---|---|---|
| SEC-01 | Content-Security-Policy | À livrer via `public/_headers` (et `vite.config.ts` pour dev/preview) après passage en `Report-Only`. Base à valider : `default-src 'self'` ; `script-src 'self' 'wasm-unsafe-eval'` (WASM + worker) ; `worker-src 'self' blob:` ; `style-src 'self' 'unsafe-inline'` (styles inline du thème/Tailwind) ; `img-src 'self' data:` ; `font-src 'self'` ; `connect-src 'self'` ; `frame-ancestors 'none'` ; `object-src 'none'` ; `base-uri 'none'`. | Aucune violation en console sur les parcours P0 ; en-tête présent en prod | ❌ |
| SEC-02 | En-têtes complémentaires | `Strict-Transport-Security: max-age=31536000; includeSubDomains` (préchargement seulement après stabilisation), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` minimal, conservation de COOP/COEP (`SharedArrayBuffer` moteur), `X-Frame-Options: DENY` en doublon de `frame-ancestors`. | Note ≥ A sur securityheaders.com (hors contraintes COEP) | ❌ |
| SEC-03 | Politique de cache | `/assets/*` hachés en `immutable, max-age=31536000` (en place dans `public/_headers`) ; reste `index.html` en `no-cache` et **renommer les binaires moteur** (`stockfish-nnue.<version>.wasm`, worker idem) ou forcer une validation, car leurs noms fixes peuvent servir un ancien binaire après mise à jour. | En-têtes corrects ; mise à jour moteur visible sans purge manuelle | 🔄 |
| SEC-04 | Domaine, TLS, DNS | TLS ≥ 1.2 (1.3 recommandé), verrou de registrar, 2FA sur le compte, renouvellement automatique ≥ 1 an, DNSSEC, enregistrements CAA. | Vérifications DNS/TLS documentées | ⬜ |
| SEC-05 | Chaîne d'approvisionnement | Gitleaks + OSV déjà en CI ✅. Ajouter un scan planifié (hebdomadaire) et Dependabot/Renovate, puis lier les alertes à un canal de suivi. | Alertes activées, premier cycle traité | 🔄 |
| SEC-06 | Bord Cloudflare | Règles managées WAF, décision sur le mode « bot fight », limitation de débit sur les assets lourds (WASM), aucun deploy hook en clair, variables de build non `VITE_`. **Deploy hooks :** l'ancien a été supprimé le 16 novembre 2026, puis un second (`Deploy-Main-To-Prod`) le 21 novembre 2026. La connexion Git *Workers Builds* du Worker de production a été **déconnectée le 21 novembre 2026** (confirmé par l'utilisateur). **Reste à renseigner :** WAF managé, mode « bot fight », limitation de débit sur les assets lourds, variables de build. | Configuration exportée et revue | ⬜ |
| SEC-07 | `security.txt` | `public/.well-known/security.txt` (RFC 9116) : contact, `Expires`, langues, politique de divulgation. | Fichier servi avec le bon type MIME | ❌ |
| SEC-08 | Liens sortants | Vérifier `rel="noopener noreferrer"` sur tous les liens `target="_blank"` (dont `LicenseModal`). | Audit `grep` propre | ⬜ |
| SEC-09 | Absence de scripts tiers | Maintenir zéro script tiers comme invariant ; documenter la règle dans `AGENTS.md` si elle doit être opposable. | Règle écrite | ⬜ |
| SEC-10 | Confinement du worker moteur | Vérifier que le worker et le WASM restent servis en `same-origin` et que COEP n'autorise aucune ressource tierce. | Test E2E moteur vert en prod | ✅ |
| SEC-11 | Fuite d'informations | Pas de sourcemaps ✅, `console` supprimé ✅, aucun secret dans le bundle (hook côté serveur de build) ✅. Re-vérifier après chaque ajout de service externe. | `dist/` inspecté | ✅ |

---

## D. Performance & qualité

| ID | Élément | Détail | Critère d'acceptation | État |
|---|---|---|---|---|
| PERF-01 | Budgets Web Vitals | Cibles mobile : LCP < 2,5 s, INP < 200 ms, CLS < 0,1, TBT < 200 ms. Mesurer avant/après chaque lot de la présente liste ; ajouter un job Lighthouse CI optionnel (non bloquant au début). | Rapport archivé pour la version publiée | ⬜ |
| PERF-02 | Poids des assets | `public/images/logo_circle.svg` = **6,9 ko** (6 907 o bruts / 3 184 o gzip-9 ; **référence vectorielle actuelle** ; raster embarqué, chemin de fond et `<clipPath>` redondants supprimés, motif recentré, `id` explicites ; ancien `logo_circle.png` conservé comme archive historique dans `assets-src/logo/` et retiré de `public/`), `favicon.png` = **1,8 ko** en 32×32 réel, `apple-touch-icon.png` = **11,1 ko** (régénérés depuis le SVG) ; JS+CSS eager = **836,4 ko** bruts / **222,6 ko** gzip-9 (`scripts/benchmarks/compare.sh`). Reste : vérifier en navigateur réel, polices et image de fond comprises, le budget total de la page d'accueil. | Page d'accueil < 1 Mo hors moteur ; icônes < 30 ko | ✅ (partiel) |
| PERF-03 | Chargement du moteur | Vérifier que le WASM NNUE n'est chargé qu'à la demande (analyse / bot) et que le mode HCE couvre le premier rendu. Précharger uniquement le worker si nécessaire. | Aucun téléchargement NNUE avant interaction utilisateur | ⬜ |
| PERF-04 | Couverture navigateurs | Les projets Playwright ne couvrent que Chromium et l'émulation mobile. Faire une passe manuelle Firefox, Safari macOS, Edge et Safari iOS réel avant l'annonce. | Journal de recette signé | ⬜ |
| PERF-05 | Stabilité mémoire mobile | Safari iOS + NNUE : surveiller les rechargements d'onglet (Jetsam) avec hash 128–256 Mo. | Aucun crash sur 20 min de jeu en mobile réel | ⬜ |

---

## E. Exploitation & fiabilité

| ID | Élément | Détail | Critère d'acceptation | État |
|---|---|---|---|---|
| OPS-01 | Messagerie du domaine | Si `contact@xiangqiforge.com` est utilisé : SPF, DKIM, DMARC (`p=none` puis `quarantine`), alias de secours. | Test d'envoi/réception + rapport DMARC | ⬜ |
| OPS-02 | Chaîne de déploiement clarifiée | Workers static assets (`wrangler.json`) retenu ; activer les environnements GitHub avec `main` protégé et retirer le pipeline Pages historique. | Schéma à jour dans `docs/reference/ci-cd-architecture.md`, `README.md` corrigé | ❓ |
| OPS-03 | Rollback testé | Répéter une fois : redéploiement de la version précédente (Cloudflare versions) ou `git revert` + deploy, chronométré. | Rollback < 10 min, procédure écrite | ⬜ |
| OPS-04 | Surveillance de disponibilité | Sonde externe sur `/` et `/engine/stockfish-nnue.wasm` (le vrai risque est un asset moteur cassé, pas la page), alerte e-mail. Mesure d'audience sans cookie (Cloudflare Web Analytics) ou aucune mesure — décision tracée. | Alerte reçue lors d'un test de panne simulé | ⬜ |
| OPS-05 | Remontée d'erreurs | Décider : aucune (statu quo, `ErrorBoundary` local) ou outil avec DPA + mise à jour de la politique de confidentialité. | Décision tracée | ❓ |
| OPS-06 | Version & journal des modifications | Introduire une version sémantique (`package.json` 1.0.0 déjà présent), un `CHANGELOG.md` tenu, un tag Git et une release GitHub par publication. Afficher la version (pas seulement le hash) en pied de page. | Release taguée et notes publiées | ⬜ |
| OPS-07 | Recette post-déploiement | Script ou checklist : `/` 200, COOP/COEP présents, `/engine/stockfish-nnue.wasm` 200, sitemap 200, analyse moteur fonctionnelle, aucune erreur console. | Vérification systématique après chaque deploy | ⬜ |
| OPS-08 | Coûts et quotas | Suivre l'egress Cloudflare (le WASM + NNUE est volumineux), les limites du plan gratuit, et fixer un seuil d'alerte. | Seuil défini, consommation connue | ⬜ |
| OPS-09 | Runbook | Documenter : déploiement, rollback, rotation de secrets, réponse à incident, qui contacter. | `docs/reference/runbook.md` | ⬜ |

---

## F. Contenu & confiance

| ID | Élément | Détail | Critère d'acceptation | État |
|---|---|---|---|---|
| CONT-01 | Page / panneau « À propos » | Qui édite le site, comment fonctionne le moteur (Fairy-Stockfish NNUE, 100 % local), limites (une évaluation n'est pas une vérité), sources des parties historiques, contact. | Page atteignable, traduite au minimum FR/EN | ⬜ |
| CONT-02 | Pied de page persistant | Aujourd'hui aucune zone de liens légaux. Ajouter un pied de page (ou un menu dans la sidebar) exposant : À propos, Mentions légales, Confidentialité, CGU, Licence & sources (`LicenseModal`), Contact, version. | Liens visibles sur desktop et mobile, atteignables au clavier | ⬜ |
| CONT-03 | Sources & crédits | Créditer les bases de parties, les commentaires traduits, le moteur et la NNUE, et les polices auto-hébergées (`public/fonts/`, licence OFL-1.1, fiche `assets-src/fonts/PROVENANCE.md`). | Section « Crédits » en ligne + notices | ⬜ |
| CONT-04 | Cohérence i18n des nouvelles pages | Les pages légales et « À propos » arrivent avec 8 langues supportées : décider la règle (FR + EN obligatoires, autres en repli FR avec mention) et l'appliquer dans les dictionnaires typés. | Aucune clé manquante (`i18n` test existant vert) | ⬜ |
| CONT-05 | Exactitude historique | Vérifier orthographe des noms (Hu Ronghua, Li Laiqun…), dates et translittérations des parties « mémorables » ; c'est le principal risque de crédibilité éditoriale. | Relecture externe effectuée | ⬜ |
| CONT-06 | README & vitrine GitHub | Ajouter le lien du site en tête de `README.md`, une capture d'écran et l'état de licence. Le README est détaillé mais ne mentionne pas encore l'URL de production. | README publié avec URL et capture | 🔄 |
| CONT-07 | Page d'accueil : première impression | Vérifier le premier écran hors connexion lente (état de chargement), le cas « moteur indisponible » et le message d'erreur utilisateur. | Aucun écran blanc / message technique brut | ⬜ |

---

## G. Accessibilité

| ID | Élément | Détail | Critère d'acceptation | État |
|---|---|---|---|---|
| A11Y-01 | Audit axe complet | `e2e/accessibility.spec.ts` couvre un sous-ensemble. Étendre aux modales (licence, import PGN, réglages moteur), au tableau des coups et au sélecteur de langue, en clair et sombre. | 0 violation `critical`/`serious` sur les parcours P0 | 🔄 |
| A11Y-02 | Navigation clavier & lecteur d'écran | Ordre de tabulation du plateau, annonce des coups, focus piégé dans les modales, `aria-live` sur l'évaluation. Recoupe le chantier 14 des plans d'architecture. | Parcours complet au clavier + test lecteur d'écran | ⬜ |
| A11Y-03 | Contraste et cibles tactiles | Vérifier les 5 thèmes de plateau et les deux modes (WCAG AA), cibles ≥ 44 px sur mobile. | Audit contraste documenté | ⬜ |

---

## H. Plan d'exécution proposé

Cinq lots livrables indépendamment, du plus rentable au plus lourd. Chaque lot = une PR sur
`main`, tests verts, et mise à jour d'`AGENTS.md` si une règle change.

| Lot | Contenu | Points | Effort | Dépendances |
|---|---|---|---|---|
| 1 — Fondations SEO | SEO-01, 02, 03, 04, 05, 06, 08, 09, 10 | 9 | 1–2 j | Décision SEO-07 (peut suivre) |
| 2 — Durcissement | SEC-01, 02, 03, 04, 07, 08 ; PERF-02, 03 ; LEG-04 | 9 | 1–2 j | Validation CSP en `Report-Only` d'abord |
| 3 — Légal & licences | LEG-01, 02, 03, 05, 06, 07, 08, 10, 11, 12 ; CONT-02, 03 | 12 | 2–4 j + relecture | Décision de licence (LEG-06) |
| 4 — Confiance & qualité | CONT-01, 04, 05, 06, 07 ; SEO-12 ; LEG-09 ; A11Y-01 ; PERF-04 | 9 | 1–2 j | Lot 3 (pied de page) |
| 5 — Exploitation | OPS-01 à OPS-09 ; SEO-11 ; PERF-05 | 11 | 1 j | OPS-02 tranché |

**Hors lots** (décisions à prendre ou points déjà en place) : SEO-07 (stratégie multilingue),
SEO-13 (préproduction), LEG-13 (marque), SEC-05, 06, 09, 10, 11, PERF-01, A11Y-02, A11Y-03.
Ces points se traitent au fil de l'eau ou après l'annonce, sauf SEC-05 (veille
vulnérabilités) qui doit rester actif en continu.

**Ordre conseillé : 1 → 2 → 3 → 4 → 5**, avec SEO-02/SEO-09 (canonical, soft 404) traités dès
le lot 1 car ils conditionnent la qualité de l'indexation.

### H.1 Décisions ouvertes

| Décision | Options | Recommandation | Bloque l'annonce |
|---|---|---|---|
| Hébergement réel (OPS-02) | Workers static assets | `wrangler.json` est la source de vérité ; valider le basculement réel | Oui |
| Stratégie multilingue (SEO-07) | FR seul / pages localisées / sous-domaines | FR seul au lancement, pages localisées si l'international devient un objectif | Non |
| Licence du projet (LEG-06) | MIT / Apache-2.0 / propriétaire | MIT si le code est destiné à être partagé, propriétaire en cas de monétisation prévue | Oui |
| Mesure d'audience (LEG-03, OPS-04) | Aucune / Cloudflare Web Analytics / Plausible | Cloudflare Web Analytics (sans cookie, pas de bandeau) | Non |
| Remontée d'erreurs (OPS-05) | Aucune / Sentry avec DPA | Aucune au lancement ; réévaluer après les premiers retours | Non |
| Soft 404 (SEO-09) | 404 Cloudflare / canonical seul | Canonical vers `/` + page 404 pour les chemins hors application | Oui |
| Marque (LEG-13) | Déposer / ne pas déposer | Ne pas déposer au lancement, vérifier l'antériorité | Non |

---

## I. Définition de « publié officiellement »

À cocher le jour de l'annonce publique :

- [ ] `curl -sI https://xiangqiforge.com/` renvoie HSTS, CSP, `X-Content-Type-Options`,
      `Referrer-Policy`, COOP et COEP.
- [ ] `https://xiangqiforge.com/robots.txt` et `/sitemap.xml` répondent 200 et sont valides.
- [ ] La page d'accueil contient un `meta description`, une image Open Graph et un JSON-LD
      valides (validateur W3C + test des résultats enrichis).
- [ ] Aperçu social correct sur LinkedIn, X et Discord.
- [ ] Mentions légales, politique de confidentialité et CGU en ligne, liées depuis chaque page.
- [ ] `LICENSE` à la racine, `THIRD-PARTY-NOTICES.md`, et preuve de correspondance
      binaire/sources Fairy-Stockfish archivée.
- [ ] Zéro requête vers un domaine tiers au chargement de la page d'accueil.
- [ ] Aucun cookie déposé ; inventaire des `localStorage` documenté.
- [ ] Lighthouse mobile : Performance ≥ 85, Accessibilité ≥ 95, SEO = 100.
- [ ] Search Console et Bing vérifiés, sitemap soumis, aucune erreur de couverture bloquante.
- [ ] Sonde de disponibilité et alerte opérationnelles ; rollback testé et chronométré.
- [ ] `CHANGELOG.md` et release GitHub de la version publiée ; version affichée dans l'app.
- [ ] Recette manuelle Firefox, Safari macOS, Edge, Safari iOS, Chrome Android consignée.
- [ ] Déclaration d'accessibilité publiée.

---

## J. Journal de suivi

| Date | Point | Décision / action | Référence |
|---|---|---|---|
| 2026-11-18 | — | Création de la check-list (état initial du site en production) | ce document |

---

## Annexe — Commandes de vérification

```bash
# En-têtes de production
curl -sI https://xiangqiforge.com/ | grep -Ei 'strict-transport|content-security|referrer|permissions|x-content-type|cross-origin'

# Fichiers d'indexation
curl -s -o /dev/null -w '%{http_code}\n' https://xiangqiforge.com/robots.txt
curl -s -o /dev/null -w '%{http_code}\n' https://xiangqiforge.com/sitemap.xml
curl -s https://xiangqiforge.com/ | grep -Eo '<(title|meta|link)[^>]*>' | head -40

# Assets moteur
curl -s -o /dev/null -w '%{http_code} %{size_download}\n' https://xiangqiforge.com/engine/stockfish-nnue.wasm

# Aucune requête tierce depuis la page d'accueil (inspection manuelle onglet Réseau)

# Qualité locale
bun run lint && bun run typecheck && bun run test && bun run test:e2e
```

Outils externes : Lighthouse (Chrome DevTools), PageSpeed Insights, Rich Results Test,
validator.schema.org, securityheaders.com, hreflang.org, Search Console, Bing Webmaster.
