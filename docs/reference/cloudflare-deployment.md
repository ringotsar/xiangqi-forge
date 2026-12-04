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

Parce qu'**un Worker n'existe qu'à partir de sa première création** (par un premier déploiement
avec un jeton large, ou manuellement depuis **Workers & Pages**). Le nom écrit dans
`wrangler.json` est une intention ; tant que l'objet n'a pas été créé dans Cloudflare, aucun
jeton restreint à ce Worker précis ne peut y être rattaché.

| Environnement | Worker attendu | Existe au 23 novembre 2026 | Pourquoi |
| :--- | :--- | :--- | :--- |
| Alpha | `xiangqi-forge-alpha` | oui | `deploy-alpha` tourne à chaque push sur `main` |
| Production | `xiangqi-forge` | oui | publié par le robot Cloudflare (5 déploiements le 19 novembre), d'anciens envois manuels, puis par `promote.yml` le 23 novembre |
| Bêta | `xiangqi-forge-beta` | **oui** | créé par l'une des deux promotions du 23 novembre 2026 |

`beta.xiangqiforge.com` répond désormais ; il est protégé par **Cloudflare Access**, donc un
visiteur non authentifié reçoit la page de connexion et non le site. Ce comportement est voulu si
seuls les testeurs doivent y accéder.

Jusqu'au 23 novembre 2026, ce Worker n'existait pas : `wrangler deploy --env beta` ne s'exécute que
dans `promote.yml`, qui n'avait jamais tourné. La route était déclarée dans `wrangler.json`, mais
aucun Worker ne la servait. La promotion du 23 novembre a créé le Worker à cet instant (avec un
jeton autorisant la création à l'échelle du compte ; un jeton limité à un Worker précis exige de
créer d'abord le Worker dans Cloudflare).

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

Le chemin de `promote.yml`, pas à pas : choix d'une Bêta vérifiée pour la production, téléchargement
de l'artefact Alpha d'origine, vérification des empreintes, puis
`wrangler deploy --env='' --message <sha>`. Le job `Verify Production deployment` vérifie ensuite le site réel. Cloudflare crée une version
et la met en service ; les domaines pointent déjà sur ce Worker, il n'y a rien à faire côté DNS.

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
2. **GitHub → Settings → Environments** : créez `alpha`, `beta` et `production`. Pour chacun, autorisez uniquement la branche `main`, protégez `main` par revue, et définissez la variable `CLOUDFLARE_ACCOUNT_ID` et le secret `CLOUDFLARE_API_TOKEN` **au niveau de l'environnement**. Dans Cloudflare (**Manage Account → Settings → Account API Tokens** / **My Profile → API Tokens**), utilisez des jetons distincts créés depuis le modèle **Edit Cloudflare Workers** (droits d'édition **Workers Scripts** et **Workers Routes**, lecture des paramètres du compte), limités au compte cible et à la zone `xiangqiforge.com`. Si un jeton doit être restreint à un Worker précis, créez d'abord ce Worker dans **Workers & Pages → Create → Workers** avant de lui attribuer les droits sur le jeton. Les droits de publication Workers restent à l'échelle du compte : les secrets séparés ne constituent pas une isolation administrative entre Workers d'un même compte.
3. **Approbation** : laissez Alpha sans approbation manuelle. Configurez un approbateur pour Production si votre offre GitHub le permet. Le workflow impose un run de promotion Bêta techniquement vérifié, mais ne prouve pas la recette humaine : l'approbateur doit confirmer qu'elle a été effectuée pour cette version.
4. **Accès aux sites vérifiés** : si Bêta est protégée par Cloudflare Access, créez un jeton de service autorisé sur cette application et configurez les secrets **du dépôt** `BETA_CF_ACCESS_CLIENT_ID` et `BETA_CF_ACCESS_CLIENT_SECRET`. Pour une Production protégée, utilisez `PRODUCTION_CF_ACCESS_CLIENT_ID` et `PRODUCTION_CF_ACCESS_CLIENT_SECRET`. Ces jobs de vérification n'utilisent pas d'environnement GitHub, afin de ne pas demander une seconde approbation après publication : des secrets limités aux environnements ne leur sont donc pas accessibles. Aucun jeton n'est nécessaire pour un site public.
5. **Ancien hébergement** : désactivez les builds automatiques Cloudflare (Pages ou Workers Builds), révoquez l'ancien hook Pages et supprimez son secret GitHub s'il existe. Après basculement, désactivez les anciennes routes/URL techniques et retirez l'ancien projet Pages s'il n'a plus d'usage. Vérifiez aussi qu'aucune redirection DNS/HTTP ne pointe vers une adresse technique. Si seuls les testeurs doivent accéder à Bêta, configurez Cloudflare Access sur son domaine personnalisé.

