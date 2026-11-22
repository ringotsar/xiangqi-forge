# Déployer Xiangqi Forge sur Cloudflare Workers

| Environnement | Adresse | Déclenchement |
| --- | --- | --- |
| Alpha | `https://alpha.xiangqiforge.com` | Après chaque push sur `main` qui passe les vérifications, les tests et la compilation. Les exécutions obsolètes peuvent être annulées par un push plus récent. |
| Bêta | `https://beta.xiangqiforge.com` | Promotion manuelle d'un build Alpha identifié. Les pushes suivants ne modifient pas Bêta. |
| Production | `https://xiangqiforge.com` (et `www.xiangqiforge.com`) | Promotion manuelle du même build après validation en Bêta. |

Chaque cible est un Worker distinct qui sert ses propres fichiers statiques. Les origines distinctes isolent le `localStorage` du navigateur. Aucun backend ni stockage serveur n'est partagé. `wrangler.json` contient les domaines et désactive `workers_dev` et `preview_urls` pour les trois cibles. Ces réglages n'effacent pas d'anciennes URL déjà publiées et ne rendent pas Alpha ou Bêta privés.

## Comprendre ce qu'on déploie

### Un « Worker », c'est quoi ?

L'application n'a **aucun serveur** : tout est calculé dans le navigateur du joueur. Quand
`bun run build` se termine, on obtient un dossier `dist/` qui contient une poignée de fichiers — la
page `index.html`, un gros fichier JavaScript, une feuille de style, les images et les fichiers du
moteur.

Un **Worker** Cloudflare, c'est **ce dossier**, posé sur un grand nombre de machines réparties dans
le monde, avec deux choses en plus : **un nom** qui l'identifie, et **une liste de domaines** qui
pointent dessus. Rien d'autre. Il ne calcule rien et ne consulte aucune base : il rend le fichier
demandé, octet pour octet.

Deux conséquences concrètes :

- **publier = remplacer le contenu du dossier** pour tout le monde d'un coup. Chaque publication
  laisse une trace dans l'onglet *Deployments*, mais le site ne sert jamais que la dernière ;
- **une adresse qui ne correspond à aucun fichier** ne renvoie pas une page « introuvable » : le
  réglage `not_found_handling: "single-page-application"` de `wrangler.json` fait servir
  `index.html` à la place. Le détail et ce que cela change — ou non — pour cette application est
  ci-dessous.

#### Pourquoi « renvoyer index.html pour toute adresse inconnue » ?

Deux familles de sites, deux façons d'avoir des adresses.

| | Site classique | Application en une seule page (celle-ci) |
| :--- | :--- | :--- |
| Ce que le serveur possède | un fichier par écran (`contact.html`, `tarifs.html`…) | un seul `index.html` et un gros fichier JavaScript |
| Ce qui choisit l'écran | le serveur, en renvoyant le bon fichier | le JavaScript, une fois la page chargée, dans le navigateur |
| Ajouter un écran | créer un fichier et le déployer | écrire du code ; aucun fichier de plus |

C'est ce que veut dire « sans serveur » : aucun code côté serveur ne fabrique les écrans. Le seul
serveur qui existe est un **serveur de fichiers**, qui tend `index.html` et ses dépendances ; il ne
sait rien de l'application.

Dans une application en une seule page, une adresse comme `/analyse` n'est donc **pas un fichier** :
c'est une **étiquette**. Un morceau de code — un *routeur* — lit l'adresse et décide de l'écran, sans
consulter le serveur. Trois moments, trois comportements :

1. **Navigation interne** : le code change l'adresse sans recharger la page. Aucune demande au
   serveur.
2. **Rechargement (F5) sur cette adresse** : le navigateur repart de zéro et demande `/analyse` au
   serveur, qui n'a pas ce fichier. Réponse classique : page « introuvable ».
3. **Lien partagé** : même situation qu'au point 2, dès la première visite.

