import type { TranslationDictionary } from '../types';

export const ru = {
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
    speedFast: '0,6с (Быстро)',
    speedNormal: '1,2с (Обычно)',
    speedSlow: '2,0с (Медленно)',
    speedAnalysis: '3,0с (Анализ)',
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
      sizeLabel: '4,9 МБ',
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
      'bamboo': { name: 'Натуральный бамбук' },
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
  playVsAi: {
    title: 'Играть против бота',
    botSelectionTitle: 'Выбрать бота',
    chooseSide: 'Выбрать сторону',
    sideRed: 'Красные',
    sideBlack: 'Чёрные',
    sideRandom: 'Случайно',
    timeControlTitle: 'Контроль времени',
    startGame: 'Начать партию',
    inGameWith: 'Партия против',
    changeBot: 'Сменить бота',
    resign: 'Сдаться',
    offerDraw: 'Предложить ничью',
    restart: 'Новая игра',
    customSettingsLink: 'Изменить пользовательские настройки',
    bots: {
      easy: {
        name: 'Новичок Ли',
        title: 'Начинающий',
        description: 'Иногда допускает ошибки, идеально подходит для освоения ловушек сянци.',
      },
      medium: {
        name: 'Мастер Чжан',
        title: 'Клубный игрок',
        description: 'Уверенный клубный уровень: без грубых тактических зеков, сбалансированная игра.',
      },
      hard: {
        name: 'Командир Чэнь',
        title: 'Региональный мастер',
        description: 'Уровень регионального мастера: острое тактическое зрение и глубокий расчёт.',
      },
      expert: {
        name: 'Fairy-Stockfish 14',
        title: 'Гроссмейстер NNUE',
        description: 'Максимальная сила нейросети Fairy-Stockfish NNUE.',
      },
      custom: {
        name: 'Пользовательский',
        title: 'Настраиваемый',
        description: 'Индивидуальная настройка параметров бота.',
      },
    },
  },
} satisfies TranslationDictionary;
