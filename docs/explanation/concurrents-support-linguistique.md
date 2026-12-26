# Support linguistique des concurrents — langues d'interface, pièces et notations

**Analyse du 22 décembre 2026**, sur la branche de travail `arena/fb445a5f-xiangqi-forge`
(détachée de `main` au commit `f04e9812c`). Aucun changement de code livré par ce document.
Question posée : parmi Xiangqi One, xiangqi.com, Elephant Chess (et d'autres plateformes xiangqi),
quel support linguistique chaque concurrent offre-t-il, comparé aux 8 langues de Xiangqi Forge ?

## Réponse courte

| Plateforme | Langues d'interface | Pièces / caractères | Notation & numération | Détection / repli |
|---|---|---|---|---|
| **Xiangqi One** | **9** : en, fr, de, es, id, pt, vi, zh-CN, zh-TW [1] | Traditionnel chinois ou icônes internationales [1] | — (non documenté publiquement) | App : langue système (store) ; web : chemins localisés `/fr/`, `/de/`… |
| **PyChess** | **18 proposées** au sélecteur [5] (~28 répertoires dans le dépôt) | Pièces internationalisées (variantes asiatiques incluses) | WXF / algébrique selon variante | Défaut `en` ; `navigator.language` sert seulement à traduire le mot « Language » [5] |
| **Xiangqi Forge** (ce dépôt) | **8** : fr, en, de, es, ru, zh-CN, zh-TW, vi | Traditionnel (calligraphie), simplifié sculpté, icônes occidentales | Import WXF/ICCS/UCI/notation chinoise ; numération selon la langue choisie | Choix enregistré > 1ʳᵉ langue du navigateur qui correspond > `en` ; règle script/région pour le chinois |
| **xiangqi.com** | **4** : en, zh-CN, zh-TW, vi [2][3] | Graphiques/internationales ; les pièces basculent chinois↔anglais avec la langue du site [3] | — | Défaut chinois pour les nouveaux visiteurs de Chine continentale [3] ; toggle en haut de page |
| **Sachess** | **4** (contenu) : en (racine), zh-CN, zh-TW, vi [7] | — (parité du plateau non documentée) | — | Chemins localisés `/zh-cn/`, `/zh-tw/`, `/vi/` [7] |
| **Xiangqiful** | **40 localisations revendiquées** par l'éditeur [8] | Traditionnel / occidental / hybride ; caractères traditionnels ou simplifiés | WXF ou notation chinoise [8] | App native : langue système ; VoiceOver et RTL (ar/he) mis en avant [8] |
| **Elephant Chess** | **1** : anglais seulement (`<html lang="en">` partout, aucun mécanisme i18n dans le code) [4] | Traditional vs Romanized Rounded [4] | 7 styles de numération des coordonnées (arabe, chinois complet/rouge/noir…, algébrique) et formats WXF `.`/`=` vs algébrique [4] | Aucune |
| **天天象棋 (Tencent)** | **1** : chinois simplifié (« 支持语言：简体中文 ») [6] | Caractères chinois | Notation chinoise | Aucune (« completely in Chinese ») [6] |

Le nombre nominal est trompeur : il faut le lire avec la **complétude** (section 2). PyChess affiche
18 langues au sélecteur, mais ses catalogues `client.po` échantillonnés ne sont remplis qu'à
**~18–36 %** (fr 24 %, de 30 %, es 18 %, vi 28 %, ru 36 %, zh-CN 30 %, zh-TW 32 %, pt 19 %, ja 30 %,
ko 35 % des 1 168 `msgid`) — l'utilisateur y voit donc une interface largement anglaise sous étiquette
locale [5]. À l'inverse, les 8 dictionnaires de Forge sont **complets par construction** (clés typées
TypeScript : une clé manquante est une erreur de compilation).

## 1. Méthode et limites

Mêmes niveaux de preuve que pour l'analyse sonore ([concurrents-son-raccourcis-clavier.md](./concurrents-son-raccourcis-clavier.md)) :

1. **Code source ouvert audité localement** (22 décembre 2026) — Elephant Chess et PyChess clonés en
   lecture seule : présence/absence de mécanisme i18n, liste `LANGUAGES` de PyChess, et mesure de
   remplissage des catalogues gettext (`msgstr` non vides de premier segment / `msgid`, dans
   `lang/<code>/LC_MESSAGES/client.po` — approximation : les traductions multilignes comptent dès
   leur première ligne non vide).
2. **Métadonnées de stores** — la fiche App Store liste les langues *embarquées* du binaire
   (Xiangqi One : « EN + 8 More » énumérées [1]). C'est une preuve forte pour le compte, pas pour la
   complétude des chaînes.
