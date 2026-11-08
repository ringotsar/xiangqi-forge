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
};
