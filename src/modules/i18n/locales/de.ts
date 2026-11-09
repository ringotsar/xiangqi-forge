import type { TranslationDictionary } from '../types';

export const de = {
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
    speedFast: '0,6s (Schnell)',
    speedNormal: '1,2s (Normal)',
    speedSlow: '2,0s (Langsam)',
    speedAnalysis: '3,0s (Analyse)',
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
          size: '1,6 MB',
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
      sizeLabel: '4,9 MB',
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
      'bamboo': { name: 'Natürlicher Bambus' },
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
  playVsAi: {
    title: 'Gegen einen Bot spielen',
    botSelectionTitle: 'Bot auswählen',
    chooseSide: 'Seite wählen',
    sideRed: 'Rot',
    sideBlack: 'Schwarz',
    sideRandom: 'Zufall',
    timeControlTitle: 'Bedenkzeit',
    startGame: 'Partie starten',
    inGameWith: 'Laufende Partie gegen',
    changeBot: 'Bot wechseln',
    resign: 'Aufgeben',
    offerDraw: 'Remis anbieten',
    restart: 'Neues Spiel',
    customSettingsLink: 'Benutzerdefinierte Einstellungen anpassen',
    bots: {
      easy: {
        name: 'Novize Li',
        title: 'Anfänger',
        description: 'Macht gelegentliche Fehler, ideal zum Erlernen von Xiangqi-Fallen.',
      },
      medium: {
        name: 'Meister Zhang',
        title: 'Vereinsspieler',
        description: 'Solides Vereinsniveau: keine groben taktischen Fehler, ausgewogenes Positionsspiel.',
      },
      hard: {
        name: 'Kommandant Chen',
        title: 'Regionalmeister',
        description: 'Regionalmeister-Niveau: scharfe Taktik und tiefe Vorausberechnung.',
      },
      expert: {
        name: 'Fairy-Stockfish 14',
        title: 'Großmeister NNUE',
        description: 'Maximale Spielstärke des Fairy-Stockfish NNUE-Neuronalnetzes.',
      },
      custom: {
        name: 'Benutzerdefiniert',
        title: 'Individuell',
        description: 'Maßgeschneiderte Bot-Konfiguration.',
      },
    },
  },
} satisfies TranslationDictionary;