### Activer les retours arrière soumis à approbation

À faire **avant de compter sur cette fonction**. Le code ne crée pas ces réglages à votre place.

**État constaté le 23 novembre 2026 :** le dépôt est privé ; les environnements `alpha`, `beta` et
`production` ne déclaraient que des règles de branche, et les trois environnements `*-rollback`
n'existaient pas. La possibilité d'exiger des approbateurs pour un dépôt privé dépend de l'offre
GitHub ; sur Free, Pro et Team, cette règle est réservée aux dépôts publics. Il faut donc vérifier
l'offre et la disponibilité effective du réglage avant d'activer ce mécanisme. Sans elle, la garde
empêche le retour automatique, mais GitHub ne présentera pas la demande d'approbation attendue.

1. Dans GitHub, ouvrez **Settings → Environments**. Créez trois environnements :
   `alpha-rollback`, `beta-rollback` et `production-rollback`.
2. Pour chacun, sélectionnez **Required reviewers** et ajoutez les personnes autorisées à décider
   du retour de cet environnement. Limitez les branches à `main`. Si vous êtes le seul approbateur,
   n'activez pas l'interdiction de s'approuver soi-même sans prévoir une autre personne. Désactivez
   aussi le contournement des règles par les administrateurs si la politique du dépôt le demande.
   La disponibilité des approbateurs obligatoires dépend de l'offre GitHub et de la visibilité du
   dépôt : vérifiez que GitHub permet réellement d'enregistrer la règle.
3. Dans **chacun des trois nouveaux environnements**, définissez la variable
   `CLOUDFLARE_ACCOUNT_ID` et le secret `CLOUDFLARE_API_TOKEN` autorisant le retour sur le Worker
   correspondant. Les secrets des environnements `alpha`, `beta` et `production` ne sont pas
   automatiquement visibles dans les environnements `*-rollback`. Ne mettez pas ces valeurs dans
   le dépôt. Les droits Cloudflare doivent permettre de consulter les versions et de redéployer la
   version choisie.
4. Pour un site derrière Cloudflare Access, les contrôles doivent pouvoir accéder à sa page **avant
   le déploiement et après le retour**. Alpha utilise `CF_ACCESS_CLIENT_ID` et
   `CF_ACCESS_CLIENT_SECRET` : si ces secrets ne sont définis que dans l'environnement `alpha`,
   copiez-les aussi dans `alpha-rollback` ou définissez-les au niveau du dépôt. Bêta utilise
   `BETA_CF_ACCESS_CLIENT_ID` et `BETA_CF_ACCESS_CLIENT_SECRET` ; Production utilise les noms
   correspondants préfixés `PRODUCTION_`. Ceux de Bêta et Production doivent être des secrets du dépôt, car leurs jobs de vérification
   après déploiement ne déclarent pas d'environnement GitHub.

**Sécurité si la configuration manque :** GitHub peut créer automatiquement un environnement sans
règle d'approbation. Le job vérifie donc lui-même qu'une **nouvelle approbation humaine** a bien été
accordée pour le retour demandé ; sans celle-ci, il s'arrête sans rien remettre en ligne. Une ancienne
approbation, l'écoulement d'un délai automatique ou un redémarrage d'une ancienne tentative ne
suffisent pas. Un environnement mal configuré ne présentera cependant pas le bouton de validation :
il faut corriger la configuration avant un nouvel essai.

## Promouvoir et vérifier une version