Le réglage `not_found_handling: "single-page-application"` traite les cas 2 et 3 : quand le fichier
demandé n'existe pas, le serveur renvoie `index.html` au lieu d'une erreur. La page se charge, le
JavaScript démarre, lit l'adresse et affiche le bon écran — l'utilisateur ne voit pas la différence.
L'image qui résume : le bibliothécaire ne possède qu'**un seul livre** ; à qui demande « le
chapitre 3 », il tend le livre entier plutôt que de répondre qu'il ne l'a pas.

**Ici, ce réglage est un filet de sécurité, pas une fonctionnalité.** L'application n'a **aucun
routeur** : rien ne lit l'adresse, elle vit entièrement sur `/`. L'adresse
`https://xiangqiforge.com/nimporte-quoi` charge donc l'application en ignorant le chemin ; sans le
réglage, la même adresse afficherait une page d'erreur, sans rien changer au fonctionnement sur `/`.

Vérification dans les outils du navigateur (F12 → onglet **Réseau**) : une navigation interne ne
produit aucune demande de page ; un F5 en produit une vers le domaine.

`workers_dev: false` et `preview_urls: false` ferment les adresses techniques (`*.workers.dev`) :
le site n'est joignable que par ses vrais domaines.

### Pourquoi deux Workers visibles pour trois environnements ?

Parce qu'**un Worker n'existe qu'à partir de sa première publication**. Le nom écrit dans
`wrangler.json` est une intention ; Cloudflare ne crée l'objet qu'au premier déploiement.

| Environnement | Worker attendu | Existe au 21 novembre 2026 | Pourquoi |
| :--- | :--- | :--- | :--- |
| Alpha | `xiangqi-forge-alpha` | oui | `deploy-alpha` tourne à chaque push sur `main` |
| Production | `xiangqi-forge` | oui | publié par le robot Cloudflare (5 déploiements le 19 novembre) et d'anciens envois manuels |
| Bêta | `xiangqi-forge-beta` | **non** | `wrangler deploy --env beta` ne s'exécute que dans `promote.yml`, qui n'a jamais tourné |

`beta.xiangqiforge.com` ne répond donc pas : la route est déclarée dans le fichier, aucun Worker ne
la sert. Ce n'est pas une panne — c'est la conséquence directe du fait que la promotion n'a jamais
servi. La première promotion vers `beta` **créera** le Worker à cet instant.

### Comment la production est-elle publiée ?

`wrangler.json` décrit **trois Workers dans un seul fichier** : la section racine (`name:
"xiangqi-forge"`) est la production, et chaque clé de `env` décrit un Worker distinct. C'est le
drapeau de la commande qui choisit la section lue :

| Commande | Section lue | Worker visé | Domaine |
| :--- | :--- | :--- | :--- |
| `bun run wrangler deploy --env=''` | racine | `xiangqi-forge` | `xiangqiforge.com`, `www.xiangqiforge.com` |
| `bun run wrangler deploy --env alpha` | `env.alpha` | `xiangqi-forge-alpha` | `alpha.xiangqiforge.com` |
| `bun run wrangler deploy --env beta` | `env.beta` | `xiangqi-forge-beta` | `beta.xiangqiforge.com` |

**`--env=''` signifie production**, et c'est aussi ce qui se passe quand on n'écrit aucun `--env` :
un `wrangler deploy` nu publie en production, sans avertissement. C'est exactement ce que faisait le
robot Cloudflare (`bunx wrangler deploy`, sans `--env`) avant sa déconnexion du 21 novembre 2026.

Le chemin de `promote.yml`, pas à pas : téléchargement de l'artefact du run déjà testé, vérification
de `dist.sha256`, puis `wrangler deploy --env='' --message <sha>`. Cloudflare crée une version et la
met en service ; les domaines pointent déjà sur ce Worker, il n'y a rien à faire côté DNS.

### « Environnement » GitHub et `env` de wrangler : deux choses différentes

Les deux portent les mêmes mots (`alpha`, `beta`, `production`) et n'ont **rien à voir** :

| | Environnement GitHub | `env` de `wrangler.json` |
| :--- | :--- | :--- |
| Ce que c'est | un **porte-clés nommé** : les secrets et variables rangés sous ce nom, plus éventuellement une règle d'approbation | un **nom de Worker cible** |
| Où il vit | dans les réglages du dépôt GitHub | dans `wrangler.json` |
| Ce qu'il décide | **quels secrets** le job a le droit de lire | **quel Worker** reçoit les fichiers |
| S'il n'existe pas | le job n'a pas les secrets et échoue | wrangler publie la section racine, donc la production |

