import type { TranslationDictionary } from '../types';

export const fr = {
  languageName: 'Français',
  header: {
    title: 'Xiangqi Forge',
    chineseSubtitle: '象棋分析器',
    description: 'Analyseur de parties de Xiangqi & Moteur Fairy-Stockfish WASM',
    engineSettings: 'Paramètres moteur',
    loadPgn: 'Charger PGN',
    language: 'Langue',
    selectLanguage: 'Choisir la langue',
    theme: 'Thème',
    themeLight: 'Clair',
    themeDark: 'Sombre',
    themeSystem: 'Système',
    selectTheme: 'Choisir le thème',
  },
  gameHeader: {
    round: 'Ronde',
    redCamp: 'Camp Rouge',
    blackCamp: 'Camp Noir',
    toMove: 'Au trait',
    local: 'Local',
    remote: 'Distant Cloud',
    calculating: 'Calcul en cours...',
    idle: 'En attente',
    depth: 'Prof:',
    nps: 'Nps:',
    altLines: "Lignes d'analyse alternatives",
    bestLine: 'Meilleure ligne (PV):',
    configureEngine: 'Configurer les paramètres du moteur Stockfish',
  },
  gameControls: {
    firstMove: 'Premier coup (Flèche Haut)',
    prevMove: 'Coup précédent (Flèche Gauche)',
    play: 'Lecture automatique (Espace)',
    pause: 'Pause (Espace)',
    nextMove: 'Coup suivant (Flèche Droite)',
    lastMove: 'Dernier coup (Flèche Bas)',
    flipBoard: "Inverser l'échiquier (F)",
    flipTooltip: 'Inverser le plateau (Raccourci: F)',
    flipViewRed: 'Vue Rouge',
    flipViewBlack: 'Vue Noir',
    speedTooltip: 'Vitesse du défilement automatique',
    speedFast: '0,6s (Rapide)',
    speedNormal: '1,2s (Normal)',
    speedSlow: '2,0s (Lent)',
    speedAnalysis: '3,0s (Analyse)',
    changeStyle: 'Changer le style des pièces',
    themeLabel: 'Thème',
    themeTooltip: 'Changer le thème du plateau et des pièces (Chinois, Occidental, Fantaisie, Personnalisé)',
    themeChinese: 'Chinois',
    themeWxf: 'WXF',
    themeIcons: 'Icônes',
    styleTraditional: 'Traditionnel',
    styleWestern: 'Occidentalisé',
    styleIcons: 'Pictogrammes',
    shortcuts: 'Raccourcis clavier',
    coordinatesLabel: 'Coordonnées',
    showCoordinates: 'Afficher les coordonnées (lignes/colonnes)',
    hideCoordinates: 'Masquer les coordonnées (lignes/colonnes)',
    soundOn: 'Son',
    soundOff: 'Muet',
    soundEnabled: 'Sons activés (Cliquer pour couper le son)',
    soundMuted: 'Sons coupés (Cliquer pour activer le son)',
  },
  moveHistory: {
    title: 'Tableau des coups',
    halfMoves: 'demi-coups',
    startPos: 'Position de départ',
    red: 'Rouge',
    black: 'Noir',
    noMoves: 'Aucun coup disponible',
  },
  evaluation: {
    title: 'Évaluation',
    equal: 'Égalité',
    redAdvantage: 'Avantage Rouge',
    blackAdvantage: 'Avantage Noir',
    mate: 'Mat',
    graphTitle: "Évolution de l'évaluation",
    advantageTooltip: 'Avantage calculé par Fairy-Stockfish',
    moveLabel: 'Coup',
  },
  pgnModal: {
    title: 'Charger une partie de Xiangqi',
    description: 'Collez un texte PGN au format Xiangqi ou glissez-déposez un fichier .pgn ci-dessous.',
    dropzone: 'Glissez-déposez un fichier PGN ou cliquez pour parcourir',
    dropzoneActive: 'Déposez votre fichier ici...',
    browse: 'Parcourir les fichiers',
    acceptedFormats: 'Formats acceptés : .pgn, .txt',
    orPaste: 'Ou collez directement la notation PGN / WXF / UCI :',
    placeholder: 'Collez votre PGN ici (ex: tags [Event ...], coups WXF ou UCI)...',
    sampleGames: "Parties types d'ouverture et problèmes tactiques :",
    selectSample: 'Sélectionner une partie modèle...',
    loadButton: 'Charger la partie',
    loadAndAnalyze: 'Charger et analyser',
    cancelButton: 'Annuler',
    errorTitle: "Erreur lors de l'analyse du PGN:",
    samples: {
      danTiPaoTitle: 'Dan Ti Pao contre Zhong Pao',
      danTiPaoDesc: 'Ouverture classique canon central contre défense cheval unilatéral',
      wangVsZhengTitle: 'Wang Tianyi vs Zheng Weitong',
      wangVsZhengDesc: 'Bataille de grands maîtres au sommet mondial',
      tsumeTitle: 'Mat canonique (Tsume)',
      tsumeDesc: 'Position FEN tactique avec coup de mat imparable',
    },
  },
  engineModal: {
    headerTitle: 'Paramètres de calcul et de performance du moteur ⚙️',
    headerSubtitle:
      "Ces réglages contrôlent directement la puissance brute allouée au moteur et la façon dont il explore l'arbre des coups possibles.",
    closeAriaLabel: 'Fermer la boîte de dialogue',
    resetSuccess: 'Paramètres réinitialisés aux valeurs par défaut !',
    resetButtonTooltip: 'Rétablir les réglages par défaut recommandés',
    resetButton: 'Remise à zéro aux valeurs par défaut',
    cancelButton: 'Annuler',
    applyButton: 'Appliquer les paramètres',
    multiPv: {
      title: "Nombre de lignes d'analyse (MultiPV)",
      badgeOne: 'ligne',
      badgeMultiple: 'lignes',
      description:
        'Détermine le nombre de variantes alternatives calculées simultanément (généralement de 1 à 5 lignes).',
      recommended: 'ligne (Recommandé)',
      lineUnit: 'ligne',
      linesUnit: 'lignes',
    },
    depth: {
      title: 'Profondeur de calcul (Search Depth)',
      unlimited: 'Illimitée (∞)',
      unit: 'demi-coups',
      description:
        "Fixe le nombre maximal de demi-coups (ou plis) calculés à l'avance (par exemple 18, 22, 26, 30 demi-coups ou profondeur illimitée).",
      defaultLabel: '18 (Défaut)',
    },
    searchTime: {
      title: 'Temps de réflexion par coup (Search Time)',
      infinite: 'Infini (∞)',
      unitOne: 'seconde',
      unitMultiple: 'secondes',
      description:
        'Limite temporelle accordée au moteur sur une position donnée (par exemple 4, 8, 12 secondes ou infini).',
      fastLabel: '2s (Rapide)',
      defaultLabel: '4s (Défaut)',
      deepLabel: '12s (Profond)',
    },
    threads: {
      title: 'Nombre de cœurs / processeurs (Threads)',
      badgeOne: 'cœur dédié',
      badgeMultiple: 'cœurs dédiés',
      description:
        'Quantité de cœurs logiques ou physiques du processeur dédiés au calcul simultané (généralement de 1 à 16 cœurs).',
      detectedHost: 'Matériel hôte détecté :',
      logicalCores: 'cœurs logiques',
      unitOne: 'cœur',
      unitMultiple: 'cœurs',
    },
    hash: {
      title: 'Mémoire allouée / table de hachage (Hash Size)',
      unit: 'Mo',
      description:
        "Quantité de mémoire vive (RAM) réservée au stockage des positions déjà évaluées afin d'éviter les recalculs redondants (généralement de 16 Mo à 1024 Mo, voire 2048 Mo).",
    },
    modes: {
      title: "Mode d'analyse du moteur",
      description:
        "Choisissez la source de calcul : moteur local ultra-rapide, réseau neuronal grand maître, bibliothèque cloud mondiale ChessDB ou serveur API personnalisé.",
      fairyHceTitle: 'Fairy-Stockfish HCE',
      fairyHceBadge: 'Local (1,6 Mo)',
      fairyHceDesc:
        'Évaluation algorithmique traditionnelle (Handcrafted Evaluation) embarquée. Zéro réseau, instantané et économe en batterie.',
      fairyNnueTitle: 'Fairy-Stockfish NNUE',
      fairyNnueBadge: 'Local (~12 Mo)',
      fairyNnueDesc:
        'Réseau neuronal profond Xiangqi. Précision tactique et positionnelle maximale, 100% autonome et confidentiel.',
      chessDbTitle: 'ChessDB Cloud',
      chessDbBadge: 'Cloud Public',
      chessDbDesc:
        'Bibliothèque cloud mondiale (chessdb.cn). Évaluations et coups instantanés issus de supercalculateurs et tables de finales.',
      customApiTitle: 'API Personnalisée',
      customApiBadge: 'Cloud Privé',
      customApiDesc:
        'Déléguez l’analyse à votre propre serveur ou cluster de calcul via un point de terminaison REST (POST /evaluate).',
      endpointLabel: 'Point de terminaison API (URL) :',
      endpointPlaceholder: 'https://api.xiangqi-forge.app/engine/v1',
      chessDbNote:
        'Interroge l’API publique gratuite chessdb.cn. Des millions d’ouvertures et finales pré-calculées sans consommer de CPU.',
      localPerformanceHint:
        'Les réglages ci-dessous (Cœurs, Hash) optimisent les performances du moteur local.',
      cloudPerformanceHint:
        'En mode Cloud, l’analyse est traitée à distance par les serveurs dédiés.',
      notApplicableCloud: 'Non applicable en mode Cloud',
      serverManaged: 'Géré par le serveur distant',
    },
    model: {
      title: 'Choix du moteur / réseau neuronal',
      description:
        "Sélection de la version du moteur et de la taille du réseau d'évaluation (exemples : Stockfish NNUE complet de 40 Mo, version allégée de 7 Mo, ou moteurs sans réseau neuronal comme Stockfish Classic HCE ou Komodo).",
      models: {
        'stockfish-nnue-full': {
          name: 'Stockfish NNUE complet',
          badge: 'Recommandé',
          size: '40 Mo',
          description:
            'Réseau neuronal complet de 40 Mo pour une précision tactique et stratégique maximale.',
        },
        'stockfish-nnue-light': {
          name: 'Stockfish NNUE allégé',
          badge: 'Rapide',
          size: '7 Mo',
          description:
            'Version allégée de 7 Mo avec chargement ultra-rapide et faible empreinte mémoire.',
        },
        'stockfish-classic-hce': {
          name: 'Stockfish Classic HCE',
          badge: 'Classique',
          size: '1,6 Mo',
          description:
            'Moteur algorithmique traditionnel sans réseau neuronal (Handcrafted Evaluation pure).',
        },
        'komodo-xiangqi': {
          name: 'Komodo Xiangqi',
          badge: 'Positionnel',
          size: '15 Mo',
          description:
            'Moteur axé sur la structure de pions, le jeu positionnel et la coordination à long terme.',
        },
      },
    },
    compute: {
      title: 'Calcul local vs distant',
      description:
        'Bascule entre le calcul opéré par les ressources matérielles de votre propre machine (navigateur) ou délégué aux serveurs de la plateforme.',
      localTitle: 'Calcul local (Navigateur / WASM)',
      localDesc:
        'Exécuté entièrement sur les cœurs de votre machine sans connexion internet requise.',
      remoteTitle: 'Calcul distant (Serveur Cloud)',
      remoteDesc:
        "Délègue l'analyse lourde aux serveurs cloud multi-cœurs haute fréquence de la plateforme.",
      endpointLabel: 'Point de terminaison API distant (Endpoint) :',
    },
    gplSource: {
      title: 'Code source du moteur & Licence',
      badge: 'GNU GPLv3',
      description:
        "Fairy-Stockfish est un logiciel libre sous licence GNU General Public License v3.0. Conformément aux termes de la licence, l'intégralité du code source C++, les poids neuronaux Xiangqi NNUE et les scripts de compilation WebAssembly sont librement téléchargeables au format ZIP ci-dessous.",
      downloadButton: 'Télécharger le code source complet (ZIP)',
      zipTooltip: 'Format .zip (Compatible avec tous les systèmes)',
      sizeLabel: '4,9 Mo',
    },
  },
  themeModal: {
    title: 'Thèmes & Apparence',
    subtitle: 'Modifiez l’apparence du plateau et le style des pièces de jeu',
    selectTheme: 'Choisir le thème du plateau et des pièces',
    dialogAria: 'Thème du plateau et des pièces',
    close: 'Fermer',
    chinese: 'Chinois',
    personalized: 'Personnalisé',
    chineseCategory: 'Chinois',
    westernCategory: 'Occidental',
    fantasyCategory: 'Fantaisie',
    personalizedCategory: 'Personnalisé',
    chineseHelp:
      'Ensembles harmonieux inspirés de l’esthétique classique et des cours impériales chinoises.',
    westernHelp:
      'Thèmes occidentaux adaptés à la notation internationale WXF, aux icônes illustrées et aux échiquiers de club.',
    fantasyHelp:
      'Thèmes créatifs et univers fantastiques : découvrez une interprétation artistique inédite et ludique du Xiangqi.',
    personalizedHelp:
      'Composez librement votre ensemble : choisissez un thème pour le plateau et un thème distinct pour les pièces.',
    boardTheme: '1. Thème du plateau',
    pieceTheme: '2. Thème des pièces',
    boardLabel: 'Plateau',
    piecesLabel: 'Pièces',
    personalizedActive: 'Configuration personnalisée active',
    showCoordinates: 'Numéros ligne/colonne',
    done: 'Appliquer & Fermer',
    styleChinese: 'Style Chinois',
    styleWestern: 'Style Occidental',
    styleFantasy: 'Style Fantaisie',
    traditionalChars: 'Caractères Chinois',
    wxfNotation: 'Notation WXF',
    childDrawing: "Dessin d'Enfant",
    chessIcons: 'Icônes Échecs',
    presets: {
      'classic-wood': {
        name: 'Bois Traditionnel',
        description:
          'Échiquier bois chaleureux avec pièces gravées calligraphiques traditionnelles.',
        badge: 'Classique',
      },
      'ink-parchment': {
        name: 'Encre & Parchemin',
        description:
          'Atmosphère lettrée chinoise épurée, papier ancien et calligraphie noire profonde.',
        badge: 'Populaire',
      },
      'imperial-jade': {
        name: 'Palais Céladon',
        description:
          'Écrin de jade impérial vert tendre et pièces d’ivoire laqué aux reflets dorés.',
        badge: 'Noble',
      },
      'bamboo-garden': {
        name: 'Jardin de Bambou',
        description:
          'Tablette de bambou doré et pièces claires pour une clarté de lecture optimale.',
        badge: '',
      },
      'red-lacquer': {
        name: 'Cité Interdite',
        description:
          'Somptueuse laque rouge cinnabre et or avec pièces impériales contrastées.',
        badge: 'Prestige',
      },
      'western-club': {
        name: 'Club International WXF',
        description:
          'Notation officielle WXF sur échiquier de tournoi moderne, idéal pour l’apprentissage occidental.',
        badge: 'Officiel WXF',
      },
      'slate-minimal': {
        name: 'Ardoise & Époxy',
        description:
          'Design contemporain minimaliste aux tons pierre volcanique et contrastes doux.',
        badge: 'Moderne',
      },
      'chess-icons': {
        name: 'Xiangqi Hybride',
        description:
          'Pièces représentées par les icônes internationales de jeu d’échecs occidentaux.',
        badge: 'Accessible',
      },
      'walnut-deluxe': {
        name: 'Noyer de Tournoi',
        description:
          'Plateau noyer verni sombre avec pièces WXF haut de gamme de compétition.',
        badge: 'Luxe',
      },
      'child-drawing': {
        name: "Dessin d'Enfant",
        description:
          'Univers naïf et joyeux aux feutres et crayons de couleur, disques de papier découpé et rivière illustrée.',
        badge: 'Ludique',
      },
    },
    boards: {
      'classic-wood': { name: 'Bois Classique' },
      'bamboo': { name: 'Bambou Naturel' },
      'ink-parchment': { name: 'Parchemin & Encre' },
      'imperial-jade': { name: 'Jade Céladon' },
      'red-lacquer': { name: 'Laque Impériale & Or' },
      'tournament-green': { name: 'Vert Club de Tournoi' },
      'slate-stone': { name: 'Ardoise Minérale' },
      'walnut-dark': { name: 'Noyer Sombre & Buis' },
      'child-drawing-board': { name: "Dessin d'Enfant" },
    },
    pieces: {
      'traditional-wood': { name: 'Caractères Bois Gravé' },
      'traditional-ink': { name: 'Encre de Chine Calligraphique' },
      'traditional-jade': { name: 'Ivoire & Jade' },
      'western-tokens': { name: 'Jetons WXF Modernes' },
      'western-chess-icons': { name: 'Symboles Échecs Hybrides' },
      'western-wood-wxf': { name: 'Buis de Tournoi WXF' },
      'child-drawing-pieces': { name: "Dessin d'Enfant (Crayons)" },
    },
  },
  interruptModal: {
    title: 'Interrompre la partie en cours ?',
    description: 'Une partie est actuellement en cours. Si vous changez de mode de jeu, la partie actuelle sera interrompue et votre progression sera perdue.',
    targetModeLabel: 'Nouveau mode sélectionné :',
    confirmButton: 'Interrompre et changer',
    cancelButton: 'Continuer la partie',
    warningNote: "L'échiquier sera réinitialisé pour le nouveau mode.",
  },
  playVsAi: {
    title: 'Jouer contre un robot',
    botSelectionTitle: 'Sélectionner un robot',
    chooseSide: 'Choisir son camp',
    sideRed: 'Rouge',
    sideBlack: 'Noir',
    sideRandom: 'Aléatoire',
    timeControlTitle: 'Cadence de jeu',
    startGame: 'Démarrer la partie',
    inGameWith: 'Partie en cours vs',
    changeBot: 'Changer de robot',
    resign: 'Abandonner',
    offerDraw: 'Proposer Nulle',
    restart: 'Nouvelle partie',
    customSettingsLink: 'Modifier les réglages du niveau Personnalisé',
    bots: {
      easy: {
        name: 'Novice Li',
        title: 'Débutant',
        description: 'Fait des erreurs occasionnelles, idéal pour s’initier aux pièges du Xiangqi.',
      },
      medium: {
        name: 'Maître Zhang',
        title: 'Joueur de Club',
        description: 'Niveau club solide : pas d’erreurs tactiques grossières, jeu positionnel équilibré.',
      },
      hard: {
        name: 'Commandant Chen',
        title: 'Maître Régional',
        description: 'Niveau maître régional : vision tactique aiguisée et calcul en profondeur.',
      },
      expert: {
        name: 'Fairy-Stockfish 14',
        title: 'Grand Maître NNUE',
        description: 'Puissance maximale du réseau neuronal Fairy-Stockfish NNUE.',
      },
      custom: {
        name: 'Sur-Mesure',
        title: 'Personnalisé',
        description: 'Configuration sur-mesure personnalisée.',
      },
    },
  },
} satisfies TranslationDictionary;