1. Dans **Actions → CI & CD**, choisissez un run `push` sur `main` terminé avec succès, dont **Verify Alpha deployment** a réussi. Relevez l'identifiant numérique dans `/actions/runs/<id>` et le numéro de tentative correspondant.
2. Dans **Actions → Promote release to Beta or Production → Run workflow**, laissez `main`, sélectionnez `beta` et renseignez cet identifiant dans `source_run_id`, puis la tentative dans `source_run_attempt` (1 par défaut). Après publication, **Verify Beta deployment** compare notamment la page servie au build et vérifie les en-têtes, les ressources et le domaine. Attendez que le run entier réussisse.
3. Faites la **recette humaine en Bêta** : notamment l'analyse locale WASM, ainsi que DNS, TLS, accès et réglages Cloudflare lors du premier déploiement. Une vérification HTTP verte ne remplace pas ces tests. Relevez l'ID **du run de promotion Bêta** et sa tentative, et notez la version ainsi validée.
4. Relancez le workflow avec `production` : `source_run_id` est cette fois l'ID du run Bêta, `source_run_attempt` sa tentative. L'approbateur confirme la recette humaine. La production refuse un run Bêta échoué, non vérifié ou sans reçu de provenance. Elle retrouve le run Alpha et son SHA, vérifie l'empreinte de l'ensemble du build par rapport au reçu Bêta et publie les mêmes fichiers, **sans recompilation**. `dist.sha256` est aussi vérifié lorsqu'il est présent ; pour les anciens artefacts sans manifeste, un avertissement est émis.
5. Après publication, **Verify Production deployment** contrôle le site de production comme Alpha et Bêta. Un échec rend le run rouge mais ne défait pas la publication : diagnostiquez et, si nécessaire, appliquez la procédure de retour arrière ci-dessous.

Les jobs de vérification interrogent les sites réels : HTTP, en-têtes COOP/COEP, empreinte de
`index.html`, disponibilité des assets et fichiers du moteur et absence de redirection vers un autre
hôte. Ils ne comparent pas tous les octets servis et ne remplacent pas les tests humains. Pour rejouer
manuellement les contrôles avec comparaison de l'index, fournissez le build d'origine :

```bash
bun scripts/ci/verify-deployment.ts --url https://beta.xiangqiforge.com --dist dist
```

Le verrou du workflow sérialise publication et vérification pour une même cible **entre runs de ce
workflow** ; il ne protège pas contre un déploiement manuel ou un autre système. GitHub ne conserve
qu'un run en attente par groupe de concurrence : un nouveau run en attente peut remplacer l'ancien.

Les artefacts CI de `main` sont conservés **7 jours**, et le reçu Bêta 14 jours après sa création,
sous réserve de la politique GitHub. La production exige que **les deux** soient encore disponibles :
un reçu plus récent ne prolonge pas la vie du build Alpha. Si l'un manque, relancez la CI sur le
commit voulu, promouvez ce nouveau run en Bêta et refaites la vérification et la recette avant la
production. Le build CI s'appelle `xiangqi-forge-dist`, sans numéro de tentative : une relance
partielle y retrouve donc le build de la tentative précédente, et c'est le numéro de tentative
enregistré à côté du build, dans le reçu Bêta, qui l'identifie. Un reçu Bêta reste propre à sa
tentative : s'il a disparu, choisissez une tentative complète valide ou relancez **tous** les jobs
du run.

**Une nouvelle promotion ne peut pas s'appuyer sur les runs du 23 novembre 2026.** La version de
`promote.yml` qui a tourné ce matin-là cherchait un artefact nommé `xiangqi-forge-dist-<tentative>`,
alors que la CI actuelle publie `xiangqi-forge-dist`, sans numéro de tentative. Les deux runs ont
malgré tout réussi, donc leurs builds leur étaient accessibles ; en revanche, cette version ne
produisait aucun reçu Bêta. Or la production actuelle **exige** un reçu : repartez d'un run CI `push`
récent, promu à nouveau vers Bêta avec la version actuelle du workflow.

### Si une vérification échoue : autoriser un retour arrière

Ce mécanisme concerne **Alpha, Bêta et Production**. Il ne concerne que l'échec de vérification
**après un déploiement réussi** ; un échec avant publication ne provoque pas de retour arrière.

1. Avant publication, la CI relève la version Cloudflare et l'empreinte de la page actuellement
   servie. Après publication, elle identifie aussi précisément le nouveau déploiement.
2. Si le job `Verify … deployment` échoue, ouvrez dans GitHub **Actions → l'exécution concernée →
   Summary**. Le bloc « Retour arrière proposé » montre l'environnement, les deux identifiants de
   versions Cloudflare, les commits lorsqu'ils sont connus et l'empreinte de la page précédente.
   Consultez le job de vérification en échec pour comprendre le problème : un jeton Access ou un
   téléchargement d'artefact peut échouer même si le site fonctionne.