En une phrase : l'environnement GitHub dit **quelles clés on prend**, le `env` de wrangler dit
**quelle porte on ouvre**. Un job peut parfaitement tourner dans l'environnement GitHub `alpha` et
publier sur le Worker de production s'il oublie `--env alpha` — les deux noms qui se ressemblent ne
se contrôlent pas l'un l'autre.

## Configuration initiale (administration)

1. **Cloudflare** : activez la zone `xiangqiforge.com` dans le compte cible et vérifiez sa délégation DNS. Wrangler rattache les domaines personnalisés et Cloudflare gère leurs certificats. Si un nom est déjà attaché à Pages, à un autre Worker ou à un enregistrement DNS incompatible, planifiez le basculement avant de détacher l'ancien service, surtout en Production. Ne créez pas de CNAME vers une URL technique.
2. **GitHub → Settings → Environments** : créez `alpha`, `beta` et `production`. Pour chacun, autorisez uniquement la branche `main`, protégez `main` par revue, et définissez la variable `CLOUDFLARE_ACCOUNT_ID` et le secret `CLOUDFLARE_API_TOKEN` **au niveau de l'environnement**. Utilisez des jetons distincts, limités au compte cible et à la zone `xiangqiforge.com`, avec les droits d'édition Workers Scripts et Workers Routes requis pour publier et rattacher les domaines. Les droits de publication Workers restent à l'échelle du compte : les secrets séparés ne constituent pas une isolation administrative entre Workers d'un même compte.
3. **Approbation** : laissez Alpha sans approbation manuelle. Configurez un approbateur pour Production si votre offre GitHub le permet. Le workflow vérifie la provenance du build, pas la recette Bêta : l'approbateur doit vérifier que le même couple ID de run / numéro de tentative a été validé en Bêta.
4. **Ancien hébergement** : désactivez les builds automatiques Cloudflare (Pages ou Workers Builds), révoquez l'ancien hook Pages et supprimez son secret GitHub s'il existe. Après basculement, désactivez les anciennes routes/URL techniques et retirez l'ancien projet Pages s'il n'a plus d'usage. Vérifiez aussi qu'aucune redirection DNS/HTTP ne pointe vers une adresse technique. Si seuls les testeurs doivent accéder à Bêta, configurez Cloudflare Access sur son domaine personnalisé.

## Promouvoir et vérifier une version

1. Dans **Actions → CI & CD**, choisissez un run réussi de type `push` sur `main` avec le job **Deploy Alpha** réussi. Relevez l'identifiant numérique dans `/actions/runs/<id>`.
2. Dans **Actions → Promote release to Beta or Production → Run workflow**, laissez `main`, sélectionnez `beta`, puis saisissez l'identifiant dans `alpha_run_id` et le numéro de tentative dans `alpha_run_attempt` (1 par défaut).
3. Testez Bêta. Pour publier officiellement, relancez le workflow avec `production` et **le même identifiant et le même numéro de tentative**. Il n'y a pas de recompilation : c'est le build testé qui est publié, et son empreinte `dist.sha256` est vérifiée quand le run source la publie. Les archives sont conservées **14 jours** sur `main` (3 jours pour une PR), sous réserve de la politique GitHub du dépôt. Une archive supprimée ou expirée bloque la promotion — pour un build plus ancien, relancer la CI sur son commit.
4. **Alpha est déjà vérifié par la CI.** Le job `Verify Alpha deployment` interroge le site après chaque déploiement : code HTTP, en-têtes `Cross-Origin-Opener-Policy: same-origin` et `Cross-Origin-Embedder-Policy: require-corp`, empreinte du `index.html` comparée au build testé, disponibilité des `/assets/…` et des fichiers du moteur, absence de redirection vers un domaine technique. Un run rouge sur ce job signifie que le site ne sert pas ce que la CI a testé : ne pas promouvoir.
5. **Bêta et Production restent une recette humaine**, car `verify-alpha` ne s'exécute qu'après le déploiement Alpha. Sur le domaine cible, vérifiez le HTTPS, les deux en-têtes ci-dessus sur `/`, le bon fonctionnement de l'analyse locale WASM, puis confirmez côté Cloudflare que les routes `workers.dev` et les URL de prévisualisation sont désactivées. Les réglages DNS, TLS et d'accès doivent être vérifiés après le premier déploiement réel. Pour rejouer les contrôles automatiques sur une autre cible :
   ```bash
   bun scripts/ci/verify-deployment.ts --url https://beta.xiangqiforge.com
   ```

