import { SupportedLanguage, LanguageInfo, TranslationDictionary } from './types';

export const SUPPORTED_LANGUAGES_INFO: Record<SupportedLanguage, LanguageInfo> = {
  fr: {
    code: 'fr',
    label: 'Français',
    englishLabel: 'French',
    flagAlt: 'Drapeau français',
  },
  en: {
    code: 'en',
    label: 'English',
    englishLabel: 'English',
    flagAlt: 'English flag',
  },
  de: {
    code: 'de',
    label: 'Deutsch',
    englishLabel: 'German',
    flagAlt: 'Deutsche Flagge',
  },
  es: {
    code: 'es',
    label: 'Español',
    englishLabel: 'Spanish',
    flagAlt: 'Bandera de España',
  },
  ru: {
    code: 'ru',
    label: 'Русский',
    englishLabel: 'Russian',
    flagAlt: 'Российский флаг',
  },
  'zh-CN': {
    code: 'zh-CN',
    label: '简体中文',
    englishLabel: 'Chinese (Simplified)',
    flagAlt: 'Simplified Chinese flag',
  },
  'zh-TW': {
    code: 'zh-TW',
    label: '繁體中文',
    englishLabel: 'Chinese (Traditional)',
    flagAlt: 'Traditional Chinese flag',
  },
  vi: {
    code: 'vi',
    label: 'Tiếng Việt',
    englishLabel: 'Vietnamese',
    flagAlt: 'Cờ Việt Nam',
  },
};