3. Pour remettre l'ancienne version, sur cette même exécution, cliquez sur **Review deployments**,
   choisissez `alpha-rollback`, `beta-rollback` ou `production-rollback`, puis **Approve and deploy**.
   GitHub ne permet pas de renommer ce bouton : **dans ce contexte, il autorise bien un retour
   arrière**, pas une nouvelle promotion. Pour ne rien changer, cliquez sur **Reject**.
4. Après approbation, le job vérifie que le déploiement en place est toujours celui qui a échoué.
   Si ce n'est plus le cas, il s'arrête sans toucher au site. Sinon, il demande à Cloudflare de
   restaurer la version précédente, vérifie la version active et refait les contrôles HTTP en
   comparant la page à l'empreinte relevée avant publication. Le run reste en échec : le retour ne
   transforme pas le premier déploiement en succès. Consultez le job de retour pour savoir si
   **celui-ci et sa vérification** ont réussi.

**Quand aucun retour n'est proposé :** premier déploiement sans version précédente, page précédente
inaccessible (par exemple jeton Access manquant), trafic réparti entre plusieurs versions, ou versions
Cloudflare impossibles à identifier. Le résumé le signale ; le déploiement initial peut néanmoins
avoir eu lieu. La version précédente enregistrée est celle qui était en service, **pas une garantie
qu'elle était déjà saine**. Si elle a été supprimée chez Cloudflare, si le retour ou la nouvelle
vérification échoue, intervenez manuellement dans Cloudflare et contrôlez le site.

En attente d'une décision, le verrou du workflow reste pris : les déploiements suivants de la même
cible peuvent attendre. Décidez ou rejetez rapidement. Un contrôle juste avant le retour détecte un
déploiement plus récent, mais ne constitue pas un verrou Cloudflare atomique : évitez aussi les
publications manuelles concurrentes. Cloudflare peut mettre du temps à propager le retour ; des
navigateurs qui avaient ouvert l'ancienne page peuvent encore demander des ressources d'une autre
version. Si la vérification après retour échoue, cela doit être examiné, même si Cloudflare a accepté
le retour.

**Autre retour vers une version plus ancienne :** sélectionnez une promotion Bêta réussie et sa
tentative, si son reçu et son build Alpha sont encore disponibles, puis promouvez-la en production
après approbation. Sinon, relancez la CI sur le commit à restaurer et repassez par Bêta. En urgence,
un retour direct dans Cloudflare contourne cette chaîne : documentez-le et vérifiez le site.

### État de la publication de Production au 23 novembre 2026

