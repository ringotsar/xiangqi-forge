import { z } from 'zod';

export const SupportedLanguageSchema = z.enum([
  'fr',
  'en',
  'de',
  'es',
  'ru',
  'zh-CN',
  'zh-TW',
  'vi',
]);
export type SupportedLanguage = z.infer<typeof SupportedLanguageSchema>;

export interface LanguageInfo {
  code: SupportedLanguage;
  label: string; // Native label (e.g. "Français", "English", "Deutsch")
  englishLabel: string;
  flagAlt: string;
}

export interface TranslationDictionary {
  languageName: string;
  header: {
    title: string;
    chineseSubtitle: string;
    description: string;
    engineSettings: string;
    loadPgn: string;
    language: string;
    selectLanguage: string;
    theme: string;
    themeLight: string;
    themeDark: string;
    themeSystem: string;
    selectTheme: string;
  };
  gameHeader: {
    round: string;
    redCamp: string;
    blackCamp: string;
    toMove: string;
    local: string;
    remote: string;
    calculating: string;
    idle: string;
    depth: string;
    nps: string;
    altLines: string;
    bestLine: string;
    configureEngine: string;
  };
  gameControls: {
    firstMove: string;
    prevMove: string;
    play: string;
    pause: string;
    nextMove: string;
    lastMove: string;
    flipBoard: string;
    flipTooltip: string;
    flipViewRed: string;
    flipViewBlack: string;
    speedTooltip: string;
    speedFast: string;
    speedNormal: string;
    speedSlow: string;
    speedAnalysis: string;
    changeStyle: string;
    themeLabel: string;
    themeTooltip: string;
    themeChinese: string;
    themeWxf: string;
    themeIcons: string;
    styleTraditional: string;
    styleWestern: string;
    styleIcons: string;
    shortcuts: string;
    coordinatesLabel: string;
    showCoordinates: string;
    hideCoordinates: string;
    soundOn: string;
    soundOff: string;
    soundEnabled: string;
    soundMuted: string;
  };
  moveHistory: {
    title: string;
    halfMoves: string;
    startPos: string;
    red: string;
    black: string;
    noMoves: string;
  };
  evaluation: {
    title: string;
    equal: string;
    redAdvantage: string;
    blackAdvantage: string;
    mate: string;
    graphTitle: string;
    advantageTooltip: string;
    moveLabel: string;
  };
  pgnModal: {
    title: string;
    description: string;
    dropzone: string;
    dropzoneActive: string;
    browse: string;
    acceptedFormats: string;
    orPaste: string;
    placeholder: string;
    sampleGames: string;
    selectSample: string;
    loadButton: string;
    loadAndAnalyze: string;
    cancelButton: string;
    errorTitle: string;
    samples: {
      danTiPaoTitle: string;
      danTiPaoDesc: string;
      wangVsZhengTitle: string;
      wangVsZhengDesc: string;
      tsumeTitle: string;
      tsumeDesc: string;
    };
  };
  engineModal: {
    headerTitle: string;
    headerSubtitle: string;
    closeAriaLabel: string;
    resetSuccess: string;
    resetButtonTooltip: string;
    resetButton: string;
    cancelButton: string;
    applyButton: string;
    eloEstimation: {
      title: string;
      badge: string;
      hint: string;
      cloudEstimate: string;
      categories: {
        beginner: string;
        amateur: string;
        club: string;
        regionalMaster: string;
        nationalMaster: string;
        grandmaster: string;
        superGrandmaster: string;
        supercomputer: string;
      };
    };
    multiPv: {
      title: string;
      badgeOne: string;
      badgeMultiple: string;
      description: string;
      recommended: string;
      lineUnit: string;
      linesUnit: string;
    };
    depth: {
      title: string;
      unlimited: string;
      unit: string;
      description: string;
      defaultLabel: string;
    };
    searchTime: {
      title: string;
      infinite: string;
      unitOne: string;
      unitMultiple: string;
      description: string;
      fastLabel: string;
      defaultLabel: string;
      deepLabel: string;
    };
    threads: {
      title: string;
      badgeOne: string;
      badgeMultiple: string;
      description: string;
      detectedHost: string;
      logicalCores: string;
      unitOne: string;
      unitMultiple: string;
    };
    hash: {
      title: string;
      unit: string;
      description: string;
    };
    modes: {
      title: string;
      description: string;
      fairyHceTitle: string;
      fairyHceBadge: string;
      fairyHceDesc: string;
      fairyNnueTitle: string;
      fairyNnueBadge: string;
      fairyNnueDesc: string;
      chessDbTitle: string;
      chessDbBadge: string;
      chessDbDesc: string;
      customApiTitle: string;
      customApiBadge: string;
      customApiDesc: string;
      endpointLabel: string;
      endpointPlaceholder: string;
      chessDbNote: string;
      localPerformanceHint: string;
      cloudPerformanceHint: string;
      notApplicableCloud: string;
      serverManaged: string;
    };
    model: {
      title: string;
      description: string;
      models: {
        'stockfish-nnue-full': {
          name: string;
          badge: string;
          size: string;
          description: string;
        };
        'stockfish-nnue-light': {
          name: string;
          badge: string;
          size: string;
          description: string;
        };
        'stockfish-classic-hce': {
          name: string;
          badge: string;
          size: string;
          description: string;
        };
        'komodo-xiangqi': {
          name: string;
          badge: string;
          size: string;
          description: string;
        };
      };
    };
    compute: {
      title: string;
      description: string;
      localTitle: string;
      localDesc: string;
      remoteTitle: string;
      remoteDesc: string;
      endpointLabel: string;
    };
    gplSource: {
      title: string;
      badge: string;
      description: string;
      downloadButton: string;
      zipTooltip: string;
      sizeLabel: string;
    };
  };
  themeModal: {
    title: string;
    subtitle: string;
    selectTheme: string;
    dialogAria: string;
    close: string;
    chinese: string;
    personalized: string;
    chineseCategory: string;
    westernCategory: string;
    fantasyCategory: string;
    personalizedCategory: string;
    chineseHelp: string;
    westernHelp: string;
    fantasyHelp: string;
    personalizedHelp: string;
    boardTheme: string;
    pieceTheme: string;
    boardLabel: string;
    piecesLabel: string;
    personalizedActive: string;
    showCoordinates: string;
    done: string;
    styleChinese: string;
    styleWestern: string;
    styleFantasy: string;
    traditionalChars: string;
    wxfNotation: string;
    childDrawing: string;
    chessIcons: string;
    presets: Record<string, { name: string; description?: string; badge?: string }>;
    boards: Record<string, { name: string; description?: string }>;
    pieces: Record<string, { name: string; description?: string }>;
  };
  interruptModal: {
    title: string;
    description: string;
    targetModeLabel: string;
    confirmButton: string;
    cancelButton: string;
    warningNote: string;
  };
  playVsAi: {
    title: string;
    botSelectionTitle: string;
    chooseSide: string;
    sideRed: string;
    sideBlack: string;
    sideRandom: string;
    timeControlTitle: string;
    startGame: string;
    inGameWith: string;
    changeBot: string;
    resign: string;
    offerDraw: string;
    claimDraw60: string;
    claimDrawTooltip: string;
    restart: string;
    customSettingsLink: string;
    fallbackAlertTitle: string;
    fallbackAlertDesc: string;
    bots: {
      easy: { name: string; title: string; description: string };
      medium: { name: string; title: string; description: string };
      hard: { name: string; title: string; description: string };
      expert: { name: string; title: string; description: string };
      custom: { name: string; title: string; description: string };
    };
  };
  playVsPlayer: {
    title: string;
    subtitle: string;
    timeControlTitle: string;
    startGame: string;
    inGameTitle: string;
    turnRed: string;
    turnBlack: string;
    clocksNote: string;
    resign: string;
    offerDraw: string;
    claimDraw60: string;
    claimDrawTooltip: string;
    newGame: string;
    customMinutes: string;
    customSeconds: string;
    customIncrement: string;
    validateCustom: string;
    customError: string;
  };
}