3. **Pages publiques et sitemaps** — revendications de l'éditeur (xiangqi.com [2], Xiangqiful [8]) et
   chemins localisés observés (sitemap Sachess [7] : `/zh-cn/`, `/zh-tw/`, `/vi/` en regard de la
   racine anglaise).

Limite assumée : pour les produits fermés, la **couverture réelle** de chaque langue (tout est-il
traduit ? les leçons ? les erreurs ?) n'est pas observable sans compte connecté. Le tableau compare
donc des comptes *déclarés ou embarqués*, pondérés par la complétude quand elle est mesurable.

## 2. Les trois axes à ne pas confondre

Le « support linguistique » d'une plateforme xiangqi recouvre trois choses indépendantes :

- **(A) Langue d'interface** — menus, réglages, aide, leçons. C'est le seul axe où les comptes
  divergent vraiment (1 à 40).
- **(B) Étiquettes des pièces** — caractères traditionnels, simplifiés, romanisés ou symboles
  occidentaux. Elephant Chess, avec **une seule** langue d'interface (anglais), adapte son plateau
  par cet axe (`Traditional` vs `Romanized Rounded`, réglage par cookie) [4] ; Xiangqiful ajoute un
  mode hybride symbole+caractère [8]. Forge couvre traditionnel, simplifié et icônes occidentales.
- **(C) Notation et numération** — WXF (chiffres arabes ou chinois, par camp), notation chinoise,
  algébrique. Elephant Chess est le plus granulaire relevé : sept styles de numération des fichiers
  (arabe des deux côtés, chinois complet, rouge seul, noir seul, minuscules, haut seul, algébrique),
  avec avertissement quand numération et format de coups divergent [4]. Côté Forge, l'import accepte
  FEN/PGN/WXF/ICCS/UCI/notation chinoise (README), mais l'axe C n'est pas un réglage d'interface
  comparable.

Conséquence : comparer uniquement l'axe A surestime les plateformes sans adaptation B/C et
sous-estime Elephant Chess, dont l'anglais unique est compensé par B et C.

## 3. Détail par concurrent

### 3.1 Xiangqi One (xiangqi.one, web + iOS/Android)

- **Interface : 9 langues embarquées** — anglais, français, allemand, espagnol, indonésien,
  portugais, vietnamien, chinois simplifié et traditionnel (fiche App Store) [1]. Le site web expose
  les mêmes préfixes (`/fr/`, `/de/`, `/es/`, `/id/`, `/pt/`, `/vi/`, `/zh/`, `/zh-TW/`). C'est le
  concurrent xiangqi *généraliste* le plus large en langues « européennes + Asie du Sud-Est ».
- **Manque le russe**, que seuls Forge et PyChess (parmi ce périmètre) offrent.
- **Pièces** : caractères traditionnels chinois ou icônes internationales [1] — pas de mode simplifié
  revendiqué, là où Forge distingue traditionnel et simplifié sculpté.
- Complétude par langue : non observable (produit fermé) ; les métadonnées de store garantissent la
  présence, pas l'exhaustivité.

### 3.2 xiangqi.com (web + apps)

- **Interface : 4 langues** — anglais, chinois simplifié, chinois traditionnel, vietnamien, revendiquées
  comme le positionnement de la plateforme (« web and app versions in Simplified Chinese,
  Traditional Chinese, English, and Vietnamese ») [2]. Les release notes datent les ajouts :
  vietnamien (« in addition to Chinese and English »), puis traduction traditionnelle complète [3].
  Les chatrooms sont segmentées CN/VN/EN [3].
- **Détection** : les nouveaux visiteurs de Chine continentale démarrent en chinois par défaut [3] ;
  changement par le toggle en haut de page. Pas de logique script/région documentée type
  `zh-Hant-HK`.
- **Pièces** : « les pièces basculent entre chinois et anglais quand la langue du site change » [3],
  plus un style graphique/international pour les non-lecteurs [2] — l'axe B est couplé à l'axe A,
  pas indépendant comme chez Forge ou Elephant Chess.

### 3.3 Elephant Chess (elephantchess.io)

- **Interface : anglais uniquement.** Tous les gabarits portent `<html lang="en">` ; le code ne
  contient ni catalogue, ni sélecteur de langue, ni lecture d'`Accept-Language` [4]. C'est assumé :
  le widget de réglages permanente compense par B (styles de pièces) et C (numérations, formats de
  coups WXF/algébrique) [4].