Pour revenir à une version antérieure, relancez une promotion avec l'identifiant et le numéro de tentative d'un build connu encore disponible (fenêtre de 14 jours), ou relancez la CI sur le commit à restaurer. Identifiez les versions par leur SHA dans Cloudflare. L'absence de nom civil dans les URL de l'application ne couvre ni les mentions légales, ni les données d'enregistrement du domaine, ni l'historique Git.

### État de la publication de Production au 21 novembre 2026

Deux faits vérifiés, à lire avant la première promotion réelle.

**1. Le workflow de promotion n'a jamais servi.** `promote.yml` compte **zéro exécution** (relevé de
l'API GitHub le 21 novembre 2026). Le chemin « build testé → promotion manuelle » existe dans le
dépôt, il est couvert par des tests unitaires, mais il n'a **jamais** été exercé de bout en bout. La
première promotion en Bêta sera donc son premier essai réel : la faire d'abord vers `beta`, relire le
résumé du run (provenance du build, vérification de `dist.sha256`), puis seulement vers
`production`.

**2. La production a été publiée par Cloudflare, pas par GitHub Actions.** Le Worker
`xiangqi-forge` est relié au dépôt par *Workers Builds* : branche `main`, commande de build
`bun run build`, commande de déploiement `bunx wrangler deploy` **sans `--env`** — donc la
production, pas l'alpha. Ses déploiements du 19 novembre 2026 portent la mention *Manually
deployed* ; un deploy hook nommé `Deploy-Main-To-Prod` avait été déclenché le 18 novembre, et il a
été **supprimé le 21 novembre 2026**. Conséquence : ce qui était en ligne provenait d'une
compilation Cloudflare — **sans test, sans vérification d'empreinte, sans passage par la
promotion** — et non d'un build validé par la CI.

**Suite donnée le 21 novembre 2026.** La connexion Git a été **déconnectée** le même jour,
confirmée par l'utilisateur : le tableau de bord Cloudflare ne peut plus compiler `main` ni publier
en un clic. Il ne reste donc plus qu'**un seul chemin** vers la production — `promote.yml`, via
`wrangler deploy` et `CLOUDFLARE_API_TOKEN`. Le premier passage réel par ce chemin reste à faire
(point 1 ci-dessus).

### Retirer le robot Cloudflare (connexion Git / Workers Builds)

Décision du 21 novembre 2026 : la connexion Git du Worker de production est déconnectée, pour qu'un
seul chemin publie (GitHub Actions). Le deploy hook `Deploy-Main-To-Prod` a été supprimé le même
jour ; voici le second geste.

1. **Workers & Pages** → ouvrir le Worker **`xiangqi-forge`** (la production ; ne pas confondre avec
   `xiangqi-forge-alpha` ni `xiangqi-forge-beta`).
