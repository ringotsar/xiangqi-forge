import type { TranslationDictionary } from '../types';

export const zhCN = {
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
      'bamboo': { name: '天然楠竹棋盘' },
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
  playVsAi: {
    title: '人机对战',
    botSelectionTitle: '选择机器人',
    chooseSide: '选择阵营',
    sideRed: '红方',
    sideBlack: '黑方',
    sideRandom: '随机',
    timeControlTitle: '对局用时',
    startGame: '开始对局',
    inGameWith: '正在对局：',
    changeBot: '更换机器人',
    resign: '认输',
    offerDraw: '提和',
    restart: '新对局',
    customSettingsLink: '修改自定义设置',
    bots: {
      easy: {
        name: '李新手',
        title: '初学者',
        description: '偶尔出现失误，适合初学者熟悉象棋基本战术与陷阱。',
      },
      medium: {
        name: '张大师',
        title: '俱乐部棋手',
        description: '扎实的俱乐部水平：极少出现明显漏算，着法沉稳均衡。',
      },
      hard: {
        name: '陈司令',
        title: '省市大师',
        description: '省市级大师水平：战术敏锐，具备深度的局势算度。',
      },
      expert: {
        name: 'Fairy-Stockfish 14',
        title: '特级大师 NNUE',
        description: 'Fairy-Stockfish NNUE 深度神经网络的最高算力水准。',
      },
      custom: {
        name: '自定义',
        title: '专属定制',
        description: '自由定制各项引擎参数与算力。',
      },
    },
  },
} satisfies TranslationDictionary;