**1. Le workflow de promotion a servi, dans sa version d'avant la refonte.** `promote.yml` compte
**deux exécutions**, toutes deux réussies, le 23 novembre 2026 à 06:47:19Z et 06:48:15Z (07:47 et
07:48 à Paris), sur le commit `b68f5f9`, en `workflow_dispatch` sur `main` (relevé de l'API GitHub).
C'est le premier passage réel par le chemin « build testé → promotion manuelle ».

Trois précisions, pour que ce relevé ne soit pas relu de travers :

- **Bêta puis Production.** Deux runs distincts, d'une minute chacun environ, correspondent au motif
  attendu : l'un vise Bêta, l'autre la production. Le verrou par cible
  (`group: promote-${{ inputs.target }}`) laisse ces deux runs s'exécuter sans s'attendre, ce qui
  explique leur écart de 56 secondes. En revanche, l'environnement GitHub qu'un run a réellement
  utilisé n'est pas exposé par l'API : la répartition exacte entre les deux se lit dans le résumé de
  chacun des runs, pas dans ce document.
- **Ils n'ont pas exercé la version actuelle.** La refonte « promotion Bêta vérifiée + retour arrière
  approuvé » est entrée dans `main` par le commit `e586afc`, daté de 07:44:37Z — soit **juste après**
  ces deux runs. Ils ont donc fait tourner la version précédente, celle du 21 novembre.
- **Ce qui n'a donc jamais tourné** : `verify-beta`, `verify-production`, le reçu de provenance Bêta
  et les jobs de retour arrière. Le premier essai réel de ces quatre briques reste à faire, et il
  vaut mieux le faire vers `beta` avant `production`.

**2. La production avait été publiée par Cloudflare, pas par GitHub Actions — jusqu'au 23 novembre.** Le Worker
`xiangqi-forge` est relié au dépôt par *Workers Builds* : branche `main`, commande de build
`bun run build`, commande de déploiement `bunx wrangler deploy` **sans `--env`** — donc la
production, pas l'alpha. Ses déploiements du 19 novembre 2026 portent la mention *Manually
deployed* ; un deploy hook nommé `Deploy-Main-To-Prod` avait été déclenché le 18 novembre, et il a
été **supprimé le 21 novembre 2026**. Conséquence : ce qui était en ligne avant le 23 novembre
provenait d'une compilation Cloudflare — **sans test, sans vérification d'empreinte, sans passage par
la promotion** — et non d'un build validé par la CI.

**Suite donnée le 21 novembre 2026.** La connexion Git a été **déconnectée** le même jour,
confirmée par l'utilisateur : le tableau de bord Cloudflare ne peut plus compiler `main` ni publier
en un clic. Il ne reste donc plus qu'**un seul chemin** vers la production — `promote.yml`, via
`wrangler deploy` et `CLOUDFLARE_API_TOKEN`. Ce chemin a servi le 23 novembre 2026 (point 1
ci-dessus).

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
> CF_ACCESS_CLIENT_SECRET, voir docs/reference/cloudflare-deployment.md (« Vérifier une cible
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

## Documentation développeur : Worker séparé

Le site de documentation est publié indépendamment de l'application : `wrangler.docs.json` décrit
le Worker `xiangqi-forge-docs` et son domaine `developers.xiangqiforge.com`. Il ne modifie ni le
Worker public, ni les workflows de publication Alpha/Bêta/Production. Les guides et les commentaires
TypeScript restent les sources de vérité ; le site doit être régénéré après leurs changements.

**Prérequis avant toute publication**, y compris le premier `docs:deploy` : dans **Zero Trust** →
**Access controls** → **Policies**, créer ou réutiliser une politique partagée **Allow** pour les
courriels autorisés. Dans **Applications**, créer une application **Self-hosted** pour
`developers.xiangqiforge.com`, puis rattacher la politique avec **Add existing policy**. Vérifier
le domaine et la politique enregistrés avant de déployer. La configuration Wrangler ne protège
pas le site ; la confidentialité de l'adresse ne constitue pas une protection.

Si une vérification machine est souhaitée, créer un jeton dans **Service credentials** (par exemple
`ci-verify-docs`), conserver immédiatement son secret dans un gestionnaire de mots de passe et
rattacher une politique partagée **Service Auth** pour ce jeton. Ces deux politiques peuvent être
réutilisées pour `design.xiangqiforge.com` ; ne pas modifier les jetons Alpha/Bêta existants.

1. Installer les dépendances avec `bun install --frozen-lockfile`, puis lancer `bun run docs:build`.
   Le résultat est `docs-dist/` (non versionné). Pour le consulter, servir ce dossier par HTTP,
   par exemple avec `bunx vitepress preview .cache/docs-source` après construction : les liens
   absolus et la recherche locale ne fonctionnent pas correctement en ouvrant le fichier directement.
2. **Créer le Worker `xiangqi-forge-docs` avant le jeton** si ce dernier doit être restreint à ce
   Worker : dans Cloudflare, ouvrir **Workers & Pages** → **Create** → **Workers**, créer le Worker
   avec le nom déclaré dans `wrangler.docs.json` et le déployer tel quel.
3. **Créer le jeton API et configurer l'environnement GitHub `docs`** : dans Cloudflare (**Manage
   Account → Settings → Account API Tokens** ou **My Profile → API Tokens**), créer un jeton dédié
   avec le modèle **Edit Cloudflare Workers** (droits **Workers Scripts** et **Workers Routes** en
   édition, lecture du compte), limité au compte cible, à ce Worker le cas échéant et à la zone
   `xiangqiforge.com`. Dans GitHub (**Settings → Environments → `docs`**), définir la variable
   `CLOUDFLARE_ACCOUNT_ID` et le secret `CLOUDFLARE_API_TOKEN`. Ceux de l'environnement `alpha` ne
   sont pas automatiquement disponibles dans `docs`.
4. Une fois Access et le jeton configurés, contrôler sans publier avec
   `bun run wrangler deploy --dry-run --config wrangler.docs.json`, puis publier localement avec
   `bun run docs:deploy`, ou lancer **Actions** → **Publish developer documentation** → **Run
   workflow** sur `main`. Ce workflow indépendant ne se déclenche jamais automatiquement et construit
   avant de publier ; les exécutions simultanées sont sérialisées. Un lancement sur une autre branche
   ne publie pas. Vérifier le Worker et son domaine dans **Workers & Pages** → **xiangqi-forge-docs**
   → **Settings** → **Domains & Routes**, ainsi que la désactivation des adresses alternatives.
5. Vérifier que la visite sans session affiche la connexion Access, puis que la visite autorisée
   affiche guides, API et recherche. Pour tester le jeton, envoyer les en-têtes
   `CF-Access-Client-Id` et `CF-Access-Client-Secret` à l'URL du site sans les écrire dans les logs.
   `scripts/ci/verify-deployment.ts` vérifie l'application et ses fichiers moteur : il ne convient
   pas au site de documentation. Vérifier séparément que la production reste publique.

## Charte graphique : Worker séparé

La charte graphique interactive est publiée indépendamment de l'application et de la documentation
développeur (décision `ADR-028`) : `wrangler.design.json` décrit ce Worker dédié et son domaine
personnalisé. Il ne modifie ni le Worker public, ni `ci.yml`, ni `promote.yml`. Le fichier
[`design-system.html`](./design-system.html) reste la source unique de vérité ; le dossier de sortie
`design-dist/` (hors Git) doit être régénéré après ses changements.

**Prérequis avant toute publication**, y compris le premier `docs:design-deploy` : dans
**Zero Trust** → **Access controls** → **Policies**, réutiliser la politique partagée **Allow** de
la documentation (ou en créer une pour les courriels autorisés). Dans **Applications**, créer une
application **Self-hosted** pour le domaine personnalisé déclaré dans `wrangler.design.json`, puis
rattacher la politique avec **Add existing policy**. Vérifier le domaine et la politique enregistrés
avant de déployer : la configuration Wrangler ne protège pas le site.

Si une vérification machine est souhaitée, réutiliser le jeton de la documentation via la politique
partagée **Service Auth** ou créer un jeton dédié dans **Service credentials** (par exemple
`ci-verify-design`), sans modifier les jetons Alpha/Bêta/Production existants.

1. Installer les dépendances avec `bun install --frozen-lockfile`, puis lancer `bun run docs:design`.
   Le script `scripts/docs/prepare-design.mjs` prépare `design-dist/` (`index.html`,
   `design-system-rules.js`, images copiées depuis `public/` et liens vers le dépôt réécrits).
2. **Créer le Worker `xiangqi-forge-design` avant le jeton** si ce dernier est restreint à ce
   Worker : dans Cloudflare, ouvrir **Workers & Pages** → **Create** → **Workers**, créer le Worker
   avec le nom déclaré dans `wrangler.design.json` et le déployer tel quel. Sans ce Worker existant,
   un jeton restreint ne peut pas être autorisé sur ce script et `wrangler deploy` échoue sur
   `/workers/scripts/xiangqi-forge-design/deployments` avec `No access to the specified resource.`.
3. **Créer le jeton API dédié et configurer l'environnement GitHub `design`** : dans Cloudflare
   (**Manage Account → Settings → Account API Tokens** ou **My Profile → API Tokens**), créer un
   jeton depuis le modèle **Edit Cloudflare Workers** (droits **Workers Scripts** et **Workers
   Routes** en édition, lecture des paramètres du compte) autorisant ce Worker sur le compte cible
   et la zone `xiangqiforge.com`. Dans GitHub (**Settings → Environments → `design`**), définir la
   variable `CLOUDFLARE_ACCOUNT_ID` et le secret `CLOUDFLARE_API_TOKEN`.
4. Une fois Access, le Worker et le jeton configurés, contrôler sans publier avec
   `bun run wrangler deploy --dry-run --config wrangler.design.json`, puis publier localement avec
   `bun run docs:design-deploy`, ou lancer **Actions** → **Publish design system** → **Run
   workflow** sur `main` (`.github/workflows/design.yml`). Ce workflow indépendant ne se déclenche
   jamais automatiquement et prépare `design-dist/` avant de publier ; les exécutions simultanées
   sont sérialisées, et un lancement sur une autre branche ne publie pas. Vérifier le Worker et son
   domaine dans **Workers & Pages** → **xiangqi-forge-design** → **Settings** → **Domains &
   Routes**, ainsi que la désactivation des adresses alternatives.
5. Vérifier que la visite sans session affiche la connexion Access, puis que la visite autorisée
   affiche la charte graphique avec son logo et ses images. Comme pour le site de documentation,
   `scripts/ci/verify-deployment.ts` vérifie l'application et ses fichiers moteur et ne convient pas
   à la charte ; contrôler séparément que `https://xiangqiforge.com/` reste public.
