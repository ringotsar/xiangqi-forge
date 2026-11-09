import type { TranslationDictionary } from '../types';

export const es = {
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
    speedFast: '0,6s (Rápido)',
    speedNormal: '1,2s (Normal)',
    speedSlow: '2,0s (Lento)',
    speedAnalysis: '3,0s (Análisis)',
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
      sizeLabel: '4,9 MB',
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
      'bamboo': { name: 'Bambú Natural' },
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
  playVsAi: {
    title: 'Jugar contra un bot',
    botSelectionTitle: 'Seleccionar un bot',
    chooseSide: 'Elegir bando',
    sideRed: 'Rojo',
    sideBlack: 'Negro',
    sideRandom: 'Aleatorio',
    timeControlTitle: 'Control de tiempo',
    startGame: 'Comenzar partida',
    inGameWith: 'Partida en curso contra',
    changeBot: 'Cambiar bot',
    resign: 'Rendirse',
    offerDraw: 'Ofrecer tablas',
    restart: 'Nueva partida',
    customSettingsLink: 'Modificar ajustes personalizados',
    bots: {
      easy: {
        name: 'Novato Li',
        title: 'Principiante',
        description: 'Comete errores ocasionales, ideal para aprender las celadas del Xiangqi.',
      },
      medium: {
        name: 'Maestro Zhang',
        title: 'Jugador de Club',
        description: 'Sólido nivel de club: sin errores tácticos graves, juego posicional equilibrado.',
      },
      hard: {
        name: 'Comandante Chen',
        title: 'Maestro Regional',
        description: 'Nivel de maestro regional: cálculo táctico afilado y búsqueda profunda.',
      },
      expert: {
        name: 'Fairy-Stockfish 14',
        title: 'Gran Maestro NNUE',
        description: 'Máxima fuerza del modelo neuronal Fairy-Stockfish NNUE.',
      },
      custom: {
        name: 'Personalizado',
        title: 'A medida',
        description: 'Configuración personalizada a medida.',
      },
    },
  },
} satisfies TranslationDictionary;
