# Provenance — fonds de l'écran d'accueil

Fiches au format de [`docs/architecture/provenance.md`](../../../docs/architecture/provenance.md) §3.
Les PNG sont les sources conservées dans le dépôt ; les WebP sont les versions servies par l'application.

```yaml
asset: public/images/home-backdrop/xiangqi_forge_fond_clair_1920x1080.png
origin: création interne par génération d'image (outil ChatGPT, OpenAI) ; prompt non conservé
version: image générée, non versionnée ; modèle non renseigné
license: LicenseRef-Xiangqi-Forge-Proprietary (droits d'usage accordés par le responsable du projet ; conditions du compte OpenAI non archivées)
retrieved: 2026-11-22 (date de réception dans le dépôt) ; date de génération non renseignée
sha256: b0b4c525ba39decd4681bbdd3640532e952d8c1abaf7db53f593ad039448434b
modifications: aucune ; dépôt tel que généré
evidence: confirmation orale du responsable du projet sur les droits d'usage (2026-11-22)
distribution: application web (bureau et mobile web), sans attribution requise à ce jour
```

```yaml
asset: public/images/home-backdrop/xiangqi_forge_fond_sombre_1920x1080.png
origin: création interne par génération d'image (outil ChatGPT, OpenAI) ; prompt non conservé
version: image générée, non versionnée ; modèle non renseigné
license: LicenseRef-Xiangqi-Forge-Proprietary (droits d'usage accordés par le responsable du projet ; conditions du compte OpenAI non archivées)
retrieved: 2026-11-22 (date de réception dans le dépôt) ; date de génération non renseignée
sha256: dbee72744318ee14dc71fae9936a46425fd7814d2534aa777a9febeca0a263cd
modifications: aucune ; dépôt tel que généré
evidence: confirmation orale du responsable du projet sur les droits d'usage (2026-11-22)
distribution: application web (bureau et mobile web), sans attribution requise à ce jour
```

```yaml
asset: public/images/home-backdrop/xiangqi_forge_fond_clair_mobile_1080x1920.png
origin: création interne par génération d'image (outil ChatGPT, OpenAI) ; prompt non conservé
version: image générée, non versionnée ; modèle non renseigné
license: LicenseRef-Xiangqi-Forge-Proprietary (droits d'usage accordés par le responsable du projet ; conditions du compte OpenAI non archivées)
retrieved: 2026-11-22 (date de réception dans le dépôt) ; date de génération non renseignée
sha256: d588b6857f1dd3360c019717c00b0407d6279748fcdf751fb682e4f0ca4681b6
modifications: aucune ; dépôt tel que généré
evidence: confirmation orale du responsable du projet sur les droits d'usage (2026-11-22)
distribution: application web (mobile web), sans attribution requise à ce jour
```

```yaml
asset: public/images/home-backdrop/xiangqi_forge_fond_sombre_mobile_768x1360.png
origin: création interne par génération d'image (outil ChatGPT, OpenAI) ; prompt non conservé
version: image générée, non versionnée ; modèle non renseigné
license: LicenseRef-Xiangqi-Forge-Proprietary (droits d'usage accordés par le responsable du projet ; conditions du compte OpenAI non archivées)
retrieved: 2026-11-22 (date de réception dans le dépôt) ; date de génération non renseignée
sha256: 3f888e824fc2d87d83fcb20aeac8f4c6cb2d20acb797c508e41149dc57d46514
modifications: aucune ; dépôt tel que généré. Source de la version 1080×1920 ci-dessous, non utilisée par l'application
evidence: confirmation orale du responsable du projet sur les droits d'usage (2026-11-22)
distribution: aucune (fichier source conservé ; non servi par l'application)
```

```yaml
asset: public/images/home-backdrop/xiangqi_forge_fond_sombre_mobile_1080x1920.png
origin: dérivé de xiangqi_forge_fond_sombre_mobile_768x1360.png (fiche ci-dessus), par agrandissement Lanczos avec ffmpeg
version: agrandissement de la source 768×1360 à 1080×1920 ; ne crée aucun détail nouveau, la netteté est celle de la source
license: LicenseRef-Xiangqi-Forge-Proprietary (même droits que la source)
retrieved: 2026-11-22 (date de réalisation de la dérivation)
sha256: a36025510971e9083a0a0f696df241f8b3c576492f6665ff4553c68e5444c816
modifications: agrandissement non proportionnel de 1,406 (horizontal) et 1,412 (vertical), soit un écart d'environ 0,4 % par rapport au 9:16
evidence: fiche de la source ; commande ffmpeg `-vf scale=1080:1920:flags=lanczos`
distribution: application web (mobile web)
```

Les WebP (`*.webp`) sont dérivés des PNG par conversion avec perte, faite avec
`ffmpeg -c:v libwebp -quality 82 -compression_level 6`. Ils se régénèrent à partir des PNG
avec cette commande ; leur SHA-256 n'est pas consigné.

## Points à compléter

- Le prompt exact et le modèle ChatGPT ne sont pas conservés. Sans eux, la reproductibilité
  de l'image n'est pas assurée.
- Les conditions du compte OpenAI (usage commercial) ne sont pas archivées ici ; la
  confirmation orale du responsable du projet est la seule preuve de droit consignée.
