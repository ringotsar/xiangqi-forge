# Maquettes — écrans de l'existant

**Statut :** ⬜ en cours de cadrage — maquettes générées automatiquement à partir du code, à **revoir à la main dans Figma** et à convertir en frames vectorielles propres avant de servir de référence.

> ⚠️ **Nature de ces maquettes.** Elles sont **générées** pour illustrer le rendu actuel (le navigateur headless n'est pas disponible dans l'environnement : ni capture Playwright, ni `chromium` système — CDN et `apt` bloqués). Elles sont approximatives : positions de pièces non légales, caractères et chiffres reconstitués, mise en page respectée mais pas l'affichage pixel-perfect. **Elles ne remplacent ni l'app réelle ni `docs/design/design-system.md`** — elles servent de point de départ à corriger, pas de contrat de rendu.

## Contenu actuel (6 maquettes)

| Fichier | Écran | Format |
|---|---|---|
| `home-desktop.png` | Accueil | Desktop 16:9 (clair) |
| `home-mobile.png` | Accueil | Portrait mobile 390×844 (clair) |
| `setup-desktop.png` | Préparation — humain contre IA | Desktop 16:9 (clair) |
| `board-desktop.png` | Plateau — mode Analyse | Desktop 16:9 (clair) |
| `board-mobile.png` | Plateau — mode Analyse | Portrait 390×844 (clair) |
| `board-landscape.png` | Plateau — mode Analyse | Paysage mobile 844×390 (clair) |

## Mockups manquants

### Accueil (`home`)
| Écran manquant | Format |
|---|---|
| Accueil | Paysage mobile 844×390 (double colonne, grille 2 colonnes sur faible hauteur) |
| Accueil | Dark mode (clair produit) |

### Préparation (`setup`) — par mode
| Écran manquant | Format |
|---|---|
| Human contre IA | Portrait mobile 390×844 et 320×568 |
| Human contre IA | Paysage mobile 844×390 (avec bouton Démarrer + grille 2×2) |
| Human contre humain (PvP) | Desktop + mobile |
| Laboratoire | Desktop + mobile (cartes adversaire + moteur d'analyse + aides) |
| IA contre IA (simulation) | Desktop + mobile (cartes Rouge / Noir, copie entre camps, sans pendule ou Fischer) |

### Plateau (`board`) — par mode et état
| Écran manquant | Format |
|---|---|
| Humain contre IA | Desktop + mobile, avec **pendules** visibles et undo/replay |
| Humain contre humain | Desktop + mobile, avec **pendules** et commandes de partie (Nouvelle partie / Abandonner) |
| Laboratoire | Desktop + mobile, **panneau Aides** ouvert (interrupteur de chaque aide) |
| IA contre IA | Desktop + mobile, **pause/reprise**, historique consultable sans pause implicite |
| Analyse (dark mode) | Desktop + mobile |
| Analyse — **fin de partie** (modal de résultat) | Desktop |
| Analyse — **historique consulté** (coup consulté, retour au direct) | Mobile |

### Écrans et modales
| Écran manquant | Format |
|---|---|
| Paramètres généraux | Desktop (thème, langue, son, coordonnées, habillage, moteur avancé) + mobile |
| Import PGN / FEN | Desktop + mobile |
| Base de parties (bibliothèque) | Desktop + mobile |
| Modale Options (affichage du plateau) | Mobile |
| Écran d'accueil — onglet **Plus** (tiroir) | Mobile |
| Résultat de fin de partie (nulle / abandon / mat) | Desktop + mobile |

### Variantes à produire ensuite
- **Dark mode** : à chaque écran de la liste au-dessus.
- **Captures `320×568`** (plus petit appareil de référence) : à chaque écran mobile.

## Marche à suivre

1. **Revoir et accepter dans Figma.** Charge chaque PNG comme référence. Pour chaque écran, décider :
   - ce qui est conservé (structure, tokens, hiérarchie) ;
   - ce qui est refondu (mise en page, espacement, titres, action principale) ;
   - ce qui est refusé (inspiration parfaite « Xiangqi One », etc.).
2. **Convertir les frames Figma en tokens documentés.** Dès que la direction est établie :
   - mets à jour `docs/design/design-system.md` avec l'état adopté (couleurs, typographie, espaciage, élévations, cibles tactiles) ;
   - stabilise les tokens (`packages/design` visés pour la phase 1) ou conserve ceux actuels dans le code — mais ne touche pas au code avant que la direction soit confirmée ;
   - note l'état des maquettes dans ce README (✅ adopté / 🔧 à retravailler / ❌ rejeté).
3. **Rester synchronisé avec l'implémentation.** Le design adopté doit ensuite être réconcilié avec `apps/web` (ou la racine actuel) : la refonte des paramètres (`PREF-08`) et le chantier responsive (`W-18`) passent par cette étape — **ne jamais faire de modifs code avant d'avoir signé les écrans**.
4. **Produire les mockups manquants progressivement.** Une ou deux frames par session :
   - fixe d'abord l'accueil et la préparation (les deux écrans de lancement) ;
   - puis les modes du plateau (humain contre IA est le plus chargé) ;
   - puis les dark modes et les variantes mobiles à petit format ;
   - enfin les modales.
5. **Prendre garde à la preuve de rendu.** Les maquettes générées ne prouvent rien : la validation définitive reste l'app réelle (Playwright E2E, captures visuelles W-13, appareils réels). Garde cette distinction dans Figma (frame « approximative / cible » vs « livrée »).

## Notes

- Les 6 maquettes actuelles sont des **approximations** générées (la capture n'étant pas possible dans ce sandbox). Le rendu réel de l'app reste la référence ; les maquettes servent à fixer la direction avant de toucher au code.
- Les écrans livrés en CI (PREF-01 à PREF-07) ne sont pas couverts par ces maquettes — elles servent de point de départ, pas de re-vérification.
- Dossier non commité tant que rien n'est décidé : il regroupera des PNG lourds qui passeront souvent en revue.