- Pour un visiteur non anglophone, la barrière est donc réelle mais circonscrite aux libellés ;
  le plateau lui-même reste lisible en caractères, en romanisé ou en symboles selon le style choisi.
- Aucune feuille de route linguistique n'est visible dans le dépôt audité.

### 3.4 PyChess (pychess.org, open source)

- **Interface : 18 langues au sélecteur** (`LANGUAGES` dans `client/i18n.ts` : en, de, es, fr, gl_ES,
  hu, it, ja, ko, nl, pl, pt, ru, th, tr, vi, zh_CN, zh_TW) [5], et ~28 répertoires dans `lang/`
  (dont ar, be, hi, hr, sk, sv, ta, uk_UA, en_GB, zh — non proposés au sélecteur). C'est le modèle
  « gettext communautaire » hérité de l'écosystème Lichess.
- **Complétude faible et mesurée** : sur les catalogues client échantillonnés, 18–36 % des chaînes
  sont traduites (méthode §1) [5]. Le repli est l'anglais (`NullTranslations` / `msgid` inchangé) :
  l'interface est donc **mixte** dans la plupart des langues affichées. Le compte « 18 » surestime
  fortement le service rendu.
- **Détection** : défaut `en` ; `navigator.language` ne sert qu'à traduire le libellé « Language »
  du sélecteur [5].
- À noter pour la comparaison de coût : chez PyChess, ajouter une langue est incrémental (un
  catalogue partiel suffit à apparaître) ; chez Forge, elle est tout-ou-rien (§4).

### 3.5 Autres plateformes

- **天天象棋 (Tencent)** : **chinois simplifié uniquement** (« 支持语言：简体中文 », fiche TapTap
  4.4.5.2) [6] ; les retours de joueurs internationaux confirment une application intégralement en
  chinois [6]. C'est le principal concurrent domestique chinois, pertinent uniquement pour les
  lecteurs du chinois — mais avec le plus gros contenu (60 000+ exercices revendiqués [6]).
- **Sachess** : **4 locales de contenu** — racine anglaise, `/zh-cn/`, `/zh-tw/`, `/vi/` dans le
  sitemap [7], soit exactement le même quatuor que xiangqi.com. La parité de l'interface du plateau
  (PWA) par langue n'est pas documentée publiquement : à classer ◐.
- **Xiangqiful** (app iOS/macOS) : **40 localisations revendiquées** par la page de l'éditeur,
  incluant zh-CN/zh-TW/vi/ja/ko/th et des langues RTL (arabe, hébreu) avec plateau adapté, plus
  VoiceOver [8]. C'est un chiffre *déclaré* (niveau 3) : inhabituellement élevé pour une app
  indépendante, la liste exacte et la complétude des 40 ne sont pas publiées. Sa force linguistique
  est surtout B/C : traditionnel/occidental/hybride, caractères simplifiés ou traditionnels, notation
  WXF ou chinoise [8].

## 4. Cas Xiangqi Forge (ancrage dépôt)

- **8 langues complètes par construction** : `fr, en, de, es, ru, zh-CN, zh-TW, vi`
  (`SupportedLanguageSchema`, `packages/core/src/i18n/types.ts`). Les dictionnaires sont typés à
  plat (~870–920 lignes chacun) : une clé manquante dans une langue = erreur de compilation, pas un
  repli silencieux vers l'anglais — `lookupTranslation` renvoie `undefined` plutôt que de mélanger
  les langues (`translations.ts`).
- **Chargement paresseux** : seul le dictionnaire de la langue en cours est téléchargé (loaders
  statiques `import()`, préchargement pendant que l'utilisateur consulte la liste —
  `src/modules/i18n/dictionary-loader.ts`). Coût fixe par langue ajoutée : un dictionnaire complet.
- **Détection en trois temps**, la plus élaborée du périmètre relevé : choix explicite enregistré >
  première langue déclarée par le navigateur (`navigator.languages` dans l'ordre) qui correspond à
  l'un des huit dictionnaires > anglais (`language-detection.ts`). Le cas chinois est traité par
  script puis région (`zh-Hant-*` et `zh-TW/HK/MO` → traditionnel ; `zh` nu → simplifié), ce
  qu'aucun concurrent ne documente — xiangqi.com se contente d'un défaut géographique [3].
- **Axes B/C** : trois modes de pièces (traditionnel calligraphié, simplifié sculpté, icônes
  occidentales) indépendants de la langue d'interface ; import multiformat (WXF/ICCS/UCI/notation
  chinoise).

## 5. Synthèse et implications

