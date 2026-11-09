import type { TranslationDictionary } from '../types';

export const vi = {
  languageName: 'Tiếng Việt',
  header: {
    title: 'Xiangqi Forge',
    chineseSubtitle: '象棋分析器',
    description: 'Trình phân tích ván cờ tướng & Động cơ Fairy-Stockfish WASM',
    engineSettings: 'Cài đặt động cơ',
    loadPgn: 'Tải PGN',
    language: 'Ngôn ngữ',
    selectLanguage: 'Chọn ngôn ngữ',
    theme: 'Giao diện',
    themeLight: 'Sáng',
    themeDark: 'Tối',
    themeSystem: 'Hệ thống',
    selectTheme: 'Chọn giao diện',
  },
  gameHeader: {
    round: 'Vòng',
    redCamp: 'Bên Đỏ',
    blackCamp: 'Bên Đen',
    toMove: 'Lượt đi',
    local: 'Cục bộ',
    remote: 'Đám mây',
    calculating: 'Đang tính toán...',
    idle: 'Chờ',
    depth: 'Độ sâu:',
    nps: 'Nps:',
    altLines: 'Các biến phân tích phụ',
    bestLine: 'Biến tối ưu (PV):',
    configureEngine: 'Cấu hình thông số động cơ Stockfish',
  },
  gameControls: {
    firstMove: 'Nước đầu tiên (Mũi tên lên)',
    prevMove: 'Nước trước (Mũi tên trái)',
    play: 'Tự động phát (Phím cách)',
    pause: 'Tạm dừng (Phím cách)',
    nextMove: 'Nước tiếp theo (Mũi tên phải)',
    lastMove: 'Nước cuối cùng (Mũi tên xuống)',
    flipBoard: 'Xoay bàn cờ (F)',
    flipTooltip: 'Xoay bàn cờ (Phím tắt: F)',
    flipViewRed: 'Góc nhìn Đỏ',
    flipViewBlack: 'Góc nhìn Đen',
    speedTooltip: 'Tốc độ phát lại tự động',
    speedFast: '0,6s (Nhanh)',
    speedNormal: '1,2s (Bình thường)',
    speedSlow: '2,0s (Chậm)',
    speedAnalysis: '3,0s (Phân tích)',
    changeStyle: 'Đổi kiểu quân cờ',
    themeLabel: 'Chủ đề',
    themeTooltip: 'Đổi chủ đề bàn cờ và quân cờ (Truyền thống, Phương Tây, Kỳ ảo, Tùy chỉnh)',
    themeChinese: 'Truyền thống',
    themeWxf: 'WXF',
    themeIcons: 'Biểu tượng',
    styleTraditional: 'Truyền thống',
    styleWestern: 'Phương Tây',
    styleIcons: 'Biểu tượng',
    shortcuts: 'Phím tắt bàn phím',
    coordinatesLabel: 'Tọa độ',
    showCoordinates: 'Hiện tọa độ (hàng/cột)',
    hideCoordinates: 'Ẩn tọa độ (hàng/cột)',
    soundOn: 'Âm thanh',
    soundOff: 'Tắt tiếng',
    soundEnabled: 'Âm thanh bật (Nhấp để tắt)',
    soundMuted: 'Âm thanh tắt (Nhấp để bật)',
  },
  moveHistory: {
    title: 'Biên bản nước đi',
    halfMoves: 'nửa nước',
    startPos: 'Thế cờ ban đầu',
    red: 'Đỏ',
    black: 'Đen',
    noMoves: 'Chưa có nước đi nào',
  },
  evaluation: {
    title: 'Đánh giá thế cờ',
    equal: 'Cân bằng',
    redAdvantage: 'Đỏ ưu thế',
    blackAdvantage: 'Đen ưu thế',
    mate: 'Chiếu bí',
    graphTitle: 'Biểu đồ đánh giá',
    advantageTooltip: 'Điểm ưu thế tính toán bởi Fairy-Stockfish',
    moveLabel: 'Nước',
  },
  pgnModal: {
    title: 'Tải ván cờ tướng',
    description: 'Dán văn bản PGN cờ tướng hoặc kéo thả tệp .pgn vào bên dưới.',
    dropzone: 'Kéo và thả tệp PGN hoặc nhấp để duyệt',
    dropzoneActive: 'Thả tệp vào đây...',
    browse: 'Duyệt tệp tin',
    acceptedFormats: 'Định dạng hỗ trợ: .pgn, .txt',
    orPaste: 'Hoặc dán trực tiếp ký hiệu PGN / WXF / UCI:',
    placeholder: 'Dán mã PGN của bạn vào đây (ví dụ: thẻ [Event ...], nước đi WXF hoặc UCI)...',
    sampleGames: 'Ván cờ khai cuộc tiêu chuẩn & thế cờ thế:',
    selectSample: 'Chọn một ván cờ mẫu...',
    loadButton: 'Tải ván cờ',
    loadAndAnalyze: 'Tải & Phân tích',
    cancelButton: 'Hủy bỏ',
    errorTitle: 'Lỗi khi phân tích PGN:',
    samples: {
      danTiPaoTitle: 'Đơn Đề Pháo đối Trung Pháo',
      danTiPaoDesc: 'Khai cuộc kinh điển Pháo đầu công phá Đơn đề mã phòng thủ',
      wangVsZhengTitle: 'Vương Thiên Nhất vs Trịnh Duy Đồng',
      wangVsZhengDesc: 'Trận đỉnh cao giữa hai đại cao thủ cờ tướng thế giới',
      tsumeTitle: 'Sát cục kinh điển (Cờ tàn nghệ thuật)',
      tsumeDesc: 'Thế cờ FEN chiến thuật với chuỗi nước chiếu bí không thể cản phá',
    },
  },
  engineModal: {
    headerTitle: '1. Cài đặt hiệu năng & tính toán của động cơ ⚙️',
    headerSubtitle:
      'Các thông số này trực tiếp điều khiển sức mạnh phần cứng cấp cho động cơ và cách duyệt cây nước đi.',
    closeAriaLabel: 'Đóng hộp thoại',
    resetSuccess: 'Đã khôi phục cài đặt mặc định thành công!',
    resetButtonTooltip: 'Khôi phục các cài đặt mặc định khuyến nghị',
    resetButton: 'Đặt lại về giá trị mặc định',
    cancelButton: 'Hủy bỏ',
    applyButton: 'Áp dụng cài đặt',
    multiPv: {
      title: 'Số biến phân tích đồng thời (MultiPV)',
      badgeOne: 'biến',
      badgeMultiple: 'biến',
      description:
        'Xác định số lượng biến thể thay thế được tính toán đồng thời (thường từ 1 đến 5 biến).',
      recommended: 'biến (Khuyến nghị)',
      lineUnit: 'biến',
      linesUnit: 'biến',
    },
    depth: {
      title: 'Độ sâu tính toán (Search Depth)',
      unlimited: 'Không giới hạn (∞)',
      unit: 'nửa nước',
      description:
        'Đặt số nửa nước tối đa được tính toán trước (ví dụ 18, 22, 26, 30 nước hoặc vô hạn).',
      defaultLabel: '18 (Mặc định)',
    },
    searchTime: {
      title: 'Thời gian suy nghĩ mỗi nước (Search Time)',
      infinite: 'Vô hạn (∞)',
      unitOne: 'giây',
      unitMultiple: 'giây',
      description:
        'Giới hạn thời gian cấp cho động cơ trên một thế cờ nhất định (ví dụ 4, 8, 12 giây hoặc vô hạn).',
      fastLabel: '2s (Nhanh)',
      defaultLabel: '4s (Mặc định)',
      deepLabel: '12s (Sâu)',
    },
    threads: {
      title: 'Số luồng / nhân vi xử lý (Threads)',
      badgeOne: 'nhân riêng biệt',
      badgeMultiple: 'nhân riêng biệt',
      description:
        'Số lượng nhân CPU logic hoặc vật lý dành riêng cho việc tính toán song song (thường từ 1 đến 16 nhân).',
      detectedHost: 'Phần cứng máy chủ phát hiện:',
      logicalCores: 'nhân logic',
      unitOne: 'nhân',
      unitMultiple: 'nhân',
    },
    hash: {
      title: 'Bộ nhớ bảng băm / RAM (Hash Size)',
      unit: 'MB',
      description:
        'Dung lượng RAM dành riêng để lưu trữ các thế cờ đã đánh giá nhằm tránh tính toán trùng lặp (thường từ 16 MB đến 1024 MB, lên đến 2048 MB).',
    },
    modes: {
      title: 'Chế độ phân tích của động cơ',
      description:
        'Chọn nguồn tính toán: động cơ WASM cục bộ siêu nhanh, mạng nơ-ron đại kiện tướng, kho cờ đám mây ChessDB hoặc máy chủ API từ xa tùy chỉnh.',
      fairyHceTitle: 'Fairy-Stockfish HCE',
      fairyHceBadge: 'Cục bộ (1,6 MB)',
      fairyHceDesc:
        'Thuật toán đánh giá truyền thống tích hợp (Handcrafted Evaluation). Hoàn toàn ngoại tuyến, tức thì và tiết kiệm pin.',
      fairyNnueTitle: 'Fairy-Stockfish NNUE',
      fairyNnueBadge: 'Cục bộ (~12 MB)',
      fairyNnueDesc:
        'Mạng nơ-ron sâu được huấn luyện riêng cho Cờ tướng. Độ chính xác chiến thuật và vị trí cao nhất, 100% riêng tư trong trình duyệt.',
      chessDbTitle: 'Đám mây ChessDB',
      chessDbBadge: 'Đám mây công cộng',
      chessDbDesc:
        'Kho cờ đám mây thế giới (chessdb.cn). Đánh giá khai cuộc và tàn cuộc tức thì từ siêu máy tính.',
      customApiTitle: 'API tùy chỉnh',
      customApiBadge: 'Đám mây riêng',
      customApiDesc:
        'Chuyển tải tính toán nặng sang máy chủ hoặc cụm tính toán chuyên dụng của riêng bạn qua cổng REST (POST /evaluate).',
      endpointLabel: 'URL cổng API tùy chỉnh:',
      endpointPlaceholder: 'https://api.xiangqi-forge.app/engine/v1',
      chessDbNote:
        'Truy vấn trực tiếp API công cộng miễn phí chessdb.cn. Hàng triệu thế cờ đã tính sẵn mà không tốn CPU thiết bị.',
      localPerformanceHint:
        'Các cài đặt bên dưới (Số luồng CPU, Bộ nhớ Hash) dùng để tinh chỉnh hiệu suất động cơ cục bộ.',
      cloudPerformanceHint:
        'Ở chế độ đám mây, các phép tính được thực hiện từ xa trên các máy chủ chuyên dụng.',
      notApplicableCloud: 'Không áp dụng ở chế độ Đám mây',
      serverManaged: 'Do máy chủ từ xa quản lý',
    },
    model: {
      title: 'Mô hình động cơ & Mạng nơ-ron',
      description:
        'Lựa chọn phiên bản động cơ và kích thước mạng đánh giá (ví dụ Stockfish NNUE 40 MB đầy đủ, bản 7 MB rút gọn, HCE cổ điển hoặc Komodo).',
      models: {
        'stockfish-nnue-full': {
          name: 'Stockfish NNUE đầy đủ',
          badge: 'Khuyến nghị',
          size: '40 MB',
          description:
            'Mạng nơ-ron hoàn chỉnh 40 MB cho độ chính xác chiến thuật và chiến lược tối đa.',
        },
        'stockfish-nnue-light': {
          name: 'Stockfish NNUE rút gọn',
          badge: 'Nhanh',
          size: '7 MB',
          description:
            'Phiên bản nhẹ 7 MB tải cực nhanh với mức tiêu thụ bộ nhớ tối thiểu.',
        },
        'stockfish-classic-hce': {
          name: 'Stockfish Cổ điển HCE',
          badge: 'Cổ điển',
          size: '1,6 MB',
          description:
            'Động cơ thuật toán truyền thống không dùng mạng nơ-ron (thuần đánh giá thủ công).',
        },
        'komodo-xiangqi': {
          name: 'Komodo Cờ tướng',
          badge: 'Thế trận',
          size: '15 MB',
          description:
            'Động cơ tập trung vào cấu trúc chốt, thế trận và phối hợp quân dài hạn.',
        },
      },
    },
    compute: {
      title: 'Tính toán cục bộ vs Đám mây',
      description:
        'Chuyển đổi giữa tính toán cục bộ trên trình duyệt thiết bị hoặc chuyển tải lên máy chủ đám mây.',
      localTitle: 'Tính toán cục bộ (Trình duyệt / WASM)',
      localDesc:
        'Chạy hoàn toàn trên các nhân CPU của thiết bị mà không cần kết nối internet.',
      remoteTitle: 'Tính toán đám mây (Máy chủ từ xa)',
      remoteDesc:
        'Chuyển các phân tích nặng sang máy chủ đám mây đa nhân tần số cao.',
      endpointLabel: 'URL cổng API từ xa:',
    },
    gplSource: {
      title: 'Mã nguồn động cơ & Giấy phép',
      badge: 'GNU GPLv3',
      description:
        'Fairy-Stockfish là phần mềm tự do theo giấy phép GNU General Public License v3.0. Tuân theo các điều khoản của GPLv3, toàn bộ mã nguồn C++, trọng số mạng nơ-ron Xiangqi NNUE và tập lệnh biên dịch WebAssembly có thể tải xuống bên dưới ở định dạng ZIP.',
      downloadButton: 'Tải xuống mã nguồn đầy đủ (ZIP)',
      zipTooltip: 'Định dạng .zip (Tương thích với mọi hệ điều hành)',
      sizeLabel: '4,9 MB',
    },
  },
  themeModal: {
    title: 'Chủ đề & Giao diện',
    subtitle: 'Tùy chỉnh diện mạo bàn cờ và kiểu dáng quân cờ',
    selectTheme: 'Chọn chủ đề bàn cờ và quân cờ',
    dialogAria: 'Chủ đề bàn cờ và quân cờ',
    close: 'Đóng',
    chinese: 'Truyền thống',
    personalized: 'Tùy biến',
    chineseCategory: 'Truyền thống Á Đông',
    westernCategory: 'Phương Tây',
    fantasyCategory: 'Kỳ ảo',
    personalizedCategory: 'Tùy chỉnh',
    chineseHelp:
      'Bộ cờ hài hòa lấy cảm hứng từ mỹ thuật cổ điển và hoàng cung phương Đông.',
    westernHelp:
      'Chủ đề phương Tây phù hợp với ký hiệu quốc tế WXF, biểu tượng minh họa và bàn cờ câu lạc bộ.',
    fantasyHelp:
      'Các chủ đề sáng tạo và thế giới kỳ ảo: khám phá nét nghệ thuật độc đáo và vui tươi của cờ tướng.',
    personalizedHelp:
      'Tự do phối hợp bộ cờ: chọn một chủ đề cho bàn cờ và một chủ đề riêng cho quân cờ.',
    boardTheme: '1. Chủ đề Bàn cờ',
    pieceTheme: '2. Chủ đề Quân cờ',
    boardLabel: 'Bàn cờ',
    piecesLabel: 'Quân cờ',
    personalizedActive: 'Cấu hình tùy biến đang hoạt động',
    showCoordinates: 'Số hàng/cột tọa độ',
    done: 'Áp dụng & Đóng',
    styleChinese: 'Phong cách Á Đông',
    styleWestern: 'Phong cách Phương Tây',
    styleFantasy: 'Phong cách Kỳ ảo',
    traditionalChars: 'Chữ Hán truyền thống',
    wxfNotation: 'Ký hiệu quốc tế WXF',
    childDrawing: 'Tranh vẽ thiếu nhi',
    chessIcons: 'Biểu tượng cờ vua',
    presets: {
      'classic-wood': {
        name: 'Gỗ truyền thống',
        description:
          'Bàn cờ gỗ ấm áp với quân cờ khắc chữ thư pháp truyền thống.',
        badge: 'Kinh điển',
      },
      'ink-parchment': {
        name: 'Mực tàu & Giấy điệp',
        description:
          'Không gian thư pháp trang nhã, giấy cổ và nét mực đen tuyền.',
        badge: 'Ưa chuộng',
      },
      'imperial-jade': {
        name: 'Ngọc bích Hoàng cung',
        description:
          'Khung ngọc bích thanh tao với quân cờ sơn ngà điểm vàng.',
        badge: 'Cao quý',
      },
      'bamboo-garden': {
        name: 'Vườn trúc',
        description:
          'Bàn cờ tre vàng sáng và quân cờ thanh thoát tạo độ rõ nét tối đa.',
        badge: '',
      },
      'red-lacquer': {
        name: 'Sơn mài Tử Cấm Thành',
        description:
          'Sơn mài đỏ chu sa lộng lẫy và viền vàng vương giả.',
        badge: 'Đẳng cấp',
      },
      'western-club': {
        name: 'Câu lạc bộ WXF Quốc tế',
        description:
          'Ký hiệu WXF chính thức trên bàn cờ thi đấu hiện đại, lý tưởng cho người mới học.',
        badge: 'Chuẩn WXF',
      },
      'slate-minimal': {
        name: 'Đá phiến tối giản',
        description:
          'Thiết kế tối giản hiện đại với tông đá núi lửa và độ tương phản dịu mắt.',
        badge: 'Hiện đại',
      },
      'chess-icons': {
        name: 'Cờ tướng lai Cờ vua',
        description:
          'Quân cờ được biểu thị bằng biểu tượng cờ vua phương Tây giúp nhận biết nhanh chóng.',
        badge: 'Dễ nhận biết',
      },
      'walnut-deluxe': {
        name: 'Gỗ óc chó thi đấu',
        description:
          'Bàn cờ gỗ óc chó đánh vecni sẫm màu với quân cờ WXF cao cấp.',
        badge: 'Sang trọng',
      },
      'child-drawing': {
        name: 'Nét vẽ trẻ thơ',
        description:
          'Thế giới vui tươi ngây thơ với bút chì màu, sáp màu và dòng sông minh họa ngộ nghĩnh.',
        badge: 'Vui nhộn',
      },
    },
    boards: {
      'classic-wood': { name: 'Gỗ cổ điển' },
      'bamboo': { name: 'Tre tự nhiên' },
      'ink-parchment': { name: 'Giấy cổ & Mực nho' },
      'imperial-jade': { name: 'Ngọc bích Cung đình' },
      'red-lacquer': { name: 'Sơn mài Chu sa & Vàng' },
      'tournament-green': { name: 'Xanh nỉ Thi đấu' },
      'slate-stone': { name: 'Đá phiến khoáng' },
      'walnut-dark': { name: 'Gỗ óc chó sẫm' },
      'child-drawing-board': { name: 'Tranh vẽ trẻ thơ' },
    },
    pieces: {
      'traditional-wood': { name: 'Chữ Hán khắc gỗ' },
      'traditional-ink': { name: 'Thư pháp Mực tàu' },
      'traditional-jade': { name: 'Ngà voi & Ngọc bích' },
      'western-tokens': { name: 'Ký hiệu WXF Hiện đại' },
      'western-chess-icons': { name: 'Biểu tượng Cờ vua lai' },
      'western-wood-wxf': { name: 'Gỗ hoàng dương WXF Thi đấu' },
      'child-drawing-pieces': { name: 'Bút sáp màu Trẻ thơ' },
    },
  },
  interruptModal: {
    title: 'Ngắt ván cờ hiện tại?',
    description:
      'Một ván cờ hiện đang diễn ra. Nếu bạn chuyển chế độ chơi, ván cờ hiện tại sẽ bị ngắt và tiến trình của bạn sẽ bị mất.',
    targetModeLabel: 'Chế độ mới đã chọn:',
    confirmButton: 'Ngắt và chuyển đổi',
    cancelButton: 'Tiếp tục ván chơi',
    warningNote: 'Bàn cờ sẽ được khởi tạo lại cho chế độ mới.',
  },
  playVsAi: {
    title: 'Chơi với máy',
    botSelectionTitle: 'Chọn đối thủ máy',
    chooseSide: 'Chọn bên',
    sideRed: 'Đỏ',
    sideBlack: 'Đen',
    sideRandom: 'Ngẫu nhiên',
    timeControlTitle: 'Thời gian ván đấu',
    startGame: 'Bắt đầu ván cờ',
    inGameWith: 'Đang đấu với',
    changeBot: 'Đổi đối thủ',
    resign: 'Xin thua',
    offerDraw: 'Cầu hòa',
    restart: 'Ván cờ mới',
    customSettingsLink: 'Chỉnh sửa cài đặt tùy chỉnh',
    bots: {
      easy: {
        name: 'Tập sự Lý',
        title: 'Người mới bắt đầu',
        description: 'Thỉnh thoảng mắc sai lầm, lý tưởng để học các bẫy khai cuộc cờ tướng.',
      },
      medium: {
        name: 'Sư phụ Trương',
        title: 'Kỳ thủ Câu lạc bộ',
        description: 'Trình độ câu lạc bộ vững chắc: không mắc sai lầm chiến thuật thô thiển, lối chơi cân bằng.',
      },
      hard: {
        name: 'Chỉ huy Trần',
        title: 'Kiện tướng Khu vực',
        description: 'Đẳng cấp kiện tướng: tầm nhìn chiến thuật sắc bén và tính toán nước đi sâu sắc.',
      },
      expert: {
        name: 'Fairy-Stockfish 14',
        title: 'Đại kiện tướng NNUE',
        description: 'Sức mạnh tối đa của mạng nơ-ron Fairy-Stockfish NNUE.',
      },
      custom: {
        name: 'Tùy chỉnh',
        title: 'Tùy chỉnh',
        description: 'Cấu hình bot tùy chỉnh theo yêu cầu.',
      },
    },
  },
} satisfies TranslationDictionary;
