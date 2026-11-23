/**
 * Defines supported-language validation and the shared translation dictionary shape.
 *
 * @remarks
 * The dictionary contract is the compile-time boundary that keeps every locale
 * aligned; runtime language selection is handled by the i18n context.
 *
 * @packageDocumentation
 */
import { z } from 'zod';

/** Validates the language codes supported by the application. */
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
/** Language code inferred from {@link SupportedLanguageSchema}. */
export type SupportedLanguage = z.infer<typeof SupportedLanguageSchema>;

/** Native and English display labels and accessible flag text for a language. */
export interface LanguageInfo {
  code: SupportedLanguage;
  label: string; // Native label (e.g. "Français", "English", "Deutsch")
  englishLabel: string;
  flagAlt: string;
}

/** Complete nested translation shape required for every supported language. */
export interface TranslationDictionary {
  ui: {
    common: {
      close: string;
      downloadPgn: string;
      downloadPgnTitle: string;
      pgn: string;
      replay: string;
      thinking: string;
      openMenu: string;
      current: string;
      undo: string;
      undoTitle: string;
      restart: string;
      restartTitle: string;
      unexpectedError: string;
      appInterrupted: string;
      reloadApp: string;
      resetData: string;
    };
    app: {
      review: string;
      reviewTitle: string;
      reviewTooltip: string;
      matchTitle: string;
    };
    home: {
      navLabel: string;
      returnToHome: string;
      tagline: string;
      primaryActionsLabel: string;
      utilitiesLabel: string;
      playBot: string;
      playBotHint: string;
      playLocal: string;
      playLocalHint: string;
      analysis: string;
      analysisHint: string;
      more: string;
      moreTitle: string;
      resumeSolo: string;
      resumeSoloError: string;
      moreSubtitle: string;
      databaseHint: string;
      importHint: string;
      boardTheme: string;
    };
    setup: {
      cancelSoloDraft: string;
      startSimulation: string;
      copySimulationBot: string;
      simulationAdvanced: string;
      simulationUntimed: string;
      simulationPaceLabel: string;
      simulationPaceHint: string;
      simulationPaceMixed: string;
      paceLabel: string;
      paceDefault: string;
      paceNone: string;
      paceHint: string;
      customCadenceTitle: string;
      editCustomCadence: string;
      localSummary: string;
      localRedFirst: string;
    };
    board: {
      actionBarLabel: string;
      sheetTitle: string;
      movesTab: string;
      analysisTab: string;
      aidsTab: string;
      optionsTab: string;
      openMovesSheet: string;
      openAnalysisSheet: string;
      openAidsSheet: string;
      displayOptions: string;
      shortUndo: string;
      shortDraw: string;
      shortClaimDraw: string;
      shortResign: string;
      shortReplay: string;
      shortSetup: string;
      shortRestart: string;
      evalWaiting: string;
      appearanceLabel: string;
      languageLabel: string;
    };
    sidebar: {
      selectMode: string;
      modeHumanVsBot: string;
      modeHumanVsBotShort: string;
      modeHumanVsBotSubtitle: string;
      modeHumanVsBotDescription: string;
      modeHumanVsBotBadge: string;
      modeAnalysis: string;
      modeAnalysisShort: string;
      modeAnalysisSubtitle: string;
      modeAnalysisDescription: string;
      modeAnalysisBadge: string;
      modeHumanVsHumanLocal: string;
      modeHumanVsHumanLocalShort: string;
      modeHumanVsHumanLocalSubtitle: string;
      modeHumanVsHumanLocalDescription: string;
      modeHumanVsHumanLocalBadge: string;
      modeBotVsBot: string;
      modeBotVsBotShort: string;
      modeBotVsBotSubtitle: string;
      modeBotVsBotDescription: string;
      modeBotVsBotBadge: string;
      modeLab: string;
      modeLabShort: string;
      modeLabSubtitle: string;
      modeLabDescription: string;
      modeLabBadge: string;
      memorableGames: string;
      memorableGamesTooltip: string;
      generalSettings: string;
      engineSettings: string;
      engineSettingsSubtitle: string;
      license: string;
      licenseSubtitle: string;
      loadPgn: string;
      loadPgnTooltip: string;
      toggleMode: string;
      devVersion: string;
      devChanges: string;
      gameModes: string;
      tools: string;
      expand: string;
      collapse: string;
    };
    timeControl: {
      ariaLabel: string;
      title: string;
      nextGameLabel: string;
      custom: string;
      minutes: string;
      seconds: string;
      increment: string;
      submitCustom: string;
      validationError: string;
      nextGame: string;
      nextGameDetails: string;
      startNew: string;
      restart: string;
      red: string;
      black: string;
      toMove: string;
      expired: string;
      finished: string;
      waiting: string;
      timeRemaining: string;
      presets: {
        bullet: string;
        blitz: string;
        rapid: string;
        classical: string;
        tournament: string;
        custom: string;
      };
    };
    review: {
      modalTitle: string;
      title: string;
      accuracyDescription: string;
      accuracy: string;
      moveQuality: string;
      best: string;
      brilliant: string;
      excellentGood: string;
      inaccuracy: string;
      mistake: string;
      blunder: string;
      annotationGuide: string;
      blunderExplanation: string;
      mistakeExplanation: string;
      inaccuracyExplanation: string;
      bestExplanation: string;
      brilliantExplanation: string;
      firstMistake: string;
      freeAnalysis: string;
      replayGame: string;
      downloadPgn: string;
      bannerTitle: string;
      excellent: string;
      good: string;
      brilliantBadge: string;
      bestBadge: string;
      inaccuracyBadge: string;
      mistakeBadge: string;
      blunderBadge: string;
      fullSummaryTitle: string;
      fullSummary: string;
      dismiss: string;
      previousMove: string;
      nextMove: string;
      nextErrorTitle: string;
      nextError: string;
      move: string;
      bestMove: string;
      interesting: string;
      bestGlyphTooltip: string;
      inaccuracyGlyphTooltip: string;
      mistakeGlyphTooltip: string;
      blunderGlyphTooltip: string;
      brilliantGlyphTooltip: string;
      clearGlyph: string;
      glyphsForMove: string;
      blunderMoveExplanation: string;
      mistakeMoveExplanation: string;
      inaccuracyMoveExplanation: string;
      brilliantSavingMoveExplanation: string;
      brilliantWinningMoveExplanation: string;
      bestMoveGapExplanation: string;
      bestMoveNoGapExplanation: string;
      excellentMoveExplanation: string;
      goodMoveExplanation: string;
    };
    database: {
      library: string;
      importPgn: string;
      close: string;
      searchPlaceholder: string;
      memorable: string;
      all: string;
      studies: string;
      championships: string;
      context: string;
      configuration: string;
      significance: string;
      hidePgn: string;
      showPgn: string;
      selectGame: string;
      loadGame: string;
      red: string;
      black: string;
      modernMasters: string;
      noResults: string;
    };
    customDifficulty: {
      title: string;
      description: string;
      estimatedStrength: string;
      skillLevel: string;
      nodes: string;
      nodesUnlimited: string;
      nodesHint: string;
      candidateLines: string;
      candidateLinesHint: string;
      searchDepth: string;
      maxThinkingTime: string;
      minMoveDelay: string;
      minMoveDelayHint: string;
      drawThreshold: string;
      beginner: string;
      club: string;
      grandmaster: string;
      veryFast: string;
      tactical: string;
      strategic: string;
      instantBlitz: string;
      classical: string;
      relaxed: string;
      model: string;
      drawEven: string;
      default: string;
      aggressive: string;
      drawExplanation: string;
      pawns: string;
      reset: string;
      apply: string;
    };
    soloGame: {
      gameFinished: string;
      analysisAvailable: string;
      startReviewTitle: string;
      startReview: string;
      forfeitTitle: string;
      playingRed: string;
      playingBlack: string;
      randomSide: string;
      drawOfferTooEarly: string;
      drawRefused: string;
    };
    gameOver: {
      redVictory: string;
      blackVictory: string;
      humanVictory: string;
      draw: string;
      engineVictory: string;
      score: string;
      endReason: string;
      movesPlayed: string;
      checkmate: string;
      resignation: string;
      drawAgreement: string;
      sixtyMoves: string;
      repetition: string;
      timeout: string;
      stalemate: string;
      moveCount: string;
      reviewTitle: string;
      reviewTooltip: string;
      /** Localized sentences for each {@link TerminationCode}; decisive repetitions have their own sentence. `*_bot` variants name the bot that claimed or accepted a draw (`{player}`). */
      reasons: {
        checkmate: string;
        stalemate: string;
        timeout: string;
        resignation: string;
        draw_agreed: string;
        draw_agreed_bot: string;
        draw_claim_60: string;
        draw_claim_60_bot: string;
        draw_auto_80: string;
        repetition: string;
        repetition_loss: string;
      };
    };
    lab: {
      title: string;
      subtitle: string;
      opponentTitle: string;
      opponentSettings: string;
      analysisTitle: string;
      analysisEngine: string;
      analysisSettings: string;
      aidsTitle: string;
      aids: {
        evaluationBar: { label: string; hint: string };
        bestMoveArrow: { label: string; hint: string };
        evaluationGraph: { label: string; hint: string };
        engineBanner: { label: string; hint: string };
      };
    };
    pieces: {
      king: string;
      advisor: string;
      elephant: string;
      horse: string;
      chariot: string;
      cannon: string;
      soldier: string;
      tooltip: string;
    };
    captured: {
      emptyCaptured: string;
      emptyEliminated: string;
      advantageText: string;
      clockAria: string;
      pieceCount: string;
    };
  };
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
  engineBanner: {
    remote: string;
    calculating: string;
    idle: string;
    depth: string;
    nps: string;
    altLines: string;
    bestLine: string;
    configureEngine: string;
  };
  playerRow: {
    redCamp: string;
    blackCamp: string;
    toMove: string;
    human: string;
    localRed: string;
    localBlack: string;
  };
  gameContext: {
    /** Round of a tournament, as a pattern: `{round}` stands for its number. */
    round: string;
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
  /** Strings embedded in PGN game records (Event titles); caller-localized, builders stay pure. */
  gameRecord: {
    /** `{bot}` is substituted with the bot's display name. */
    eventVsBot: string;
    eventLocal: string;
    eventSimulation: string;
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
    databaseBadge: string;
    databaseSubtitle: string;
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
    /** Progress window shown while a selected engine is being loaded. */
    switch: {
      title: string;
      preparing: string;
      negotiating: string;
      applying: string;
      closeNow: string;
      closeIn: string;
      cancel: string;
      failed: string;
    };
    advanced: {
      title: string;
      summary: string;
    };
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
  resignModal: {
    title: string;
    description: string;
    confirmButton: string;
    cancelButton: string;
  };
  interruptModal: {
    prepareSolo: string;
    suspendSolo: string;
    replaceSuspendedSolo: string;
    suspendSoloError: string;
    title: string;
    description: string;
    targetModeLabel: string;
    confirmButton: string;
    cancelButton: string;
    warningNote: string;
  };
  soloGame: {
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
    offerDrawTooltip: string;
    claimDraw60: string;
    claimDrawTooltip: string;
    restart: string;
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
  humanVsHumanLocal: {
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
  licenseModal: {
    title: string;
    close: string;
    engineGplTitle: string;
    engineGplBadge: string;
    engineGplDescription: string;
    downloadSourceButton: string;
    downloadTooltip: string;
    sourceZipSize: string;
    repositoryLabel: string;
    repositoryLink: string;
    sourceDetails: string;
    nnueCredits: string;
    appNotice: string;
  };
}
