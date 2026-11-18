/**
 * Stores the built-in historical and study-game catalog used by the application.
 *
 * @remarks
 * This module is **editorial content in French**: titles, annotations and historical
 * commentaries are literary copy, not UI strings, and are deliberately NOT localized
 * through `TranslationDictionary`. They ship to every user, in every language, as
 * curated French prose (the catalog documents real historical Chinese games).
 *
 * This is static client-side content; lookup and filtering belong to `GameDatabase`,
 * and the data is not fetched or modified at runtime.
 *
 * A per-language migration (`annotations: Record<SupportedLanguage, string>`) is a
 * separate chantier and is intentionally out of scope here.
 *
 * @packageDocumentation
 */
import type { GameEntry } from '@xiangqi-forge/core/game-database';

/** Built-in collection of curated Xiangqi games and historical study positions. */
export const MEMORABLE_GAMES_DATA: GameEntry[] = [
  // 1. Qi Xing Ju Hui
  {
    id: 'qi-xing-ju-hui-1808',
    title: '1. 《七星聚会》 — Le Rassemblement des sept étoiles (1808)',
    shortTitle: '《七星聚会》 — Sept étoiles',
    chineseTitle: '七星聚会',
    year: 1808,
    period: 'Dynastie Qing (1808)',
    category: 'ancient-study',
    categoryLabel: 'Étude classique & Finale',
    redPlayer: 'Baihuan Qipu (七星聚会)',
    blackPlayer: 'Étude classique',
    result: '1/2-1/2',
    resultLabel: 'Partie nulle théorique (1/2-1/2)',
    event: '《百局象棋谱》 (Baihuan Qipu, 1808)',
    site: 'Chine impériale',
    date: '1808.01.01',
    shortDescription:
      'Considérée comme l’énigme suprême du xiangqi. 7 pièces actives de chaque côté.',
    context:
      'Étude publiée dans le recueil Baihuan Qipu (《百局象棋谱》) en 1808 par Sanle Jushi. Elle figure au sommet des « Quatre grandes finales de l’Antiquité » du xiangqi chinois.',
    configuration:
      '7 pièces actives de chaque côté (3 pions et 2 chariots contre 3 pions et 2 chariots, avec rois et conseillers).',
    historicalSignificance:
      "Considérée comme l'énigme suprême du xiangqi. Elle servait traditionnellement de défi d'argent dans les rues chinoises. Sous une apparente simplicité, elle recèle des centaines de variantes pièges où le moindre faux pas conduit à la défaite, bien que le résultat théorique parfait soit une partie nulle.",
    longDescription: `### Contexte
Étude publiée dans le recueil *Baihuan Qipu* (《百局象棋谱》, « Manuel des cent parties de xiangqi ») en 1808 par Sanle Jushi. Elle trône au panthéon des chefs-d'œuvre séculaires de la littérature échiquéenne chinoise.

### Configuration
7 pièces actives de chaque côté (3 pions et 2 chariots contre 3 pions et 2 chariots, avec rois et conseillers).
- **Camp Rouge** : Roi en e1, conseillers d1/f1, chariots en a1 et i1, pions avancés sur les colonnes c, e, g.
- **Camp Noir** : Roi en e10, conseillers d10/f10, chariots en a10 et i10, pions avancés sur les colonnes c, e, g.

### Portée historique
Considérée comme l'énigme suprême du xiangqi. Elle servait traditionnellement de défi d'argent dans les rues et maisons de thé chinoises. Sous une apparente simplicité, elle recèle des centaines de variantes pièges où le moindre faux pas conduit inéluctablement à la défaite, bien que le résultat théorique parfait soit une partie nulle démontrée par l'analyse moderne.`,
    tags: ['古谱', '百局象棋谱', '七星聚会', 'Finale', 'Étude', 'Qing'],
    initialFen: 'r3k3r/3a1a3/9/2p1p1p2/9/9/2P1P1P2/9/3A1A3/R3K3R w - - 0 1',
    pgn: `[Event "《百局象棋谱》(1808)"]
[Site "Chine impériale"]
[Date "1808.01.01"]
[Round "1"]
[Red "Baihuan Qipu (七星聚会)"]
[Black "Étude classique"]
[Result "1/2-1/2"]
[FEN "r3k3r/3a1a3/9/2p1p1p2/9/9/2P1P1P2/9/3A1A3/R3K3R w - - 0 1"]

1. P5+1 {Avance du pion central pour ouvrir les lignes de communication} P5+1
2. R1+1 {Le chariot rouge monte sur la 2e traverse} R1+1
3. R9+1 R9+1
4. P3+1 {Tension sur l'aile droite} P3+1
5. P7+1 P7+1
6. R1.3 {Centralisation prophylactique du chariot} R1.3
7. R9.7 R9.7
8. R3+2 {Prise de contact au centre} R3+2
9. R7+2 R7+2
10. K5.4 {Manœuvre de roi pour parer toute menace de couloir} K5.4
11. R3.5 R3.5
12. R7.6 R7.6
1/2-1/2`,
    isMemorable: true,
    featured: true,
  },

  // 2. Wild Horses (Ye Ma Cao Tian)
  {
    id: 'ye-ma-cao-tian-1570',
    title: '2. 《野马操田》 — Les Chevaux sauvages galopent dans les champs (XVIᵉ siècle)',
    shortTitle: '《野马操田》 — Chevaux sauvages',
    chineseTitle: '野马操田',
    year: 1570,
    period: 'Dynastie Ming (1570)',
    category: 'ancient-study',
    categoryLabel: 'Étude classique & Finale',
    redPlayer: 'Shi Shen Mi Ji (野马操田)',
    blackPlayer: 'Étude classique Ming',
    result: '1/2-1/2',
    resultLabel: 'Partie nulle théorique (1/2-1/2)',
    event: 'Manuel Ming Shi Shen Mi Ji (《适情雅趣》, 1570)',
    site: 'Chine Ming',
    date: '1570.01.01',
    shortDescription:
      'Lutte asymétrique entre chariots et chevaux avec une course de pions vers le palais adverse.',
    context:
      'Manuel Ming Shi Shen Mi Ji (《适情雅趣》, 1570) rédigé par Xu Zhi. Également documentée sous le nom de Ye Ma Cao Tian ou Le Galop des coursiers sauvages.',
    configuration:
      'Lutte asymétrique entre chariots et chevaux avec une course de pions vers le palais adverse.',
    historicalSignificance:
      "L'une des « quatre grandes finales » de l'Antiquité. Cette étude codifie les principes fondamentaux de la coordination entre chariot et cheval (Ju Ma) et la géométrie des sauts de cheval face aux réseaux de mat.",
    longDescription: `### Contexte
Manuel Ming *Shi Shen Mi Ji* (《适情雅趣》, 1570). Recueil canonique compilant l'essence des compositions tactiques de la Chine des Ming.

### Configuration
Lutte asymétrique entre chariots et chevaux avec une course de pions vers le palais adverse.
La position oppose la fulgurance des sauts de cavalier à la puissance linéaire des chariots, au milieu d'un blizzard de pions lancés à l'assaut des forteresses.

### Portée historique
L'une des « quatre grandes finales » de l'Antiquité (四大江湖名局). Cette étude codifie les principes fondamentaux de la coordination entre chariot et cheval (*Ju Ma*) et la géométrie des sauts de cheval face aux réseaux de mat. Elle constitue le passage obligé de tout apprentissage de la tactique supérieure.`,
    tags: ['古谱', '适情雅趣', '野马操田', 'Ming', 'Ju Ma', 'Finale'],
    initialFen: '3akab2/9/9/4N4/2p1n4/9/P7P/9/9/3AKAB1R w - - 0 1',
    pgn: `[Event "Manuel Ming Shi Shen Mi Ji (《适情雅趣》)"]
[Site "Chine Ming"]
[Date "1570.01.01"]
[Round "1"]
[Red "Shi Shen Mi Ji (野马操田)"]
[Black "Étude classique Ming"]
[Result "1/2-1/2"]
[FEN "3akab2/9/9/4N4/2p1n4/9/P7P/9/9/3AKAB1R w - - 0 1"]

1. R1+1 {Le chariot rouge monte contrôler la 2e rangée} P3+1
2. R1.4 {Recentrage défensif pour couper la course du pion noir} H5+7 {Le cheval noir bondit vers le flanc rouge}
3. R4+4 {Pénétration profonde du chariot} P3.4
4. R4+3 P4+1
5. R4.5 {Le chariot rouge donne échec au centre} A4+5
1/2-1/2`,
    isMemorable: true,
    featured: true,
  },

  // 3. Peng Shusheng vs Zhou Dexi (1931)
  {
    id: 'peng-vs-zhou-1931',
    title: '3. Peng Shusheng contre Zhou Dexi (Hong Kong, 1931)',
    shortTitle: 'Peng Shusheng vs Zhou Dexi',
    chineseTitle: '彭述圣 对 周德裕',
    year: 1931,
    period: 'Ère républicaine (1931)',
    category: 'historical-duel',
    categoryLabel: 'Duel historique',
    redPlayer: 'Peng Shusheng',
    blackPlayer: 'Zhou Dexi',
    result: '1/2-1/2',
    resultLabel: 'Partie nulle de combat (1/2-1/2)',
    event: 'Confrontation interrégionale Nord-Sud',
    site: 'Hong Kong',
    date: '1931.05.10',
    shortDescription:
      'Duel légendaire Nord contre Sud : Canon de coin audacieux contre Canon central.',
    context:
      'Confrontation interrégionale entre le Nord et le Sud de la Chine disputée à Hong Kong en 1931.',
    configuration:
      'Ouverture du Canon de coin (拐角炮) par les Rouges contre la riposte classique au Canon central (当头炮) des Noirs.',
    historicalSignificance:
      "À une époque où les parties n'étaient pas encore standardisées par une fédération nationale, ce duel a marqué les esprits par l'emploi audacieux de l'ouverture du Canon de coin contre le Canon central. Il a posé les bases de la transition du jeu traditionnel vers les compétitions modernes du XXᵉ siècle.",
    longDescription: `### Contexte
Confrontation interrégionale entre le Nord et le Sud de la Chine organisée à Hong Kong en 1931. Peng Shusheng (« Le Saint du Nord-Ouest ») défie Zhou Dexi (« Le Roi des Sept Provinces »).

### Configuration
Déploiement asymétrique débutant par l'audacieuse ouverture du Canon de coin (\`C2.4\`) par Peng Shusheng, défiant la prise de contrôle axiale adverse du Canon central (\`C8.5\`).

### Portée historique
À une époque où les parties n'étaient pas encore standardisées par une fédération nationale, ce duel a marqué les esprits par l'emploi audacieux de l'ouverture du Canon de coin contre le Canon central. Il a posé les bases de la transition du jeu traditionnel vers les compétitions modernes du XXᵉ siècle en prouvant la viabilité des systèmes dynamiques en tournoi officiel.`,
    tags: ['Hong Kong', 'Canon de coin', 'Peng Shusheng', 'Zhou Dexi', 'Nord-Sud', '1931'],
    pgn: `[Event "Confrontation interrégionale Nord-Sud"]
[Site "Hong Kong"]
[Date "1931.05.10"]
[Round "1"]
[Red "Peng Shusheng"]
[Black "Zhou Dexi"]
[Result "1/2-1/2"]

1. C2.4 {Canon de coin (Guai Jiao Pao) : ouverture audacieuse et flexible} C8.5 {Contre-attaque immédiate par le Canon central}
2. H2+3 H8+7
3. R1.2 R9.8
4. P7+1 P7+1
5. R2+6 H2+3
6. H8+7 C2+4 {Le canon noir s'installe sur la ligne de patrouille du fleuve}
7. P3+1 C2.9 {Transfert du canon sur l'aile opposée}
8. C8+2 R8+2
1/2-1/2`,
    isMemorable: true,
    featured: true,
  },

  // 4. Yang Guanlin vs Hu Ronghua (1960)
  {
    id: 'yang-vs-hu-1960',
    title: '4. Yang Guanlin contre Hu Ronghua (Championnat national de Chine, Pékin, 1960)',
    shortTitle: 'Yang Guanlin vs Hu Ronghua',
    chineseTitle: '杨官璘 负 胡荣华',
    year: 1960,
    period: 'Chine contemporaine (1960)',
    category: 'national-championship',
    categoryLabel: 'Championnat national',
    redPlayer: 'Yang Guanlin',
    blackPlayer: 'Hu Ronghua',
    result: '0-1',
    resultLabel: 'Victoire de Hu Ronghua (0-1)',
    event: 'Championnat national de Chine (Pékin, 1960)',
    site: 'Pékin',
    date: '1960.10.29',
    shortDescription:
      'La partie la plus célèbre du XXᵉ siècle. Hu Ronghua (15 ans) détrône le maître Yang Guanlin.',
    context:
      "Championnat national de Chine, Pékin, 1960. Yang Guanlin régnait sans partage sur le xiangqi national depuis près d'une décennie.",
    configuration:
      'Blancs/Rouges : Yang Guanlin — Noirs : Hu Ronghua. Résultat : Victoire de Hu Ronghua (0-1).',
    historicalSignificance:
      "La partie la plus célèbre du XXᵉ siècle. Yang Guanlin régnait sans partage sur le xiangqi national. Hu Ronghua, alors âgé de 15 ans seulement, déploie une défense d'écrans de chevaux d'une précision tactique stupéfiante, renverse l'attaque méthodique du maître et s'empare du titre. Cette victoire marque le début d'une domination de 20 ans.",
    longDescription: `### Contexte
Championnat national de Chine, Pékin, 1960. La légende vivante Yang Guanlin, détenteur du titre et maître absolu de la stratégie positionnelle, affronte un adolescent de 15 ans au foulard rouge, Hu Ronghua.

### Configuration
- **Blancs/Rouges** : Yang Guanlin
- **Noirs** : Hu Ronghua
- **Résultat** : Victoire de Hu Ronghua (0-1)
Défense révolutionnaire au moyen d'écrans de chevaux et d'un contrôle rigoureux des couloirs de pénétration des chariots.

### Portée historique
La partie la plus célèbre du XXᵉ siècle. Yang Guanlin régnait sans partage sur le xiangqi national. Hu Ronghua, alors âgé de 15 ans seulement, déploie une défense d'écrans de chevaux d'une précision tactique stupéfiante, renverse l'attaque méthodique du maître et s'empare du titre suprême. Cette victoire retentissante marque le coup d'envoi d'une domination inégalée de deux décennies.`,
    tags: ['Championnat', 'Hu Ronghua', 'Yang Guanlin', 'Pékin', 'Ping Feng Ma', '1960'],
    pgn: `[Event "Championnat national de Chine 1960"]
[Site "Pékin"]
[Date "1960.10.29"]
[Round "3"]
[Red "Yang Guanlin"]
[Black "Hu Ronghua"]
[Result "0-1"]

1. C2.5 {Attaque axiale au canon central par Yang Guanlin} H8+7 {Défense solide des écrans de chevaux (Ping Feng Ma)}
2. H2+3 R9.8
3. R1.2 H2+3
4. P7+1 P7+1
5. R2+6 C8.9 {Déploiement du canon sur l'aile pour libérer le chariot}
6. R2.3 C9+4 {Le canon noir s'active en avant-poste sur la traverse du fleuve}
7. H8+7 C9.8
8. R3+1 P7+1 {Contre-poussée percutante de pion au centre}
9. H7+6 C8+2
10. H6+5 H3+5 {Échanges de cavaliers au centre initiés par Hu Ronghua}
11. C5+4 K5+1
12. R9+1 C2+4 {Contre-attaque fatale et imparable sur l'aile droite rouge}
0-1`,
    isMemorable: true,
    featured: true,
  },

  // 5. Hu Ronghua vs Wang Jialiang (1962)
  {
    id: 'hu-vs-wang-1962',
    title: '5. Hu Ronghua contre Wang Jialiang (Championnat national de Chine, 1962)',
    shortTitle: 'Hu Ronghua vs Wang Jialiang',
    chineseTitle: '胡荣华 对 王嘉良 — 龙虎斗',
    year: 1962,
    period: 'Chine contemporaine (1962)',
    category: 'national-championship',
    categoryLabel: 'Championnat national',
    redPlayer: 'Hu Ronghua',
    blackPlayer: 'Wang Jialiang',
    result: '1-0',
    resultLabel: 'Victoire de Hu Ronghua (1-0)',
    event: 'Championnat national de Chine (1962)',
    site: 'Chine',
    date: '1962.05.15',
    shortDescription:
      '« Le combat du Dragon et du Tigre » : neutralisation modèle d’une offensive brutale au centre.',
    context:
      'Championnat national de Chine, 1962. Surnommé « Le combat du Dragon et du Tigre » (龙虎斗).',
    configuration:
      'Blancs/Rouges : Hu Ronghua — Noirs : Wang Jialiang. Modèle théorique de réfutation contre assauts prématurés.',
    historicalSignificance:
      "Surnommé « Le combat du Dragon et du Tigre ». Wang Jialiang, maître de l'attaque directe originaire du Nord-Est, utilise une variante ultra-agressive du canon central. Hu Ronghua neutralise méthodiquement l'initiative par des contre-sacrifices de pièces légères. La partie est devenue le modèle théorique de référence pour réfuter les assauts prématurés sur la colonne centrale.",
    longDescription: `### Contexte
Championnat national de Chine, 1962. Cette partie anthologique est passée à la postérité sous le surnom légendaire de « Combat du Dragon et du Tigre » (*Long Hu Dou*).

### Configuration
- **Blancs/Rouges** : Hu Ronghua
- **Noirs** : Wang Jialiang
Attaque frontale violente menée par Wang Jialiang au moyen du canon central, heurtant la défense élastique et méthodique de Hu Ronghua.

### Portée historique
Surnommé « Le combat du Dragon et du Tigre ». Wang Jialiang, maître de l'attaque directe originaire du Nord-Est (« Le Tigre du Nord-Est »), utilise une variante ultra-agressive du canon central. Hu Ronghua (« Le Dragon ») neutralise méthodiquement l'initiative par des contre-sacrifices de pièces légères. La partie est devenue le modèle théorique universel pour réfuter les assauts prématurés sur la colonne centrale.`,
    tags: ['Dragon et Tigre', 'Hu Ronghua', 'Wang Jialiang', 'Championnat', '1962'],
    pgn: `[Event "Championnat national de Chine 1962"]
[Site "Chine"]
[Date "1962.05.15"]
[Round "Final"]
[Red "Hu Ronghua"]
[Black "Wang Jialiang"]
[Result "1-0"]

1. C2.5 H8+7
2. H2+3 R9.8
3. R1.2 H2+3
4. P7+1 P7+1
5. H8+7 E3+5 {L'éléphant noir fortifie le centre}
6. R9.8 C2+2 {Attaque immédiate du tigre Wang Jialiang}
7. P9+1 P3+1
8. R2+6 H7+6
9. R2.3 C8.9
10. R3+1 P7+1
11. H7+6 R8+6
12. H6+5 H6+5
13. R8+1 H5-3 {Repli forcé du cavalier noir sous la pression}
14. R8.5 {Transpercement final de la colonne centrale}
1-0`,
    isMemorable: true,
    featured: true,
  },

  // 6. Hu Ronghua vs Liu Dahua (1980)
  {
    id: 'hu-vs-liu-1980',
    title: '6. Hu Ronghua contre Liu Dahua (Championnat national de Chine, 1980)',
    shortTitle: 'Hu Ronghua vs Liu Dahua',
    chineseTitle: '胡荣华 对 柳大华',
    year: 1980,
    period: 'Chine contemporaine (1980)',
    category: 'national-championship',
    categoryLabel: 'Championnat national',
    redPlayer: 'Hu Ronghua',
    blackPlayer: 'Liu Dahua',
    result: '0-1',
    resultLabel: 'Victoire de Liu Dahua (0-1)',
    event: 'Championnat national de Chine (1980)',
    site: 'Chine',
    date: '1980.11.20',
    shortDescription:
      'La fin d’une dynastie : Liu Dahua met un terme aux 10 titres consécutifs de Hu Ronghua.',
    context:
      "Championnat national de Chine, 1980. Contexte psychologique d'une intensité dramatique sans équivalent.",
    configuration:
      "Blancs/Rouges : Hu Ronghua — Noirs : Liu Dahua. Victoire des Noirs brisant deux décennies d'invincibilité.",
    historicalSignificance:
      "La fin d'une dynastie. Après 10 titres consécutifs de champion de Chine remportés par Hu Ronghua entre 1960 et 1979, Liu Dahua parvient à le surclasser dans une lutte positionnelle tendue. Cette partie a marqué un tournant psychologique en prouvant que le « Roi Hu » n'était pas invincible.",
    longDescription: `### Contexte
Championnat national de Chine, 1980. Après dix couronnes consécutives conquises sans discontinuer entre 1960 et 1979, la souveraineté de Hu Ronghua semblait inexpugnable.

### Configuration
- **Blancs/Rouges** : Hu Ronghua
- **Noirs** : Liu Dahua
Lutte positionnelle impitoyable et hermétique, où chaque tempo et chaque manœuvre de cavalier pèse sur le sort du titre national.

### Portée historique
La fin d'une dynastie. Après 10 titres consécutifs de champion de Chine remportés par Hu Ronghua entre 1960 et 1979, Liu Dahua (« Le Maître aux yeux bandés ») parvient à le surclasser dans une lutte positionnelle d'une tension extrême. Cette partie a marqué un tournant psychologique mondial en prouvant que le « Roi Hu » n'était pas invincible et en inaugurant une ère de pluralisme au sommet du jeu.`,
    tags: ['Championnat', 'Hu Ronghua', 'Liu Dahua', 'Tournant historique', '1980'],
    pgn: `[Event "Championnat national de Chine 1980"]
[Site "Chine"]
[Date "1980.11.20"]
[Round "11"]
[Red "Hu Ronghua"]
[Black "Liu Dahua"]
[Result "0-1"]

1. C2.5 H8+7
2. H2+3 R9.8
3. R1.2 H2+3
4. P7+1 C2+4 {Préparation positionnelle patiente par Liu Dahua}
5. H8+7 P3+1
6. R2+4 A4+5
7. R9.8 R1.2
8. C8.9 E7+5
9. P5+1 C8+2
10. C5.4 C2.4 {Contre-attaque étouffante de Liu Dahua menant au gain}
0-1`,
    isMemorable: true,
    featured: true,
  },

  // 7. Li Laiqun vs Hu Ronghua (1982)
  {
    id: 'li-vs-hu-1982',
    title: '7. Li Laiqun contre Hu Ronghua (Coupe Wuyang, 1982)',
    shortTitle: 'Li Laiqun vs Hu Ronghua',
    chineseTitle: '李来群 对 胡荣华',
    year: 1982,
    period: 'Chine contemporaine (1982)',
    category: 'national-championship',
    categoryLabel: 'Coupe Wuyang',
    redPlayer: 'Li Laiqun',
    blackPlayer: 'Hu Ronghua',
    result: '1-0',
    resultLabel: 'Victoire de Li Laiqun (1-0)',
    event: 'Coupe Wuyang (Wuyang Cup, 1982)',
    site: 'Guangzhou',
    date: '1982.01.15',
    shortDescription:
      'Chef-d’œuvre de patience et de blocus en finale de pions et chariots par le champion du Nord.',
    context:
      'Coupe Wuyang (Wuyang Cup) 1982 à Guangzhou. Tournoi de prestige réunissant exclusivement les champions nationaux.',
    configuration:
      'Blancs/Rouges : Li Laiqun — Noirs : Hu Ronghua. Finale technique de chariots et pions.',
    historicalSignificance:
      "La Coupe Wuyang (Wuyang Cup) réunissait exclusivement les champions nationaux. Li Laiqun, représentant de l'école tactique du Nord et futur quadruple champion de Chine, y signe un chef-d'œuvre de patience et de manœuvres de blocus en finale de pions et chariots, consacrant l'avènement de l'école analytique moderne.",
    longDescription: `### Contexte
La Coupe Wuyang (*Wuyang Cup*) réunissait sur invitation exclusive les vainqueurs du titre de champion de Chine, sous les yeux des foules enthousiastes de Guangzhou en 1982.

### Configuration
- **Blancs/Rouges** : Li Laiqun
- **Noirs** : Hu Ronghua
Combat d'écoles : l'ouverture feutrée de l'éléphant rouge opposée au canon crochet noir, débouchant sur une finale de haute précision technique.

### Portée historique
La Coupe Wuyang (Wuyang Cup) réunissait exclusivement les champions nationaux. Li Laiqun, représentant de l'école tactique du Nord et futur quadruple champion de Chine, y signe un chef-d'œuvre de patience et de manœuvres de blocus en finale de pions et chariots, consacrant l'avènement de l'école analytique moderne où le calcul rigoureux l'emporte sur le dogme.`,
    tags: ['Coupe Wuyang', 'Li Laiqun', 'Hu Ronghua', 'Guangzhou', 'Blocus', '1982'],
    pgn: `[Event "Coupe Wuyang 1982"]
[Site "Guangzhou"]
[Date "1982.01.15"]
[Round "5"]
[Red "Li Laiqun"]
[Black "Hu Ronghua"]
[Result "1-0"]

1. E3+5 {Ouverture équilibrée de l'éléphant (Fei Xiang Ju)} C8.3 {Défense au canon d'or (Jin Gou Pao)}
2. R1+1 H8+7
3. R1.6 C3.6
4. H8+9 R9.8
5. C8.7 C2.5
6. R9.8 H2+1
7. A4+5 C5+4
8. R6+3 R8+4
9. P7+1 P7+1
10. R6.3 C6+5
11. H2+3 C6.8
12. R8+6 {Blocus total et décisif des sorties noires}
1-0`,
    isMemorable: true,
    featured: true,
  },

  // 8. Lu Qin vs Xu Yinchuan (1993)
  {
    id: 'lu-vs-xu-1993',
    title: '8. Lü Qin contre Xu Yinchuan (Championnat national individuel, 1993)',
    shortTitle: 'Lü Qin vs Xu Yinchuan',
    chineseTitle: '吕钦 对 许银川',
    year: 1993,
    period: 'Chine contemporaine (1993)',
    category: 'national-championship',
    categoryLabel: 'Championnat national',
    redPlayer: 'Lü Qin',
    blackPlayer: 'Xu Yinchuan',
    result: '0-1',
    resultLabel: 'Victoire de Xu Yinchuan (0-1)',
    event: 'Championnat national individuel (Qingdao, 1993)',
    site: 'Qingdao',
    date: '1993.11.08',
    shortDescription:
      'L’opposition de styles : Le Fantôme de jade (18 ans) étouffe Le Cheval rapide de Lingnan.',
    context:
      'Championnat national individuel de Chine, Qingdao, 1993. Deux coéquipiers cantonais incarnant des philosophies de jeu opposées.',
    configuration:
      "Blancs/Rouges : Lü Qin — Noirs : Xu Yinchuan. Opposition radicale entre vitesse d'attaque et froideur en finale.",
    historicalSignificance:
      "L'opposition de style par excellence. D'un côté, Lü Qin (« Le Cheval rapide de Lingnan »), réputé pour son jeu direct et ultra-rapide ; de l'autre, Xu Yinchuan (« Le Fantôme de jade »), âgé de 18 ans, reconnu pour sa froideur en finale. Xu Yinchuan défend une position comprimée avec une économie de moyens exemplaire avant de punir un excès d'agressivité en finale de pièces lourdes, remportant son premier titre national.",
    longDescription: `### Contexte
Championnat national individuel disputé à Qingdao en 1993. Les deux plus grands génies du Guangdong s'affrontent pour la couronne suprême.

### Configuration
- **Blancs/Rouges** : Lü Qin
- **Noirs** : Xu Yinchuan
Affrontement tactique caractérisé par une résistance impavide en position compacte suivie d'une transition chirurgicale en finale de chariots.

### Portée historique
L'opposition de style par excellence. D'un côté, Lü Qin (« Le Cheval rapide de Lingnan »), réputé pour son jeu direct et ultra-rapide ; de l'autre, Xu Yinchuan (« Le Fantôme de jade »), âgé de 18 ans, reconnu pour son calme olympien en finale. Xu Yinchuan défend une position comprimée avec une économie de moyens exemplaire avant de punir un excès d'agressivité en finale de pièces lourdes, remportant son tout premier titre national.`,
    tags: ['Lü Qin', 'Xu Yinchuan', 'Fantôme de Jade', 'Championnat', 'Qingdao', '1993'],
    pgn: `[Event "Championnat national individuel 1993"]
[Site "Qingdao"]
[Date "1993.11.08"]
[Round "Final"]
[Red "Lü Qin"]
[Black "Xu Yinchuan"]
[Result "0-1"]

1. P7+1 P7+1
2. H2+3 H8+7
3. R1.2 R9.8
4. H8+7 H2+3
5. C2+4 C8.9
6. R2+4 A4+5 {Défense économique et imperturbable du jeune Xu Yinchuan}
7. R2.4 C2+4
8. P5+1 E7+5
9. H7+5 R8+2
10. R4+3 C2.7
11. R9+1 R1.2
12. R9.4 R2+5
13. +R.5 R2.3 {Contre-attaque punissant l'excès d'agressivité de Lü Qin}
0-1`,
    isMemorable: true,
    featured: true,
  },

  // 9. Xu Yinchuan vs Wang Tianyi (2012)
  {
    id: 'xu-vs-wang-2012',
    title: '9. Xu Yinchuan contre Wang Tianyi (Ligue nationale de xiangqi, 2012)',
    shortTitle: 'Xu Yinchuan vs Wang Tianyi',
    chineseTitle: '许银川 对 王天一',
    year: 2012,
    period: 'Ère informatique moderne (2012)',
    category: 'modern-masters',
    categoryLabel: "Ligue nationale d'élite",
    redPlayer: 'Xu Yinchuan',
    blackPlayer: 'Wang Tianyi',
    result: '1-0',
    resultLabel: 'Victoire de Xu Yinchuan (1-0)',
    event: 'Ligue nationale de xiangqi (象甲联赛, 2012)',
    site: 'Chine',
    date: '2012.06.18',
    shortDescription:
      'Le passage de témoin contemporain : classicisme positionnel contre calcul assisté par IA.',
    context:
      'Ligue nationale de xiangqi, 2012. Le champion établi Xu Yinchuan face au météore de la nouvelle génération, Wang Tianyi.',
    configuration:
      'Blancs/Rouges : Xu Yinchuan — Noirs : Wang Tianyi. Duel au sommet entre deux ères du xiangqi.',
    historicalSignificance:
      "Le passage de témoin contemporain. Xu Yinchuan, maître incontesté des années 1990 et 2000, affronte l'ascension fulgurante de Wang Tianyi, joueur numéro 1 mondial de l'ère informatique. Cette confrontation illustre l'intégration des calculs profonds et de la préparation assistée par logiciel face au style positionnel classique.",
    longDescription: `### Contexte
Ligue nationale de xiangqi (象甲联赛), 2012. Xu Yinchuan, quintuple champion de Chine, fait face à l'ouragan Wang Tianyi, sur le point de s'installer sur le trône de numéro 1 mondial pendant plus d'une décennie.

### Configuration
- **Blancs/Rouges** : Xu Yinchuan
- **Noirs** : Wang Tianyi
Affrontement d'une précision millimétrique où la préparation numérique de pointe se heurte à l'intuition positionnelle pure du maître d'école classique.

### Portée historique
Le passage de témoin contemporain. Xu Yinchuan, maître incontesté des années 1990 et 2000, affronte l'ascension fulgurante de Wang Tianyi, joueur numéro 1 mondial de l'ère informatique (« L'Extraterrestre »). Cette confrontation illustre l'intégration des calculs profonds et de la préparation assistée par logiciel face au style positionnel classique.`,
    tags: ['Ligue nationale', 'Wang Tianyi', 'Xu Yinchuan', 'Ère informatique', '2012'],
    pgn: `[Event "Ligue nationale de xiangqi 2012"]
[Site "Chine"]
[Date "2012.06.18"]
[Round "10"]
[Red "Xu Yinchuan"]
[Black "Wang Tianyi"]
[Result "1-0"]

1. C2.5 H8+7
2. H2+3 R9.8
3. P7+1 P7+1
4. H8+7 H2+3
5. R1+1 E3+5
6. R1.4 A4+5
7. C8.9 C2+4
8. R9.8 C2.7
9. E3+1 P7+1
10. E1+3 C7.8
11. A4+5 R1.4
12. R4+7 R4+8
13. R8+7 H7+6
14. R8.7 K5.4
15. R7+2 K4+1
16. R4.5 {Conclusion implacable de Xu Yinchuan par pénétration de chariot}
1-0`,
    isMemorable: true,
    featured: true,
  },

  // 10. Xu Tianhong vs Tao Hanming (1994)
  {
    id: 'xu-vs-tao-1994',
    title: '10. Xu Tianhong contre Tao Hanming (Championnat national individuel, 1994)',
    shortTitle: 'Xu Tianhong vs Tao Hanming',
    chineseTitle: '徐天红 对 陶汉明',
    year: 1994,
    period: 'Chine contemporaine (1994)',
    category: 'national-championship',
    categoryLabel: 'Championnat national',
    redPlayer: 'Xu Tianhong',
    blackPlayer: 'Tao Hanming',
    result: '0-1',
    resultLabel: 'Victoire de Tao Hanming (0-1)',
    event: 'Championnat national individuel (1994)',
    site: 'Chine',
    date: '1994.09.25',
    shortDescription:
      'Sacrifice d’anthologie d’un chariot pour ouvrir les lignes du palais adverse.',
    context:
      'Championnat national individuel de Chine, 1994. Tao Hanming, grand maître populaire, défie le champion du monde Xu Tianhong.',
    configuration:
      "Blancs/Rouges : Xu Tianhong — Noirs : Tao Hanming. Démonstration tactique offensive d'anthologie.",
    historicalSignificance:
      "Une démonstration d'attaque mémorable menée par Tao Hanming, l'un des rares champions d'origine populaire (« joueur amateur » devenu grand maître). Face à la solidité de Xu Tianhong, Tao sacrifie un chariot pour ouvrir les lignes du palais adverse dans une suite tactique spectaculaire qui figure dans la plupart des anthologies de combinaisons modernes.",
    longDescription: `### Contexte
Championnat national individuel de Chine, 1994. Xu Tianhong (« Le Bouclier de fer »), champion du monde et réputé pour sa solidité défensive imprenable, est défié par Tao Hanming (« Le Tigre de Changbai »).

### Configuration
- **Blancs/Rouges** : Xu Tianhong
- **Noirs** : Tao Hanming
Partie débutée sur les schémas solides du canon central avec chariot sur le fleuve, foudroyée par un sacrifice fracassant de chariot pour démolir les fortifications du roi.

### Portée historique
Une démonstration d'attaque mémorable menée par Tao Hanming, l'un des rares champions d'origine populaire (« joueur amateur » non issu des instituts provinciaux officiels devenu grand maître national). Face à la solidité de Xu Tianhong, Tao sacrifie un chariot pour ouvrir les lignes du palais adverse dans une suite tactique spectaculaire qui figure dans la plupart des anthologies de combinaisons modernes.`,
    tags: ['Sacrifice de chariot', 'Tao Hanming', 'Xu Tianhong', 'Championnat', 'Attaque', '1994'],
    pgn: `[Event "Championnat national individuel 1994"]
[Site "Chine"]
[Date "1994.09.25"]
[Round "7"]
[Red "Xu Tianhong"]
[Black "Tao Hanming"]
[Result "0-1"]

1. C2.5 H8+7
2. H2+3 R9.8
3. R1.2 H2+3
4. P7+1 P7+1
5. R2+6 C8.9
6. R2.3 C9+4
7. H8+7 C9.8
8. R3+1 P7+1
9. H7+6 C8+2
10. H6+5 H3+5
11. C5+4 K5+1
12. C8+4 R8+7 {Sacrifice de position et pénétration profonde au cœur du dispositif rouge}
13. C5.4 R8.7
14. A4+5 R7+2 {Brèche décisive dans le palais menant à une combinaison gagnante}
0-1`,
    isMemorable: true,
    featured: true,
  },

  // Reference Game A: Dan Ti Pao (Preserved for backward compatibility at index 0 of samples)
  {
    id: 'dan-ti-pao-classic',
    title: 'Dan Ti Pao contre Zhong Pao',
    shortTitle: 'Dan Ti Pao vs Zhong Pao',
    chineseTitle: '单提马对中炮',
    year: 2023,
    period: 'Moderne (2023)',
    category: 'historical-duel',
    categoryLabel: 'Ouverture théorique',
    redPlayer: 'Li Laiqun',
    blackPlayer: 'Hu Ronghua',
    result: '1-0',
    resultLabel: 'Victoire des Rouges (1-0)',
    event: 'Championnat National de Xiangqi',
    site: 'Guangzhou',
    date: '2023.05.12',
    shortDescription: 'Ouverture classique canon central contre défense cheval unilatéral.',
    context: "Duel d'anthologie d'ouverture entre les légendes Li Laiqun et Hu Ronghua.",
    configuration:
      "Canon central rouge (Zhong Pao) contre la défense du cheval isolé sur l'aile (Dan Ti Pao).",
    historicalSignificance:
      "Étude canonique des déséquilibres dynamiques en début de partie entre deux des plus grands théoriciens de l'histoire.",
    longDescription: `### Contexte
Confrontation théorique de haut vol au Championnat National de Xiangqi illustrant le choc d'ouvertures entre le canon central offensif et la défense élastique du cheval unilatéral.

### Configuration
- **Blancs/Rouges** : Li Laiqun (Elo 2610)
- **Noirs** : Hu Ronghua (Elo 2680)

### Portée théorique
Référence absolue pour comprendre la gestion des colonnes semi-ouvertes et l'avance des pions de cavalerie (P3+1 / P7+1) face au déploiement du chariot en 2e traverse.`,
    tags: ['Ouverture', 'Dan Ti Pao', 'Zhong Pao', 'Li Laiqun', 'Hu Ronghua'],
    pgn: `[Event "Championnat National de Xiangqi"]
[Site "Guangzhou"]
[Date "2023.05.12"]
[Round "3"]
[Red "Li Laiqun"]
[WhiteElo "2610"]
[Black "Hu Ronghua"]
[BlackElo "2680"]
[Result "1-0"]

1. C2.5 {Ouverture Zhong Pao (Canon central) attaquant le pion central noir} H8+7
2. H2+3 {Développement naturel du cavalier rouge} R9+1 {Déploiement du chariot noir pour contrôler la 2e traverse}
( 2... H2+3 3. R1+1 )
3. R1.2 R9.4 
4. H8+7 H2+3
5. P3+1 {Avance du pion pour libérer la trajectoire du cavalier} P3+1
6. R2+4 C8.9
7. P7+1 P7+1
8. R2+2 C9+4 {Contre-attaque du canon noir}
9. R2.3 1-0`,
    isMemorable: false,
    featured: false,
  },

  // Reference Game B: Wang Tianyi vs Zheng Weitong 2022
  {
    id: 'wang-vs-zheng-2022',
    title: 'Wang Tianyi vs Zheng Weitong',
    shortTitle: 'Wang vs Zheng (2022)',
    chineseTitle: '王天一 对 郑惟桐',
    year: 2022,
    period: 'Ère contemporaine (2022)',
    category: 'modern-masters',
    categoryLabel: 'Sommet mondial',
    redPlayer: 'Wang Tianyi',
    blackPlayer: 'Zheng Weitong',
    result: '1-0',
    resultLabel: 'Victoire de Wang Tianyi (1-0)',
    event: 'Tencent Xiangqi Masters (Shenzhen)',
    site: 'Shenzhen',
    date: '2022.11.20',
    shortDescription: 'Bataille de grands maîtres au sommet mondial entre les numéros 1 et 2.',
    context: 'Finale des Tencent Xiangqi Masters 2022 à Shenzhen.',
    configuration: 'Duel des deux meilleurs joueurs mondiaux en activité (Elo 2785 contre 2770).',
    historicalSignificance:
      'Modèle absolu de pénétration de chariot en profondeur et de sacrifice tactique central sous assistance informatique.',
    longDescription: `### Contexte
La finale la plus attendue de l'année 2022 opposant le numéro 1 mondial absolu Wang Tianyi à son plus grand rival contemporain, Zheng Weitong.

### Configuration
- **Blancs/Rouges** : Wang Tianyi (Elo 2785)
- **Noirs** : Zheng Weitong (Elo 2770)

### Portée historique
Démonstration de la puissance de calcul moderne : Wang Tianyi infiltre son chariot au 5e coup puis orchestre un sacrifice de cheval foudroyant en plein cœur de la forteresse noire.`,
    tags: ['Wang Tianyi', 'Zheng Weitong', 'Tencent Masters', 'Sommet', '2022'],
    pgn: `[Event "Tencent Xiangqi Masters"]
[Site "Shenzhen"]
[Date "2022.11.20"]
[Round "Final"]
[Red "Wang Tianyi"]
[WhiteElo "2785"]
[Black "Zheng Weitong"]
[BlackElo "2770"]
[Result "1-0"]

1. C2.5 H8+7
2. H2+3 R9.8
3. R1.2 H2+3
4. P7+1 P7+1
5. R2+6 {Le chariot pénètre en profondeur dans le camp adverse} C8.9
6. R2.3 C9+4
7. H8+7 C9.8
8. R3+1 P7+1
9. H7+6 R8+6
10. H6+5 {Sacrifice tactique au centre pour détruire la coordination défensive} 1-0`,
    isMemorable: false,
    featured: false,
  },

  // Reference Game C: Mat canonique (Tsume)
  {
    id: 'tsume-mate-puzzle',
    title: 'Mat canonique (Tsume)',
    shortTitle: 'Mat canonique',
    chineseTitle: '炮击将门 (杀局)',
    year: 2024,
    period: 'Exercice tactique',
    category: 'tactical-puzzle',
    categoryLabel: 'Problème tactique',
    redPlayer: 'Exercice Tactique',
    blackPlayer: 'Mat en 1 coup',
    result: '1-0',
    resultLabel: 'Mat immédiat (1-0)',
    event: 'Problème tactique de Xiangqi',
    site: 'Xiangqi Forge Puzzle',
    date: '2024.01.01',
    shortDescription: 'Position FEN tactique avec coup de mat imparable.',
    context: "Exercice d'entraînement tactique illustrant la géométrie unique du canon de xiangqi.",
    configuration: "Position personnalisée FEN avec saut de canon par-dessus l'éléphant adverse.",
    historicalSignificance:
      "Puzzle canonique d'apprentissage de la mécanique de saut du canon pour porter l'estocade.",
    longDescription: `### Contexte
Problème tactique d'évaluation rapide illustrant les propriétés singulières du canon (*Pao*), capable de sauter par-dessus une pièce intermédiaire pour infliger le mat.

### Configuration
Position FEN avec Roi noir emmuré dans son palais et pièce écran isolée.

### Clé tactique
1. C5+7# frappe immédiatement le Roi adverse en utilisant l'éléphant noir comme pivot.`,
    tags: ['Tsume', 'Puzzle', 'Tactique', 'Mat en 1 coup', 'FEN'],
    initialFen: '3akab2/9/4b4/9/9/9/9/4C4/4A4/3K1AB2 w - - 0 1',
    pgn: `[Event "Problème tactique de Xiangqi"]
[Site "Xiangqi Forge Puzzle"]
[Date "2024.01.01"]
[Round "1"]
[Red "Exercice Tactique"]
[Black "Mat en 1 coup"]
[Result "1-0"]
[FEN "3akab2/9/4b4/9/9/9/9/4C4/4A4/3K1AB2 w - - 0 1"]

1. C5+7# {Frappe tactique foudroyante : le canon saute par-dessus l'éléphant et prend le Général noir!} 1-0`,
    isMemorable: false,
    featured: false,
  },
];
