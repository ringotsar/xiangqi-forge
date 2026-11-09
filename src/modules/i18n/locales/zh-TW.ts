import type { TranslationDictionary } from '../types';

export const zhTW = {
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
      'bamboo': { name: '天然楠竹棋盤' },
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
  playVsAi: {
    title: '人機對弈',
    botSelectionTitle: '選擇機器人',
    chooseSide: '選擇陣營',
    sideRed: '紅方',
    sideBlack: '黑方',
    sideRandom: '隨機',
    timeControlTitle: '對局時限',
    startGame: '開始對局',
    inGameWith: '正在對弈：',
    changeBot: '更換機器人',
    resign: '認輸',
    offerDraw: '提和',
    restart: '新對局',
    customSettingsLink: '修改自訂設定',
    bots: {
      easy: {
        name: '李新手',
        title: '初學者',
        description: '偶爾出現失誤，適合初學者熟悉象棋基本戰術與陷阱。',
      },
      medium: {
        name: '張大師',
        title: '俱樂部棋手',
        description: '紮實的俱樂部水準：極少出現明顯漏算，著法沉穩均衡。',
      },
      hard: {
        name: '陳司令',
        title: '省市大師',
        description: '省市級大師水準：戰術敏銳，具備深度的局勢算度。',
      },
      expert: {
        name: 'Fairy-Stockfish 14',
        title: '特級大師 NNUE',
        description: 'Fairy-Stockfish NNUE 深度神經網路的最高算力水準。',
      },
      custom: {
        name: '自訂',
        title: '專屬自訂',
        description: '自由自訂各項引擎參數與算力。',
      },
    },
  },
} satisfies TranslationDictionary;
