import type { TranslationDictionary } from '../types';

export const en = {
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
      'bamboo': { name: 'Natural Bamboo' },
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
  playVsAi: {
    title: 'Play vs Bot',
    botSelectionTitle: 'Select a Bot',
    chooseSide: 'Choose Your Side',
    sideRed: 'Red',
    sideBlack: 'Black',
    sideRandom: 'Random',
    timeControlTitle: 'Time Control',
    startGame: 'Start Game',
    inGameWith: 'Match in progress vs',
    changeBot: 'Change Bot',
    resign: 'Resign',
    offerDraw: 'Offer Draw',
    restart: 'New Game',
    customSettingsLink: 'Edit Custom difficulty settings',
    bots: {
      easy: {
        name: 'Novice Li',
        title: 'Beginner',
        description: 'Makes occasional mistakes, ideal for learning Xiangqi tactical traps.',
      },
      medium: {
        name: 'Master Zhang',
        title: 'Club Player',
        description: 'Solid club strength: no gross tactical blunders, balanced positional play.',
      },
      hard: {
        name: 'Commander Chen',
        title: 'Regional Master',
        description: 'Regional master level: sharp tactical calculation and deep search.',
      },
      expert: {
        name: 'Fairy-Stockfish 14',
        title: 'Grandmaster NNUE',
        description: 'Maximum playing strength of the Fairy-Stockfish NNUE neural network.',
      },
      custom: {
        name: 'Custom',
        title: 'Customized',
        description: 'Tailor-made customized bot configuration.',
      },
    },
  },
} satisfies TranslationDictionary;
