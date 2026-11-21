# Déployer Xiangqi Forge sur Cloudflare Workers

| Environnement | Adresse | Déclenchement |
| --- | --- | --- |
| Alpha | `https://alpha.xiangqiforge.com` | Après chaque push sur `main` qui passe les vérifications, les tests et la compilation. Les exécutions obsolètes peuvent être annulées par un push plus récent. |
| Bêta | `https://beta.xiangqiforge.com` | Promotion manuelle d'un build Alpha identifié. Les pushes suivants ne modifient pas Bêta. |
| Production | `https://xiangqiforge.com` (et `www.xiangqiforge.com`) | Promotion manuelle du même build après validation en Bêta. |

Chaque cible est un Worker distinct qui sert ses propres fichiers statiques. Les origines distinctes isolent le `localStorage` du navigateur. Aucun backend ni stockage serveur n'est partagé. `wrangler.json` contient les domaines et désactive `workers_dev` et `preview_urls` pour les trois cibles. Ces réglages n'effacent pas d'anciennes URL déjà publiées et ne rendent pas Alpha ou Bêta privés.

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
   node scripts/verify-deployment.mjs --url https://beta.xiangqiforge.com
   ```

Pour revenir à une version antérieure, relancez une promotion avec l'identifiant et le numéro de tentative d'un build connu encore disponible (fenêtre de 14 jours), ou relancez la CI sur le commit à restaurer. Identifiez les versions par leur SHA dans Cloudflare. L'absence de nom civil dans les URL de l'application ne couvre ni les mentions légales, ni les données d'enregistrement du domaine, ni l'historique Git.