2. Onglet **Deployments** → ligne la plus récente → **Build settings**.
3. Dans ces réglages, le bouton de déconnexion du dépôt (*Disconnect*, *Remove Git connection* selon
   la version de l'interface). S'il n'est pas là, il se trouve dans les réglages du Worker,
   section **Build**.
4. Confirmer.

**Ce que ça ne fait pas** : le Worker reste en place, la production continue de répondre, les
domaines personnalisés ne bougent pas, et l'historique des déploiements déjà publiés reste
consultable. **Ce que ça empêche** : la page du Worker ne peut plus compiler `main` ni publier en un
clic.

**Après la déconnexion**, deux vérifications. La première, sans chercher un libellé précis : la page
du Worker ne montre plus le dépôt, la branche ni les deux commandes de build — l'historique des
déploiements déjà publiés, lui, reste affiché et ne prouve donc rien. La seconde : un déploiement
GitHub fonctionne toujours — `Deploy Alpha`, puis une promotion — puisqu'il utilise
`CLOUDFLARE_API_TOKEN`, pas cette connexion.

---

## Alpha est protégé par Cloudflare Access : laisser la CI entrer

Cette section est la procédure complète pour le cas où le job **Verify Alpha deployment** devient
rouge avec une seule ligne du genre :

> ❌ Cloudflare Access — Cible protégée par Cloudflare Access : définir CF_ACCESS_CLIENT_ID et
> CF_ACCESS_CLIENT_SECRET, voir docs/architecture/cloudflare-deployment.md (« Vérifier une cible
> protégée par Zero Trust »).

### 0. Où cliquer dans l'interface (novembre 2026)

Les libellés de Cloudflare changent souvent : ce tableau donne le chemin **tel qu'il apparaît
aujourd'hui** dans *Zero Trust*, à côté du nom employé dans la suite du guide.

| Ce que ce guide appelle | Chemin actuel dans l'interface |
| :--- | :--- |
| Jeton de service | **Zero Trust** → **Access controls** → **Service credentials** |
| Application Access | **Zero Trust** → **Access controls** → **Applications** |
| Politique d'une application | l'application ouverte → section **Policies** |
| Journal des acceptations/refus | **Zero Trust** → **Insights & Logs** |

Les versions précédentes de l'interface rangeaient les jetons sous *Access → Service Auth → Service
Tokens* : c'est le même objet, à un autre endroit du menu.

### 1. Ce qui se passe, en clair

Alpha est volontairement fermé par **Cloudflare Access** (Zero Trust) : un visiteur non autorisé est
redirigé vers une page de connexion Cloudflare. C'est le principe même d'un environnement de test,
et il ne faut pas y toucher pour faire passer la CI.

Le job de vérification, lui, n'est pas un navigateur : il fait des requêtes HTTP. Sans jeton, il
reçoit la **page de connexion** au lieu de l'application. C'est exactement ce qu'il annonce en une
phrase, au lieu d'aligner six contrôles rouges qui répètent tous la même cause.

La solution n'est pas d'ouvrir Alpha au public : c'est de donner à la CI **sa propre clé**, appelée
**jeton de service** (*service token*).

### 2. Ce qu'est un jeton de service

| Ce que ce n'est pas | Ce que c'est |
| :--- | :--- |
| Un mot de passe utilisateur | Un couple identifiant + secret, créé par Cloudflare, qui représente **une machine**, pas une personne |
| Un jeton d'API Cloudflare (celui qui déploie) | Une clé lue uniquement par Access, à l'entrée d'une application |
| Un réglage qui affaiblit Alpha | Une **règle de plus** : les humains doivent toujours se connecter, la CI passe par une porte séparée |

Il se présente sous la forme de deux en-têtes HTTP, envoyés à chaque requête :

```
CF-Access-Client-Id: xxxxxxxx.access
CF-Access-Client-Secret: xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

Le script `scripts/ci/verify-deployment.ts` lit ces deux valeurs dans les variables
`CF_ACCESS_CLIENT_ID` et `CF_ACCESS_CLIENT_SECRET`, et les ajoute à **toutes** ses requêtes (page,
assets, fichiers du moteur). Si l'une des deux manque, il considère qu'il n'y a pas de jeton : il
ne tente rien et le dit.

### 3. Créer le jeton dans Cloudflare (2 minutes)

1. Ouvrir le tableau de bord Cloudflare du compte qui héberge `xiangqiforge.com`.
2. Menu de gauche : **Zero Trust**.
3. Dans le sous-menu **Access controls**, ouvrir **Service credentials** (l'ancien chemin était
   *Access → Service Auth → Service Tokens*). La liste des jetons de service s'y trouve.
4. Bouton **Create Service Token**.
5. **Name** : `ci-verify-alpha` (le nom apparaît dans les journaux Access ; il doit dire qui
   l'utilise).
6. **Duration** : `1 year` (ou *Non-expiring* si l'option est proposée). Une durée finie est
   préférable : elle oblige à revoir le jeton une fois par an, et le §8 explique comment le
   remplacer sans coupure.
7. Cliquer sur **Generate token**.
8. **Copier immédiatement** les deux valeurs affichées :
   * **Client ID** — visible ensuite dans la liste ;
   * **Client Secret** — **affiché une seule fois**, jamais récupérable après. Le coller tout de
     suite dans un gestionnaire de mots de passe, pas dans un ticket ni dans un fichier du dépôt.
9. **Save** / fermer la fenêtre. Le jeton apparaît dans la liste avec la date d'expiration.

### 4. Autoriser le jeton sur l'application Alpha

Créer le jeton ne suffit pas : il faut dire à Access qu'il a le droit d'entrer sur *cette*
application.

1. **Zero Trust** → **Access controls** → **Applications**.
2. Ouvrir l'application qui protège `alpha.xiangqiforge.com` (vérifier dans sa colonne *Domain* que
   c'est bien `alpha.xiangqiforge.com`, et non la Bêta ou la Production).
3. **Edit** (ou *Configure*).
4. Section **Policies** : l'interface propose deux boutons, et ce n'est pas le même geste.
   * **Create a policy** — construit une politique ici même. **C'est celui qu'il faut utiliser.**
   * **Add existing policy** — rattache une politique déjà rangée dans la bibliothèque commune
     (*Zero Trust → Access controls → **Policies***). Utile seulement pour partager une même
     politique entre plusieurs applications (variante en fin de section) ; il n'y a rien à
     sélectionner ici si aucune politique n'a encore été créée.
5. Dans le formulaire **Create a policy** :
   * **Policy name** — **champ libre** : tape `CI verify alpha`. Ce nom n'existe pas encore, c'est
     toi qui le crées ; il n'y a rien à chercher dans une liste ;
   * **Action** : **Service Auth** (et non *Allow* : c'est ce qui distingue une machine d'une
     personne) ;
   * **Configure rules** → **Include** → **Selector** : `Service Token` → **Value** :
     `ci-verify-alpha`. C'est la **seule** valeur à choisir dans une liste, et elle n'y apparaît
     que si le jeton du geste 1 existe déjà. Liste vide = jeton manquant, pas politique manquante.
6. **Save** la politique, puis **Save** l'application.

**Ne pas supprimer la politique existante** (celle qui autorise les courriels des testeurs). Access
accorde l'accès dès qu'**une** politique l'autorise : les deux coexistent, l'humain se connecte
normalement, la CI passe par son jeton.

**Variante, plusieurs applications à ouvrir.** Créer la politique *Service Auth* une seule fois dans
*Zero Trust → Access controls → **Policies***, puis la rattacher à chaque application avec **Add
existing policy**. C'est l'intérêt de la bibliothèque commune ; sur une seule application, **Create a
policy** reste le chemin le plus court.

### 5. Donner les deux valeurs à GitHub

1. Dépôt GitHub → **Settings** → **Secrets and variables** → **Actions**.
2. Onglet **Secrets** → **New repository secret**.
3. Créer `CF_ACCESS_CLIENT_ID` avec le *Client ID* (la valeur se termine souvent par `.access`).
4. **New repository secret** → `CF_ACCESS_CLIENT_SECRET` avec le *Client Secret*.
5. Coller **sans guillemets et sans espace** au début ou à la fin : un espace invisible est la
   cause d'échec la plus fréquente. Le script supprime les espaces de bordure, mais autant ne pas
   compter dessus.

Les deux secrets peuvent aussi être créés dans l'environnement **`alpha`** (onglet **Environments**
→ `alpha`), puisque le job `verify-alpha` déclare `environment: alpha`. Les deux emplacements
fonctionnent ; en cas de doute, mettre les valeurs au niveau du **dépôt** : elles sont alors visibles
par tous les jobs, et donc jamais « au mauvais endroit ».

### 6. Vérifier que ça marche

**Dans GitHub.** Onglet **Actions** → le run concerné → bouton **Re-run failed jobs** (le
déploiement a réussi, seul `verify-alpha` a échoué ; inutile de tout relancer). Le job doit afficher
la liste des contrôles verts, chacun avec sa valeur (`HTTP 200`, `same-origin`, empreinte identique,
tailles des fichiers du moteur…).

**En local, sans toucher à GitHub** (utile pour tester un jeton avant de le ranger) :

```bash
export CF_ACCESS_CLIENT_ID='xxxxxxx.access'
export CF_ACCESS_CLIENT_SECRET='xxxxxxxx'
bun scripts/ci/verify-deployment.ts --url https://alpha.xiangqiforge.com
```

Sortie attendue : une ligne `✅` par contrôle, puis `Déploiement conforme.`. Sortie en cas de jeton
refusé : `❌ Cloudflare Access — Jeton de service refusé…`, qui signifie que le jeton existe mais
n'est autorisé sur aucune politique de cette application.

### 7. Diagnostic, symptôme par symptôme

| Message ou symptôme | Cause probable | Correction |
| :--- | :--- | :--- |
| « Cible protégée par Cloudflare Access » **alors que les secrets existent** | Les secrets sont dans l'environnement `alpha` mais le job tourne sans lui, ou l'inverse ; ou un nom mal orthographié (`CF_ACCESS_CLIENT_ID` vs `CLOUDFLARE_ACCESS_CLIENT_ID`) | Vérifier dans le log que la variable est bien transmise : ajouter temporairement une étape `run: test -n "$CF_ACCESS_CLIENT_ID" && echo defined \|\| echo empty` (n'affiche jamais la valeur) |
| « Jeton de service refusé » | Jeton créé mais aucune politique *Service Auth* sur **cette** application ; ou jeton supprimé/expiré | Refaire le §4 ; vérifier la date d'expiration dans la liste des jetons |
| Page d'erreur Cloudflare `403` au lieu d'une page de connexion | Une règle WAF ou un *rate limit* bloque l'appelant ; ou l'application Access ne couvre pas le domaine appelé | Consulter **Zero Trust → Insights & Logs** (Access) et **Application security → Events** à l'heure du run |
| Le job passe mais `Hôte final` échoue | Le jeton est bon, mais le domaine redirige ailleurs (par exemple `*.workers.dev`) | Problème de déploiement, pas de jeton : voir §« Promouvoir et vérifier une version » |
| `HTTP 403` en boucle après rotation du jeton | L'ancien secret est encore dans GitHub | Refaire le §5 avec les nouvelles valeurs |

Les journaux **Zero Trust → Insights & Logs** (onglet Access) indiquent, requête par requête,
quelle politique a accepté ou refusé l'appel : c'est la source la plus directe quand le message du
script ne suffit pas.

### 8. Remplacer un jeton arrivé à expiration (sans interruption)

1. Créer un **nouveau** jeton (§3), nommé par exemple `ci-verify-alpha-2027`.
2. Ajouter une politique *Service Auth* sur la même application (§4), en incluant les deux jetons
   (deux valeurs dans le même *Include*, ou deux politiques).
3. Mettre à jour les deux secrets GitHub (§5) avec le nouveau couple.
4. Relancer `verify-alpha` : il doit rester vert.
5. Supprimer l'ancienne politique, puis l'ancien jeton dans **Service Tokens**.

### 9. Ce que ce jeton ne permet pas

* Il ne donne **aucun** droit d'administration Cloudflare, aucun accès à l'API de déploiement
  (`CLOUDFLARE_API_TOKEN` reste un secret distinct).
* Il n'ouvre que l'application Access sur laquelle la politique a été ajoutée. Il ne rend pas
  `alpha` public, ne contourne pas la page de connexion pour un humain, et n'a d'effet ni sur la
  Bêta ni sur la Production.
* Il ne doit **jamais** être écrit dans un workflow, un fichier versionné, un journal ou une
  capture d'écran. GitHub masque les valeurs des secrets dans les logs ; le script, lui, n'imprime
  que le nom du contrôle et son résultat.
* **Rendre Alpha public pour faire passer la CI est la seule chose à ne pas faire.** Alpha est un
  environnement de test fermé : la porte machine du §3–§4 est là exactement pour éviter ce choix.
