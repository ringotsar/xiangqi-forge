/**
 * Modal-window groups of the translation dictionary: PGN import, engine
 * settings, appearance, resignation, interruption and license.
 *
 * @remarks
 * Per-domain groups of {@link TranslationDictionary}; `types.ts` assembles the
 * groups and stays the import path every consumer uses.
 *
 * @packageDocumentation
 */

/** Strings of the PGN import window (database browser and import tab). */
export interface PgnModalDictionary {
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
}

/** Strings of the engine settings window. */
export interface EngineModalDictionary {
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
}

/** Strings of the appearance window. */
export interface ThemeModalDictionary {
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
}

/** Strings of the resignation confirmation window. */
export interface ResignModalDictionary {
  title: string;
  description: string;
  confirmButton: string;
  cancelButton: string;
}

/** Strings of the interrupted-game window. */
export interface InterruptModalDictionary {
  prepareHumanVsBot: string;
  suspendHumanVsBot: string;
  replaceSuspendedHumanVsBot: string;
  suspendHumanVsBotError: string;
  title: string;
  description: string;
  targetModeLabel: string;
  confirmButton: string;
  cancelButton: string;
  warningNote: string;
}

/** Strings of the license window. */
export interface LicenseModalDictionary {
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
}