export const TRANSLATIONS: Record<SupportedLanguage, TranslationDictionary> = {
  fr: {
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
      speedFast: '0.6s (Rapide)',
      speedNormal: '1.2s (Normal)',
      speedSlow: '2.0s (Lent)',
      speedAnalysis: '3.0s (Analyse)',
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
            size: '1.6 Mo',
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
        sizeLabel: '4.9 Mo',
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
        bamboo: { name: 'Bambou Naturel' },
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
  },

  en: {
    languageName: 'English',
    header: {
      title: 'Xiangqi Forge',
      chineseSubtitle: '象棋分析器',
      description: 'Xiangqi Game Analyzer & Fairy-Stockfish WASM Engine',
      engineSettings: 'Engine Settings',
      loadPgn: 'Load PGN',
      language: 'Language',
      selectLanguage: 'Select language',
      theme: 'Theme',
      themeLight: 'Light',
      themeDark: 'Dark',
      themeSystem: 'System',
      selectTheme: 'Select theme',
    },
    gameHeader: {
      round: 'Round',
      redCamp: 'Red Side',
      blackCamp: 'Black Side',
      toMove: 'To Move',
      local: 'Local',
      remote: 'Cloud Remote',
      calculating: 'Analyzing...',
      idle: 'Idle',
      depth: 'Depth:',
      nps: 'Nps:',
      altLines: 'Alternative analysis lines',
      bestLine: 'Best line (PV):',
      configureEngine: 'Configure Stockfish engine settings',
    },
    gameControls: {
      firstMove: 'First move (Up Arrow)',
      prevMove: 'Previous move (Left Arrow)',
      play: 'Auto play (Space)',
      pause: 'Pause (Space)',
      nextMove: 'Next move (Right Arrow)',
      lastMove: 'Last move (Down Arrow)',
      flipBoard: 'Flip board (F)',
      flipTooltip: 'Flip board (Shortcut: F)',
      flipViewRed: 'Red View',
      flipViewBlack: 'Black View',
      speedTooltip: 'Auto-play playback speed',
      speedFast: '0.6s (Fast)',
      speedNormal: '1.2s (Normal)',
      speedSlow: '2.0s (Slow)',
      speedAnalysis: '3.0s (Analysis)',
      changeStyle: 'Change piece style',
      themeLabel: 'Theme',
      themeTooltip: 'Change board and piece theme (Chinese, Western, Fantasy, Custom)',
      themeChinese: 'Chinese',
      themeWxf: 'WXF',
      themeIcons: 'Icons',
      styleTraditional: 'Traditional',
      styleWestern: 'Westernized',
      styleIcons: 'Icons',
      shortcuts: 'Keyboard shortcuts',
      coordinatesLabel: 'Coordinates',
      showCoordinates: 'Show coordinates (rows/columns)',
      hideCoordinates: 'Hide coordinates (rows/columns)',
      soundOn: 'Sound',
      soundOff: 'Mute',
      soundEnabled: 'Sound enabled (Click to mute)',
      soundMuted: 'Sound muted (Click to unmute)',
    },
    moveHistory: {
      title: 'Move History',
      halfMoves: 'half-moves',
      startPos: 'Starting position',
      red: 'Red',
      black: 'Black',
      noMoves: 'No moves recorded',
    },
    evaluation: {
      title: 'Evaluation',
      equal: 'Equal',
      redAdvantage: 'Red Advantage',
      blackAdvantage: 'Black Advantage',
      mate: 'Mate',
      graphTitle: 'Evaluation History',
      advantageTooltip: 'Advantage evaluated by Fairy-Stockfish',
      moveLabel: 'Move',
    },
    pgnModal: {
      title: 'Load Xiangqi Game',
      description: 'Paste Xiangqi PGN text or drag & drop a .pgn file below.',
      dropzone: 'Drag and drop a PGN file or click to browse',
      dropzoneActive: 'Drop your file here...',
      browse: 'Browse files',
      acceptedFormats: 'Accepted formats: .pgn, .txt',
      orPaste: 'Or paste PGN / WXF / UCI notation directly:',
      placeholder: 'Paste your PGN here (e.g. tags [Event ...], WXF or UCI moves)...',
      sampleGames: 'Standard opening games & tactical problems:',
      selectSample: 'Select a sample game...',
      loadButton: 'Load Game',
      loadAndAnalyze: 'Load & Analyze',
      cancelButton: 'Cancel',
      errorTitle: 'Errors during PGN parsing:',
      samples: {
        danTiPaoTitle: 'Dan Ti Pao vs Zhong Pao',
        danTiPaoDesc: 'Classic central cannon opening vs single-horse defense',
        wangVsZhengTitle: 'Wang Tianyi vs Zheng Weitong',
        wangVsZhengDesc: 'Clash of world top grandmasters',
        tsumeTitle: 'Canonical Mate (Tsume)',
        tsumeDesc: 'Tactical FEN position with unstoppable checkmate sequence',
      },
    },
    engineModal: {
      headerTitle: '1. Engine Compute & Performance Settings ⚙️',
      headerSubtitle:
        'These settings directly control the raw power allocated to the engine and how it explores the move tree.',
      closeAriaLabel: 'Close dialog',
      resetSuccess: 'Settings successfully reset to defaults!',
      resetButtonTooltip: 'Restore recommended default settings',
      resetButton: 'Reset to default values',
      cancelButton: 'Cancel',
      applyButton: 'Apply Settings',
      multiPv: {
        title: 'Number of Analysis Lines (MultiPV)',
        badgeOne: 'line',
        badgeMultiple: 'lines',
        description:
          'Determines the number of alternative variations calculated simultaneously (typically 1 to 5 lines).',
        recommended: 'line (Recommended)',
        lineUnit: 'line',
        linesUnit: 'lines',
      },
      depth: {
        title: 'Calculation Depth (Search Depth)',
        unlimited: 'Unlimited (∞)',
        unit: 'half-moves',
        description:
          'Sets the maximum number of half-moves (or plies) calculated ahead (e.g. 18, 22, 26, 30 half-moves or unlimited depth).',
        defaultLabel: '18 (Default)',
      },
      searchTime: {
        title: 'Thinking Time per Move (Search Time)',
        infinite: 'Infinite (∞)',
        unitOne: 'second',
        unitMultiple: 'seconds',
        description:
          'Time limit granted to the engine on a given position (e.g. 4, 8, 12 seconds or infinite).',
        fastLabel: '2s (Fast)',
        defaultLabel: '4s (Default)',
        deepLabel: '12s (Deep)',
      },
      threads: {
        title: 'CPU Cores / Processors (Threads)',
        badgeOne: 'dedicated core',
        badgeMultiple: 'dedicated cores',
        description:
          'Number of CPU logical or physical cores dedicated to simultaneous calculation (typically 1 to 16 cores).',
        detectedHost: 'Detected host hardware:',
        logicalCores: 'logical cores',
        unitOne: 'core',
        unitMultiple: 'cores',
      },
      hash: {
        title: 'Allocated Memory / Hash Table (Hash Size)',
        unit: 'MB',
        description:
          'Amount of RAM reserved for storing previously evaluated positions to prevent redundant calculations (typically 16 MB to 1024 MB, up to 2048 MB).',
      },
      modes: {
        title: 'Engine Analysis Mode',
        description:
          'Select your analysis source: ultra-fast local engine, grandmaster neural network, world public ChessDB cloud, or custom remote API server.',
        fairyHceTitle: 'Fairy-Stockfish HCE',
        fairyHceBadge: 'Local (1.6 MB)',
        fairyHceDesc:
          'Built-in traditional algorithmic engine (Handcrafted Evaluation). Zero network, instant response, battery friendly.',
        fairyNnueTitle: 'Fairy-Stockfish NNUE',
        fairyNnueBadge: 'Local (~12 MB)',
        fairyNnueDesc:
          'Deep neural network trained specifically for Xiangqi. Maximum positional accuracy, 100% private in browser.',
        chessDbTitle: 'ChessDB Cloud',
        chessDbBadge: 'Public Cloud',
        chessDbDesc:
          'Global Xiangqi cloud database (chessdb.cn). Instant opening and endgame evaluations computed by supercomputers.',
        customApiTitle: 'Custom API',
        customApiBadge: 'Private Cloud',
        customApiDesc:
          'Offload evaluation to your own dedicated server or compute cluster via a configurable REST endpoint (POST /evaluate).',
        endpointLabel: 'Custom API Endpoint URL:',
        endpointPlaceholder: 'https://api.xiangqi-forge.app/engine/v1',
        chessDbNote:
          'Directly queries the free public chessdb.cn API. Millions of pre-calculated positions with zero device CPU load.',
        localPerformanceHint:
          'The settings below (CPU Threads, Hash RAM) fine-tune your local engine performance.',
        cloudPerformanceHint:
          'In cloud mode, calculations are executed remotely by dedicated servers.',
        notApplicableCloud: 'Not applicable in Cloud mode',
        serverManaged: 'Managed by remote server',
      },
      model: {
        title: 'Engine Model & Neural Network',
        description:
          'Selection of engine version and evaluation network size (e.g. Full 40 MB Stockfish NNUE, lightweight 7 MB version, or non-neural engines like Stockfish Classic HCE or Komodo).',
        models: {
          'stockfish-nnue-full': {
            name: 'Full Stockfish NNUE',
            badge: 'Recommended',
            size: '40 MB',
            description:
              'Complete 40 MB neural network for maximum tactical and strategic precision.',
          },
          'stockfish-nnue-light': {
            name: 'Lightweight Stockfish NNUE',
            badge: 'Fast',
            size: '7 MB',
            description:
              'Lightweight 7 MB version with lightning-fast loading and minimal memory footprint.',
          },
          'stockfish-classic-hce': {
            name: 'Stockfish Classic HCE',
            badge: 'Classic',
            size: '1.6 MB',
            description:
              'Traditional algorithmic engine without neural network (pure Handcrafted Evaluation).',
          },
          'komodo-xiangqi': {
            name: 'Komodo Xiangqi',
            badge: 'Positional',
            size: '15 MB',
            description:
              'Engine focused on pawn structure, positional play, and long-term piece coordination.',
          },
        },
      },
      compute: {
        title: 'Local vs Cloud Compute',
        description:
          "Toggle between computation run locally by your device's browser or offloaded to platform cloud servers.",
        localTitle: 'Local Compute (Browser / WASM)',
        localDesc:
          "Runs entirely on your machine's CPU cores with no internet connection required.",
        remoteTitle: 'Cloud Compute (Remote Server)',
        remoteDesc:
          'Offloads heavy analysis to high-frequency multi-core cloud servers on the platform.',
        endpointLabel: 'Remote API Endpoint URL:',
      },
      gplSource: {
        title: 'Engine Source Code & License',
        badge: 'GNU GPLv3',
        description:
          'Fairy-Stockfish is free software licensed under the GNU General Public License v3.0. In compliance with the GPLv3 license terms, the complete corresponding C++ source code, Xiangqi NNUE neural network weights, and WebAssembly compilation scripts are freely downloadable in ZIP format below.',
        downloadButton: 'Download Complete Source Code (ZIP)',
        zipTooltip: '.zip format (Compatible with all systems)',
        sizeLabel: '4.9 MB',
      },
    },
    themeModal: {
      title: 'Themes & Appearance',
      subtitle: 'Customize the appearance of the board and piece styles',
      selectTheme: 'Choose board and piece theme',
      dialogAria: 'Board and piece theme',
      close: 'Close',
      chinese: 'Chinese',
      personalized: 'Custom',
      chineseCategory: 'Chinese',
      westernCategory: 'Western',
      fantasyCategory: 'Fantasy',
      personalizedCategory: 'Custom',
      chineseHelp:
        'Harmonious sets inspired by classical aesthetics and Chinese imperial courts.',
      westernHelp:
        'Western themes adapted to international WXF notation, illustrated icons, and club boards.',
      fantasyHelp:
        'Creative themes and fantasy worlds: discover an original and playful artistic interpretation of Xiangqi.',
      personalizedHelp:
        'Freely compose your set: choose a theme for the board and a distinct theme for the pieces.',
      boardTheme: '1. Board Theme',
      pieceTheme: '2. Piece Theme',
      boardLabel: 'Board',
      piecesLabel: 'Pieces',
      personalizedActive: 'Active custom configuration',
      showCoordinates: 'Rank/file numbers',
      done: 'Apply & Close',
      styleChinese: 'Chinese Style',
      styleWestern: 'Western Style',
      styleFantasy: 'Fantasy Style',
      traditionalChars: 'Chinese Characters',
      wxfNotation: 'WXF Notation',
      childDrawing: "Child's Drawing",
      chessIcons: 'Chess Icons',
      presets: {
        'classic-wood': {
          name: 'Traditional Wood',
          description:
            'Warm wooden chessboard with traditionally engraved calligraphic pieces.',
          badge: 'Classic',
        },
        'ink-parchment': {
          name: 'Ink & Parchment',
          description:
            'Refined Chinese scholar atmosphere, antique paper and deep black calligraphy.',
          badge: 'Popular',
        },
        'imperial-jade': {
          name: 'Celadon Palace',
          description:
            'Imperial tender green jade setting with lacquered ivory pieces and golden highlights.',
          badge: 'Noble',
        },
        'bamboo-garden': {
          name: 'Bamboo Garden',
          description:
            'Golden bamboo board and light pieces for optimal visual clarity.',
          badge: '',
        },
        'red-lacquer': {
          name: 'Forbidden City',
          description:
            'Sumptuous cinnabar red and gold lacquer with contrasting imperial pieces.',
          badge: 'Prestige',
        },
        'western-club': {
          name: 'International WXF Club',
          description:
            'Official WXF notation on a modern tournament board, ideal for Western learners.',
          badge: 'Official WXF',
        },
        'slate-minimal': {
          name: 'Slate & Epoxy',
          description:
            'Contemporary minimalist design with volcanic stone tones and soft contrasts.',
          badge: 'Modern',
        },
        'chess-icons': {
          name: 'Hybrid Xiangqi',
          description:
            'Pieces represented by international Western chess icons for quick recognition.',
          badge: 'Accessible',
        },
        'walnut-deluxe': {
          name: 'Tournament Walnut',
          description:
            'Dark varnished walnut board with premium competition WXF pieces.',
          badge: 'Deluxe',
        },
        'child-drawing': {
          name: "Child's Drawing",
          description:
            'Joyful and naive world with colored pencils and markers, cut paper discs, and an illustrated river.',
          badge: 'Playful',
        },
      },
      boards: {
        'classic-wood': { name: 'Classic Wood' },
        bamboo: { name: 'Natural Bamboo' },
        'ink-parchment': { name: 'Parchment & Ink' },
        'imperial-jade': { name: 'Celadon Jade' },
        'red-lacquer': { name: 'Imperial Lacquer & Gold' },
        'tournament-green': { name: 'Tournament Club Green' },
        'slate-stone': { name: 'Mineral Slate' },
        'walnut-dark': { name: 'Dark Walnut & Boxwood' },
        'child-drawing-board': { name: "Child's Drawing" },
      },
      pieces: {
        'traditional-wood': { name: 'Engraved Wood Characters' },
        'traditional-ink': { name: 'Calligraphic Chinese Ink' },
        'traditional-jade': { name: 'Ivory & Jade' },
        'western-tokens': { name: 'Modern WXF Tokens' },
        'western-chess-icons': { name: 'Hybrid Chess Symbols' },
        'western-wood-wxf': { name: 'Tournament Boxwood WXF' },
        'child-drawing-pieces': { name: "Child's Drawing (Crayons)" },
      },
    },
    interruptModal: {
      title: 'Interrupt the current game?',
      description: 'A game is currently in progress. If you switch game modes, the current game will be interrupted and your progress will be lost.',
      targetModeLabel: 'Selected mode:',
      confirmButton: 'Interrupt & Switch',
      cancelButton: 'Keep Playing',
      warningNote: 'The board will be reset for the new mode.',
    },
  },

  de: {
    languageName: 'Deutsch',
    header: {
      title: 'Xiangqi Forge',
      chineseSubtitle: '象棋分析器',
      description: 'Xiangqi-Partieanalysator & Fairy-Stockfish WASM-Engine',
      engineSettings: 'Engine-Einstellungen',
      loadPgn: 'PGN laden',
      language: 'Sprache',
      selectLanguage: 'Sprache wählen',
      theme: 'Design',
      themeLight: 'Hell',
      themeDark: 'Dunkel',
      themeSystem: 'System',
      selectTheme: 'Design wählen',
    },
    gameHeader: {
      round: 'Runde',
      redCamp: 'Rote Seite',
      blackCamp: 'Schwarze Seite',
      toMove: 'Am Zug',
      local: 'Lokal',
      remote: 'Cloud Remote',
      calculating: 'Berechnung läuft...',
      idle: 'Bereit',
      depth: 'Tiefe:',
      nps: 'Knoten/s:',
      altLines: 'Alternative Analyselinien',
      bestLine: 'Beste Linie (PV):',
      configureEngine: 'Stockfish-Engine konfigurieren',
    },
    gameControls: {
      firstMove: 'Erster Zug (Pfeil nach oben)',
      prevMove: 'Vorheriger Zug (Pfeil nach links)',
      play: 'Automatische Wiedergabe (Leertaste)',
      pause: 'Pause (Leertaste)',
      nextMove: 'Nächster Zug (Pfeil nach rechts)',
      lastMove: 'Letzter Zug (Pfeil nach unten)',
      flipBoard: 'Brett drehen (F)',
      flipTooltip: 'Brett drehen (Tastenkürzel: F)',
      flipViewRed: 'Sicht Rot',
      flipViewBlack: 'Sicht Schwarz',
      speedTooltip: 'Geschwindigkeit der automatischen Wiedergabe',
      speedFast: '0.6s (Schnell)',
      speedNormal: '1.2s (Normal)',
      speedSlow: '2.0s (Langsam)',
      speedAnalysis: '3.0s (Analyse)',
      changeStyle: 'Figurenstil ändern',
      themeLabel: 'Design',
      themeTooltip:
        'Brett- und Figuren-Design ändern (Chinesisch, Westlich, Fantasie, Benutzerdefiniert)',
      themeChinese: 'Chinesisch',
      themeWxf: 'WXF',
      themeIcons: 'Piktogramme',
      styleTraditional: 'Traditionell',
      styleWestern: 'Verwestlicht',
      styleIcons: 'Piktogramme',
      shortcuts: 'Tastenkombinationen',
      coordinatesLabel: 'Koordinaten',
      showCoordinates: 'Koordinaten anzeigen (Zeilen/Spalten)',
      hideCoordinates: 'Koordinaten ausblenden (Zeilen/Spalten)',
      soundOn: 'Ton',
      soundOff: 'Stumm',
      soundEnabled: 'Ton aktiviert (Klicken zum Stummschalten)',
      soundMuted: 'Ton stummgeschaltet (Klicken zum Aktivieren)',
    },
    moveHistory: {
      title: 'Zugliste',
      halfMoves: 'Halbzüge',
      startPos: 'Ausgangsstellung',
      red: 'Rot',
      black: 'Schwarz',
      noMoves: 'Keine Züge vorhanden',
    },
    evaluation: {
      title: 'Bewertung',
      equal: 'Ausgeglichen',
      redAdvantage: 'Vorteil Rot',
      blackAdvantage: 'Vorteil Schwarz',
      mate: 'Matt',
      graphTitle: 'Bewertungsverlauf',
      advantageTooltip: 'Von Fairy-Stockfish berechneter Vorteil',
      moveLabel: 'Zug',
    },
    pgnModal: {
      title: 'Xiangqi-Partie laden',
      description: 'Fügen Sie Xiangqi-PGN-Text ein oder ziehen Sie eine .pgn-Datei hierher.',
      dropzone: 'PGN-Datei hier ablegen oder zum Durchsuchen klicken',
      dropzoneActive: 'Datei hier ablegen...',
      browse: 'Dateien durchsuchen',
      acceptedFormats: 'Akzeptierte Formate: .pgn, .txt',
      orPaste: 'Oder PGN- / WXF- / UCI-Notation direkt einfügen:',
      placeholder: 'PGN hier einfügen (z. B. Tags [Event ...], WXF- oder UCI-Züge)...',
      sampleGames: 'Typische Eröffnungspartien & taktische Probleme:',
      selectSample: 'Beispielpartie auswählen...',
      loadButton: 'Partie laden',
      loadAndAnalyze: 'Laden & Analysieren',
      cancelButton: 'Abbrechen',
      errorTitle: 'Fehler beim Analysieren der PGN:',
      samples: {
        danTiPaoTitle: 'Dan Ti Pao vs. Zhong Pao',
        danTiPaoDesc: 'Klassische Mittelkanonen-Eröffnung gegen einseitige Springerverteidigung',
        wangVsZhengTitle: 'Wang Tianyi vs. Zheng Weitong',
        wangVsZhengDesc: 'Spitzenduell weltbester Großmeister',
        tsumeTitle: 'Kanonisches Matt (Tsume)',
        tsumeDesc: 'Taktische FEN-Stellung mit unaufhaltsamer Mattfolge',
      },
    },
    engineModal: {
      headerTitle: '1. Rechen- und Leistungseinstellungen der Engine ⚙️',
      headerSubtitle:
        'Diese Einstellungen steuern direkt die der Engine zugewiesene Rechenleistung und wie sie den Zugbaum durchsucht.',
      closeAriaLabel: 'Dialog schließen',
      resetSuccess: 'Einstellungen erfolgreich auf Standardwerte zurückgesetzt!',
      resetButtonTooltip: 'Empfohlene Standardeinstellungen wiederherstellen',
      resetButton: 'Auf Standardwerte zurücksetzen',
      cancelButton: 'Abbrechen',
      applyButton: 'Einstellungen anwenden',
      multiPv: {
        title: 'Anzahl der Analyselinien (MultiPV)',
        badgeOne: 'Linie',
        badgeMultiple: 'Linien',
        description:
          'Bestimmt die Anzahl der gleichzeitig berechneten alternativen Varianten (üblicherweise 1 bis 5 Linien).',
        recommended: 'Linie (Empfohlen)',
        lineUnit: 'Linie',
        linesUnit: 'Linien',
      },
      depth: {
        title: 'Berechnungstiefe (Search Depth)',
        unlimited: 'Unbegrenzt (∞)',
        unit: 'Halbzüge',
        description:
          'Legt die maximale Anzahl der im Voraus berechneten Halbzüge (Plies) fest (z. B. 18, 22, 26, 30 Halbzüge oder unbegrenzte Tiefe).',
        defaultLabel: '18 (Standard)',
      },
      searchTime: {
        title: 'Bedenkzeit pro Zug (Search Time)',
        infinite: 'Unendlich (∞)',
        unitOne: 'Sekunde',
        unitMultiple: 'Sekunden',
        description:
          'Der Engine für eine gegebene Stellung zugestandene Zeitbegrenzung (z. B. 4, 8, 12 Sekunden oder unendlich).',
        fastLabel: '2s (Schnell)',
        defaultLabel: '4s (Standard)',
        deepLabel: '12s (Tief)',
      },
      threads: {
        title: 'CPU-Kerne / Prozessoren (Threads)',
        badgeOne: 'dedizierter Kern',
        badgeMultiple: 'dedizierte Kerne',
        description:
          'Anzahl der logischen oder physischen Prozessorkerne für parallele Berechnungen (üblicherweise 1 bis 16 Kerne).',
        detectedHost: 'Erkannte Host-Hardware:',
        logicalCores: 'logische Kerne',
        unitOne: 'Kern',
        unitMultiple: 'Kerne',
      },
      hash: {
        title: 'Zugewiesener Speicher / Hash-Tabelle (Hash Size)',
        unit: 'MB',
        description:
          'Größe des Arbeitsspeichers (RAM) zum Speichern bereits bewerteter Stellungen, um redundante Berechnungen zu vermeiden (üblicherweise 16 MB bis 1024 MB, bis zu 2048 MB).',
      },
      modes: {
        title: 'Engine-Analysemodus',
        description:
          'Wählen Sie die Rechenquelle: blitzschnelle lokale Engine, neuronales Großmeisternetzwerk, weltweite öffentliche ChessDB-Cloud oder benutzerdefinierte API.',
        fairyHceTitle: 'Fairy-Stockfish HCE',
        fairyHceBadge: 'Lokal (1,6 MB)',
        fairyHceDesc:
          'Eingebettete traditionelle algorithmische Bewertung (Handcrafted Evaluation). Kein Netzwerk nötig, akkuschonend und blitzschnell.',
        fairyNnueTitle: 'Fairy-Stockfish NNUE',
        fairyNnueBadge: 'Lokal (~12 MB)',
        fairyNnueDesc:
          'Tiefes neuronales Netzwerk für Xiangqi. Höchste taktische und positionelle Präzision, 100% autonom und vertraulich.',
        chessDbTitle: 'ChessDB Cloud',
        chessDbBadge: 'Öffentliche Cloud',
        chessDbDesc:
          'Weltweite Xiangqi-Cloud-Datenbank (chessdb.cn). Sofortige Eröffnungs- und Endspielbewertungen von Supercomputern.',
        customApiTitle: 'Benutzerdefinierte API',
        customApiBadge: 'Private Cloud',
        customApiDesc:
          'Lagern Sie die Analyse auf Ihren eigenen Server aus über einen konfigurierbaren REST-Endpunkt (POST /evaluate).',
        endpointLabel: 'Benutzerdefinierter API-Endpunkt (URL):',
        endpointPlaceholder: 'https://api.xiangqi-forge.app/engine/v1',
        chessDbNote:
          'Fragt direkt die kostenlose öffentliche chessdb.cn-API ab. Millionen vorberechneter Stellungen ohne lokale CPU-Last.',
        localPerformanceHint:
          'Die folgenden Einstellungen (Kerne, Hash-Speicher) optimieren die lokale Engine-Leistung.',
        cloudPerformanceHint:
          'Im Cloud-Modus wird die Berechnung remote von dedizierten Servern ausgeführt.',
        notApplicableCloud: 'Im Cloud-Modus nicht zutreffend',
        serverManaged: 'Vom Remote-Server verwaltet',
      },
      model: {
        title: 'Engine-Modell & Neuronales Netzwerk',
        description:
          'Auswahl der Engine-Version und der Größe des Bewertungsnetzwerks (z. B. vollständiges 40-MB-Stockfish-NNUE, 7-MB-Kompaktversion oder Engines ohne neuronales Netzwerk wie Stockfish Classic HCE oder Komodo).',
        models: {
          'stockfish-nnue-full': {
            name: 'Vollständiges Stockfish NNUE',
            badge: 'Empfohlen',
            size: '40 MB',
            description:
              'Vollständiges 40-MB-Neuronales-Netzwerk für maximale taktische und strategische Präzision.',
          },
          'stockfish-nnue-light': {
            name: 'Kompaktes Stockfish NNUE',
            badge: 'Schnell',
            size: '7 MB',
            description:
              'Schlanke 7-MB-Version mit blitzschneller Ladezeit und geringem Speicherbedarf.',
          },
          'stockfish-classic-hce': {
            name: 'Stockfish Classic HCE',
            badge: 'Klassisch',
            size: '1.6 MB',
            description:
              'Traditionelle algorithmische Engine ohne neuronales Netzwerk (reine handgefertigte Bewertung).',
          },
          'komodo-xiangqi': {
            name: 'Komodo Xiangqi',
            badge: 'Positionell',
            size: '15 MB',
            description:
              'Auf Bauernstruktur, Positionsspiel und langfristige Figurenkoordination ausgerichtete Engine.',
          },
        },
      },
      compute: {
        title: 'Lokale vs. Cloud-Berechnung',
        description:
          'Wechseln Sie zwischen der Berechnung auf Ihrem eigenen Gerät (Browser) oder der Auslagerung an Plattform-Server.',
        localTitle: 'Lokale Berechnung (Browser / WASM)',
        localDesc:
          'Wird vollständig auf den Kernen Ihres Computers ausgeführt, keine Internetverbindung erforderlich.',
        remoteTitle: 'Cloud-Berechnung (Remote-Server)',
        remoteDesc:
          'Lagert rechenintensive Analysen auf hochfrequente Multi-Core-Cloud-Server der Plattform aus.',
        endpointLabel: 'Remote-API-Endpunkt (URL):',
      },
      gplSource: {
        title: 'Engine-Quellcode & Lizenz',
        badge: 'GNU GPLv3',
        description:
          'Fairy-Stockfish ist freie Software unter der GNU General Public License v3.0. Gemäß den Lizenzbedingungen stehen der vollständige C++-Quellcode, die Xiangqi-NNUE-Netzwerkgewichte und die WebAssembly-Build-Skripte unten als ZIP-Archiv zum Download bereit.',
        downloadButton: 'Vollständigen Quellcode herunterladen (ZIP)',
        zipTooltip: '.zip-Format (Kompatibel mit allen Betriebssystemen)',
        sizeLabel: '4.9 MB',
      },
    },
    themeModal: {
      title: 'Designs & Erscheinungsbild',
      subtitle: 'Passen Sie das Erscheinungsbild des Bretts und den Stil der Spielfiguren an',
      selectTheme: 'Brett- und Figuren-Design auswählen',
      dialogAria: 'Brett- und Figuren-Design',
      close: 'Schließen',
      chinese: 'Chinesisch',
      personalized: 'Benutzerdefiniert',
      chineseCategory: 'Chinesisch',
      westernCategory: 'Westlich',
      fantasyCategory: 'Fantasie',
      personalizedCategory: 'Benutzerdefiniert',
      chineseHelp:
        'Harmonische Ensembles, inspiriert von klassischer Ästhetik und chinesischen Kaiserhöfen.',
      westernHelp:
        'Westliche Designs, abgestimmt auf internationale WXF-Notation, Bildsymbole und Vereinsbretter.',
      fantasyHelp:
        'Kreative Designs und Fantasiewelten: Entdecken Sie eine originelle und spielerische künstlerische Interpretation des Xiangqi.',
      personalizedHelp:
        'Stellen Sie Ihr Set frei zusammen: Wählen Sie ein Design für das Brett und ein separates Design für die Figuren.',
      boardTheme: '1. Brett-Design',
      pieceTheme: '2. Figuren-Design',
      boardLabel: 'Brett',
      piecesLabel: 'Figuren',
      personalizedActive: 'Benutzerdefinierte Konfiguration aktiv',
      showCoordinates: 'Zeilen-/Spaltennummern',
      done: 'Anwenden & Schließen',
      styleChinese: 'Chinesischer Stil',
      styleWestern: 'Westlicher Stil',
      styleFantasy: 'Fantasie-Stil',
      traditionalChars: 'Chinesische Schriftzeichen',
      wxfNotation: 'WXF-Notation',
      childDrawing: 'Kinderzeichnung',
      chessIcons: 'Schach-Symbole',
      presets: {
        'classic-wood': {
          name: 'Traditionelles Holz',
          description:
            'Warmes Holz-Schachbrett mit traditionell gravierten Kalligraphie-Figuren.',
          badge: 'Klassisch',
        },
        'ink-parchment': {
          name: 'Tusche & Pergament',
          description:
            'Gelehrten-Atmosphäre auf antikem Reispapier mit tiefschwarzer Tuschekalligraphie.',
          badge: 'Beliebt',
        },
        'imperial-jade': {
          name: 'Seladon-Palast',
          description:
            'Kaiserliches Jadegrün mit elfenbeinfarben lackierten Figuren und goldenen Akzenten.',
          badge: 'Edel',
        },
        'bamboo-garden': {
          name: 'Bambusgarten',
          description:
            'Goldenes Bambusbrett mit hellen Figuren für optimale Lesbarkeit der Züge.',
          badge: '',
        },
        'red-lacquer': {
          name: 'Verbotene Stadt',
          description:
            'Prachtvoller zinnoberroter Lack mit Goldverzierungen und kontrastreichen kaiserlichen Figuren.',
          badge: 'Prestige',
        },
        'western-club': {
          name: 'Internationaler WXF-Club',
          description:
            'Offizielle WXF-Notation auf modernem Turnierbrett, ideal für westliche Spieler.',
          badge: 'Offiziell WXF',
        },
        'slate-minimal': {
          name: 'Schiefer & Epoxid',
          description:
            'Zeitgenössisches minimalistisches Design in Vulkansteintönen und sanften Kontrasten.',
          badge: 'Modern',
        },
        'chess-icons': {
          name: 'Hybrid-Xiangqi',
          description:
            'Figuren mit vertrauten westlichen Schachsymbolen für schnelles Erkennen.',
          badge: 'Zugänglich',
        },
        'walnut-deluxe': {
          name: 'Turnier-Walnuss',
          description:
            'Dunkel lackiertes Walnussbrett mit erstklassigen WXF-Wettkampffiguren.',
          badge: 'Luxus',
        },
        'child-drawing': {
          name: 'Kinderzeichnung',
          description:
            'Fröhliche, naive Buntstift- und Filzstift-Welt mit Scherenschnitt-Papierscheiben und illustriertem Fluss.',
          badge: 'Spielerisch',
        },
      },
      boards: {
        'classic-wood': { name: 'Klassisches Holz' },
        bamboo: { name: 'Natürlicher Bambus' },
        'ink-parchment': { name: 'Pergament & Tusche' },
        'imperial-jade': { name: 'Seladon-Jade' },
        'red-lacquer': { name: 'Kaiserlack & Gold' },
        'tournament-green': { name: 'Turnier-Grün' },
        'slate-stone': { name: 'Mineralschiefer' },
        'walnut-dark': { name: 'Dunkelwalnuss & Buchsbaum' },
        'child-drawing-board': { name: 'Kinderzeichnung' },
      },
      pieces: {
        'traditional-wood': { name: 'Gravierte Holz-Schriftzeichen' },
        'traditional-ink': { name: 'Chinesische Tusch-Kalligraphie' },
        'traditional-jade': { name: 'Elfenbein & Jade' },
        'western-tokens': { name: 'Moderne WXF-Spielsteine' },
        'western-chess-icons': { name: 'Hybride Schachsymbole' },
        'western-wood-wxf': { name: 'WXF-Turnier-Buchsbaum' },
        'child-drawing-pieces': { name: 'Kinderzeichnung (Buntstifte)' },
      },
    },
    interruptModal: {
      title: 'Laufende Partie abbrechen?',
      description: 'Ein Spiel ist derzeit im Gange. Wenn Sie den Spielmodus wechseln, wird die aktuelle Partie abgebrochen und Ihr Fortschritt geht verloren.',
      targetModeLabel: 'Ausgewählter Modus:',
      confirmButton: 'Abbrechen & Wechseln',
      cancelButton: 'Weiterspielen',
      warningNote: 'Das Brett wird für den neuen Modus zurückgesetzt.',
    },
  },

  'zh-TW': {
    languageName: '繁體中文',
    header: {
      title: 'Xiangqi Forge',
      chineseSubtitle: '象棋分析器',
      description: '象棋對局分析器與 Fairy-Stockfish WASM 引擎',
      engineSettings: '引擎設定',
      loadPgn: '載入棋譜 (PGN)',
      language: '語言',
      selectLanguage: '選擇語言',
      theme: '主題',
      themeLight: '淺色',
      themeDark: '深色',
      themeSystem: '跟隨系統',
      selectTheme: '選擇主題',
    },
    gameHeader: {
      round: '回合',
      redCamp: '紅方',
      blackCamp: '黑方',
      toMove: '輪走',
      local: '本地',
      remote: '雲端',
      calculating: '計算中...',
      idle: '待機',
      depth: '深度:',
      nps: 'Nps:',
      altLines: '備選分析線',
      bestLine: '最佳路徑 (PV):',
      configureEngine: '設定 Stockfish 引擎參數',
    },
    gameControls: {
      firstMove: '第一步 (上箭頭)',
      prevMove: '上一步 (左箭頭)',
      play: '自動播放 (空白鍵)',
      pause: '暫停 (空白鍵)',
      nextMove: '下一步 (右箭頭)',
      lastMove: '最後一步 (下箭頭)',
      flipBoard: '旋轉棋盤 (F)',
      flipTooltip: '旋轉棋盤 (快捷鍵: F)',
      flipViewRed: '紅方視角',
      flipViewBlack: '黑方視角',
      speedTooltip: '自動播放速度',
      speedFast: '0.6秒 (快)',
      speedNormal: '1.2秒 (正常)',
      speedSlow: '2.0秒 (慢)',
      speedAnalysis: '3.0秒 (深入分析)',
      changeStyle: '更換棋子樣式',
      themeLabel: '主題',
      themeTooltip: '更改棋盤與棋子主題 (傳統中國風、西方國際、幻想風、自定義)',
      themeChinese: '中國風',
      themeWxf: 'WXF',
      themeIcons: '圖標',
      styleTraditional: '傳統風格',
      styleWestern: '西方國際風格',
      styleIcons: '圖標符號',
      shortcuts: '鍵盤快捷鍵',
      coordinatesLabel: '座標',
      showCoordinates: '顯示座標 (行/列)',
      hideCoordinates: '隱藏座標 (行/列)',
      soundOn: '聲音',
      soundOff: '靜音',
      soundEnabled: '聲音已開啟 (點擊以靜音)',
      soundMuted: '聲音已靜音 (點擊以開啟)',
    },
    moveHistory: {
      title: '著法列表',
      halfMoves: '半回合 (步)',
      startPos: '初始局面',
      red: '紅方',
      black: '黑方',
      noMoves: '尚無記錄著法',
    },
    evaluation: {
      title: '局面評估',
      equal: '均勢',
      redAdvantage: '紅優',
      blackAdvantage: '黑優',
      mate: '絕殺',
      graphTitle: '評估曲線走勢',
      advantageTooltip: 'Fairy-Stockfish 引擎計算之優勢分',
      moveLabel: '步數',
    },
    pgnModal: {
      title: '載入象棋棋譜',
      description: '在下方貼上 Xiangqi PGN 文字或拖放 .pgn 檔案。',
      dropzone: '拖放 PGN 檔案至此，或點擊瀏覽選取',
      dropzoneActive: '放開檔案以載入...',
      browse: '瀏覽檔案',
      acceptedFormats: '支援格式: .pgn, .txt',
      orPaste: '或直接貼上 PGN / WXF / UCI 著法記錄:',
      placeholder: '在此貼上您的 PGN (例如: [Event ...] 標籤、WXF 或 UCI 著法)...',
      sampleGames: '經典開局與排局名局:',
      selectSample: '選取示範對局...',
      loadButton: '載入棋譜',
      loadAndAnalyze: '載入並分析',
      cancelButton: '取消',
      errorTitle: '解析 PGN 時發生錯誤:',
      samples: {
        danTiPaoTitle: '單提炮 對 中炮',
        danTiPaoDesc: '中炮進攻對單提炮防守之經典佈局演練',
        wangVsZhengTitle: '王天一 對 鄭惟桐',
        wangVsZhengDesc: '頂尖特級大師巔峰對決',
        tsumeTitle: '經典排局殺法 (殘局妙著)',
        tsumeDesc: '包含不可阻擋殺法序列之戰術殘局 FEN',
      },
    },
    engineModal: {
      headerTitle: '1. 引擎運算與效能設定 ⚙️',
      headerSubtitle:
        '這些設定直接控制分配給引擎的運算效能，以及其探索著法樹的深度與廣度。',
      closeAriaLabel: '關閉對話框',
      resetSuccess: '已成功重設為預設參數！',
      resetButtonTooltip: '還原為推薦的預設設定',
      resetButton: '重設為預設值',
      cancelButton: '取消',
      applyButton: '套用設定',
      multiPv: {
        title: '多路分析線數 (MultiPV)',
        badgeOne: '條路徑',
        badgeMultiple: '條路徑',
        description:
          '設定同時計算並顯示的最佳著法變例數量 (通常為 1 至 5 條線)。',
        recommended: '條線 (推薦)',
        lineUnit: '條線',
        linesUnit: '條線',
      },
      depth: {
        title: '搜尋深度 (Search Depth)',
        unlimited: '無限制 (∞)',
        unit: '層 (半步)',
        description:
          '設定引擎前瞻計算的最大半步深度 (例如 18、22、26、30 層或無限制)。',
        defaultLabel: '18 (預設)',
      },
      searchTime: {
        title: '每步思考時間 (Search Time)',
        infinite: '無限 (∞)',
        unitOne: '秒',
        unitMultiple: '秒',
        description:
          '限制引擎在當前局面上的最大思考秒數 (例如 4、8、12 秒或無限)。',
        fastLabel: '2秒 (快速)',
        defaultLabel: '4秒 (預設)',
        deepLabel: '12秒 (深度)',
      },
      threads: {
        title: '運算核心數 (Threads)',
        badgeOne: '個專屬核心',
        badgeMultiple: '個專屬核心',
        description:
          '分配給引擎進行並行計算的 CPU 邏輯或實體核心數量 (通常為 1 至 16 核心)。',
        detectedHost: '偵測到主機硬體:',
        logicalCores: '個邏輯核心',
        unitOne: '核心',
        unitMultiple: '核心',
      },
      hash: {
        title: '置換表記憶體 (Hash Size)',
        unit: 'MB',
        description:
          '分配用於暫存已評估局面以避免重複計算的記憶體 (RAM) 容量 (通常為 16 MB 至 1024 MB，最高 2048 MB)。',
      },
      modes: {
        title: '引擎分析模式',
        description:
          '選取您的分析運算來源：超快速本地 WASM 引擎、特級大師級神經網路、ChessDB 全球雲端棋庫或自定義遠端 API 伺服器。',
        fairyHceTitle: 'Fairy-Stockfish HCE',
        fairyHceBadge: '本地 (1.6 MB)',
        fairyHceDesc:
          '內建傳統啟發式算法引擎 (Handcrafted Evaluation)。無需聯網、瞬間載入、極致省電。',
        fairyNnueTitle: 'Fairy-Stockfish NNUE',
        fairyNnueBadge: '本地 (~12 MB)',
        fairyNnueDesc:
          '專為象棋訓練的深度神經網路模型。具備極高戰術與大局觀準確度，瀏覽器內 100% 離線隱私保護。',
        chessDbTitle: 'ChessDB 雲端棋庫',
        chessDbBadge: '公共雲端',
        chessDbDesc:
          '全球頂尖象棋雲庫 (chessdb.cn)。瞬間獲取超級電腦算出的開局庫與殘局殘局庫。',
        customApiTitle: '自定義 API 伺服器',
        customApiBadge: '私有雲端',
        customApiDesc:
          '透過可配置的 REST 伺服器端點 (POST /evaluate) 將重度計算分載至您自建的高性能伺服器叢集。',
        endpointLabel: '自定義 API 端點 URL:',
        endpointPlaceholder: 'https://api.xiangqi-forge.app/engine/v1',
        chessDbNote:
          '直接查詢免費的 chessdb.cn 公共 API。數億個預先計算的精準局面，對本機 CPU 零負擔。',
        localPerformanceHint:
          '以下設定 (CPU 核心數、Hash 記憶體) 僅微調本地運算引擎之效能。',
        cloudPerformanceHint:
          '在雲端模式下，所有評估皆由遠端伺服器運算完成。',
        notApplicableCloud: '在雲端模式下不適用',
        serverManaged: '由遠端伺服器自動配置',
      },
      model: {
        title: '引擎模型與神經網路',
        description:
          '選取引擎版本與神經網路評估模型之大小 (例如完整 40 MB Stockfish NNUE、精簡 7 MB 版本、傳統純算法 HCE 或重視陣型的 Komodo)。',
        models: {
          'stockfish-nnue-full': {
            name: '完整版 Stockfish NNUE',
            badge: '推薦',
            size: '40 MB',
            description:
              '完整 40 MB 神經網路模型，提供極致戰術與局面掌控度。',
          },
          'stockfish-nnue-light': {
            name: '輕量版 Stockfish NNUE',
            badge: '極速',
            size: '7 MB',
            description:
              '精簡 7 MB 版本，載入極快且記憶體佔用極低。',
          },
          'stockfish-classic-hce': {
            name: '經典版 Stockfish HCE',
            badge: '經典',
            size: '1.6 MB',
            description:
              '傳統啟發式算法引擎 (純手工評估，不使用神經網絡)。',
          },
          'komodo-xiangqi': {
            name: 'Komodo 象棋',
            badge: '重視大局',
            size: '15 MB',
            description:
              '注重兵形結構、全局局面與子力長遠協同之引擎。',
          },
        },
      },
      compute: {
        title: '本地運算 vs 雲端運算',
        description:
          '在設備瀏覽器本地端運算與分載至雲端伺服器之間切換。',
        localTitle: '本地端運算 (瀏覽器 / WASM)',
        localDesc:
          '完全在您設備的 CPU 核心上執行，無需網路連線。',
        remoteTitle: '雲端伺服器運算',
        remoteDesc:
          '將重度深度運算分載至高效能多核心雲端伺服器。',
        endpointLabel: '遠端 API 端點 URL:',
      },
      gplSource: {
        title: '引擎原始碼與授權條款',
        badge: 'GNU GPLv3',
        description:
          'Fairy-Stockfish 是基於 GNU General Public License v3.0 授權條款發布的自由開源軟體。依據 GPLv3 授權規定，完整的 C++ 原始碼、象棋 NNUE 神經網絡權重檔案以及 WebAssembly 編譯腳本皆可於下方以 ZIP 封裝直接下載。',
        downloadButton: '下載完整引擎原始碼 (ZIP)',
        zipTooltip: '.zip 格式（全平台原生相容解壓）',
        sizeLabel: '4.9 MB',
      },
    },
    themeModal: {
      title: '棋盤主題與外觀風格',
      subtitle: '自定義棋盤材質與棋子雕刻樣式',
      selectTheme: '選擇棋盤與棋子主題',
      dialogAria: '棋盤與棋子主題',
      close: '關閉',
      chinese: '傳統風格',
      personalized: '自定義',
      chineseCategory: '傳統中國風',
      westernCategory: '西方國際風',
      fantasyCategory: '幻想創意風',
      personalizedCategory: '自由搭配',
      chineseHelp:
        '受古典美學與宮廷雅韻啟發的和諧雅致套裝。',
      westernHelp:
        '融合國際象棋聯合會 (WXF) 符號、國際象棋圖標與現代俱樂部棋盤。',
      fantasyHelp:
        '創意世界與趣味童真：探索象棋別具一格的藝術表現。',
      personalizedHelp:
        '自由搭配您的專屬棋具：棋盤與棋子材質可獨立自由選擇。',
      boardTheme: '1. 棋盤材質',
      pieceTheme: '2. 棋子材質',
      boardLabel: '棋盤',
      piecesLabel: '棋子',
      personalizedActive: '已啟用自定義組合',
      showCoordinates: '顯示行/列座標',
      done: '套用並關閉',
      styleChinese: '傳統中國風',
      styleWestern: '西方國際風',
      styleFantasy: '幻想創意風',
      traditionalChars: '中文字體',
      wxfNotation: 'WXF 國際符號',
      childDrawing: '童趣手繪',
      chessIcons: '國際象棋圖標',
      presets: {
        'classic-wood': {
          name: '經典實木',
          description:
            '溫潤實木棋盤搭配傳統精雕刻字棋子。',
          badge: '經典',
        },
        'ink-parchment': {
          name: '水墨宣紙',
          description:
            '文人雅致氣韻，古意宣紙底蘊與蒼勁墨色書法。',
          badge: '熱門',
        },
        'imperial-jade': {
          name: '青瓷宮廷',
          description:
            '御用溫潤青玉棋盤，搭配羊脂白玉棋子與燙金字樣。',
          badge: '尊貴',
        },
        'bamboo-garden': {
          name: '青竹幽徑',
          description:
            '天然楠竹棋盤與清爽棋子，視覺清新自然。',
          badge: '',
        },
        'red-lacquer': {
          name: '紫禁紅漆',
          description:
            '朱砂重漆與泥金邊線，展現皇家御製威嚴。',
          badge: '典藏',
        },
        'western-club': {
          name: '國際 WXF 俱樂部',
          description:
            '現代比賽棋盤標配官方 WXF 符號，適合國際棋友。',
          badge: '官方 WXF',
        },
        'slate-minimal': {
          name: '極簡岩板',
          description:
            '當代極簡火山岩質地，色調柔和現代。',
          badge: '現代',
        },
        'chess-icons': {
          name: '雙象混合象棋',
          description:
            '棋子融入西方國際象棋圖標，辨識直觀迅速。',
          badge: '普及',
        },
        'walnut-deluxe': {
          name: '大師胡桃木',
          description:
            '深色亮光胡桃木大賽棋盤與精選黃楊木棋子。',
          badge: '奢華',
        },
        'child-drawing': {
          name: '童趣手繪',
          description:
            '色彩繽紛的彩鉛蠟筆插畫風格，楚河漢界童趣盎然。',
          badge: '童趣',
        },
      },
      boards: {
        'classic-wood': { name: '經典原木棋盤' },
        bamboo: { name: '天然楠竹棋盤' },
        'ink-parchment': { name: '水墨宣紙棋盤' },
        'imperial-jade': { name: '青瓷碧玉棋盤' },
        'red-lacquer': { name: '宮廷硃砂金漆棋盤' },
        'tournament-green': { name: '大賽呢絨綠棋盤' },
        'slate-stone': { name: '礦物岩板棋盤' },
        'walnut-dark': { name: '深色胡桃木棋盤' },
        'child-drawing-board': { name: '童趣彩鉛手繪棋盤' },
      },
      pieces: {
        'traditional-wood': { name: '雕花實木漢字棋子' },
        'traditional-ink': { name: '水墨名家書法棋子' },
        'traditional-jade': { name: '羊脂白玉棋子' },
        'western-tokens': { name: '現代 WXF 符號棋子' },
        'western-chess-icons': { name: '西方國際象棋混合圖標' },
        'western-wood-wxf': { name: '黃楊木比賽 WXF 棋子' },
        'child-drawing-pieces': { name: '手繪蠟筆塗鴉棋子' },
      },
    },
    interruptModal: {
      title: '中斷當前進行中對局？',
      description:
        '當前有一盤對局正在進行中。如果切換遊戲模式，當前對局將會中斷，且您的對局進度將無法復原。',
      targetModeLabel: '選取的新模式：',
      confirmButton: '中斷並切換',
      cancelButton: '繼續當前對局',
      warningNote: '棋盤將會為新模式重新初始化。',
    },
  },

  'zh-CN': {
    languageName: '简体中文',
    header: {
      title: 'Xiangqi Forge',
      chineseSubtitle: '象棋分析器',
      description: '象棋对局分析器与 Fairy-Stockfish WASM 引擎',
      engineSettings: '引擎设置',
      loadPgn: '加载棋谱 (PGN)',
      language: '语言',
      selectLanguage: '选择语言',
      theme: '主题',
      themeLight: '浅色',
      themeDark: '深色',
      themeSystem: '跟随系统',
      selectTheme: '选择主题',
    },
    gameHeader: {
      round: '回合',
      redCamp: '红方',
      blackCamp: '黑方',
      toMove: '轮走',
      local: '本地',
      remote: '云端',
      calculating: '正在计算...',
      idle: '待机',
      depth: '深度:',
      nps: 'Nps:',
      altLines: '备选分析线',
      bestLine: '最佳路径 (PV):',
      configureEngine: '配置 Stockfish 引擎参数',
    },
    gameControls: {
      firstMove: '第一步 (上箭头)',
      prevMove: '上一步 (左箭头)',
      play: '自动播放 (空格键)',
      pause: '暂停 (空格键)',
      nextMove: '下一步 (右箭头)',
      lastMove: '最后一步 (下箭头)',
      flipBoard: '翻转棋盘 (F)',
      flipTooltip: '翻转棋盘 (快捷键: F)',
      flipViewRed: '红方视角',
      flipViewBlack: '黑方视角',
      speedTooltip: '自动播放速度',
      speedFast: '0.6秒 (快)',
      speedNormal: '1.2秒 (正常)',
      speedSlow: '2.0秒 (慢)',
      speedAnalysis: '3.0秒 (深度分析)',
      changeStyle: '更换棋子样式',
      themeLabel: '主题',
      themeTooltip: '更改棋盘与棋子主题 (中国传统、西方国际、奇幻风格、自定义)',
      themeChinese: '中国风',
      themeWxf: 'WXF',
      themeIcons: '图标',
      styleTraditional: '传统风格',
      styleWestern: '西方国际化',
      styleIcons: '图标符号',
      shortcuts: '键盘快捷键',
      coordinatesLabel: '坐标',
      showCoordinates: '显示坐标 (行/列)',
      hideCoordinates: '隐藏坐标 (行/列)',
      soundOn: '声音',
      soundOff: '静音',
      soundEnabled: '声音已开启 (点击以静音)',
      soundMuted: '声音已静音 (点击以开启)',
    },
    moveHistory: {
      title: '走法列表',
      halfMoves: '半回合 (步)',
      startPos: '初始局面',
      red: '红方',
      black: '黑方',
      noMoves: '暂无走法记录',
    },
    evaluation: {
      title: '局面评估',
      equal: '均势',
      redAdvantage: '红优',
      blackAdvantage: '黑优',
      mate: '绝杀',
      graphTitle: '评估走势曲线',
      advantageTooltip: 'Fairy-Stockfish 引擎计算的优势分值',
      moveLabel: '步数',
    },
    pgnModal: {
      title: '加载象棋棋谱',
      description: '在下方粘贴 Xiangqi PGN 文本或拖放 .pgn 文件。',
      dropzone: '拖放 PGN 文件至此，或点击浏览选择',
      dropzoneActive: '松开文件以加载...',
      browse: '浏览文件',
      acceptedFormats: '支持格式: .pgn, .txt',
      orPaste: '或直接粘贴 PGN / WXF / UCI 走法记录:',
      placeholder: '在此粘贴您的 PGN (例如: [Event ...] 标签、WXF 或 UCI 走法)...',
      sampleGames: '经典开局与排局名局:',
      selectSample: '选择示范对局...',
      loadButton: '加载棋谱',
      loadAndAnalyze: '加载并分析',
      cancelButton: '取消',
      errorTitle: '解析 PGN 时发生错误:',
      samples: {
        danTiPaoTitle: '单提炮 对 中炮',
        danTiPaoDesc: '中炮进打击单提炮防御之经典布局',
        wangVsZhengTitle: '王天一 对 郑惟桐',
        wangVsZhengDesc: '顶尖特级大师巅峰对决',
        tsumeTitle: '经典排局杀法 (残局妙手)',
        tsumeDesc: '包含不可阻挡连杀序列的战术残局 FEN',
      },
    },
    engineModal: {
      headerTitle: '1. 引擎计算与性能设置 ⚙️',
      headerSubtitle:
        '这些设置直接控制分配给引擎的计算算力，以及其探索走法树的方式。',
      closeAriaLabel: '关闭对话框',
      resetSuccess: '已成功恢复默认参数！',
      resetButtonTooltip: '恢复推荐的默认设置',
      resetButton: '重置为默认值',
      cancelButton: '取消',
      applyButton: '应用设置',
      multiPv: {
        title: '多路分析线数 (MultiPV)',
        badgeOne: '条路径',
        badgeMultiple: '条路径',
        description:
          '设定同时计算并展示的最佳变化分支数量 (通常为 1 至 5 条线)。',
        recommended: '条线 (推荐)',
        lineUnit: '条线',
        linesUnit: '条线',
      },
      depth: {
        title: '计算深度 (Search Depth)',
        unlimited: '无限制 (∞)',
        unit: '层 (半步)',
        description:
          '设定引擎向前推演的最大半步深度 (例如 18、22、26、30 层或无限制)。',
        defaultLabel: '18 (默认)',
      },
      searchTime: {
        title: '每步思考时间 (Search Time)',
        infinite: '无限 (∞)',
        unitOne: '秒',
        unitMultiple: '秒',
        description:
          '限定引擎在给定局面上的最大计算时间 (例如 4、8、12 秒或无限)。',
        fastLabel: '2秒 (快速)',
        defaultLabel: '4秒 (默认)',
        deepLabel: '12秒 (深度)',
      },
      threads: {
        title: '处理器核心数 (Threads)',
        badgeOne: '个专属核心',
        badgeMultiple: '个专属核心',
        description:
          '分配用于多线程并行计算的 CPU 逻辑或物理核心数 (通常为 1 至 16 核心)。',
        detectedHost: '检测到主机硬件:',
        logicalCores: '个逻辑核心',
        unitOne: '核心',
        unitMultiple: '核心',
      },
      hash: {
        title: '置换表内存 (Hash Size)',
        unit: 'MB',
        description:
          '分配用于缓存已评估局面的内存 (RAM) 容量，避免重复运算 (通常为 16 MB 至 1024 MB，最高 2048 MB)。',
      },
      modes: {
        title: '引擎分析模式',
        description:
          '选择您的算力来源：极速本地 WASM 引擎、特级大师级神经网络、ChessDB 全球云端棋库或自定义远程 API 服务器。',
        fairyHceTitle: 'Fairy-Stockfish HCE',
        fairyHceBadge: '本地 (1.6 MB)',
        fairyHceDesc:
          '内置传统启发式算法引擎 (Handcrafted Evaluation)。无需联网，瞬间载入，低能耗。',
        fairyNnueTitle: 'Fairy-Stockfish NNUE',
        fairyNnueBadge: '本地 (~12 MB)',
        fairyNnueDesc:
          '专为中国象棋训练的深度神经网络。战术与大局观精准度极高，浏览器内 100% 离线隐私保护。',
        chessDbTitle: 'ChessDB 云端棋库',
        chessDbBadge: '公共云端',
        chessDbDesc:
          '全球领先象棋云库 (chessdb.cn)。瞬间获取超级计算机计算的开局库与残局库。',
        customApiTitle: '自定义 API 服务器',
        customApiBadge: '私有云端',
        customApiDesc:
          '通过可配置的 REST 接口 (POST /evaluate) 将复杂计算卸载到您自建的高性能算力集群。',
        endpointLabel: '自定义 API 接口 URL:',
        endpointPlaceholder: 'https://api.xiangqi-forge.app/engine/v1',
        chessDbNote:
          '直接查询免费的 chessdb.cn 公共接口。包含数亿个预先计算的高精度局面，对本地 CPU 零负担。',
        localPerformanceHint:
          '以下设置 (CPU 核心数、Hash 内存) 用于微调本地引擎的计算性能。',
        cloudPerformanceHint:
          '在云端模式下，所有计算均由远程专用服务器执行。',
        notApplicableCloud: '在云端模式下不适用',
        serverManaged: '由远程服务器托管',
      },
      model: {
        title: '引擎模型与神经网络',
        description:
          '选择引擎版本及神经网络评估模型的大小 (例如完整 40 MB Stockfish NNUE、轻量 7 MB 版本、传统纯算法 HCE 或重视全局的 Komodo)。',
        models: {
          'stockfish-nnue-full': {
            name: '完整版 Stockfish NNUE',
            badge: '推荐',
            size: '40 MB',
            description:
              '完整 40 MB 神经网络模型，提供顶尖战术与局面判断力。',
          },
          'stockfish-nnue-light': {
            name: '轻量版 Stockfish NNUE',
            badge: '极速',
            size: '7 MB',
            description:
              '轻量 7 MB 版本，极速加载，内存占用极小。',
          },
          'stockfish-classic-hce': {
            name: '经典版 Stockfish HCE',
            badge: '经典',
            size: '1.6 MB',
            description:
              '纯传统算法引擎 (非神经网络，纯手工评估)。',
          },
          'komodo-xiangqi': {
            name: 'Komodo 象棋',
            badge: '阵型大局',
            size: '15 MB',
            description:
              '侧重兵型结构、全局局面与子力长远协同的引擎。',
          },
        },
      },
      compute: {
        title: '本地计算 vs 云端计算',
        description:
          '在设备浏览器本地计算与云端算力服务器之间切换。',
        localTitle: '本地计算 (浏览器 / WASM)',
        localDesc:
          '完全在您设备的 CPU 核心上运行，无需互联网连接。',
        remoteTitle: '云端计算 (远程服务器)',
        remoteDesc:
          '将深度重度计算卸载至平台高性能多核服务器。',
        endpointLabel: '远程 API 接口 URL:',
      },
      gplSource: {
        title: '引擎源代码与许可证',
        badge: 'GNU GPLv3',
        description:
          'Fairy-Stockfish 是基于 GNU General Public License v3.0 许可证发布的自由开源软件。根据 GPLv3 许可证要求，完整的 C++ 源代码、象棋 NNUE 神经网络权重文件以及 WebAssembly 编译脚本均可在下方以 ZIP 格式直接下载。',
        downloadButton: '下载完整引擎源代码 (ZIP)',
        zipTooltip: '.zip 格式（全平台原生直接解压）',
        sizeLabel: '4.9 MB',
      },
    },
    themeModal: {
      title: '主题与外观',
      subtitle: '自定义棋盘与棋子样式外观',
      selectTheme: '选择棋盘与棋子主题',
      dialogAria: '棋盘与棋子主题',
      close: '关闭',
      chinese: '中国风',
      personalized: '自定义',
      chineseCategory: '中国风',
      westernCategory: '西方',
      fantasyCategory: '奇幻',
      personalizedCategory: '自定义',
      chineseHelp:
        '受古典美学与中国宫廷意蕴启发的优雅套装。',
      westernHelp:
        '适配国际象棋联合会 (WXF) 记谱法、图标及俱乐部棋盘的西方主题。',
      fantasyHelp:
        '创意奇幻世界：探索象棋别具一格的趣味艺术表达。',
      personalizedHelp:
        '自由搭配：分别为棋盘和棋子选择不同主题。',
      boardTheme: '1. 棋盘主题',
      pieceTheme: '2. 棋子主题',
      boardLabel: '棋盘',
      piecesLabel: '棋子',
      personalizedActive: '当前自定义配置生效中',
      showCoordinates: '行/列坐标',
      done: '应用并关闭',
      styleChinese: '中国传统风格',
      styleWestern: '西方国际风格',
      styleFantasy: '奇幻风格',
      traditionalChars: '中文字符',
      wxfNotation: 'WXF 国际记谱',
      childDrawing: '童趣手绘',
      chessIcons: '国际象棋图标',
      presets: {
        'classic-wood': {
          name: '传统实木',
          description:
            '温润质感的木质棋盘搭配传统雕刻书法棋子。',
          badge: '经典',
        },
        'ink-parchment': {
          name: '水墨宣纸',
          description:
            '文人雅士风范，古雅宣纸与浓黑水墨书法。',
          badge: '热门',
        },
        'imperial-jade': {
          name: '青瓷宫廷',
          description:
            '典雅青翠玉石棋盘，配以象牙白棋子与金边点缀。',
          badge: '尊荣',
        },
        'bamboo-garden': {
          name: '清雅竹林',
          description:
            '金黄楠竹棋盘与浅色棋子，提供出色的视觉清晰度。',
          badge: '',
        },
        'red-lacquer': {
          name: '紫禁红漆',
          description:
            '华贵朱红金漆，彰显皇家典范。',
          badge: '典藏',
        },
        'western-club': {
          name: '国际 WXF 俱乐部',
          description:
            '现代比赛棋盘配官方 WXF 记谱，适合西方象棋爱好者。',
          badge: '官方 WXF',
        },
        'slate-minimal': {
          name: '极简板岩',
          description:
            '当代极简主义风格，火山岩质感与柔和对比。',
          badge: '现代',
        },
        'chess-icons': {
          name: '混合象棋',
          description:
            '以国际象棋通用图标表示棋子，直观易认。',
          badge: '易上手',
        },
        'walnut-deluxe': {
          name: '大师胡桃木',
          description:
            '深色胡桃木棋盘搭配高级比赛 WXF 棋子。',
          badge: '奢华',
        },
        'child-drawing': {
          name: '童趣手绘',
          description:
            '彩色铅笔与马克笔手绘风格，活泼可爱。',
          badge: '趣味',
        },
      },
      boards: {
        'classic-wood': { name: '经典实木棋盘' },
        bamboo: { name: '天然楠竹棋盘' },
        'ink-parchment': { name: '水墨宣纸棋盘' },
        'imperial-jade': { name: '青瓷玉石棋盘' },
        'red-lacquer': { name: '宫廷朱红金漆棋盘' },
        'tournament-green': { name: '比赛俱乐部绿呢棋盘' },
        'slate-stone': { name: '矿物板岩棋盘' },
        'walnut-dark': { name: '深色胡桃木棋盘' },
        'child-drawing-board': { name: '童趣手绘棋盘' },
      },
      pieces: {
        'traditional-wood': { name: '实木雕刻汉字棋子' },
        'traditional-ink': { name: '水墨名家书法棋子' },
        'traditional-jade': { name: '羊脂白玉棋子' },
        'western-tokens': { name: '现代 WXF 符号棋子' },
        'western-chess-icons': { name: '国际象棋混合图标' },
        'western-wood-wxf': { name: '比赛黄杨木 WXF 棋子' },
        'child-drawing-pieces': { name: '彩色蜡笔涂鸦棋子' },
      },
    },
    interruptModal: {
      title: '中断当前对局？',
      description:
        '当前有一盘对局正在进行中。如果切换游戏模式，当前对局将被中断，您的对局进度将会丢失。',
      targetModeLabel: '选中的新模式：',
      confirmButton: '中断并切换',
      cancelButton: '继续对局',
      warningNote: '棋盘将为新模式重置。',
    },
  },

  vi: {
    languageName: 'Tiếng Việt',
    header: {
      title: 'Xiangqi Forge',
      chineseSubtitle: '象棋分析器',
      description: 'Trình phân tích ván cờ tướng & Động cơ Fairy-Stockfish WASM',
      engineSettings: 'Cài đặt động cơ',
      loadPgn: 'Tải PGN',
      language: 'Ngôn ngữ',
      selectLanguage: 'Chọn ngôn ngữ',
      theme: 'Giao diện',
      themeLight: 'Sáng',
      themeDark: 'Tối',
      themeSystem: 'Hệ thống',
      selectTheme: 'Chọn giao diện',
    },
    gameHeader: {
      round: 'Vòng',
      redCamp: 'Bên Đỏ',
      blackCamp: 'Bên Đen',
      toMove: 'Lượt đi',
      local: 'Cục bộ',
      remote: 'Đám mây',
      calculating: 'Đang tính toán...',
      idle: 'Chờ',
      depth: 'Độ sâu:',
      nps: 'Nps:',
      altLines: 'Các biến phân tích phụ',
      bestLine: 'Biến tối ưu (PV):',
      configureEngine: 'Cấu hình thông số động cơ Stockfish',
    },
    gameControls: {
      firstMove: 'Nước đầu tiên (Mũi tên lên)',
      prevMove: 'Nước trước (Mũi tên trái)',
      play: 'Tự động phát (Phím cách)',
      pause: 'Tạm dừng (Phím cách)',
      nextMove: 'Nước tiếp theo (Mũi tên phải)',
      lastMove: 'Nước cuối cùng (Mũi tên xuống)',
      flipBoard: 'Xoay bàn cờ (F)',
      flipTooltip: 'Xoay bàn cờ (Phím tắt: F)',
      flipViewRed: 'Góc nhìn Đỏ',
      flipViewBlack: 'Góc nhìn Đen',
      speedTooltip: 'Tốc độ phát lại tự động',
      speedFast: '0.6s (Nhanh)',
      speedNormal: '1.2s (Bình thường)',
      speedSlow: '2.0s (Chậm)',
      speedAnalysis: '3.0s (Phân tích)',
      changeStyle: 'Đổi kiểu quân cờ',
      themeLabel: 'Chủ đề',
      themeTooltip: 'Đổi chủ đề bàn cờ và quân cờ (Truyền thống, Phương Tây, Kỳ ảo, Tùy chỉnh)',
      themeChinese: 'Truyền thống',
      themeWxf: 'WXF',
      themeIcons: 'Biểu tượng',
      styleTraditional: 'Truyền thống',
      styleWestern: 'Phương Tây',
      styleIcons: 'Biểu tượng',
      shortcuts: 'Phím tắt bàn phím',
      coordinatesLabel: 'Tọa độ',
      showCoordinates: 'Hiện tọa độ (hàng/cột)',
      hideCoordinates: 'Ẩn tọa độ (hàng/cột)',
      soundOn: 'Âm thanh',
      soundOff: 'Tắt tiếng',
      soundEnabled: 'Âm thanh bật (Nhấp để tắt)',
      soundMuted: 'Âm thanh tắt (Nhấp để bật)',
    },
    moveHistory: {
      title: 'Biên bản nước đi',
      halfMoves: 'nửa nước',
      startPos: 'Thế cờ ban đầu',
      red: 'Đỏ',
      black: 'Đen',
      noMoves: 'Chưa có nước đi nào',
    },
    evaluation: {
      title: 'Đánh giá thế cờ',
      equal: 'Cân bằng',
      redAdvantage: 'Đỏ ưu thế',
      blackAdvantage: 'Đen ưu thế',
      mate: 'Chiếu bí',
      graphTitle: 'Biểu đồ đánh giá',
      advantageTooltip: 'Điểm ưu thế tính toán bởi Fairy-Stockfish',
      moveLabel: 'Nước',
    },
    pgnModal: {
      title: 'Tải ván cờ tướng',
      description: 'Dán văn bản PGN cờ tướng hoặc kéo thả tệp .pgn vào bên dưới.',
      dropzone: 'Kéo và thả tệp PGN hoặc nhấp để duyệt',
      dropzoneActive: 'Thả tệp vào đây...',
      browse: 'Duyệt tệp tin',
      acceptedFormats: 'Định dạng hỗ trợ: .pgn, .txt',
      orPaste: 'Hoặc dán trực tiếp ký hiệu PGN / WXF / UCI:',
      placeholder: 'Dán mã PGN của bạn vào đây (ví dụ: thẻ [Event ...], nước đi WXF hoặc UCI)...',
      sampleGames: 'Ván cờ khai cuộc tiêu chuẩn & thế cờ thế:',
      selectSample: 'Chọn một ván cờ mẫu...',
      loadButton: 'Tải ván cờ',
      loadAndAnalyze: 'Tải & Phân tích',
      cancelButton: 'Hủy bỏ',
      errorTitle: 'Lỗi khi phân tích PGN:',
      samples: {
        danTiPaoTitle: 'Đơn Đề Pháo đối Trung Pháo',
        danTiPaoDesc: 'Khai cuộc kinh điển Pháo đầu công phá Đơn đề mã phòng thủ',
        wangVsZhengTitle: 'Vương Thiên Nhất vs Trịnh Duy Đồng',
        wangVsZhengDesc: 'Trận đỉnh cao giữa hai đại cao thủ cờ tướng thế giới',
        tsumeTitle: 'Sát cục kinh điển (Cờ tàn nghệ thuật)',
        tsumeDesc: 'Thế cờ FEN chiến thuật với chuỗi nước chiếu bí không thể cản phá',
      },
    },
    engineModal: {
      headerTitle: '1. Cài đặt hiệu năng & tính toán của động cơ ⚙️',
      headerSubtitle:
        'Các thông số này trực tiếp điều khiển sức mạnh phần cứng cấp cho động cơ và cách duyệt cây nước đi.',
      closeAriaLabel: 'Đóng hộp thoại',
      resetSuccess: 'Đã khôi phục cài đặt mặc định thành công!',
      resetButtonTooltip: 'Khôi phục các cài đặt mặc định khuyến nghị',
      resetButton: 'Đặt lại về giá trị mặc định',
      cancelButton: 'Hủy bỏ',
      applyButton: 'Áp dụng cài đặt',
      multiPv: {
        title: 'Số biến phân tích đồng thời (MultiPV)',
        badgeOne: 'biến',
        badgeMultiple: 'biến',
        description:
          'Xác định số lượng biến thể thay thế được tính toán đồng thời (thường từ 1 đến 5 biến).',
        recommended: 'biến (Khuyến nghị)',
        lineUnit: 'biến',
        linesUnit: 'biến',
      },
      depth: {
        title: 'Độ sâu tính toán (Search Depth)',
        unlimited: 'Không giới hạn (∞)',
        unit: 'nửa nước',
        description:
          'Đặt số nửa nước tối đa được tính toán trước (ví dụ 18, 22, 26, 30 nước hoặc vô hạn).',
        defaultLabel: '18 (Mặc định)',
      },
      searchTime: {
        title: 'Thời gian suy nghĩ mỗi nước (Search Time)',
        infinite: 'Vô hạn (∞)',
        unitOne: 'giây',
        unitMultiple: 'giây',
        description:
          'Giới hạn thời gian cấp cho động cơ trên một thế cờ nhất định (ví dụ 4, 8, 12 giây hoặc vô hạn).',
        fastLabel: '2s (Nhanh)',
        defaultLabel: '4s (Mặc định)',
        deepLabel: '12s (Sâu)',
      },
      threads: {
        title: 'Số luồng / nhân vi xử lý (Threads)',
        badgeOne: 'nhân riêng biệt',
        badgeMultiple: 'nhân riêng biệt',
        description:
          'Số lượng nhân CPU logic hoặc vật lý dành riêng cho việc tính toán song song (thường từ 1 đến 16 nhân).',
        detectedHost: 'Phần cứng máy chủ phát hiện:',
        logicalCores: 'nhân logic',
        unitOne: 'nhân',
        unitMultiple: 'nhân',
      },
      hash: {
        title: 'Bộ nhớ bảng băm / RAM (Hash Size)',
        unit: 'MB',
        description:
          'Dung lượng RAM dành riêng để lưu trữ các thế cờ đã đánh giá nhằm tránh tính toán trùng lặp (thường từ 16 MB đến 1024 MB, lên đến 2048 MB).',
      },
      modes: {
        title: 'Chế độ phân tích của động cơ',
        description:
          'Chọn nguồn tính toán: động cơ WASM cục bộ siêu nhanh, mạng nơ-ron đại kiện tướng, kho cờ đám mây ChessDB hoặc máy chủ API từ xa tùy chỉnh.',
        fairyHceTitle: 'Fairy-Stockfish HCE',
        fairyHceBadge: 'Cục bộ (1.6 MB)',
        fairyHceDesc:
          'Thuật toán đánh giá truyền thống tích hợp (Handcrafted Evaluation). Hoàn toàn ngoại tuyến, tức thì và tiết kiệm pin.',
        fairyNnueTitle: 'Fairy-Stockfish NNUE',
        fairyNnueBadge: 'Cục bộ (~12 MB)',
        fairyNnueDesc:
          'Mạng nơ-ron sâu được huấn luyện riêng cho Cờ tướng. Độ chính xác chiến thuật và vị trí cao nhất, 100% riêng tư trong trình duyệt.',
        chessDbTitle: 'Đám mây ChessDB',
        chessDbBadge: 'Đám mây công cộng',
        chessDbDesc:
          'Kho cờ đám mây thế giới (chessdb.cn). Đánh giá khai cuộc và tàn cuộc tức thì từ siêu máy tính.',
        customApiTitle: 'API tùy chỉnh',
        customApiBadge: 'Đám mây riêng',
        customApiDesc:
          'Chuyển tải tính toán nặng sang máy chủ hoặc cụm tính toán chuyên dụng của riêng bạn qua cổng REST (POST /evaluate).',
        endpointLabel: 'URL cổng API tùy chỉnh:',
        endpointPlaceholder: 'https://api.xiangqi-forge.app/engine/v1',
        chessDbNote:
          'Truy vấn trực tiếp API công cộng miễn phí chessdb.cn. Hàng triệu thế cờ đã tính sẵn mà không tốn CPU thiết bị.',
        localPerformanceHint:
          'Các cài đặt bên dưới (Số luồng CPU, Bộ nhớ Hash) dùng để tinh chỉnh hiệu suất động cơ cục bộ.',
        cloudPerformanceHint:
          'Ở chế độ đám mây, các phép tính được thực hiện từ xa trên các máy chủ chuyên dụng.',
        notApplicableCloud: 'Không áp dụng ở chế độ Đám mây',
        serverManaged: 'Do máy chủ từ xa quản lý',
      },
      model: {
        title: 'Mô hình động cơ & Mạng nơ-ron',
        description:
          'Lựa chọn phiên bản động cơ và kích thước mạng đánh giá (ví dụ Stockfish NNUE 40 MB đầy đủ, bản 7 MB rút gọn, HCE cổ điển hoặc Komodo).',
        models: {
          'stockfish-nnue-full': {
            name: 'Stockfish NNUE đầy đủ',
            badge: 'Khuyến nghị',
            size: '40 MB',
            description:
              'Mạng nơ-ron hoàn chỉnh 40 MB cho độ chính xác chiến thuật và chiến lược tối đa.',
          },
          'stockfish-nnue-light': {
            name: 'Stockfish NNUE rút gọn',
            badge: 'Nhanh',
            size: '7 MB',
            description:
              'Phiên bản nhẹ 7 MB tải cực nhanh với mức tiêu thụ bộ nhớ tối thiểu.',
          },
          'stockfish-classic-hce': {
            name: 'Stockfish Cổ điển HCE',
            badge: 'Cổ điển',
            size: '1.6 MB',
            description:
              'Động cơ thuật toán truyền thống không dùng mạng nơ-ron (thuần đánh giá thủ công).',
          },
          'komodo-xiangqi': {
            name: 'Komodo Cờ tướng',
            badge: 'Thế trận',
            size: '15 MB',
            description:
              'Động cơ tập trung vào cấu trúc chốt, thế trận và phối hợp quân dài hạn.',
          },
        },
      },
      compute: {
        title: 'Tính toán cục bộ vs Đám mây',
        description:
          'Chuyển đổi giữa tính toán cục bộ trên trình duyệt thiết bị hoặc chuyển tải lên máy chủ đám mây.',
        localTitle: 'Tính toán cục bộ (Trình duyệt / WASM)',
        localDesc:
          'Chạy hoàn toàn trên các nhân CPU của thiết bị mà không cần kết nối internet.',
        remoteTitle: 'Tính toán đám mây (Máy chủ từ xa)',
        remoteDesc:
          'Chuyển các phân tích nặng sang máy chủ đám mây đa nhân tần số cao.',
        endpointLabel: 'URL cổng API từ xa:',
      },
      gplSource: {
        title: 'Mã nguồn động cơ & Giấy phép',
        badge: 'GNU GPLv3',
        description:
          'Fairy-Stockfish là phần mềm tự do theo giấy phép GNU General Public License v3.0. Tuân theo các điều khoản của GPLv3, toàn bộ mã nguồn C++, trọng số mạng nơ-ron Xiangqi NNUE và tập lệnh biên dịch WebAssembly có thể tải xuống bên dưới ở định dạng ZIP.',
        downloadButton: 'Tải xuống mã nguồn đầy đủ (ZIP)',
        zipTooltip: 'Định dạng .zip (Tương thích với mọi hệ điều hành)',
        sizeLabel: '4.9 MB',
      },
    },
    themeModal: {
      title: 'Chủ đề & Giao diện',
      subtitle: 'Tùy chỉnh diện mạo bàn cờ và kiểu dáng quân cờ',
      selectTheme: 'Chọn chủ đề bàn cờ và quân cờ',
      dialogAria: 'Chủ đề bàn cờ và quân cờ',
      close: 'Đóng',
      chinese: 'Truyền thống',
      personalized: 'Tùy biến',
      chineseCategory: 'Truyền thống Á Đông',
      westernCategory: 'Phương Tây',
      fantasyCategory: 'Kỳ ảo',
      personalizedCategory: 'Tùy chỉnh',
      chineseHelp:
        'Bộ cờ hài hòa lấy cảm hứng từ mỹ thuật cổ điển và hoàng cung phương Đông.',
      westernHelp:
        'Chủ đề phương Tây phù hợp với ký hiệu quốc tế WXF, biểu tượng minh họa và bàn cờ câu lạc bộ.',
      fantasyHelp:
        'Các chủ đề sáng tạo và thế giới kỳ ảo: khám phá nét nghệ thuật độc đáo và vui tươi của cờ tướng.',
      personalizedHelp:
        'Tự do phối hợp bộ cờ: chọn một chủ đề cho bàn cờ và một chủ đề riêng cho quân cờ.',
      boardTheme: '1. Chủ đề Bàn cờ',
      pieceTheme: '2. Chủ đề Quân cờ',
      boardLabel: 'Bàn cờ',
      piecesLabel: 'Quân cờ',
      personalizedActive: 'Cấu hình tùy biến đang hoạt động',
      showCoordinates: 'Số hàng/cột tọa độ',
      done: 'Áp dụng & Đóng',
      styleChinese: 'Phong cách Á Đông',
      styleWestern: 'Phong cách Phương Tây',
      styleFantasy: 'Phong cách Kỳ ảo',
      traditionalChars: 'Chữ Hán truyền thống',
      wxfNotation: 'Ký hiệu quốc tế WXF',
      childDrawing: 'Tranh vẽ thiếu nhi',
      chessIcons: 'Biểu tượng cờ vua',
      presets: {
        'classic-wood': {
          name: 'Gỗ truyền thống',
          description:
            'Bàn cờ gỗ ấm áp với quân cờ khắc chữ thư pháp truyền thống.',
          badge: 'Kinh điển',
        },
        'ink-parchment': {
          name: 'Mực tàu & Giấy điệp',
          description:
            'Không gian thư pháp trang nhã, giấy cổ và nét mực đen tuyền.',
          badge: 'Ưa chuộng',
        },
        'imperial-jade': {
          name: 'Ngọc bích Hoàng cung',
          description:
            'Khung ngọc bích thanh tao với quân cờ sơn ngà điểm vàng.',
          badge: 'Cao quý',
        },
        'bamboo-garden': {
          name: 'Vườn trúc',
          description:
            'Bàn cờ tre vàng sáng và quân cờ thanh thoát tạo độ rõ nét tối đa.',
          badge: '',
        },
        'red-lacquer': {
          name: 'Sơn mài Tử Cấm Thành',
          description:
            'Sơn mài đỏ chu sa lộng lẫy và viền vàng vương giả.',
          badge: 'Đẳng cấp',
        },
        'western-club': {
          name: 'Câu lạc bộ WXF Quốc tế',
          description:
            'Ký hiệu WXF chính thức trên bàn cờ thi đấu hiện đại, lý tưởng cho người mới học.',
          badge: 'Chuẩn WXF',
        },
        'slate-minimal': {
          name: 'Đá phiến tối giản',
          description:
            'Thiết kế tối giản hiện đại với tông đá núi lửa và độ tương phản dịu mắt.',
          badge: 'Hiện đại',
        },
        'chess-icons': {
          name: 'Cờ tướng lai Cờ vua',
          description:
            'Quân cờ được biểu thị bằng biểu tượng cờ vua phương Tây giúp nhận biết nhanh chóng.',
          badge: 'Dễ nhận biết',
        },
        'walnut-deluxe': {
          name: 'Gỗ óc chó thi đấu',
          description:
            'Bàn cờ gỗ óc chó đánh vecni sẫm màu với quân cờ WXF cao cấp.',
          badge: 'Sang trọng',
        },
        'child-drawing': {
          name: 'Nét vẽ trẻ thơ',
          description:
            'Thế giới vui tươi ngây thơ với bút chì màu, sáp màu và dòng sông minh họa ngộ nghĩnh.',
          badge: 'Vui nhộn',
        },
      },
      boards: {
        'classic-wood': { name: 'Gỗ cổ điển' },
        bamboo: { name: 'Tre tự nhiên' },
        'ink-parchment': { name: 'Giấy cổ & Mực nho' },
        'imperial-jade': { name: 'Ngọc bích Cung đình' },
        'red-lacquer': { name: 'Sơn mài Chu sa & Vàng' },
        'tournament-green': { name: 'Xanh nỉ Thi đấu' },
        'slate-stone': { name: 'Đá phiến khoáng' },
        'walnut-dark': { name: 'Gỗ óc chó sẫm' },
        'child-drawing-board': { name: 'Tranh vẽ trẻ thơ' },
      },
      pieces: {
        'traditional-wood': { name: 'Chữ Hán khắc gỗ' },
        'traditional-ink': { name: 'Thư pháp Mực tàu' },
        'traditional-jade': { name: 'Ngà voi & Ngọc bích' },
        'western-tokens': { name: 'Ký hiệu WXF Hiện đại' },
        'western-chess-icons': { name: 'Biểu tượng Cờ vua lai' },
        'western-wood-wxf': { name: 'Gỗ hoàng dương WXF Thi đấu' },
        'child-drawing-pieces': { name: 'Bút sáp màu Trẻ thơ' },
      },
    },
    interruptModal: {
      title: 'Ngắt ván cờ hiện tại?',
      description:
        'Một ván cờ hiện đang diễn ra. Nếu bạn chuyển chế độ chơi, ván cờ hiện tại sẽ bị ngắt và tiến trình của bạn sẽ bị mất.',
      targetModeLabel: 'Chế độ mới đã chọn:',
      confirmButton: 'Ngắt và chuyển đổi',
      cancelButton: 'Tiếp tục ván chơi',
      warningNote: 'Bàn cờ sẽ được khởi tạo lại cho chế độ mới.',
    },
  },

  es: {
    languageName: 'Español',
    header: {
      title: 'Xiangqi Forge',
      chineseSubtitle: '象棋分析器',
      description: 'Analizador de partidas de Xiangqi & Motor Fairy-Stockfish WASM',
      engineSettings: 'Ajustes del motor',
      loadPgn: 'Cargar PGN',
      language: 'Idioma',
      selectLanguage: 'Seleccionar idioma',
      theme: 'Tema',
      themeLight: 'Claro',
      themeDark: 'Oscuro',
      themeSystem: 'Sistema',
      selectTheme: 'Seleccionar tema',
    },
    gameHeader: {
      round: 'Ronda',
      redCamp: 'Bando Rojo',
      blackCamp: 'Bando Negro',
      toMove: 'Turno',
      local: 'Local',
      remote: 'Nube remota',
      calculating: 'Calculando...',
      idle: 'En espera',
      depth: 'Prof:',
      nps: 'Nps:',
      altLines: 'Líneas de análisis alternativas',
      bestLine: 'Mejor línea (PV):',
      configureEngine: 'Configurar parámetros del motor Stockfish',
    },
    gameControls: {
      firstMove: 'Primer movimiento (Flecha Arriba)',
      prevMove: 'Movimiento anterior (Flecha Izquierda)',
      play: 'Reproducción automática (Espacio)',
      pause: 'Pausar (Espacio)',
      nextMove: 'Movimiento siguiente (Flecha Derecha)',
      lastMove: 'Último movimiento (Flecha Abajo)',
      flipBoard: 'Girar tablero (F)',
      flipTooltip: 'Girar el tablero (Atajo: F)',
      flipViewRed: 'Vista Roja',
      flipViewBlack: 'Vista Negra',
      speedTooltip: 'Velocidad de reproducción automática',
      speedFast: '0.6s (Rápido)',
      speedNormal: '1.2s (Normal)',
      speedSlow: '2.0s (Lento)',
      speedAnalysis: '3.0s (Análisis)',
      changeStyle: 'Cambiar estilo de piezas',
      themeLabel: 'Tema',
      themeTooltip: 'Cambiar tema del tablero y las piezas (Chino, Occidental, Fantasía, Personalizado)',
      themeChinese: 'Chino',
      themeWxf: 'WXF',
      themeIcons: 'Iconos',
      styleTraditional: 'Tradicional',
      styleWestern: 'Occidentalizado',
      styleIcons: 'Iconos',
      shortcuts: 'Atajos de teclado',
      coordinatesLabel: 'Coordenadas',
      showCoordinates: 'Mostrar coordenadas (filas/columnas)',
      hideCoordinates: 'Ocultar coordenadas (filas/columnas)',
      soundOn: 'Sonido',
      soundOff: 'Silencio',
      soundEnabled: 'Sonido activado (Clic para silenciar)',
      soundMuted: 'Sonido silenciado (Clic para activar)',
    },
    moveHistory: {
      title: 'Historial de movimientos',
      halfMoves: 'medios movimientos',
      startPos: 'Posición inicial',
      red: 'Rojas',
      black: 'Negras',
      noMoves: 'No hay movimientos registrados',
    },
    evaluation: {
      title: 'Evaluación',
      equal: 'Igualdad',
      redAdvantage: 'Ventaja Roja',
      blackAdvantage: 'Ventaja Negra',
      mate: 'Mate',
      graphTitle: 'Evolución de la evaluación',
      advantageTooltip: 'Ventaja calculada por Fairy-Stockfish',
      moveLabel: 'Movimiento',
    },
    pgnModal: {
      title: 'Cargar partida de Xiangqi',
      description: 'Pega un texto PGN de Xiangqi o arrastra y suelta un archivo .pgn a continuación.',
      dropzone: 'Arrastra y suelta un archivo PGN o haz clic para explorar',
      dropzoneActive: 'Suelta tu archivo aquí...',
      browse: 'Explorar archivos',
      acceptedFormats: 'Formatos aceptados: .pgn, .txt',
      orPaste: 'O pega directamente la notación PGN / WXF / UCI:',
      placeholder: 'Pega tu PGN aquí (ej: etiquetas [Event ...], movimientos WXF o UCI)...',
      sampleGames: 'Aperturas estándar y problemas tácticos:',
      selectSample: 'Seleccionar partida de ejemplo...',
      loadButton: 'Cargar partida',
      loadAndAnalyze: 'Cargar y analizar',
      cancelButton: 'Cancelar',
      errorTitle: 'Error al analizar el PGN:',
      samples: {
        danTiPaoTitle: 'Dan Ti Pao contra Zhong Pao',
        danTiPaoDesc: 'Apertura clásica de cañón central contra defensa de caballo lateral',
        wangVsZhengTitle: 'Wang Tianyi contra Zheng Weitong',
        wangVsZhengDesc: 'Duelo en la cumbre entre grandes maestros mundiales',
        tsumeTitle: 'Mate canónico (Tsume)',
        tsumeDesc: 'Posición FEN táctica con secuencia de jaque mate imparable',
      },
    },
    engineModal: {
      headerTitle: '1. Ajustes de cálculo y rendimiento del motor ⚙️',
      headerSubtitle:
        'Estos ajustes controlan directamente la potencia asignada al motor y su forma de explorar el árbol de movimientos.',
      closeAriaLabel: 'Cerrar cuadro de diálogo',
      resetSuccess: '¡Ajustes restablecidos a los valores predeterminados!',
      resetButtonTooltip: 'Restablecer los ajustes recomendados por defecto',
      resetButton: 'Restablecer a valores predeterminados',
      cancelButton: 'Cancelar',
      applyButton: 'Aplicar ajustes',
      multiPv: {
        title: 'Número de líneas de análisis (MultiPV)',
        badgeOne: 'línea',
        badgeMultiple: 'líneas',
        description:
          'Determina el número de variantes alternativas calculadas simultáneamente (normalmente de 1 a 5 líneas).',
        recommended: 'línea (Recomendado)',
        lineUnit: 'línea',
        linesUnit: 'líneas',
      },
      depth: {
        title: 'Profundidad de cálculo (Search Depth)',
        unlimited: 'Ilimitada (∞)',
        unit: 'medios movimientos',
        description:
          'Fija el número máximo de medios movimientos (o plies) calculados por adelantado (por ejemplo 18, 22, 26, 30 o profundidad ilimitada).',
        defaultLabel: '18 (Por defecto)',
      },
      searchTime: {
        title: 'Tiempo de reflexión por movimiento (Search Time)',
        infinite: 'Infinito (∞)',
        unitOne: 'segundo',
        unitMultiple: 'segundos',
        description:
          'Límite de tiempo concedido al motor en una posición determinada (por ejemplo 4, 8, 12 segundos o infinito).',
        fastLabel: '2s (Rápido)',
        defaultLabel: '4s (Por defecto)',
        deepLabel: '12s (Profundo)',
      },
      threads: {
        title: 'Núcleos de procesador (Threads)',
        badgeOne: 'núcleo dedicado',
        badgeMultiple: 'núcleos dedicados',
        description:
          'Cantidad de núcleos lógicos o físicos de la CPU dedicados al cálculo simultáneo (normalmente de 1 a 16 núcleos).',
        detectedHost: 'Hardware anfitrión detectado:',
        logicalCores: 'núcleos lógicos',
        unitOne: 'núcleo',
        unitMultiple: 'núcleos',
      },
      hash: {
        title: 'Memoria asignada / tabla hash (Hash Size)',
        unit: 'MB',
        description:
          'Cantidad de memoria RAM reservada para almacenar posiciones ya evaluadas y evitar cálculos redundantes (normalmente de 16 MB a 1024 MB, hasta 2048 MB).',
      },
      modes: {
        title: 'Modo de análisis del motor',
        description:
          'Elige la fuente de cálculo: motor local ultrarrápido, red neuronal de gran maestro, biblioteca en la nube ChessDB o servidor API personalizado.',
        fairyHceTitle: 'Fairy-Stockfish HCE',
        fairyHceBadge: 'Local (1,6 MB)',
        fairyHceDesc:
          'Evaluación algorítmica tradicional integrada (Handcrafted Evaluation). Sin conexión, instantáneo y de bajo consumo de batería.',
        fairyNnueTitle: 'Fairy-Stockfish NNUE',
        fairyNnueBadge: 'Local (~12 MB)',
        fairyNnueDesc:
          'Red neuronal profunda entrenada específicamente para Xiangqi. Máxima precisión táctica y posicional, 100% privado en navegador.',
        chessDbTitle: 'Nube ChessDB',
        chessDbBadge: 'Nube Pública',
        chessDbDesc:
          'Base de datos global en la nube (chessdb.cn). Evaluaciones instantáneas de aperturas y finales calculadas por superordenadores.',
        customApiTitle: 'API Personalizada',
        customApiBadge: 'Nube Privada',
        customApiDesc:
          'Delega el cálculo pesado a tu propio servidor o clúster mediante un endpoint REST configurable (POST /evaluate).',
        endpointLabel: 'URL del endpoint de API personalizada:',
        endpointPlaceholder: 'https://api.xiangqi-forge.app/engine/v1',
        chessDbNote:
          'Consulta directamente la API pública gratuita de chessdb.cn. Millones de posiciones precálculadas con cero carga de CPU local.',
        localPerformanceHint:
          'Los siguientes ajustes (hilos CPU, memoria Hash) afinan el rendimiento del motor local.',
        cloudPerformanceHint:
          'En modo nube, los cálculos son ejecutados remotamente por servidores dedicados.',
        notApplicableCloud: 'No aplicable en modo Nube',
        serverManaged: 'Gestionado por el servidor remoto',
      },
      model: {
        title: 'Modelo de motor y Red Neuronal',
        description:
          'Selección de la versión del motor y tamaño de la red neuronal de evaluación (ej. Stockfish NNUE completo de 40 MB, versión ligera de 7 MB, Stockfish Clásico HCE o Komodo).',
        models: {
          'stockfish-nnue-full': {
            name: 'Stockfish NNUE Completo',
            badge: 'Recomendado',
            size: '40 MB',
            description:
              'Red neuronal completa de 40 MB para máxima precisión táctica y estratégica.',
          },
          'stockfish-nnue-light': {
            name: 'Stockfish NNUE Ligero',
            badge: 'Rápido',
            size: '7 MB',
            description:
              'Versión ligera de 7 MB con carga ultrarrápida y consumo mínimo de memoria.',
          },
          'stockfish-classic-hce': {
            name: 'Stockfish Clásico HCE',
            badge: 'Clásico',
            size: '1,6 MB',
            description:
              'Motor algorítmico tradicional sin red neuronal (evaluación clásica pura).',
          },
          'komodo-xiangqi': {
            name: 'Komodo Xiangqi',
            badge: 'Posicional',
            size: '15 MB',
            description:
              'Motor centrado en estructura de peones, juego posicional y coordinación a largo plazo.',
          },
        },
      },
      compute: {
        title: 'Cómputo Local vs en la Nube',
        description:
          'Alterna entre el cálculo ejecutado localmente por el navegador o delegado a servidores en la nube.',
        localTitle: 'Cómputo Local (Navegador / WASM)',
        localDesc:
          'Se ejecuta enteramente en los núcleos de tu procesador sin requerir conexión a internet.',
        remoteTitle: 'Cómputo en la Nube (Servidor Remoto)',
        remoteDesc:
          'Delega análisis pesados a servidores en la nube multinúcleo de alta frecuencia.',
        endpointLabel: 'URL del endpoint de API remota:',
      },
      gplSource: {
        title: 'Código fuente del motor y Licencia',
        badge: 'GNU GPLv3',
        description:
          'Fairy-Stockfish es software libre bajo la GNU General Public License v3.0. De acuerdo con los términos de la licencia, el código fuente C++ completo, los pesos neuronales Xiangqi NNUE y los scripts de compilación WebAssembly están disponibles a continuación en formato ZIP.',
        downloadButton: 'Descargar código fuente completo (ZIP)',
        zipTooltip: 'Formato .zip (Compatible con todos los sistemas)',
        sizeLabel: '4.9 MB',
      },
    },
    themeModal: {
      title: 'Temas y Apariencia',
      subtitle: 'Personaliza la apariencia del tablero y el estilo de las piezas',
      selectTheme: 'Elegir tema del tablero y piezas',
      dialogAria: 'Tema de tablero y piezas',
      close: 'Cerrar',
      chinese: 'Chino',
      personalized: 'Personalizado',
      chineseCategory: 'Chino',
      westernCategory: 'Occidental',
      fantasyCategory: 'Fantasía',
      personalizedCategory: 'Personalizado',
      chineseHelp:
        'Conjuntos armoniosos inspirados en la estética clásica y las cortes imperiales chinas.',
      westernHelp:
        'Temas occidentales adaptados a la notación internacional WXF, iconos ilustrados y tableros de club.',
      fantasyHelp:
        'Mundos creativos y de fantasía: descubre una interpretación artística lúdica y original del Xiangqi.',
      personalizedHelp:
        'Compón libremente tu conjunto: elige un tema para el tablero y otro distinto para las piezas.',
      boardTheme: '1. Tema del Tablero',
      pieceTheme: '2. Tema de las Piezas',
      boardLabel: 'Tablero',
      piecesLabel: 'Piezas',
      personalizedActive: 'Configuración personalizada activa',
      showCoordinates: 'Números de filas/columnas',
      done: 'Aplicar y Cerrar',
      styleChinese: 'Estilo Chino',
      styleWestern: 'Estilo Occidental',
      styleFantasy: 'Estilo Fantasía',
      traditionalChars: 'Caracteres Chinos',
      wxfNotation: 'Notación WXF',
      childDrawing: 'Dibujo Infantil',
      chessIcons: 'Iconos de Ajedrez',
      presets: {
        'classic-wood': {
          name: 'Madera Tradicional',
          description:
            'Tablero de madera cálida con piezas caligráficas grabadas tradicionalmente.',
          badge: 'Clásico',
        },
        'ink-parchment': {
          name: 'Tinta y Pergamino',
          description:
            'Atmósfera refinada de letrado chino, papel antiguo y caligrafía negra profunda.',
          badge: 'Popular',
        },
        'imperial-jade': {
          name: 'Palacio de Celadón',
          description:
            'Entorno imperial de jade verde tierno con piezas de marfil lacado y reflejos dorados.',
          badge: 'Noble',
        },
        'bamboo-garden': {
          name: 'Jardín de Bambú',
          description:
            'Tablero de bambú dorado y piezas claras para una claridad visual óptima.',
          badge: '',
        },
        'red-lacquer': {
          name: 'Ciudad Prohibida',
          description:
            'Suntuosa laca roja cinabrio y oro con piezas imperiales en contraste.',
          badge: 'Prestigio',
        },
        'western-club': {
          name: 'Club WXF Internacional',
          description:
            'Notación oficial WXF en un tablero de torneo moderno, ideal para aprendices occidentales.',
          badge: 'Oficial WXF',
        },
        'slate-minimal': {
          name: 'Pizarra y Epoxi',
          description:
            'Diseño minimalista contemporáneo con tonos de piedra volcánica y suaves contrastes.',
          badge: 'Moderno',
        },
        'chess-icons': {
          name: 'Xiangqi Híbrido',
          description:
            'Piezas representadas con iconos de ajedrez occidental internacional para un reconocimiento rápido.',
          badge: 'Accesible',
        },
        'walnut-deluxe': {
          name: 'Nogal de Torneo',
          description:
            'Tablero de nogal oscuro barnizado con piezas WXF de competición premium.',
          badge: 'Deluxe',
        },
        'child-drawing': {
          name: 'Dibujo Infantil',
          description:
            'Mundo alegre e ingenuo con lápices de colores, rotuladores, discos de papel y río ilustrado.',
          badge: 'Lúdico',
        },
      },
      boards: {
        'classic-wood': { name: 'Madera Clásica' },
        bamboo: { name: 'Bambú Natural' },
        'ink-parchment': { name: 'Pergamino y Tinta' },
        'imperial-jade': { name: 'Jade Celadón' },
        'red-lacquer': { name: 'Laca Imperial y Oro' },
        'tournament-green': { name: 'Verde Club de Torneo' },
        'slate-stone': { name: 'Pizarra Mineral' },
        'walnut-dark': { name: 'Nogal Oscuro y Boj' },
        'child-drawing-board': { name: 'Dibujo Infantil' },
      },
      pieces: {
        'traditional-wood': { name: 'Caracteres Grabados en Madera' },
        'traditional-ink': { name: 'Caligrafía China en Tinta' },
        'traditional-jade': { name: 'Marfil y Jade' },
        'western-tokens': { name: 'Fichas Modernas WXF' },
        'western-chess-icons': { name: 'Símbolos Híbridos de Ajedrez' },
        'western-wood-wxf': { name: 'Boj WXF de Torneo' },
        'child-drawing-pieces': { name: 'Dibujo Infantil (Ceras)' },
      },
    },
    interruptModal: {
      title: '¿Interrumpir la partida actual?',
      description:
        'Hay una partida en curso actualmente. Si cambias de modo de juego, la partida actual se interrumpirá y perderás tu progreso.',
      targetModeLabel: 'Nuevo modo seleccionado:',
      confirmButton: 'Interrumpir y cambiar',
      cancelButton: 'Seguir jugando',
      warningNote: 'El tablero se restablecerá para el nuevo modo.',
    },
  },

  ru: {
    languageName: 'Русский',
    header: {
      title: 'Xiangqi Forge',
      chineseSubtitle: '象棋分析器',
      description: 'Анализатор партий сянци и движок Fairy-Stockfish WASM',
      engineSettings: 'Настройки движка',
      loadPgn: 'Загрузить PGN',
      language: 'Язык',
      selectLanguage: 'Выбрать язык',
      theme: 'Тема',
      themeLight: 'Светлая',
      themeDark: 'Тёмная',
      themeSystem: 'Системная',
      selectTheme: 'Выбрать тему',
    },
    gameHeader: {
      round: 'Раунд',
      redCamp: 'Красные',
      blackCamp: 'Чёрные',
      toMove: 'Ход',
      local: 'Локально',
      remote: 'Облако',
      calculating: 'Вычисление...',
      idle: 'Ожидание',
      depth: 'Глубина:',
      nps: 'Nps:',
      altLines: 'Альтернативные варианты',
      bestLine: 'Лучшая линия (PV):',
      configureEngine: 'Настроить параметры движка Stockfish',
    },
    gameControls: {
      firstMove: 'Первый ход (Стрелка вверх)',
      prevMove: 'Предыдущий ход (Стрелка влево)',
      play: 'Автовоспроизведение (Пробел)',
      pause: 'Пауза (Пробел)',
      nextMove: 'Следующий ход (Стрелка вправо)',
      lastMove: 'Последний ход (Стрелка вниз)',
      flipBoard: 'Перевернуть доску (F)',
      flipTooltip: 'Перевернуть доску (Клавиша: F)',
      flipViewRed: 'Вид за Красных',
      flipViewBlack: 'Вид за Чёрных',
      speedTooltip: 'Скорость автовоспроизведения',
      speedFast: '0.6с (Быстро)',
      speedNormal: '1.2с (Обычно)',
      speedSlow: '2.0с (Медленно)',
      speedAnalysis: '3.0с (Анализ)',
      changeStyle: 'Изменить стиль фигур',
      themeLabel: 'Тема',
      themeTooltip: 'Изменить тему доски и фигур (Китайская, Западная, Фэнтези, Пользовательская)',
      themeChinese: 'Китайская',
      themeWxf: 'WXF',
      themeIcons: 'Иконки',
      styleTraditional: 'Традиционный',
      styleWestern: 'Западный',
      styleIcons: 'Пиктограммы',
      shortcuts: 'Горячие клавиши',
      coordinatesLabel: 'Координаты',
      showCoordinates: 'Показать координаты (строки/столбцы)',
      hideCoordinates: 'Скрыть координаты (строки/столбцы)',
      soundOn: 'Звук',
      soundOff: 'Без звука',
      soundEnabled: 'Звук включен (Нажмите, чтобы отключить)',
      soundMuted: 'Звук отключен (Нажмите, чтобы включить)',
    },
    moveHistory: {
      title: 'Таблица ходов',
      halfMoves: 'полуходов',
      startPos: 'Начальная позиция',
      red: 'Красные',
      black: 'Чёрные',
      noMoves: 'Нет записанных ходов',
    },
    evaluation: {
      title: 'Оценка',
      equal: 'Равенство',
      redAdvantage: 'Перевес Красных',
      blackAdvantage: 'Перевес Чёрных',
      mate: 'Мат',
      graphTitle: 'График оценки',
      advantageTooltip: 'Оценка преимущества Fairy-Stockfish',
      moveLabel: 'Ход',
    },
    pgnModal: {
      title: 'Загрузить партию сянци',
      description: 'Вставьте текст PGN сянци или перетащите файл .pgn ниже.',
      dropzone: 'Перетащите файл PGN или нажмите для выбора',
      dropzoneActive: 'Отпустите файл здесь...',
      browse: 'Выбрать файлы',
      acceptedFormats: 'Поддерживаемые форматы: .pgn, .txt',
      orPaste: 'Или вставьте нотацию PGN / WXF / UCI напрямую:',
      placeholder: 'Вставьте ваш PGN здесь (напр. теги [Event ...], ходы WXF или UCI)...',
      sampleGames: 'Классические дебюты и тактические задачи:',
      selectSample: 'Выберите пример партии...',
      loadButton: 'Загрузить партию',
      loadAndAnalyze: 'Загрузить и анализировать',
      cancelButton: 'Отмена',
      errorTitle: 'Ошибка при разборе PGN:',
      samples: {
        danTiPaoTitle: 'Дань Ти Пао против Чжун Пао',
        danTiPaoDesc: 'Классический центральный пушечный дебют против одноконной защиты',
        wangVsZhengTitle: 'Ван Тяньи против Чжэн Вэйтуна',
        wangVsZhengDesc: 'Поединок сильнейших гроссмейстеров мира',
        tsumeTitle: 'Канонический мат (Цумэ)',
        tsumeDesc: 'Тактическая позиция FEN с неотвратимой матовой последовательностью',
      },
    },
    engineModal: {
      headerTitle: '1. Параметры вычислений и производительности движка ⚙️',
      headerSubtitle:
        'Эти настройки управляют вычислительной мощностью движка и глубиной перебора дерева ходов.',
      closeAriaLabel: 'Закрыть диалог',
      resetSuccess: 'Параметры сброшены к значениям по умолчанию!',
      resetButtonTooltip: 'Восстановить рекомендованные настройки по умолчанию',
      resetButton: 'Сбросить по умолчанию',
      cancelButton: 'Отмена',
      applyButton: 'Применить настройки',
      multiPv: {
        title: 'Число линий анализа (MultiPV)',
        badgeOne: 'линия',
        badgeMultiple: 'линий',
        description:
          'Определяет число одновременно рассчитываемых альтернативных вариантов (обычно от 1 до 5).',
        recommended: 'линия (Рекомендуется)',
        lineUnit: 'линия',
        linesUnit: 'линий',
      },
      depth: {
        title: 'Глубина поиска (Search Depth)',
        unlimited: 'Без ограничений (∞)',
        unit: 'полуходов',
        description:
          'Максимальное количество полуходов (пли) для расчета вперед (напр. 18, 22, 26, 30 или без ограничений).',
        defaultLabel: '18 (По умолчанию)',
      },
      searchTime: {
        title: 'Время на ход (Search Time)',
        infinite: 'Бесконечно (∞)',
        unitOne: 'секунда',
        unitMultiple: 'секунд',
        description:
          'Ограничение времени на расчет позиции движком (напр. 4, 8, 12 секунд или бесконечно).',
        fastLabel: '2с (Быстро)',
        defaultLabel: '4с (По умолчанию)',
        deepLabel: '12с (Глубоко)',
      },
      threads: {
        title: 'Потоки процессора (Threads)',
        badgeOne: 'выделенное ядро',
        badgeMultiple: 'выделенных ядер',
        description:
          'Количество логических или физических ядер процессора для параллельных вычислений (обычно от 1 до 16).',
        detectedHost: 'Обнаруженное оборудование:',
        logicalCores: 'логических ядер',
        unitOne: 'ядро',
        unitMultiple: 'ядер',
      },
      hash: {
        title: 'Выделенная память / Хэш-таблица (Hash Size)',
        unit: 'МБ',
        description:
          'Объем оперативной памяти (RAM) для хранения ранее оцененных позиций во избежание повторных расчетов (от 16 до 1024 МБ, до 2048 МБ).',
      },
      modes: {
        title: 'Режим анализа движка',
        description:
          'Выберите источник вычислений: сверхбыстрый локальный движок WASM, нейросеть уровня гроссмейстера, мировая база ChessDB или собственный сервер API.',
        fairyHceTitle: 'Fairy-Stockfish HCE',
        fairyHceBadge: 'Локально (1,6 МБ)',
        fairyHceDesc:
          'Традиционная алгоритмическая оценка (Handcrafted Evaluation). Без интернета, мгновенно и экономно по батарее.',
        fairyNnueTitle: 'Fairy-Stockfish NNUE',
        fairyNnueBadge: 'Локально (~12 МБ)',
        fairyNnueDesc:
          'Глубокая нейросеть для сянци. Максимальная тактическая и позиционная точность, 100% конфиденциально в браузере.',
        chessDbTitle: 'Облако ChessDB',
        chessDbBadge: 'Публичное облако',
        chessDbDesc:
          'Мировая база сянци (chessdb.cn). Мгновенные дебютные и эндшпильные оценки от суперкомпьютеров.',
        customApiTitle: 'Пользовательский API',
        customApiBadge: 'Приватное облако',
        customApiDesc:
          'Перенос тяжелых вычислений на собственный сервер или кластер через настраиваемый REST endpoint (POST /evaluate).',
        endpointLabel: 'URL пользовательского API:',
        endpointPlaceholder: 'https://api.xiangqi-forge.app/engine/v1',
        chessDbNote:
          'Прямой запрос к бесплатному API chessdb.cn. Миллионы готовых позиций без нагрузки на процессор.',
        localPerformanceHint:
          'Параметры ниже (потоки CPU, память Hash) настраивают локальный движок.',
        cloudPerformanceHint:
          'В облачном режиме вычисления выполняются удаленными серверами.',
        notApplicableCloud: 'Не применимо в облачном режиме',
        serverManaged: 'Управляется удаленным сервером',
      },
      model: {
        title: 'Модель движка и нейросеть',
        description:
          'Выбор версии движка и размера оценочной нейросети (напр. полная 40 МБ Stockfish NNUE, легкая 7 МБ, классическая HCE или Komodo).',
        models: {
          'stockfish-nnue-full': {
            name: 'Полная Stockfish NNUE',
            badge: 'Рекомендуется',
            size: '40 МБ',
            description:
              'Полная нейросеть 40 МБ для максимальной тактической и стратегической точности.',
          },
          'stockfish-nnue-light': {
            name: 'Облегченная Stockfish NNUE',
            badge: 'Быстро',
            size: '7 МБ',
            description:
              'Легкая версия 7 МБ с молниеносной загрузкой и минимальным потреблением памяти.',
          },
          'stockfish-classic-hce': {
            name: 'Классическая Stockfish HCE',
            badge: 'Классика',
            size: '1,6 МБ',
            description:
              'Традиционный алгоритмический движок без нейросетей (чистая классическая оценка).',
          },
          'komodo-xiangqi': {
            name: 'Komodo Сянци',
            badge: 'Позиционный',
            size: '15 МБ',
            description:
              'Движок с акцентом на пешечную структуру, позиционную игру и координацию фигур.',
          },
        },
      },
      compute: {
        title: 'Локальные вычисления vs Облако',
        description:
          'Переключение между локальными вычислениями в браузере и облачными серверами платформы.',
        localTitle: 'Локальные вычисления (Браузер / WASM)',
        localDesc:
          'Выполняется полностью на ядрах процессора вашего устройства без подключения к сети.',
        remoteTitle: 'Облачные вычисления (Удаленный сервер)',
        remoteDesc:
          'Перенос тяжелого анализа на высокочастотные многоядерные серверы.',
        endpointLabel: 'URL удаленного API:',
      },
      gplSource: {
        title: 'Исходный код движка и лицензия',
        badge: 'GNU GPLv3',
        description:
          'Fairy-Stockfish — свободное программное обеспечение под лицензией GNU General Public License v3.0. В соответствии с условиями лицензии, полный исходный код C++, веса нейросети Xiangqi NNUE и скрипты сборки WebAssembly доступны для скачивания ниже в формате ZIP.',
        downloadButton: 'Скачать полный исходный код (ZIP)',
        zipTooltip: 'Формат .zip (Совместим со всеми системами)',
        sizeLabel: '4.9 МБ',
      },
    },
    themeModal: {
      title: 'Темы и Оформление',
      subtitle: 'Настройка внешнего вида доски и стиля фигур',
      selectTheme: 'Выбрать тему доски и фигур',
      dialogAria: 'Тема доски и фигур',
      close: 'Закрыть',
      chinese: 'Китайский',
      personalized: 'Свой',
      chineseCategory: 'Китайский',
      westernCategory: 'Западный',
      fantasyCategory: 'Фэнтези',
      personalizedCategory: 'Свой',
      chineseHelp:
        'Гармоничные наборы в стиле классической эстетики и китайских императорских династий.',
      westernHelp:
        'Западные темы с международной нотацией WXF, иллюстрированными иконками и клубными досками.',
      fantasyHelp:
        'Творческие темы и фантастические миры: оригинальное художественное прочтение сянци.',
      personalizedHelp:
        'Свободная комбинация: выберите отдельную тему для доски и фигуру по вкусу.',
      boardTheme: '1. Тема доски',
      pieceTheme: '2. Тема фигур',
      boardLabel: 'Доска',
      piecesLabel: 'Фигуры',
      personalizedActive: 'Активна индивидуальная конфигурация',
      showCoordinates: 'Номера строк/столбцов',
      done: 'Применить и закрыть',
      styleChinese: 'Китайский стиль',
      styleWestern: 'Западный стиль',
      styleFantasy: 'Стиль Фэнтези',
      traditionalChars: 'Китайские иероглифы',
      wxfNotation: 'Нотация WXF',
      childDrawing: 'Детский рисунок',
      chessIcons: 'Шахматные иконки',
      presets: {
        'classic-wood': {
          name: 'Традиционное дерево',
          description:
            'Теплая деревянная доска с традиционными гравированными каллиграфическими фигурами.',
          badge: 'Классика',
        },
        'ink-parchment': {
          name: 'Тушь и Пергамент',
          description:
            'Изысканная атмосфера китайской каллиграфии, старинная бумага и глубокая черная тушь.',
          badge: 'Популярное',
        },
        'imperial-jade': {
          name: 'Селадоновый дворец',
          description:
            'Императорский нефрит нежно-зеленого тона с лакированными фигурами под слоновую кость.',
          badge: 'Благородный',
        },
        'bamboo-garden': {
          name: 'Бамбуковый сад',
          description:
            'Золотистая бамбуковая доска и светлые фигуры для оптимальной видимости.',
          badge: '',
        },
        'red-lacquer': {
          name: 'Запретный город',
          description:
            'Роскошный киноварно-красный лак с золотом и контрастными императорскими фигурами.',
          badge: 'Престиж',
        },
        'western-club': {
          name: 'Международный клуб WXF',
          description:
            'Официальная нотация WXF на турнирной доске, идеально для начинающих.',
          badge: 'Официальный WXF',
        },
        'slate-minimal': {
          name: 'Сланец и Эпоксид',
          description:
            'Современный минимализм в тонах вулканического камня с мягким контрастом.',
          badge: 'Модерн',
        },
        'chess-icons': {
          name: 'Гибридные сянци',
          description:
            'Фигуры с международными западными шахматными иконками для быстрого распознавания.',
          badge: 'Удобно',
        },
        'walnut-deluxe': {
          name: 'Турнирный орех',
          description:
            'Темный лакированный орех с премиальными турнирными фигурами WXF.',
          badge: 'Делюкс',
        },
        'child-drawing': {
          name: 'Детский рисунок',
          description:
            'Яркий и наивный мир с цветными карандашами, фломастерами и иллюстрированной рекой.',
          badge: 'Игровой',
        },
      },
      boards: {
        'classic-wood': { name: 'Классическое дерево' },
        bamboo: { name: 'Натуральный бамбук' },
        'ink-parchment': { name: 'Пергамент и тушь' },
        'imperial-jade': { name: 'Селадоновый нефрит' },
        'red-lacquer': { name: 'Императорский лак и золото' },
        'tournament-green': { name: 'Турнирный зеленый' },
        'slate-stone': { name: 'Минеральный сланец' },
        'walnut-dark': { name: 'Темный орех и самшит' },
        'child-drawing-board': { name: 'Детский рисунок' },
      },
      pieces: {
        'traditional-wood': { name: 'Резные деревянные иероглифы' },
        'traditional-ink': { name: 'Каллиграфическая китайская тушь' },
        'traditional-jade': { name: 'Слоновая кость и нефрит' },
        'western-tokens': { name: 'Современные жетоны WXF' },
        'western-chess-icons': { name: 'Гибридные шахматные символы' },
        'western-wood-wxf': { name: 'Турнирный самшит WXF' },
        'child-drawing-pieces': { name: 'Детские цветные мелки' },
      },
    },
    interruptModal: {
      title: 'Прервать текущую партию?',
      description:
        'Сейчас идет партия. При смене режима текущая партия будет прервана, а ваш прогресс будет утерян.',
      targetModeLabel: 'Выбранный режим:',
      confirmButton: 'Прервать и сменить',
      cancelButton: 'Продолжить игру',
      warningNote: 'Доска будет сброшена для нового режима.',
    },
  },
};
