# Provenance — fonds de l'écran d'accueil

Fiches au format de [`docs/reference/provenance.md`](../../../docs/reference/provenance.md) §3.

Les PNG sont les **sources**, conservées ici et nulle part ailleurs : ce dossier n'est pas publié.
Les **WebP servis** par l'application restent dans
[`public/images/home-backdrop/`](../../../public/images/home-backdrop/), qui ne contient plus qu'eux
(0,2 Mo au lieu de 14,4 Mo dans le paquet livré).

Chaque PNG est décrit par une fiche ci-dessous, empreinte SHA-256 comprise : c'est cette empreinte,
et non le chemin, qui fait preuve — un fichier déplacé reste vérifiable, un fichier réécrit ne l'est
plus.

```yaml
asset: assets-src/home-backdrop/xiangqi_forge_fond_clair_1920x1080.png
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
asset: assets-src/home-backdrop/xiangqi_forge_fond_sombre_1920x1080.png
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
asset: assets-src/home-backdrop/xiangqi_forge_fond_clair_mobile_1024x1536.png
origin: génération d'image par l'outil d'image Copilot (session de développement, à la demande du responsable du projet) ; prompt résumé : tour de pagode et montagnes à l'encre au tiers droit, bande rouge en haut à gauche, bande bleu nuit en bas, image de référence = fond clair mobile précédent
version: image générée au format 1024×1536 (seul format portrait disponible) ; modèle non renseigné
license: LicenseRef-Xiangqi-Forge-Proprietary (droits d'usage accordés par le responsable du projet)
retrieved: 2026-11-22 (date de génération)
sha256: ece1763fc62c9dfd2c24fcc480d86a18d42ce5522d59a6bed2893391dcf3d4af
modifications: aucune ; source brute conservée, recadrée puis agrandie dans la fiche suivante
evidence: confirmation orale du responsable du projet sur les droits d'usage (2026-11-22)
distribution: aucune directe (source conservée ; servie via la version 1080×1920)
```

```yaml
asset: assets-src/home-backdrop/xiangqi_forge_fond_clair_mobile_1080x1920.png
origin: dérivé de xiangqi_forge_fond_clair_mobile_1024x1536.png (fiche ci-dessus), par recadrage 864×1536 à partir de x=139 puis agrandissement Lanczos avec ffmpeg
version: recadrage 9:16 et agrandissement ; ne crée aucun détail nouveau, la netteté est celle de la source
license: LicenseRef-Xiangqi-Forge-Proprietary (même droits que la source)
retrieved: 2026-11-22 (date de réalisation de la dérivation)
sha256: 9772af6a391dbafdfafd200c0140ba2d426fa1fc63d1b64bd71ffda7f252a9b2
modifications: recadrage (supprime 139 px à gauche et 21 px à droite, la tour reste à environ 85 % de la largeur), puis agrandissement 1,25×
evidence: fiche de la source ; commande ffmpeg `-vf crop=864:1536:139:0,scale=1080:1920:flags=lanczos`
distribution: application web (mobile web)
```

```yaml
asset: assets-src/home-backdrop/xiangqi_forge_fond_sombre_mobile_768x1360.png
origin: création interne par génération d'image (outil ChatGPT, OpenAI) ; prompt non conservé
version: image générée, non versionnée ; modèle non renseigné
license: LicenseRef-Xiangqi-Forge-Proprietary (droits d'usage accordés par le responsable du projet ; conditions du compte OpenAI non archivées)
retrieved: 2026-11-22 (date de réception dans le dépôt) ; date de génération non renseignée
sha256: 3f888e824fc2d87d83fcb20aeac8f4c6cb2d20acb797c508e41149dc57d46514
modifications: aucune ; dépôt tel que généré. Plus source de la version servie (remplacée par le fond 1024×1536 régénéré)
evidence: confirmation orale du responsable du projet sur les droits d'usage (2026-11-22)
distribution: aucune (fichier source conservé ; non servi par l'application)
```

```yaml
asset: assets-src/home-backdrop/xiangqi_forge_fond_sombre_mobile_1024x1536.png
origin: génération d'image par l'outil d'image Copilot (session de développement, à la demande du responsable du projet) ; prompt résumé : même composition que le fond clair mobile, en mode sombre, tour et montagnes au même emplacement ; images de référence = fond clair mobile 1024×1536 et fond sombre mobile précédent
version: image générée au format 1024×1536 ; modèle non renseigné
license: LicenseRef-Xiangqi-Forge-Proprietary (droits d'usage accordés par le responsable du projet)
retrieved: 2026-11-22 (date de génération)
sha256: b4ce25f0a031ffdf684a8a88d5b3a77bd4c1a9047498abc808f2f5d3ae06d706
modifications: aucune ; source brute conservée, recadrée puis agrandie dans la fiche suivante
evidence: confirmation orale du responsable du projet sur les droits d'usage (2026-11-22)
distribution: aucune directe (source conservée ; servie via la version 1080×1920)
```

```yaml
asset: assets-src/home-backdrop/xiangqi_forge_fond_sombre_mobile_1080x1920.png
origin: dérivé de xiangqi_forge_fond_sombre_mobile_1024x1536.png (fiche ci-dessus), par recadrage 864×1536 à partir de x=139 puis agrandissement Lanczos avec ffmpeg
version: recadrage 9:16 et agrandissement ; ne crée aucun détail nouveau, la netteté est celle de la source
license: LicenseRef-Xiangqi-Forge-Proprietary (même droits que la source)
retrieved: 2026-11-22 (date de réalisation de la dérivation)
sha256: 7be4d88737df6ef5842192991e1701b54adafdc77f0a30e74e499c7ee10fab96
modifications: recadrage identique au fond clair (mêmes coordonnées), puis agrandissement 1,25×
evidence: fiche de la source ; commande ffmpeg `-vf crop=864:1536:139:0,scale=1080:1920:flags=lanczos`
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