1. **Le quatuor en/zh-CN/zh-TW/vi est le standard xiangqi.** xiangqi.com et Sachess y convergent ;
   il correspond aux trois bassins historiques (Chine simplifiée, Chine traditionnelle/Taïwan-Hong
   Kong, Vietnam) + l'anglais pivot. Forge le couvre et le dépasse.
2. **En nombre nominal, Forge est milieu de tableau** : derrière Xiangqiful (40 revendiquées, non
   vérifiées), PyChess (18 proposées mais ~1/4 traduites) et Xiangqi One (9 embarquées) ; devant
   xiangqi.com/Sachess (4) et les monolingues (Elephant Chess, Tencent). Le classement s'inverse ou
   se resserre dès qu'on pondère par la complétude : sur les périmètres *mesurables*, les 8
   dictionnaires Forge sont les seuls garantis complets — PyChess est loin derrière, Elephant est
   complet dans une seule langue.
3. **Les trous concrets de Forge sont `pt` et `id`.** Xiangqi One les offre tous deux, PyChess offre
   `pt` ; aucun autre concurrent du périmètre n'offre `id`. Le russe, à l'inverse, est un point
   fort propre à Forge (et PyChess) : Xiangqi One, xiangqi.com et Sachess ne le proposent pas.
4. **La détection est un avantage silencieux.** La résolution en trois temps avec règle script/région
   pour le chinois est plus fine que le défaut géographique de xiangqi.com et le défaut `en` de
   PyChess. Elle ne se voit pas dans un compteur de langues.
5. **Le vrai arbitrage est le modèle de complétude.** Tout-ou-rien typé (Forge) : qualité garantie,
   coût fixe élevé par langue (~900 lignes vérifiées). Partiel gettext (PyChess) : 18 étiquettes
   pour ~30 % de service. Fermé non observable (Xiangqi One) : 9 étiquettes, complétude inconnue.
   Ajouter `pt` coûtera donc un dictionnaire complet — c'est le prix de la garantie, et le document
   de cadrage i18n du dépôt ([`docs/reference/internationalisation.md`](../reference/internationalisation.md))
   en fixe déjà les règles.

**Points à confirmer par essai connecté** : complétude réelle des 9 langues de Xiangqi One (leçons,
erreurs, aide) ; parité plateau des 4 locales Sachess ; liste exacte et complétude des 40
localisations Xiangqiful ; logique de détection du sélecteur xiangqi.com au-delà du défaut
géographique.

## Sources

- [1] Xiangqi One — App Store (« Language EN + 8 More », liste complète des 9 langues) : <https://apps.apple.com/tw/app/xiangqi-one-chinese-chess/id6759614712?l=en-GB>
- [2] xiangqi.com — page d'accueil (« web and app versions in Simplified Chinese, Traditional Chinese, English, and Vietnamese ») : <https://www.xiangqi.com/>
- [3] xiangqi.com — Release Notes (vietnamien ajouté, traduction traditionnelle, défaut chinois pour la Chine continentale, pièces liées à la langue) : <https://www.xiangqi.com/releases>
- [4] Elephant Chess — code source ouvert (`<html lang="en">`, styles de pièces, sept numérations, formats WXF/algébrique) : <https://github.com/benckx/elephantchess.io>
- [5] PyChess — code source ouvert (`client/i18n.ts` : 18 langues, défaut `en` ; `lang/*/LC_MESSAGES/client.po` : remplissage mesuré le 22 déc. 2026) : <https://github.com/pychess/pychess-variants>
- [6] Tencent 天天象棋 — fiche TapTap (« 支持语言：简体中文 », v4.4.5.2) : <https://www.taptap.cn/app/17824/all-info?platform=android>
- [7] Sachess — sitemap (racine + `/zh-cn/`, `/zh-tw/`, `/vi/`) : <https://sachess.com/sitemap.xml>
- [8] Xiangqiful — page éditeur (40 localisations revendiquées, pièces hybrides, WXF/notation chinoise, RTL/VoiceOver) : <https://lagerland.app/apps/xiangqiful/>

**Références dépôt**

- [`packages/core/src/i18n/types.ts`](../../packages/core/src/i18n/types.ts) (8 langues, défaut `en`), [`language-detection.ts`](../../packages/core/src/i18n/language-detection.ts) (résolution en trois temps, règle chinois), [`dictionaries.ts`](../../packages/core/src/i18n/dictionaries.ts) (chargement paresseux)
- [`docs/reference/internationalisation.md`](../reference/internationalisation.md) (règles i18n du dépôt)
- [`docs/explanation/concurrents-son-raccourcis-clavier.md`](./concurrents-son-raccourcis-clavier.md) (relevé concurrentiel précédent, même méthode)
