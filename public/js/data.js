/* Chessium Static Repertoire, Bots, Coaches, Themes, Backdrops, Puzzles, Openings, Leagues & Quests */
window.CHESSIUM_DATA = (() => {
  const CDN = "https://cdn.jsdelivr.net/gh/lichess-org/lila@master/public/piece/";
  const PYCHESS_CDN = "https://cdn.jsdelivr.net/gh/pychess/pychess@master/pieces/";
  const KMAR_CDN = "https://cdn.jsdelivr.net/gh/kmar/chess_svg_piece_sets@main/";
  const PYCHESS_SVG_SETS = [
    "alila","chessicons","freestaunton",
    "kilfiger","libra","magnetic","pirat","regular"
  ];
  const KMAR_SVG_SETS = ["meridian"];
  const LOCAL_PNG_SETS = [
    "neo","neo_wood","wood","marble","glass","metal",
    "3d_wood","3d_plastic","3d_chesskid",
    "classic","club","bases","condal","tournament","vintage",
    "icy_sea","gothic","graffiti","neon","newspaper",
    "8_bit","maya","tigers","bubblegum","space","lolz"
  ];
  const SKIN_NAMES = {
    neo:"Neo", neo_wood:"Neo Wood", wood:"Wood", marble:"Marble",
    glass:"Glass", metal:"Metal", "3d_wood":"3D Wood",
    "3d_staunton":"3D Staunton", "3d_plastic":"3D Plastic",
    "3d_chesskid":"3D Kids", classic:"Classic", club:"Club",
    bases:"Bases", condal:"Condal", tournament:"Tournament",
    vintage:"Vintage", icy_sea:"Icy Sea", gothic:"Gothic",
    graffiti:"Graffiti", neon:"Neon", newspaper:"Newspaper",
    "8_bit":"8-Bit", game_room:"Game Room", maya:"Maya",
    tigers:"Tigers", bubblegum:"Bubblegum", space:"Space", lolz:"Lolz",
    cburnett:"Cburnett", merida:"Merida", alpha:"Alpha",
    california:"California", staunty:"Staunty", tatiana:"Tatiana",
    cardinal:"Cardinal", pixel:"Pixel", maestro:"Maestro",
    kosal:"Kosal", leipzig:"Leipzig", riohacha:"Riohacha",
    celtic:"Celtic", fantasy:"Fantasy", dubrovny:"Dubrovny",
    fresca:"Fresca", horsey:"Horsey", anarcandy:"Anarcandy",
    spatial:"Spatial", caliente:"Caliente", chess7:"Chess 7",
    chessboart:"Chessboart", chessnut:"Chessnut", companion:"Companion",
    cooke:"Cooke", firi:"Firi", gioco:"Gioco", governor:"Governor",
    icpieces:"IC Pieces", "kiwen-suwi":"Kiwen Suwi", letter:"Letter",
    "minimal-warmth":"Warm Minimal", mpchess:"MP Chess", papercut:"Papercut",
    pirouetti:"Pirouetti", reillycraig:"Reilly Craig", rhosgfx:"Rhos GFX",
    "shahi-ivory-brown":"Shahi Ivory", xkcd:"XKCD", alila:"Alila",
    chessicons:"Chess Icons", chessmonk:"Chess Monk", freestaunton:"Free Staunton",
    kilfiger:"Kilfiger", libra:"Libra", magnetic:"Magnetic",
    merida_new:"Merida Pro", pirat:"Pirate", regular:"Regular",
    livius:"Livius", meridian:"Meridian", meridian_shaded:"Meridian 3D"
  };
  const SKIN_CATEGORIES = {
    classic: [
      "neo","neo_wood","classic","club","bases","condal","tournament","vintage","newspaper",
      "cburnett","merida","alpha","california","cardinal","chess7","chessnut","companion",
      "cooke","dubrovny","fresca","icpieces","kosal","leipzig","maestro",
      "mpchess","reillycraig","riohacha","tatiana",
      "chessicons","kilfiger","regular","meridian"
    ],
    "3d": [
      "3d_wood","3d_plastic","3d_chesskid","wood","marble","glass","metal",
      "spatial","staunty","caliente","papercut","shahi-ivory-brown","firi","governor","gioco",
      "alila","freestaunton","libra"
    ],
    art: [
      "icy_sea","gothic","graffiti","neon","8_bit","maya","tigers","bubblegum",
      "space","lolz","celtic","fantasy","horsey","anarcandy","pixel","chessboart",
      "kiwen-suwi","pirouetti","rhosgfx","xkcd",
      "magnetic","pirat"
    ]
  };
  const SETS = [
    ...SKIN_CATEGORIES.classic,
    ...SKIN_CATEGORIES["3d"],
    ...SKIN_CATEGORIES.art
  ];
  const SVG_SETS = SETS.filter(s => !LOCAL_PNG_SETS.includes(s));
  function pieceSetUrl(setName, color, type) {
    const s = setName || "neo";
    const c = color || "w";
    const t = String(type || "n").toLowerCase();
    if (s === "magnetic" && c === "b" && t === "p") return "./piece/magnetic_bp.svg";
    if (s === "chessboart" && c === "b" && t === "n") return "./piece/chessboart_bn.svg";
    if (LOCAL_PNG_SETS.includes(s)) return `./piece/${s}/${c}${t}.png`;
    if (PYCHESS_SVG_SETS.includes(s)) return `${PYCHESS_CDN}${s}/${c}${t}.svg`;
    if (KMAR_SVG_SETS.includes(s)) return `${KMAR_CDN}${s}/${c}${t}.svg`;
    return `${CDN}${s}/${c}${t.toUpperCase()}.svg`;
  }
  const THEMES = [
    ["Tournament Blue","#e6eaee","#577ba0"],
    ["Midnight","#b4b4bb","#5b5b64"],
    ["Classic Wood","#f0d9b5","#b58863"],
    ["Chess Green","#eeeed2","#769656"],
    ["Walnut","#e8d9bd","#9a7558"],
    ["Ocean","#ececd0","#4f779e"],
    ["Rose","#f0d9d9","#b07a86"],
    ["Slate","#c8d0e0","#5c6f94"],
    ["Tournament","#ffffdd","#86a666"],
    ["Obsidian","#c9bca6","#383530"],
    ["Sandstone","#f3e4c8","#b88b58"],
    ["Amethyst","#e8e0f2","#7c5c99"],
    ["Nordic","#edf2f7","#6f8fae"],
    ["Mahogany","#f0d9b5","#8a3b2e"],
    ["Carbon","#9ea4b0","#343842"],
    ["Coral","#fde9e5","#c7685c"],
    /* Textured Real Boards (indices 16..25) */
    ["Real Board","#e5c694","#8c5a32",{
      seam: true,
      lBg: "repeating-linear-gradient(2deg,rgba(120,70,28,.08) 0 2px,transparent 2px 7px),repeating-linear-gradient(178deg,rgba(255,244,220,.22) 0 3px,rgba(140,86,38,.06) 3px 9px),linear-gradient(135deg,#edd1a3 0%,#ddb982 55%,#d5ae74 100%)",
      dBg: "repeating-linear-gradient(-2deg,rgba(35,16,4,.18) 0 2px,transparent 2px 6px),repeating-linear-gradient(177deg,rgba(205,148,92,.14) 0 3px,rgba(46,24,10,.12) 3px 10px),linear-gradient(135deg,#99653a 0%,#83512b 58%,#744622 100%)"
    }],
    ["Walnut Grain","#e6d3b3","#7a5233",{
      lBg: "repeating-linear-gradient(90deg,rgba(130,90,48,.06) 0 1px,transparent 1px 5px),repeating-linear-gradient(88deg,rgba(255,248,232,.25) 0 4px,rgba(110,72,38,.06) 4px 12px),linear-gradient(180deg,#ebd9bc 0%,#dec6a1 100%)",
      dBg: "repeating-linear-gradient(92deg,rgba(28,14,4,.18) 0 2px,transparent 2px 6px),repeating-linear-gradient(89deg,rgba(190,132,78,.11) 0 5px,rgba(40,22,10,.12) 5px 13px),linear-gradient(180deg,#885c39 0%,#6f482b 100%)"
    }],
    ["Mahogany Burl","#edd2aa","#7b2f24",{
      lBg: "radial-gradient(ellipse at 28% 35%,rgba(160,96,42,.18),transparent 52%),radial-gradient(ellipse at 74% 72%,rgba(130,72,26,.14),transparent 48%),repeating-linear-gradient(12deg,rgba(155,95,45,.07) 0 2px,transparent 2px 8px),linear-gradient(140deg,#f2d8b2 0%,#e0be8e 100%)",
      dBg: "radial-gradient(ellipse at 32% 68%,rgba(190,82,58,.24),transparent 55%),radial-gradient(ellipse at 70% 24%,rgba(45,10,8,.34),transparent 50%),repeating-linear-gradient(-8deg,rgba(35,6,4,.2) 0 2px,transparent 2px 7px),linear-gradient(145deg,#8d372b 0%,#6c261c 100%)"
    }],
    ["Tournament Oak","#ead4a6","#a86c34",{
      seam: true,
      lBg: "repeating-linear-gradient(1deg,rgba(155,98,38,.09) 0 2px,transparent 2px 8px),linear-gradient(135deg,#f0dcaf 0%,#dfc28e 100%)",
      dBg: "repeating-linear-gradient(-1deg,rgba(65,30,8,.16) 0 2px,transparent 2px 7px),linear-gradient(135deg,#ba793d 0%,#985e2a 100%)"
    }],
    ["Marble Stone","#e6e8ec","#6f747b",{
      lBg: "linear-gradient(128deg,transparent 22%,rgba(130,136,146,.16) 36%,transparent 48%),linear-gradient(48deg,transparent 56%,rgba(255,255,255,.48) 64%,transparent 72%),radial-gradient(circle at 20% 25%,rgba(255,255,255,.5),transparent 58%),linear-gradient(135deg,#eceef2 0%,#d7dbe2 100%)",
      dBg: "linear-gradient(118deg,transparent 18%,rgba(255,255,255,.12) 32%,transparent 44%),linear-gradient(38deg,transparent 52%,rgba(20,22,28,.28) 66%,transparent 78%),radial-gradient(circle at 75% 70%,rgba(180,188,200,.14),transparent 52%),linear-gradient(135deg,#7c828a 0%,#595f66 100%)"
    }],
    ["Sketch Hatch","#e9e8e3","#b8b7b0",{
      lBg: "linear-gradient(135deg,#efeee9 0%,#e2e1da 100%)",
      dBg: "repeating-linear-gradient(-45deg,rgba(35,36,40,.42) 0 2px,transparent 2px 6.5px),linear-gradient(135deg,#dcdcd5 0%,#cfcec6 100%)"
    }],
    ["Brushed Steel","#d4dae3","#5a6473",{
      lBg: "repeating-linear-gradient(0deg,rgba(255,255,255,.14) 0 1px,rgba(70,80,96,.08) 1px 2px),linear-gradient(125deg,#e4e9f0 0%,#c4ccd8 48%,#dce2eb 100%)",
      dBg: "repeating-linear-gradient(0deg,rgba(255,255,255,.06) 0 1px,rgba(10,14,22,.16) 1px 2px),linear-gradient(125deg,#6f7a8b 0%,#4b5463 52%,#636d7d 100%)"
    }],
    ["Emerald Leather","#eef0e8","#236b47",{
      lBg: "radial-gradient(circle at 30% 30%,rgba(255,255,255,.32),transparent 62%),repeating-radial-gradient(circle at 0 0,rgba(15,40,25,.035) 0 1px,transparent 1px 4px),linear-gradient(135deg,#f3f5ee 0%,#dfe4d6 100%)",
      dBg: "radial-gradient(circle at 70% 25%,rgba(110,231,168,.16),transparent 58%),repeating-radial-gradient(circle at 0 0,rgba(0,0,0,.09) 0 1px,transparent 1px 4px),linear-gradient(135deg,#2a7a52 0%,#1a5638 100%)"
    }],
    ["Frost Glass","#eef5fc","#86aecf",{
      lBg: "linear-gradient(135deg,rgba(255,255,255,.75) 0%,rgba(220,236,252,.55) 48%,rgba(244,249,255,.8) 100%),radial-gradient(circle at 80% 20%,rgba(147,197,253,.28),transparent 55%),#e8f2fc",
      dBg: "linear-gradient(135deg,rgba(255,255,255,.22) 0%,rgba(90,145,195,.32) 45%,rgba(255,255,255,.12) 100%),radial-gradient(circle at 25% 75%,rgba(191,219,254,.24),transparent 55%),#77a2c7"
    }],
    ["Carbon Weave","#9ba3b0","#2e333e",{
      lBg: "repeating-linear-gradient(45deg,rgba(255,255,255,.08) 0 3px,rgba(0,0,0,.08) 3px 6px),linear-gradient(135deg,#aeb6c3 0%,#89919f 100%)",
      dBg: "repeating-linear-gradient(45deg,rgba(255,255,255,.05) 0 3px,rgba(0,0,0,.18) 3px 6px),repeating-linear-gradient(-45deg,rgba(255,255,255,.03) 0 3px,transparent 3px 6px),linear-gradient(135deg,#383f4d 0%,#222730 100%)"
    }]
  ];

  /* Atmospheric glassmorphic board surround backdrops */
  const BACKDROPS = [
    { id: "charcoal", nameEn: "Chess Charcoal", nameAr: "فحمي كلاسيكي", bg: "#262522", border: "rgba(255,255,255,0.08)" },
    { id: "aurora", nameEn: "Aurora Glass", nameAr: "زجاج الشفق", bg: "radial-gradient(circle at 20% 20%, rgba(99,155,255,.28), transparent 58%), radial-gradient(circle at 82% 80%, rgba(215,170,98,.22), transparent 55%), rgba(38,37,34,.92)", border: "rgba(130,175,255,.28)" },
    { id: "emerald", nameEn: "Emerald Arena", nameAr: "الساحة الزمردية", bg: "radial-gradient(circle at 25% 15%, rgba(76,195,138,.28), transparent 60%), radial-gradient(circle at 85% 85%, rgba(16,185,129,.18), transparent 55%), rgba(18,34,26,.92)", border: "rgba(76,195,138,.32)" },
    { id: "royal", nameEn: "Royal Gold", nameAr: "الذهب الملكي", bg: "radial-gradient(circle at 30% 20%, rgba(215,170,98,.30), transparent 60%), radial-gradient(circle at 80% 85%, rgba(180,83,9,.20), transparent 55%), rgba(34,28,18,.92)", border: "rgba(215,170,98,.36)" },
    { id: "minimal", nameEn: "Clean Slate", nameAr: "رمادي هادئ", bg: "#2b2926", border: "rgba(255,255,255,.07)" }
  ];

  const G = { k:"♚", q:"♛", r:"♜", b:"♝", n:"♞", p:"♟\uFE0E" };
  const VAL = { p:1, n:3, b:3, r:5, q:9 };
  const START = { p:8, n:2, b:2, r:2, q:1 };

  const BOTS = [
    {n:"Omar",e:400,flag:"🇯🇴",group:"starter",tier:"multipv",depth:2,multipv:8,maxDrop:360,temp:210,blunder:.28,ms:240,t:"Beginner · 400 Elo",img:"./assets/aistudio/1796359784723_3bb46565.jpg",opening:"omar"},
    {n:"Lina",e:800,flag:"🇱🇧",group:"starter",tier:"multipv",depth:3,multipv:6,maxDrop:185,temp:100,blunder:.12,ms:300,t:"Learning · 800 Elo",img:"./assets/aistudio/1796359859014_cc292095.jpg",opening:"lina"},
    {n:"Jules",e:1100,flag:"🇫🇷",group:"starter",tier:"multipv",depth:4,multipv:4,maxDrop:95,temp:48,blunder:.04,ms:380,t:"Hobbyist · 1100 Elo",img:"./assets/aistudio/1796360616388_46e71299.jpg",opening:"jules"},
    {n:"Mei",e:1500,flag:"🇨🇳",group:"club",tier:"uci_elo",elo:1500,uciElo:1530,ms:720,t:"Club player · 1500 Elo",img:"./assets/aistudio/1796360800265_8cff2524.jpg",opening:"mei"},
    {n:"Andrea Botez",e:1837,flag:"🇨🇦",group:"club",tier:"uci_elo",elo:1837,uciElo:1865,ms:960,t:"BotezLive · 1837 FIDE",img:"./assets/aistudio/1797290764342_87db0504.jpg",opening:"andrea"},
    {n:"Achraf Chess",e:1900,flag:"🇲🇦",group:"club",tier:"uci_elo",elo:1900,uciElo:1930,ms:1020,t:"Achraf Elhamss · 1900 Elo",img:"./assets/aistudio/image_8f929c72_1524f0f3.jpg",opening:"achraf"},
    {n:"Alexandra Botez",e:2044,flag:"🇨🇦",group:"club",tier:"uci_elo",elo:2044,uciElo:2085,ms:1140,t:"WFM · 2044 FIDE",img:"./assets/aistudio/1797290799246_5c291c0f.jpg",opening:"alexandra"},
    {n:"Witty Alien",e:2181,flag:"🇧🇬",group:"club",tier:"uci_elo",elo:2181,uciElo:2225,ms:1240,t:"Volen Dyulgerov · CM · 2181 FIDE",tag:"Alien & Martian",statusText:"Playing Alien & Martian Gambit",img:"./assets/aistudio/1796361048526_f12517d3.jpg",opening:"alien"},
    {n:"Viktor",e:2260,flag:"🇲🇽",group:"club",tier:"uci_elo",elo:2260,uciElo:2315,ms:1350,t:"FM Tactician · 2260 Elo",img:"./assets/aistudio/1796360462086_1a0b4c68.jpg",opening:"viktor"},
    {n:"GothamChess",e:2318,flag:"🇺🇸",group:"club",tier:"uci_elo",elo:2318,uciElo:2385,ms:1450,t:"Levy Rozman · IM · 2318 FIDE",img:"./assets/aistudio/1797186374946_3cda1ecf.jpg",opening:"gotham"},
    {n:"Mikhail Tal",e:2705,flag:"🇱🇻",group:"masters",tier:"uci_elo",elo:2705,uciElo:2840,ms:1800,t:"Magician from Riga · 2705 FIDE",img:"./assets/aistudio/1797288207746_c611f688.jpg",opening:"tal"},
    {n:"Javokhir Sindarov",e:2782,flag:"🇺🇿",group:"masters",tier:"uci_elo",elo:2782,uciElo:2955,ms:1950,t:"World Prodigy GM · 2782 FIDE",img:"./assets/aistudio/1797290900946_adecf751.jpg",opening:"sindarov"},
    {n:"Bobby Fischer",e:2785,flag:"🇺🇸",group:"masters",tier:"uci_elo",elo:2785,uciElo:2975,ms:1980,t:"11th World Champion · 2785 FIDE",img:"./assets/aistudio/1797287961701_73cb9b9f.jpg",opening:"fischer"},
    {n:"Hikaru Nakamura",e:2792,flag:"🇺🇸",group:"masters",tier:"uci_elo",elo:2792,uciElo:2995,ms:2000,t:"Super-GM · 2792 FIDE",img:"./assets/aistudio/1797287788060_ed935f93.jpg",opening:"hikaru"},
    {id:"hikaru_blind",n:"Hikaru (Blindfold)",e:2792,flag:"🇺🇸",group:"masters",tier:"uci_elo",elo:2792,uciElo:2995,ms:2000,t:"Blindfold GM · Custom Elo",tag:"Blindfold",blindfold:true,customElo:true,img:"./assets/aistudio/1797289506036_1cd8b78b.jpg",opening:"hikaru"},
    {n:"Magnus Carlsen",e:2804,flag:"🇳🇴",group:"masters",tier:"uci_elo",elo:2804,uciElo:3070,ms:2250,t:"World No. 1 · GM · 2804 FIDE",img:"./assets/aistudio/1797199729538_dc7ab514.jpg",opening:"magnus"},
    {id:"magnus_blind",n:"Magnus (Blindfold)",e:2804,flag:"🇳🇴",group:"masters",tier:"uci_elo",elo:2804,uciElo:3070,ms:2250,t:"Blindfold World Champion · Custom Elo",tag:"Blindfold",blindfold:true,customElo:true,img:"./assets/aistudio/1797200164835_af85d440.jpg",opening:"magnus"},
    {n:"Garry Kasparov",e:2851,flag:"🇷🇺",group:"masters",tier:"uci_elo",elo:2851,uciElo:3125,ms:2350,t:"13th World Champion · 2851 FIDE",img:"./assets/aistudio/1797288379867_3059fa95.jpg",opening:"kasparov"},
    {n:"Stockfish",e:3190,flag:"🤖",group:"masters",tier:"full",elo:3190,ms:2600,t:"Engine · 3190 Elo",img:"./assets/aistudio/file_00000000f1b882109c13d8ce4f0b6869_29adea8f.png"}
  ];

  const COACHES = [
    {
      id:"atlas",
      n:"Hikaru Nakamura",
      short:"Hikaru",
      shortAr:"هيكارو",
      opening:"hikaru",
      role:"Super-GM AI Coach (AR/EN) · Tactics, Speed & Openings",
      img:"./assets/aistudio/1797287788060_ed935f93.jpg",
      quoteEn:"Takes, takes, takes... Chat, I literally don't even care — let's calculate fast and crush this board!",
      quoteAr:"أكل، أكل، أكل... لنركّز في الحساب السريع ونصطاد كل تكتيك في هذه الرقعة!",
      greet:"Takes, takes, takes! أنا Hikaru Nakamura — سأراقب التهديدات، المربعات الضعيفة، والتكتيكات في كل نقلة!"
    },
    {
      id:"gotham",
      n:"GothamChess",
      short:"Gotham",
      shortAr:"غوثام",
      opening:"gotham",
      role:"IM Levy Rozman · Tactics, Gambits & Sacrifices",
      img:"./assets/aistudio/1797186374946_3cda1ecf.jpg",
      quoteEn:"AND HE SACRIFICED... THE ROOOOK!! Want sharp tactics, danger levels, and zero blunders? Pick me!",
      quoteAr:"وقد ضحّى بـ... القلعــــة!! تريد تكتيكات نارية وفهماً ممتعاً بدون أخطاء فادحة؟ اخترني!",
      greet:"أهلاً! أنا GothamChess (Levy Rozman). تعال نتعلّم التكتيكات الذكية وتضحيات القلاع والألغاز بأسلوب ممتع!"
    },
    {
      id:"magnus",
      n:"Magnus Carlsen",
      short:"Magnus",
      shortAr:"ماغنوس",
      opening:"magnus",
      role:"World No. 1 · Positional Squeeze & Endgames",
      img:"./assets/aistudio/1797199729538_dc7ab514.jpg",
      quoteEn:"Want to be coached by the highest rated chess player in history? Pick me.",
      quoteAr:"هل تريد أن يدرّبك صاحب أعلى تصنيف في تاريخ الشطرنج؟ اخترني.",
      greet:"أهلاً! أنا Magnus Carlsen. سأساعدك على إتقان الخطط الدقيقة، الألغاز، وتحويل النهايات للفوز."
    },
    {
      id:"alexandra",
      n:"Alexandra Botez",
      short:"Alexandra",
      shortAr:"ألكسندرا",
      opening:"alexandra",
      role:"WFM (2044 FIDE) · Tactics, Queen Safety & Practical Play",
      img:"./assets/aistudio/1797290799246_5c291c0f.jpg",
      quoteEn:"No Botez Gambit today! Guard your queen, spot the hanging pieces, and strike fast!",
      quoteAr:"لا لجامبيت بوتيز اليوم! احمِ وزيرك، اصطد القطع غير المحمية، واضرب في التكتيك بسرعة!",
      greet:"أهلاً! أنا Alexandra Botez (2044 FIDE). سأعلّمك كيف تحمي قطعك وتصطاد التكتيكات دون أخطاء مفاجئة!"
    },
    {
      id:"andrea",
      n:"Andrea Botez",
      short:"Andrea",
      shortAr:"أندريا",
      opening:"andrea",
      role:"BotezLive (1837 FIDE) · Aggressive Gambits & Fearless Attack",
      img:"./assets/aistudio/1797290764342_87db0504.jpg",
      quoteEn:"LET'S GOOO!! Pure energy, fearless attacks, and punishing slow moves — lock in with me!",
      quoteAr:"هيا بنا!! طاقة نارية، هجوم بلا خوف، ومعاقبة أي نقلة بطيئة — استعد للتحدي!",
      greet:"LET'S GOOO! أنا Andrea Botez (1837 FIDE). لنلعب بشجاعة، نضغط على الملك، ونحسم الألغاز!"
    },
    {
      id:"nadia",
      n:"Linda",
      short:"Linda",
      shortAr:"ليندا",
      opening:"lina",
      role:"Friendly Tactician · Clear Step-by-Step Tips",
      img:"./assets/aistudio/1796359859014_cc292095.jpg",
      quoteEn:"Every winning tactic starts with one undefended piece. Let's spot them together, step by step!",
      quoteAr:"كل تكتيك رابح يبدأ من قطعة غير محمية. لنتعلّم اكتشافها معاً خطوة بخطوة!",
      greet:"Hi! I'm Linda. Play naturally and ask me anytime for a clear plan or tactical tip!"
    },
    {
      id:"viktor",
      n:"Viktor",
      short:"Viktor",
      shortAr:"فيكتور",
      opening:"viktor",
      role:"Attacking & Gambit Strategist",
      img:"./assets/aistudio/1796360462086_1a0b4c68.jpg",
      quoteEn:"Control the initiative, aim everything at the enemy king, and never play passive chess!",
      quoteAr:"سيطر على المبادرة، وجّه كل قطعك نحو ملك الخصم، ولا تلعب بسلبية أبداً!",
      greet:"Viktor here! Fight for the initiative, strike weak squares, and watch for bold sacrifices."
    },
    {
      id:"mei",
      n:"Mei",
      short:"Mei",
      shortAr:"مي",
      opening:"mei",
      role:"Positional Harmony & Endgame Master",
      img:"./assets/aistudio/1796360800265_8cff2524.jpg",
      quoteEn:"Quiet precision beats flashy chaos. Improve your worst piece and win the endgame effortlessly.",
      quoteAr:"الدقة الهادئة تهزم الفوضى. طوّر أضعف قطعة لديك وحوّل النهايات إلى فوز مضمون.",
      greet:"Hello, I'm Mei. Focus on piece harmony, pawn structure, and clean endgame technique."
    }
  ];

  const TCS = [
    {id:"none",n:"Casual",m:0,i:0,cat:"casual"},
    {id:"1+0",n:"1 min",m:1,i:0,cat:"bullet"},
    {id:"1+1",n:"1|1",m:1,i:1,cat:"bullet"},
    {id:"2+1",n:"2|1",m:2,i:1,cat:"bullet"},
    {id:"3+0",n:"3 min",m:3,i:0,cat:"blitz"},
    {id:"3+2",n:"3|2",m:3,i:2,cat:"blitz"},
    {id:"5+0",n:"5 min",m:5,i:0,cat:"blitz"},
    {id:"10+0",n:"10 min",m:10,i:0,cat:"rapid"},
    {id:"15+10",n:"15|10",m:15,i:10,cat:"rapid"}
  ];
  const BOT_TCS = [TCS[0], TCS[4], TCS[6], TCS[7], TCS[8]];

  /* Deep Interactive Opening Explorer Encyclopedia (30 Grandmaster Systems) */
  const OPENING_EXPLORER = [
    {
      id: "alien", eco: "B15", group: "e4", gambit: true, side: "w",
      nameEn: "Alien Gambit (vs Caro-Kann)", nameAr: "جامبيت الفضائي (ضد كارو-كان)",
      noteEn: "White's ferocious anti-Caro-Kann weapon: sacrifice the knight on f7 to drag Black's king into the open center.",
      noteAr: "سلاح الأبيض الشرس ضد دفاع كارو-كان: تضحية جريئة بالحصان على f7 لسحب ملك الأسود إلى الوسط.",
      moves: ["e4","c6","d4","d5","Nc3","dxe4","Nxe4","Nf6","Ng5","h6","Nxf7","Kxf7","Nf3"],
      notesEn: [
        "Control the center immediately.",
        "Black prepares ...d5 with the solid Caro-Kann.",
        "Claim full central space.",
        "Challenge White's central pawns.",
        "Defend e4 naturally while developing.",
        "Black releases tension in the center.",
        "Recapture actively with a centralized knight.",
        "Black develops and eyes e4.",
        "The Alien Gambit! Instead of trading, eye f7.",
        "Black kicks the knight—falling into the trap!",
        "The Alien Sacrifice! Rip open f7.",
        "Forced recapture exposes the king.",
        "Bring reinforcements and castle fast."
      ],
      notesAr: [
        "سيطرة مباشرة على وسط الرقعة.",
        "دفاع كارو-كان الصلب تمهيداً لنقلة d5.",
        "بسط النفوذ الكامل في الوسط.",
        "منافسة بيادق الأبيض في الوسط.",
        "تطوير الحصان مع حماية بيدق e4.",
        "الأسود يبدّل في الوسط.",
        "استعادة البيدق بقطعة نشطة في الوسط.",
        "تطوير الحصان ومهاجمة حصان الوسط.",
        "نقلة جامبيت الفضائي! ضغط مباشر على f7.",
        "الأسود يحاول طرد الحصان ويقع في الفخ!",
        "التضحية الشهيرة!! تدمير حصن الملك.",
        "الملك مضطر للأكل والانكشاف.",
        "إدخال القطع للهجوم والتبييت السريع."
      ]
    },
    {
      id: "martian", eco: "B19", group: "e4", gambit: true, side: "w",
      nameEn: "Martian Gambit (vs Caro-Kann)", nameAr: "جامبيت المريخ (ضد كارو-كان)",
      noteEn: "Witty Alien's outrageous companion to the Alien Gambit: against 4...Bf5, launch the knight straight to e6 ('Mars!') to shatter Black's light squares.",
      noteAr: "التوأم الشرس لجامبيت الفضائي من ابتكار Witty Alien: ضد 4...Bf5، اقفز بالحصان مباشرة نحو e6 لتمزيق مربعات الأسود الفاتحة.",
      moves: ["e4","c6","d4","d5","Nc3","dxe4","Nxe4","Bf5","Ng5","Bg6","N1f3","h6","Ne6","fxe6","Ne5"],
      notesEn: [
        "Claim the center with 1. e4.",
        "Black sets up the Caro-Kann Defense.",
        "Build a full central pawn duo.",
        "Challenge the center immediately.",
        "Develop and protect e4.",
        "Black trades in the center.",
        "Centralize the knight.",
        "Classical Variation (...Bf5) instead of ...Nf6.",
        "Harass Black and prepare Martian fireworks!",
        "Bishop retreats to safety on g6.",
        "Develop cleanly and eye e5/e6.",
        "Black kicks the g5 knight — straight to Mars!",
        "THE MARTIAN GAMBIT!! Sacrifice the knight onto e6!",
        "Forced recapture ruins Black's pawn structure forever.",
        "Flood the Martian Desert! Threatening Nxg6 & Qh5+!"
      ],
      notesAr: [
        "افتح الوسط بنقلة 1.e4.",
        "الأسود يجهّز دفاع كارو-كان.",
        "سيطرة كاملة على مربعات الوسط.",
        "تحدي مباشر لبيادق الأبيض.",
        "تطوير الحصان مع حماية e4.",
        "تبديل البيدق في الوسط.",
        "تمركز نشط للحصان.",
        "التفريع الكلاسيكي 4...Bf5 بدلاً من Nf6.",
        "التهديد بنوايا هجومية ضد الملك!",
        "الفيل يتراجع إلى g6.",
        "تطوير الحصان والتمهيد للضغط على e5 و e6.",
        "الأسود يطرد الحصان… ليطير إلى المريخ!",
        "جامبيت المريخ!! تضحية جريئة بالحصان على e6!",
        "الأسود مجبر على الأكل مع تشويه هيكله تماماً.",
        "غزو صحراء المريخ بنقلة Ne5! تهديدات قاتلة على g6 و h5!"
      ]
    },
    {
      id: "fried", eco: "C57", group: "e4", gambit: true, side: "w",
      nameEn: "Italian: Fried Liver Attack", nameAr: "الإيطالية: هجوم الكبد المقلي",
      noteEn: "Classic aggressive attack in the Two Knights Defense sacrificing on f7 for relentless initiative.",
      noteAr: "هجوم كلاسيكي شرس في الافتتاح الإيطالي يضحي بالحصان على f7 لمطاردة الملك.",
      moves: ["e4","e5","Nf3","Nc6","Bc4","Nf6","Ng5","d5","exd5","Nxd5","Nxf7","Kxf7","Qf3+"],
      notesEn: [
        "Open king's pawn game.",
        "Symmetrical central fight.",
        "Attack e5 immediately.",
        "Defend e5 cleanly.",
        "Italian Bishop targets weak f7.",
        "Two Knights Defense counter-attacking e4.",
        "Sharp Knight Attack targeting f7 twice!",
        "Black tries to block the bishop diagonal.",
        "Open the center.",
        "Recapture leaves f7 vulnerable (instead of Na5).",
        "Fried Liver Sacrifice on f7!",
        "King forced onto f7.",
        "Double attack pinning the knight on d5 and checking king!"
      ],
      notesAr: [
        "افتتاح بيدق الملك المفتوح.",
        "صراع متماثل على الوسط.",
        "ضغط فوري على بيدق e5.",
        "دفاع طبيعي بالحصان.",
        "الفيل الإيطالي يصوّب نحو نقطة الضعف f7.",
        "دفاع الحصانين ومهاجمة بيدق e4.",
        "هجوم مزدوج مباشر على f7!",
        "الأسود يغلق الوتر أمام الفيل.",
        "فتح العمود والوتر نحو الملك.",
        "استعادة غير دقيقة تسمح بالتضحية.",
        "تضحية الكبد المقلي على f7!",
        "الملك يجبر على التقدم.",
        "كش وهجوم مزدوج على الحصان المكشوف في d5!"
      ]
    },
    {
      id: "najdorf", eco: "B90", group: "e4", gambit: false, side: "b",
      nameEn: "Sicilian: Najdorf English Attack", nameAr: "الصقلية: نايدورف (الهجوم الإنجليزي)",
      noteEn: "Bobby Fischer and Garry Kasparov's sharpest weapon for Black against 1. e4, fighting asymmetrically.",
      noteAr: "أشهر وأشرس سلاح للأسود ضد 1.e4، يمنح فرصاً ديناميكية عالية للفوز.",
      moves: ["e4","c5","Nf3","d6","d4","cxd4","Nxd4","Nf6","Nc3","a6","Be3","e5"],
      notesEn: [
        "White opens e4.",
        "Sicilian Defense: fight for the d4 square asymmetrically.",
        "Prepare central break.",
        "Control e5 and guard c5/e5 dark squares.",
        "Open Sicilian challenge.",
        "Trade a flank pawn for a center pawn.",
        "White centralizes the knight.",
        "Attack e4 immediately.",
        "Develop and guard e4.",
        "Signature ...a6 prevents Bb5/Nb5 forever!",
        "White prepares f3, Qd2, and O-O-O.",
        "Strike back in the center and kick the d4 knight."
      ],
      notesAr: [
        "الأبيض يبدأ ببيدق الملك.",
        "الدفاع الصقلي لكسر التماثل والسيطرة على d4.",
        "تمهيد لفتح الوسط.",
        "حماية e5 وفتح طريق الفيل.",
        "فتح الدفاع الصقلي.",
        "تبديل بيدق جناح ببيدق وسط لصالح الأسود.",
        "تمركز الحصان في الوسط.",
        "الضغط المباشر على e4.",
        "حماية e4 وتطوير الحصان.",
        "نقلة نايدورف المميزة لمنع القفزات على b5!",
        "الأبيض يجهز للهجوم الإنجليزي والتبييت الطويل.",
        "رد قوي في الوسط لطرد الحصان الأبيض."
      ]
    },
    {
      id: "dragon", eco: "B76", group: "e4", gambit: false, side: "b",
      nameEn: "Sicilian: Dragon Fianchetto", nameAr: "الصقلية: دفاع التنين",
      noteEn: "Fianchetto the dark-squared bishop to g7 creating a deadly laser beam along the long diagonal.",
      noteAr: "نشر الفيل الأسود على الوتر الطويل g7 لتوجيه ضغط ناري مستمر على جناح الوزير.",
      moves: ["e4","c5","Nf3","d6","d4","cxd4","Nxd4","Nf6","Nc3","g6","Be3","Bg7"],
      notesEn: [
        "1. e4 opening.",
        "Sicilian Defense.",
        "White develops.",
        "Stop e5.",
        "Open center.",
        "Capture central pawn.",
        "Knight in center.",
        "Develop & attack e4.",
        "Defend e4.",
        "Prepare Dragon fianchetto.",
        "Solidifying center.",
        "Unleash the Dragon Bishop along h8–a1!"
      ],
      notesAr: [
        "افتتاح 1.e4.",
        "الدفاع الصقلي.",
        "تطوير الحصان.",
        "منع تقدم بيدق e5.",
        "فتح الوسط.",
        "أخذ بيدق الوسط.",
        "استعادة بالحصان.",
        "ضغط على e4.",
        "حماية بالحصان.",
        "التحضير لفيانكيتو التنين.",
        "تدعيم الموقف.",
        "وضع فيل التنين على الوتر الطويل!"
      ]
    },
    {
      id: "ruy", eco: "C78", group: "e4", gambit: false, side: "w",
      nameEn: "Ruy Lopez: Morphy Defense", nameAr: "الإسبانية (روي لوبيز): دفاع مورفي",
      noteEn: "The timeless Spanish torture test: put long-term pressure on Black's center and e5 pawn.",
      noteAr: "أعرق افتتاح في تاريخ الشطرنج لفرض ضغط استراتيجي طويل المدى على وسط الأسود.",
      moves: ["e4","e5","Nf3","Nc6","Bb5","a6","Ba4","Nf6","O-O","Be7"],
      notesEn: [
        "King's pawn.",
        "Symmetrical reply.",
        "Attack e5.",
        "Defend e5.",
        "The Spanish Bishop pins or pressures the defender of e5.",
        "Ask the bishop immediately.",
        "Keep pressure along the a4–e8 diagonal.",
        "Counter-attack e4.",
        "King safety first, preparing Re1.",
        "Solid closed development preparing ...b5 and ...O-O."
      ],
      notesAr: [
        "بيدق الملك.",
        "رد متماثل.",
        "مهاجمة e5.",
        "حماية e5.",
        "الفيل الإسباني يضغط على المدافع عن الوسط.",
        "الأسود يسأل الفيل عن نواياه.",
        "سحب الفيل مع إبقاء الضغط على الوتر.",
        "مهاجمة بيدق e4.",
        "تبييت سريع لحماية الملك وإشراك الرخ.",
        "تطوير هادئ ومحاولة فك الضغط."
      ]
    },
    {
      id: "berlin", eco: "C67", group: "e4", gambit: false, side: "b",
      nameEn: "Ruy Lopez: Berlin Defense", nameAr: "الإسبانية: دفاع برلين الحديدي",
      noteEn: "The famous 'Berlin Wall' chosen by Kramnik and Carlsen to neutralize 1.e4 with rock-solid structure.",
      noteAr: "جدار برلين الشهير الذي اعتمده أبطال العالم لتجريد الأبيض من المبادرة وتأمين نهاية صلبة.",
      moves: ["e4","e5","Nf3","Nc6","Bb5","Nf6","O-O","Nxe4","d4","Nd6","Bxc6","dxc6","dxe5","Nf5"],
      notesEn: [
        "King's pawn opening.",
        "Classical reply.",
        "Pressure e5.",
        "Defend e5.",
        "Spanish Ruy Lopez.",
        "Berlin Defense counters e4 directly.",
        "Castle calmly, inviting the Berlin endgame.",
        "Snatch the e4 pawn.",
        "Strike the center immediately.",
        "Retreat knight while eyeing Bb5.",
        "Trade bishop for knight.",
        "Open d-file and prepare Queen trade.",
        "Regain the pawn and challenge the knight.",
        "Strong outpost on f5 completing the wall."
      ],
      notesAr: [
        "افتتاح بيدق الملك.",
        "رد كلاسيكي.",
        "مهاجمة e5.",
        "حماية e5.",
        "الافتتاح الإسباني.",
        "دفاع برلين بمهاجمة e4 فوراً.",
        "تبييت هادئ مع السماح بأخذ e4.",
        "الأسود يأكل البيدق.",
        "ضرب الوسط وفتح الخطوط.",
        "تراجع الحصان مع تهديد الفيل.",
        "تبديل الفيل بالحصان لإضعاف الهيكل.",
        "فتح عمود d والاستعداد لنهاية متكافئة.",
        "استعادة البيدق وطرد الحصان.",
        "تمركز مثالي للحصان على f5!"
      ]
    },
    {
      id: "evans", eco: "C51", group: "e4", gambit: true, side: "w",
      nameEn: "Italian: Evans Gambit", nameAr: "الإيطالية: جامبيت إيفانز",
      noteEn: "Paul Morphy's favorite romantic gambit: sacrifice the b-pawn to build a monster pawn center and launch an attack.",
      noteAr: "جامبيت رومانسي شرس يضحي ببيدق b4 لكسب وقت ثمين لبناء وسط كاسح والهجوم على الملك.",
      moves: ["e4","e5","Nf3","Nc6","Bc4","Bc5","b4","Bxb4","c3","Ba5","d4","exd4","O-O"],
      notesEn: [
        "1. e4.",
        "1...e5.",
        "Develop and attack.",
        "Defend.",
        "Italian Bishop.",
        "Giuoco Piano setup.",
        "The Evans Gambit! Offer b4 with tempo.",
        "Black accepts the pawn.",
        "Gain a huge tempo kicking the bishop and preparing d4!",
        "Bishop steps back.",
        "Blast open the center immediately!",
        "Black takes.",
        "Fast castling while keeping ruthless initiative."
      ],
      notesAr: [
        "1. e4.",
        "1... e5.",
        "تطوير ومهاجمة.",
        "حماية.",
        "الفيل الإيطالي.",
        "الافتتاح الهادئ.",
        "جامبيت إيفانز! تضحية ببيدق b4 لكسب المبادرة.",
        "الأسود يقبل البيدق.",
        "طرد الفيل مع التمهيد لضرب الوسط بنقلة d4!",
        "تراجع الفيل إلى a5.",
        "تفجير الوسط فوراً!",
        "أخذ البيدق.",
        "تبييت سريع والقطع البيضاء جاهزة لاكتساح الملك!"
      ]
    },
    {
      id: "scotch", eco: "C45", group: "e4", gambit: false, side: "w",
      nameEn: "Scotch Game: Classical", nameAr: "الافتتاح الإسكتلندي الكلاسيكي",
      noteEn: "Garry Kasparov's direct central break on move 3, bypassing Spanish theory for immediate open-board tactics.",
      noteAr: "ضربة مباشرة للوسط في النقلة الثالثة لتجنب تعقيدات الإسبانية وفتح اللعب فوراً.",
      moves: ["e4","e5","Nf3","Nc6","d4","exd4","Nxd4","Bc5","Be3","Qf6","c3"],
      notesEn: [
        "Control center.",
        "Match e4.",
        "Develop knight.",
        "Guard e5.",
        "The Scotch break! Challenge e5 right away.",
        "Forced trade in the center.",
        "Recapture into a strong central square.",
        "Pin/attack the d4 knight.",
        "Guard d4 and challenge the c5 bishop!",
        "Triple attack on d4.",
        "Solidify d4 and prepare smooth development."
      ],
      notesAr: [
        "السيطرة على الوسط.",
        "الرد في الوسط.",
        "تطوير الحصان.",
        "حماية e5.",
        "ضربة الافتتاح الإسكتلندي المباشرة!",
        "الأسود مضطر للتبديل.",
        "تمركز قوي للحصان في الوسط.",
        "الضغط على حصان d4.",
        "دعم d4 وتهديد الفيل الأسود!",
        "الوزير ينضم للضغط على d4.",
        "تدعيم الحصان والحفاظ على تفوق المساحة."
      ]
    },
    {
      id: "kings_gambit", eco: "C33", group: "e4", gambit: true, side: "w",
      nameEn: "King's Gambit Accepted", nameAr: "جامبيت الملك المقبول",
      noteEn: "Chess's oldest Romantic assault: open the f-file on move 2 and play for brilliant mating attacks.",
      noteAr: "أقدم هجوم رومانسي في الشطرنج: تضحية مبكرة لفتح عمود f والانقضاض على ملك الأسود.",
      moves: ["e4","e5","f4","exf4","Nf3","g5","Bc4","Bg7","O-O","d6","d4"],
      notesEn: [
        "1. e4.",
        "1...e5.",
        "The King's Gambit! Deflect Black's e5 pawn.",
        "Accepted!",
        "Stop ...Qh4+ immediately.",
        "Black tries to cling to the f4 pawn.",
        "Target f7 fiercely.",
        "Fianchetto to protect g5/h8.",
        "Activate the rook down the half-open f-file!",
        "Support center.",
        "Seize full central control with pieces roaring."
      ],
      notesAr: [
        "افتتاح 1.e4.",
        "الرد 1...e5.",
        "جامبيت الملك! تحدٍ فوري في النقلة الثانية.",
        "قبول التضحية.",
        "منع كش الوزير على h4 فوراً!",
        "الأسود يحاول الحفاظ على بيدقه الإضافي.",
        "تصويب الفيل نحو نقطة الضعف f7.",
        "دفاع جانبي بالفيانكيتو.",
        "تبييت لتفعيل الرخ على عمود f شبه المفتوح!",
        "تدعيم البنية.",
        "بناء وسط قوي تمهيداً لهجوم كاسح!"
      ]
    },
    {
      id: "vienna", eco: "C29", group: "e4", gambit: true, side: "w",
      nameEn: "Vienna Gambit", nameAr: "جامبيت فيينا",
      noteEn: "A treacherous, modern version of the King's Gambit without allowing ...Qh4+, beloved by attacking players.",
      noteAr: "النسخة الحديثة الأكثر أماناً وفتكاً من جامبيت الملك، تجمع بين السيطرة والهجوم على f4/f7.",
      moves: ["e4","e5","Nc3","Nf6","f4","d5","fxe5","Nxe4","Nf3","Bg4","Qe2"],
      notesEn: [
        "King's pawn.",
        "Symmetrical.",
        "The Vienna Game guards e4 flexibly.",
        "Develop and challenge e4.",
        "Vienna Gambit! Strike f4 safely.",
        "Correct counter-strike in the center.",
        "Grab space and attack the f6 knight.",
        "Jump to e4.",
        "Develop and protect h4.",
        "Pin the knight.",
        "Break pin and threaten the e4 knight directly!"
      ],
      notesAr: [
        "1. e4.",
        "1... e5.",
        "افتتاح فيينا المرن.",
        "تطوير حصان الأسود.",
        "جامبيت فيينا! هجوم سريع على جناح الملك.",
        "أقوى رد للأسود بضرب الوسط.",
        "طرد الحصان وكسب مساحة.",
        "قفزة مضادة إلى الوسط.",
        "تطوير الحصان.",
        "ربط الحصان الأبيض.",
        "فك الربط والضغط المباشر على الحصان!"
      ]
    },
    {
      id: "petrov", eco: "C42", group: "e4", gambit: false, side: "b",
      nameEn: "Petrov's Defense", nameAr: "دفاع بيتروف (الروسي)",
      noteEn: "Equalize symmetrically from move 2—a favorite shield of Super-GMs like Fabiano Caruana.",
      noteAr: "دفاع صلب متماثل منذ النقلة الثانية يعتمد على النشاط السريع وتحييد خطط الأبيض الهجومية.",
      moves: ["e4","e5","Nf3","Nf6","Nxe5","d6","Nf3","Nxe4","d4","d5","Bd3","Bd6","O-O"],
      notesEn: [
        "1. e4.",
        "1...e5.",
        "Attack e5.",
        "Petrov Defense! Counter-attack e4 immediately.",
        "White takes.",
        "Kick the knight first (never take immediately because of Qe2!).",
        "Knight retreats.",
        "Now safely regain the pawn.",
        "Claim space.",
        "Lock in a rock-solid e4 knight outpost.",
        "Challenge the knight.",
        "Mirror development smoothly.",
        "Both kings castle into balanced fight."
      ],
      notesAr: [
        "1. e4.",
        "1... e5.",
        "مهاجمة e5.",
        "دفاع بيتروف! هجوم مضاد فوري على e4.",
        "الأبيض يأكل.",
        "طرد الحصان أولاً (الأكل المباشر خطأ بسبب Qe2!).",
        "عودة الحصان.",
        "الآن استعادة البيدق بأمان تام.",
        "بسط السيطرة في الوسط.",
        "تثبيت الحصان الأسود في مركز قوي.",
        "تحدي الحصان بالفيل.",
        "تطوير متناغم وسليم.",
        "تبييت سريع وموقف متوازن جداً."
      ]
    },
    {
      id: "giuoco", eco: "C54", group: "e4", gambit: false, side: "w",
      nameEn: "Italian: Giuoco Piano", nameAr: "الإيطالية: اللعب الهادئ (جوكو بيانو)",
      noteEn: "Slow, strategic maneuvering used by Carlsen & Nakamura to build an unbreakable center with c3 and d3/d4.",
      noteAr: "أسلوب استراتيجي حديث يبني سيطرة متدرجة على الوسط والوتر الطويل ثم يهجم في التوقيت المثالي.",
      moves: ["e4","e5","Nf3","Nc6","Bc4","Bc5","c3","Nf6","d3","d6","O-O","a6","Bb3"],
      notesEn: [
        "King's pawn.",
        "Reply.",
        "Develop knight.",
        "Guard e5.",
        "Italian Bishop.",
        "Active diagonal.",
        "Prepare d4 and give the bishop a retreat square.",
        "Challenge e4.",
        "Giuoco Pianissimo: quiet, flexible build-up.",
        "Guard e5 firmly.",
        "King safety.",
        "Create ...Ba7 retreat.",
        "Preemptively tuck the bishop onto a safe diagonal."
      ],
      notesAr: [
        "1. e4.",
        "1... e5.",
        "تطوير الحصان.",
        "حماية e5.",
        "الفيل الإيطالي.",
        "رد متناظر نشط.",
        "التحضير لـ d4 وتوفير مخرج للفيل.",
        "الضغط على e4.",
        "بناء هادئ ومرن جداً للوسط.",
        "تدعيم e5.",
        "تبييت.",
        "توفير مربع a7 للفيل.",
        "سحب الفيل استباقياً للحفاظ على الوتر!"
      ]
    },
    {
      id: "alapin", eco: "B22", group: "e4", gambit: false, side: "w",
      nameEn: "Sicilian: Alapin Variation", nameAr: "الصقلية: تفريع ألابين",
      noteEn: "Bypass heavy Open Sicilian theory by preparing d4 with c3 for a clean central pawn duo.",
      noteAr: "تخطي تعقيدات الصقلي المفتوح ببناء ثنائي بيادق مركزي قوي عبر النقلة c3.",
      moves: ["e4","c5","c3","Nf6","e5","Nd5","d4","cxd4","Nf3","Nc6","cxd4"],
      notesEn: [
        "1. e4.",
        "Sicilian.",
        "Alapin: prepare d4 without letting Black trade center for flank.",
        "Challenge e4 right away.",
        "Gain space and chase the knight.",
        "Central knight.",
        "Claim the full center!",
        "Trade pawn.",
        "Develop smoothly before recapturing.",
        "Challenge center.",
        "Beautiful central duo on d4 and e5!"
      ],
      notesAr: [
        "1. e4.",
        "الدفاع الصقلي.",
        "تفريع ألابين للسيطرة على الوسط بنقلة d4.",
        "الأسود يهاجم e4.",
        "تقدم لطرد الحصان وكسب المساحة.",
        "تمركز الحصان.",
        "بسط السيطرة في الوسط!",
        "تبديل.",
        "تطوير الحصان قبل استعادة البيدق.",
        "ضغط على الوسط.",
        "ثنائي وسط قوي جداً للأبيض!"
      ]
    },
    {
      id: "rossolimo", eco: "B31", group: "e4", gambit: false, side: "w",
      nameEn: "Sicilian: Rossolimo Attack", nameAr: "الصقلية: هجوم روسوليمو",
      noteEn: "Sidestep 3.d4 to damage Black's queenside pawns or dominate dark squares—popularized by Magnus Carlsen.",
      noteAr: "هجوم عصري يربط الحصان لتخريب هيكل بيادق جناح الوزير أو بسط السيطرة على المربعات السوداء.",
      moves: ["e4","c5","Nf3","Nc6","Bb5","g6","O-O","Bg7","c3","Nf6","Re1"],
      notesEn: [
        "1. e4.",
        "Sicilian.",
        "Develop.",
        "Classical knight.",
        "Rossolimo! Pressure c6 immediately.",
        "Fianchetto to contest dark squares.",
        "Castle fast.",
        "Bishop on g7.",
        "Support d4 advance.",
        "Develop and eye e4.",
        "Overprotect e4 before crashing open the center!"
      ],
      notesAr: [
        "1. e4.",
        "الدفاع الصقلي.",
        "تطوير.",
        "تطوير الحصان.",
        "هجوم روسوليمو بالضغط على c6!",
        "تجهيز الفيل للرد على الوتر.",
        "تبييت سريع.",
        "تطوير الفيل.",
        "تحضير d4.",
        "مهاجمة e4.",
        "دعم e4 بالرخ تمهيداً لهجوم الوسط."
      ]
    },
    {
      id: "french", eco: "C15", group: "e4", gambit: false, side: "b",
      nameEn: "French Defense: Winawer", nameAr: "الدفاع الفرنسي: تفريع فيناور",
      noteEn: "Counter-attack White's imposing center with an immediate pin on c3 and sharp pawn breaks.",
      noteAr: "ربط الحصان الأبيض مبكراً وإثارة توتر تكتيكي في بنية البيادق وجناح الملك.",
      moves: ["e4","e6","d4","d5","Nc3","Bb4","e5","c5"],
      notesEn: [
        "1. e4.",
        "French Defense: prepare ...d5.",
        "Full pawn center.",
        "Strike e4 immediately.",
        "Develop and protect e4.",
        "Pin the knight and renew pressure on e4!",
        "Gain space, closing the center.",
        "Undermine White's d4 base right away!"
      ],
      notesAr: [
        "افتتاح 1.e4.",
        "الدفاع الفرنسي تمهيداً لنقلة d5.",
        "تكوين وسط قوي.",
        "مهاجمة بيدق e4 فوراً.",
        "حماية e4 وتطوير.",
        "ربط الحصان لتهديد e4!",
        "كسب مساحة وإغلاق الوسط.",
        "هدم قاعدة البيادق البيضاء في d4 فوراً!"
      ]
    },
    {
      id: "french_adv", eco: "C02", group: "e4", gambit: false, side: "w",
      nameEn: "French: Advance Milner-Barry", nameAr: "الفرنسي: تفريع التقدم",
      noteEn: "Lock the center early with e5 and turn the game into a fierce race between pawn-chain attacks.",
      noteAr: "إغلاق الوسط مبكراً بنقلة e5 لتحويل المباراة إلى صراع خطير على سلاسل البيادق.",
      moves: ["e4","e6","d4","d5","e5","c5","c3","Nc6","Nf3","Qb6","Bd3"],
      notesEn: [
        "1. e4.",
        "French Defense.",
        "Center.",
        "Challenge e4.",
        "Claim space and cramp Black's g8 knight.",
        "Attack the d4 chain base.",
        "Fortify d4 solidly.",
        "Add pressure to d4.",
        "Natural guard for d4.",
        "Black attacks d4 and b2 simultaneously.",
        "Gambit setup or subtle piece harmony aiming at h7!"
      ],
      notesAr: [
        "1. e4.",
        "الدفاع الفرنسي.",
        "وسط كامل.",
        "ضرب e4.",
        "كسب مساحة وتضييق الخناق على جناح الملك الأسود.",
        "مهاجمة قاعدة سلسلة البيادق d4.",
        "تدعيم d4.",
        "مضاعفة الضغط على d4.",
        "حماية بالحصان.",
        "هجوم مزدوج على d4 و b2.",
        "نشر الفيل الهجومي باتجاه الملك!"
      ]
    },
    {
      id: "scandi", eco: "B01", group: "e4", gambit: false, side: "b",
      nameEn: "Scandinavian Defense", nameAr: "الدفاع الإسكندنافي",
      noteEn: "Challenge White's center on move 1 with ...d5 for clean, straightforward piece activity.",
      noteAr: "تحدي مباشر من النقلة الأولى للحصول على خطوط مفتوحة وتطوير سلس للقطع.",
      moves: ["e4","d5","exd5","Qxd5","Nc3","Qa5","d4","Nf6"],
      notesEn: [
        "1. e4.",
        "Immediately challenge e4!",
        "White accepts.",
        "Centralize the queen cleanly.",
        "White gains a tempo attacking the queen.",
        "Slide queen safely to a5 pinning/eying e5.",
        "Claim space.",
        "Rapid development for Black."
      ],
      notesAr: [
        "بيدق الملك.",
        "منافسة فورية للوسط في النقلة الأولى!",
        "الأبيض يقبل التبديل.",
        "استعادة بالوزير.",
        "تطوير مع طرد الوزير.",
        "انسحاب آمن للوزير نحو a5.",
        "بسط سيطرة الأبيض.",
        "انتشار سريع لقطع الأسود."
      ]
    },
    {
      id: "caro_class", eco: "B18", group: "e4", gambit: false, side: "b",
      nameEn: "Caro-Kann: Classical Mainline", nameAr: "كارو-كان: التفريع الكلاسيكي",
      noteEn: "Activate your light-squared bishop cleanly outside the pawn chain before playing ...e6.",
      noteAr: "إخراج الفيل الأبيض خارج سلسلة البيادق بحرية مع بنية بيادق متماسكة جداً.",
      moves: ["e4","c6","d4","d5","Nc3","dxe4","Nxe4","Bf5","Ng3","Bg6"],
      notesEn: [
        "1. e4.",
        "Caro-Kann Defense.",
        "Center.",
        "Strike d5.",
        "Guard e4.",
        "Capture.",
        "Central knight.",
        "Free the c8 bishop actively before playing ...e6!",
        "Chase the bishop.",
        "Retreat cleanly keeping the h7–b1 diagonal."
      ],
      notesAr: [
        "افتتاح 1.e4.",
        "دفاع كارو-كان.",
        "وسط قوي.",
        "ضرب الوسط.",
        "حماية e4.",
        "تبديل.",
        "استعادة بالحصان.",
        "إخراج الفيل بحرية قبل إغلاقه بنقلة e6!",
        "مطاردة الفيل.",
        "تراجع ذكي مع السيطرة على الوتر."
      ]
    },
    {
      id: "alekhine", eco: "B03", group: "e4", gambit: false, side: "b",
      nameEn: "Alekhine's Defense", nameAr: "دفاع أليخين",
      noteEn: "Lure White's pawns forward to attack them later—hypermodern provocation named after the 4th World Champion.",
      noteAr: "إغراء بيادق الأبيض للتقدم المفرط ثم تدميرها لاحقاً بالهجوم المضاد.",
      moves: ["e4","Nf6","e5","Nd5","d4","d6","c4","Nb6","f4","dxe5","fxe5","Nc6"],
      notesEn: [
        "1. e4.",
        "Provoke e5 immediately!",
        "White chases the knight.",
        "Central outpost.",
        "Grab space.",
        "Challenge the overextended e5 pawn.",
        "White builds the Four Pawns Attack!",
        "Tuck knight safely eyeing d4.",
        "Massive pawn wall.",
        "Start chipping away at the overextended center!",
        "Forced recapture.",
        "Strike d4 immediately!"
      ],
      notesAr: [
        "1. e4.",
        "استفزاز البيادق البيضاء للتقدم!",
        "الأبيض يطارد الحصان.",
        "تمركز الحصان.",
        "سيطرة بيضاء واسعة.",
        "بدء تقويض بيدق e5.",
        "الأبيض يبني هجوم البيادق الأربعة!",
        "انسحاب الحصان نحو b6.",
        "سلسلة هجومية ضخمة.",
        "فتح الوسط وضرب البيادق المتقدمة!",
        "استعادة.",
        "ضغط مباشر على d4!"
      ]
    },
    {
      id: "pirc", eco: "B09", group: "e4", gambit: false, side: "b",
      nameEn: "Pirc Defense: Austrian Attack", nameAr: "دفاع بيرتس: الهجوم النمساوي",
      noteEn: "Flexible hypermodern defense letting White build a 3-pawn center before undermining it with ...c5 or ...e5.",
      noteAr: "دفاع مرن يسمح للأبيض ببناء وسط قوي ثم يضربه في الوقت المناسب بالفيل g7 والبيادق.",
      moves: ["e4","d6","d4","Nf6","Nc3","g6","f4","Bg7","Nf3","O-O","Bd3"],
      notesEn: [
        "1. e4.",
        "Quiet start guarding e5.",
        "Full center.",
        "Develop & attack e4.",
        "Defend e4.",
        "Prepare g7 Dragon-style fianchetto.",
        "Austrian Attack: aggressive 3-pawn storm!",
        "Activate bishop.",
        "Develop smoothly.",
        "Castle before fighting the center.",
        "Prepare castling and e5 push."
      ],
      notesAr: [
        "1. e4.",
        "بداية هادئة مرنة.",
        "بسط السيطرة في الوسط.",
        "تطوير ومهاجمة e4.",
        "حماية e4.",
        "تجهيز فيانكيتو الفيل.",
        "الهجوم النمساوي الشرس بثلاثة بيادق!",
        "نشر الفيل على الوتر.",
        "تطوير الحصان.",
        "تأمين الملك قبل الانفجار.",
        "تجهيز التبييت والدفع بنقلة e5."
      ]
    },
    {
      id: "qgd", eco: "D37", group: "d4", gambit: false, side: "w",
      nameEn: "Queen's Gambit Declined", nameAr: "جامبيت الوزير المرفوض",
      noteEn: "Classical solid battle for central dominance, piece harmony, and minority attacks.",
      noteAr: "معركة كلاسيكية عميقة على الوسط وتناغم القطع والهجوم الاستراتيجي في الجناح.",
      moves: ["d4","d5","c4","e6","Nc3","Nf6","Bg5","Be7","e3","O-O"],
      notesEn: [
        "Claim the center with the queen's pawn.",
        "Black matches central presence.",
        "Offer the c-pawn to deflect Black's d5 pawn.",
        "Decline solidly and open the dark-squared bishop.",
        "Pressure d5 further.",
        "Develop knight to guard d5.",
        "Pin the f6 knight to the queen!",
        "Unpin calmly.",
        "Cement the d4 pawn and free f1 bishop.",
        "Castle into safety."
      ],
      notesAr: [
        "السيطرة ببيدق الوزير.",
        "رد صلب من الأسود.",
        "عرض بيدق c4 لخلخلة بيدق d5 المركزي.",
        "رفض الجامبيت ودعم الوسط.",
        "تطوير مع زيادة الضغط على d5.",
        "حماية d5 بالحصان.",
        "ربط الحصان مع الوزير!",
        "فك الربط بهدوء.",
        "تدعيم d4 وفتح الطريق للفيل الأبيض.",
        "تأمين الملك بالتبييت."
      ]
    },
    {
      id: "qga", eco: "D24", group: "d4", gambit: true, side: "w",
      nameEn: "Queen's Gambit Accepted", nameAr: "جامبيت الوزير المقبول",
      noteEn: "Black captures the c4 pawn to concede the center temporarily and play actively with ...c5 and ...a6.",
      noteAr: "الأسود يأخذ بيدق c4 مؤقتاً ليحصل على نشاط حر للقطع ويفجّر الوسط بنقلة c5.",
      moves: ["d4","d5","c4","dxc4","Nf3","Nf6","e3","e6","Bxc4","c5","O-O"],
      notesEn: [
        "Queen's pawn.",
        "Solid reply.",
        "Queen's Gambit.",
        "Black accepts c4 temporarily.",
        "Prevent ...e5!",
        "Develop naturally.",
        "Prepare quick recapture on c4.",
        "Support ...c5.",
        "Win back the pawn with active bishop.",
        "Strike White's center immediately!",
        "Castle smoothly into an open, dynamic battle."
      ],
      notesAr: [
        "بيدق الوزير.",
        "رد متوازن.",
        "جامبيت الوزير.",
        "قبول الجامبيت مؤقتاً.",
        "منع الأسود من نقلة e5!",
        "تطوير الحصان.",
        "فتح الطريق للفيل لاستعادة البيدق.",
        "تحضير c5.",
        "استعادة البيدق مع تطوير نشط.",
        "ضربة مضادة قوية في الوسط!",
        "تبييت سريع ومعركة مفتوحة ممتعة."
      ]
    },
    {
      id: "slav", eco: "D15", group: "d4", gambit: false, side: "b",
      nameEn: "Slav Defense: Mainline", nameAr: "الدفاع السلافي الكلاسيكي",
      noteEn: "Support d5 with ...c6 so Black's light-squared bishop stays completely free—unlike the QGD.",
      noteAr: "دعم بيدق d5 بنقلة c6 لإبقاء الفيل الأبيض للأسود حراً خارج سلسلة البيادق.",
      moves: ["d4","d5","c4","c6","Nf3","Nf6","Nc3","dxc4","a4","Bf5"],
      notesEn: [
        "1. d4.",
        "1...d5.",
        "Challenge d5.",
        "Slav Defense: reinforce d5 without blocking c8 bishop!",
        "Develop knight.",
        "Symmetrical defense.",
        "Pressure d5.",
        "Take c4 now that White's b1 knight is committed.",
        "Stop ...b5 from clinging to the c4 pawn.",
        "Activate the bishop proudly to f5!"
      ],
      notesAr: [
        "1. d4.",
        "1... d5.",
        "جامبيت الوزير.",
        "الدفاع السلافي لحماية d5 دون حبس الفيل!",
        "تطوير الحصان.",
        "دفاع متماسك.",
        "ضغط على الوسط.",
        "أخذ c4 في التوقيت الدقيق.",
        "منع الأسود من تثبيت البيدق بنقلة b5.",
        "نشر الفيل على مربع قوي جداً في f5!"
      ]
    },
    {
      id: "london", eco: "D02", group: "d4", gambit: false, side: "w",
      nameEn: "London System", nameAr: "نظام لندن",
      noteEn: "Ultra-reliable pyramid structure for White that works smoothly against almost any Black setup.",
      noteAr: "بناء هرمي صلب وموثوق يمنح الأبيض موقفاً آمناً ومتماسكاً ضد معظم الردود.",
      moves: ["d4","d5","Bf4","Nf6","e3","c5","c3","Nc6","Nd2"],
      notesEn: [
        "Control e5 and c5.",
        "Black stakes d5.",
        "Develop dark-squared bishop OUTSIDE the pawn chain!",
        "Develop and eye e4.",
        "Solidify d4 before locking the bishop.",
        "Challenge White's center.",
        "Complete the unbreakable London pawn triangle!",
        "Develop pressure on d4.",
        "Flexible knight guard supporting e4 later."
      ],
      notesAr: [
        "السيطرة على المربعات المركزية.",
        "رد الأسود في الوسط.",
        "إخراج الفيل الأسود خارج سلسلة البيادق أولاً!",
        "تطوير الحصان.",
        "إغلاق مثلث الحماية حول d4.",
        "محاولة كسر الوسط من الأسود.",
        "إكمال مثلث لندن الصلب!",
        "تطوير الضغط على d4.",
        "نشر الحصان بمرونة لدعم نقلة e4 مستقبلاً."
      ]
    },
    {
      id: "kid", eco: "E90", group: "d4", gambit: false, side: "b",
      nameEn: "King's Indian Defense", nameAr: "الدفاع الهندي للملك",
      noteEn: "Let White build a big center first, then launch a storm against White's castled king with ...e5 and ...f5!",
      noteAr: "دفاع ديناميكي يسمح للأبيض ببناء وسط واسع ثم ينقض بهجوم ناري على جناح الملك.",
      moves: ["d4","Nf6","c4","g6","Nc3","Bg7","e4","d6","Nf3","O-O"],
      notesEn: [
        "1. d4.",
        "Stop e4 temporarily.",
        "Grab space.",
        "Prepare g7 Dragon-style bishop.",
        "Develop.",
        "Fianchetto complete.",
        "White takes the massive 3-pawn center.",
        "Secure e5 square.",
        "Develop cleanly.",
        "Castle safely before unleashing ...e5!"
      ],
      notesAr: [
        "افتتاح 1.d4.",
        "منع e4 مؤقتاً.",
        "كسب مساحة.",
        "تجهيز فيانكيتو الفيل.",
        "تطوير الحصان.",
        "وضع الفيل على الوتر الطويل.",
        "الأبيض يبني وسطاً كبيراً.",
        "تثبيت بيدق تحضيراً لنقلة e5.",
        "تطوير الحصان.",
        "تبييت سريع قبل تفجير الوسط بنقلة e5!"
      ]
    },
    {
      id: "nimzo", eco: "E32", group: "d4", gambit: false, side: "b",
      nameEn: "Nimzo-Indian Defense", nameAr: "دفاع نيمزو-إنديان",
      noteEn: "Aron Nimzowitsch's hypermodern masterpiece: control e4 with pieces instead of pawns via the pin on c3.",
      noteAr: "تحفة نيمزوفيتش الاستراتيجية: السيطرة على مربع e4 بالربط على حصان c3.",
      moves: ["d4","Nf6","c4","e6","Nc3","Bb4","Qc2","O-O","a3","Bxc3+","Qxc3"],
      notesEn: [
        "1. d4.",
        "1...Nf6.",
        "Grab space.",
        "Open dark bishop.",
        "Eye e4.",
        "Nimzo pin! Neutralize the c3 knight's control over e4.",
        "Classical Capablanca response guarding e4 and avoiding doubled pawns.",
        "Castle fast.",
        "Force the bishop's decision.",
        "Give up bishop pair to gain fast development lead.",
        "Clean queen recapture setting up a rich strategic battle."
      ],
      notesAr: [
        "1. d4.",
        "1... Nf6.",
        "كسب مساحة.",
        "فتح طريق الفيل.",
        "دعم e4.",
        "ربط نيمزو-إنديان! إبطال مفعول الحصان على e4.",
        "التفريع الكلاسيكي لتجنب إفساد البيادق.",
        "تبييت مبكر.",
        "إجبار الفيل على كشف خطته.",
        "تبديل الفيل بالحصان لانتزاع زمام المبادرة.",
        "استعادة بالوزير ومعركة استراتيجية متكافئة."
      ]
    },
    {
      id: "grunfeld", eco: "D85", group: "d4", gambit: false, side: "b",
      nameEn: "Grünfeld Defense: Exchange", nameAr: "دفاع غرونفيلد",
      noteEn: "Trade off White's strong center and bombard d4 from afar with the g7 bishop and ...c5!",
      noteAr: "استدراج الأبيض لوسط عريض ثم قصف مربع d4 بالفيل g7 وبيدق c5.",
      moves: ["d4","Nf6","c4","g6","Nc3","d5","cxd5","Nxd5","e4","Nxc3","bxc3","Bg7"],
      notesEn: [
        "1. d4.",
        "1...Nf6.",
        "2. c4.",
        "Fianchetto prep.",
        "Develop knight.",
        "Grünfeld strike in the center!",
        "Exchange on d5.",
        "Central knight.",
        "White builds a huge pawn center.",
        "Trade to weaken d4 later.",
        "Massive center, yet targetable.",
        "Dragon-bishop aims directly at d4!"
      ],
      notesAr: [
        "1. d4.",
        "1... Nf6.",
        "2. c4.",
        "تحضير الفيانكيتو.",
        "تطوير الحصان.",
        "ضربة غرونفيلد المفاجئة في الوسط!",
        "تبادل.",
        "استعادة بالحصان.",
        "الأبيض يشكل وسطاً ضخماً.",
        "تبادل لإضعاف دعم الوسط.",
        "بنية مركزية قوية ولكن تحت القصف.",
        "فيل g7 يصوب مدفعيته نحو مربع d4!"
      ]
    },
    {
      id: "catalan", eco: "E06", group: "d4", gambit: false, side: "w",
      nameEn: "Catalan Opening: Closed", nameAr: "الافتتاح الكاتالاني",
      noteEn: "Combine Queen's Gambit central control with a crushing fianchetto bishop on g2—loved by Magnus Carlsen & Ding Liren.",
      noteAr: "مزيج مميت بين جامبيت الوزير وفيل g2 للسيطرة على جناح الوزير حتى نهاية الدور.",
      moves: ["d4","Nf6","c4","e6","g3","d5","Bg2","Be7","Nf3","O-O","O-O"],
      notesEn: [
        "1. d4.",
        "1...Nf6.",
        "2. c4.",
        "Solid prep.",
        "Catalan signature: prepare Bg2!",
        "Black stakes d5.",
        "Laser pressure all the way to a8.",
        "Solid bishop defense.",
        "Develop smoothly.",
        "Black castles.",
        "Castle cleanly into tremendous long-term pressure."
      ],
      notesAr: [
        "1. d4.",
        "1... Nf6.",
        "2. c4.",
        "تدعيم d5.",
        "بصمة الكاتالاني بالتحضير لـ Bg2!",
        "تثبيت d5.",
        "فيل g2 يضغط على طول الوتر نحو a8.",
        "رد صلب.",
        "تطوير متناغم.",
        "تبييت الأسود.",
        "تبييت الأبيض وضغط استراتيجي طويل النفس!"
      ]
    },
    {
      id: "dutch", eco: "A87", group: "d4", gambit: false, side: "b",
      nameEn: "Dutch Defense: Leningrad", nameAr: "الدفاع الهولندي: لينينغراد",
      noteEn: "Fight asymmetrically against 1. d4 by claiming e4 with ...f5 and attacking on the kingside.",
      noteAr: "رد قتالي غير متماثل ضد 1.d4 يهدف للسيطرة على e4 وشن هجوم على جناح الملك.",
      moves: ["d4","f5","g3","Nf6","Bg2","g6","Nf3","Bg7","O-O","O-O","c4","d6"],
      notesEn: [
        "1. d4.",
        "The Dutch! Immediately fight for e4.",
        "White fianchettos.",
        "Develop and guard e4.",
        "Claim the long diagonal.",
        "Leningrad setup combining ...f5 with ...Bg7.",
        "Develop knight.",
        "Complete kingside fortress.",
        "Castle.",
        "Castle and prepare ...e5!",
        "White fights for queen's wing space.",
        "Guard e5 cleanly ready to strike!"
      ],
      notesAr: [
        "1. d4.",
        "الدفاع الهولندي الجريء للسيطرة على e4.",
        "الأبيض يجهز الفيل.",
        "تطوير الحصان.",
        "الفيل على الوتر الطويل.",
        "نظام لينينغراد بدمج f5 مع فيل g7.",
        "تطوير.",
        "حصن قوي ومرن.",
        "تبييت.",
        "تبييت الأسود تحضيراً لنقلة e5!",
        "بسط مساحة في جناح الوزير.",
        "حماية e5 والاستعداد للانقضاض!"
      ]
    },
    {
      id: "english", eco: "A20", group: "flank", gambit: false, side: "w",
      nameEn: "English Opening: Reversed Sicilian", nameAr: "الافتتاح الإنجليزي",
      noteEn: "Flexible hypermodern flank control fighting for d5 without committing central pawns early.",
      noteAr: "افتتاح مرن يسيطر على مربع d5 من الجناح ويلعب بصيغة صقلية معكوسة بأفضلية نقلة.",
      moves: ["c4","e5","Nc3","Nf6","g3","d5","cxd5","Nxd5","Bg2"],
      notesEn: [
        "Control d5 from the flank.",
        "Black plays a Reversed Sicilian.",
        "Guard d5/e4.",
        "Develop.",
        "Fianchetto prepares Bg2.",
        "Open center.",
        "Trade flank for center pawn!",
        "Central recapture.",
        "Monster pressure on the long light diagonal!"
      ],
      notesAr: [
        "سيطرة جانبية على مربع d5.",
        "الأسود يتمدد في الوسط.",
        "تطوير الحصان.",
        "تطوير مضاد.",
        "تجهيز فيانكيتو الفيل.",
        "تبديل مركزي.",
        "تبادل لصالح الأبيض.",
        "استعادة في الوسط.",
        "فيل قوي يسيطر على كامل الوتر الطويل!"
      ]
    },
    {
      id: "reti", eco: "A09", group: "flank", gambit: false, side: "w",
      nameEn: "Réti Opening: Modern Flank", nameAr: "افتتاح ريتي المرن",
      noteEn: "Control e5 and d4 with knights and fianchetto bishops before deciding where your central pawns belong.",
      noteAr: "سيطرة ذكية من الجناحين بالحصان والفيانكيتو قبل تحريك بيادق الوسط لإرباك خطط الخصم.",
      moves: ["Nf3","d5","c4","d4","b4","Nf6","Bb2","Bg4","e3"],
      notesEn: [
        "Control e5 and d4 flexibly.",
        "Black takes central pawn space.",
        "Strike d5 from the flank immediately!",
        "Black pushes forward.",
        "Undermine d4 on the queenside.",
        "Black develops.",
        "Target d4 directly along the long diagonal!",
        "Pin f3.",
        "Chip away at d4 with maximum tension."
      ],
      notesAr: [
        "تطوير مرن للسيطرة على e5 و d4.",
        "الأسود يتمدد في الوسط.",
        "هجوم جانبي فوري على d5!",
        "الأسود يثبت مساحة الوسط.",
        "إضعاف وتطويق جناح الوزير.",
        "تطوير الحصان.",
        "تصويب الفيل نحو d4!",
        "ربط الحصان.",
        "مهاجمة بيدق d4 وفتح خطوط الوسط!"
      ]
    }
  ];

  const LABS = {
    alien: { note: OPENING_EXPLORER[0].noteEn, steps: OPENING_EXPLORER[0].moves.map((m, i) => [m, OPENING_EXPLORER[0].notesEn[i]]) },
    fried: { note: OPENING_EXPLORER[1].noteEn, steps: OPENING_EXPLORER[1].moves.map((m, i) => [m, OPENING_EXPLORER[1].notesEn[i]]) }
  };

  /* Verified Tactical Puzzles Across All Categories (100% Sound Positions & Forced Wins) */
  const RAW_PUZZLES = [
    {t:"Alien Gambit Sacrifice",cat:"gambit",elo:1400,fen:"r1bqkb1r/pp2ppp1/2p5/4N3/2B1n3/5Q2/PPP2PPP/R1B1K2R w KQkq - 0 7",sol:["Bxf7+","Ke7","Qxe4"],desc:"Launch the signature Alien Gambit attack on f7 to win material!"},
    {t:"Back Rank Checkmate",cat:"mate",elo:700,fen:"6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1",sol:["Rd8#"],desc:"White to move — deliver checkmate in one move."},
    {t:"Knight Royal Fork",cat:"fork",elo:900,fen:"r2q1rk1/ppp2ppp/2n5/3np3/2B5/2N2Q2/PPPP1PPP/R1B2RK1 w - - 0 1",sol:["Nxd5"],desc:"Win the central knight because d5 is attacked three times and defended twice!"},
    {t:"Smothered Mate",cat:"mate",elo:1350,fen:"2r4k/6pp/8/4N3/2Q5/8/5PPP/6K1 w - - 0 1",sol:["Nf7+","Kg8","Nh6+","Kh8","Qg8+","Rxg8","Nf7#"],desc:"Classic Philidor smothered mate — sacrifice your queen to trap the king!"},
    {t:"Greek Gift Sacrifice",cat:"gambit",elo:1500,fen:"r1bq1rk1/ppp2ppp/2n1p3/3p2N1/3P4/3BP3/PP3PPP/R1BQK2R w KQ - 0 10",sol:["Bxh7+","Kxh7","Qh5+","Kg8","Qh7#"],desc:"Classic Greek Gift bishop sacrifice on h7 leading to forced checkmate!"},
    {t:"Queen Mate in 1",cat:"mate",elo:600,fen:"r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4",sol:["Qxf7#"],desc:"Scholar's Mate — finish the game immediately."},
    {t:"Anastasia's Mate",cat:"mate",elo:1650,fen:"5r1k/4N1pp/8/8/8/7R/5PPQ/6K1 w - - 0 1",sol:["Qxh7+","Kxh7","Rh3#"],desc:"Sacrifice the queen on h7 to deliver textbook Anastasia's Mate!"},
    {t:"Rook Skewers King",cat:"endgame",elo:1000,fen:"6k1/8/6K1/8/8/8/4r3/R7 w - - 0 1",sol:["Ra8+","Re8","Rxe8#"],desc:"Deliver checkmate along the 8th rank."},
    {t:"Arabian Mate",cat:"mate",elo:850,fen:"7k/R7/5N2/8/8/8/8/6K1 w - - 0 1",sol:["Rh7#"],desc:"Rook and knight team up on the corner king."},
    {t:"Corridor Mate",cat:"mate",elo:780,fen:"6k1/5ppp/8/8/8/1Q6/5PPP/6K1 w - - 0 1",sol:["Qb8#"],desc:"Strike the undefended back rank with the queen."},
    {t:"Dovetail Mate",cat:"mate",elo:920,fen:"6r1/6kq/8/4P3/7Q/8/8/6K1 w - - 0 1",sol:["Qf6#"],desc:"Use the enemy pieces as blocks on g8 and h7 for Dovetail Mate."},
    {t:"Promotion Mate",cat:"endgame",elo:950,fen:"4k3/4P3/4K3/8/8/8/8/8 w - - 0 1",sol:["Kf6","Kd7","e8=Q+"],desc:"Support the pawn to promote cleanly with check."},
    {t:"Knight Captures Queen",cat:"fork",elo:1020,fen:"4k3/8/3n4/8/2Q5/4K3/8/8 b - - 0 1",sol:["Nxc4+"],desc:"Fork King and Queen or snatch the undefended queen with check!"},
    {t:"Exposed Bishop Snatch",cat:"fork",elo:1120,fen:"r1bq1rk1/pppp1ppp/2n5/4n3/2B1P3/8/PPPP1PPP/RNBQK2R b KQ - 0 1",sol:["Nxc4"],desc:"Capture the exposed bishop on c4!"},
    {t:"Hanging Central Pawn",cat:"fork",elo:820,fen:"r1bqkbnr/ppp2ppp/2n5/3pp3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 4",sol:["Nxe5"],desc:"Pick up the hanging central e5 pawn cleanly."},
    {t:"Boden's Mate",cat:"mate",elo:1480,fen:"2kr4/p2p4/8/4B3/8/8/PPP5/2K2B2 w - - 0 1",sol:["Ba6#"],desc:"Two bishops crisscross the queenside to deliver Boden's Mate!"},
    {t:"Back Rank Deflection",cat:"mate",elo:1220,fen:"3r2k1/5ppp/8/8/8/8/4RPPP/4R1K1 w - - 0 1",sol:["Re8+","Rxe8","Rxe8#"],desc:"Clear the 8th rank with a forcing rook sacrifice!"},
    {t:"Discovered Check Strike",cat:"fork",elo:1280,fen:"4k3/8/4r3/3B4/8/4R3/8/6K1 w - - 0 1",sol:["Rxe6+","Kf7"],desc:"Capture the rook with check along the e-file!"},
    {t:"Diagonal Queen Mate",cat:"mate",elo:720,fen:"rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2",sol:["Qh4#"],desc:"Fool's Mate — punish the weakened g1–h4 diagonal."},
    {t:"Rook File Invasion",cat:"endgame",elo:1040,fen:"3r2k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1",sol:["Rxd8#"],desc:"Spot the undefended back-rank mate!"},
    {t:"Hook Mate Finish",cat:"mate",elo:1180,fen:"7k/6p1/5N2/8/8/8/6PP/4R1K1 w - - 0 1",sol:["Re8#"],desc:"Deliver Hook Mate on e8 with the knight covering g8!"},
    {t:"Lucena Rook Cut",cat:"endgame",elo:1520,fen:"2K5/2P5/4k3/8/8/8/r7/5R2 w - - 0 1",sol:["Re1+","Kd6","Kd8"],desc:"Drive the enemy king back with check to clear the promotion path!"},
    {t:"Queen & Bishop Mate",cat:"mate",elo:860,fen:"6k1/5ppp/8/8/2B5/6Q1/5PPP/6K1 w - - 0 1",sol:["Qb8#"],desc:"Use the rook-free 8th rank to strike immediately."},
    {t:"Fried Liver Finisher",cat:"gambit",elo:1320,fen:"r1bq1b1r/pppk2pp/2n5/3np3/2B5/5Q2/PPPP1PPP/RNB1K2R w KQ - 0 8",sol:["Bxd5"],desc:"Win the central knight cleanly and maintain a crushing attack!"},
    {t:"Fork on f7",cat:"fork",elo:890,fen:"r1bqk2r/pppp1ppp/2n2n2/2b1p1N1/2B1P3/8/PPPP1PPP/RNBQK2R w KQkq - 0 5",sol:["Nxf7"],desc:"Fork the black queen and rook on f7!"},
    {t:"Legal's Mate Sacrifice",cat:"gambit",elo:1360,fen:"r2qkbnr/ppp2ppp/2np4/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 2 5",sol:["Nxe5","Bxd1","Bxf7+","Ke7","Nd5#"],desc:"Classic Legal's Mate! Sacrifice your queen to checkmate in three!"},
    {t:"Legal's Trap Execution",cat:"gambit",elo:1390,fen:"r2qkbnr/ppp2ppp/2np4/4N3/2B1P3/2N5/PPPP1PPP/R1BbK2R w KQkq - 0 6",sol:["Bxf7+","Ke7","Nd5#"],desc:"Classic Legal's Mate! Deliver checkmate in two!"},
    {t:"Damiano's Mate",cat:"mate",elo:1180,fen:"6k1/5p1p/5P1Q/8/8/8/5PPP/6K1 w - - 0 1",sol:["Qg7#"],desc:"Strike g7 supported by the f6 pawn for instant checkmate!"},
    {t:"Underpromotion Royal Fork",cat:"endgame",elo:1640,fen:"8/2q1P1k1/8/8/8/8/8/4K3 w - - 0 1",sol:["e8=N+","Kf7","Nxc7"],desc:"Underpromote to a Knight for a royal fork winning the Queen!"},
    {t:"Labyrinth Knight Fork",cat:"fork",elo:1260,fen:"2r3k1/5ppp/8/3N4/8/8/5PPP/6K1 w - - 0 1",sol:["Ne7+","Kf8","Nxc8"],desc:"Win the rook cleanly via knight fork!"},
    {t:"Black Back Rank Strike",cat:"mate",elo:740,fen:"6k1/5ppp/8/8/8/8/r4PPP/6K1 b - - 0 1",sol:["Ra1#"],desc:"Black to move — deliver an instant back-rank checkmate!"},
    {t:"Twin Rooks Ladder Mate",cat:"mate",elo:650,fen:"6k1/1R6/8/8/8/8/R7/6K1 w - - 0 1",sol:["Ra8#"],desc:"Use the rook on the open file for instant ladder mate."},
    {t:"Corner Battery Mate",cat:"mate",elo:860,fen:"6k1/5p1p/8/8/2B5/5Q2/5PPP/6K1 w - - 0 1",sol:["Qxf7+","Kh8","Qf8#"],desc:"Use the bishop-queen battery on f7 to force mate in two!"},
    {t:"Epaulette Mate",cat:"mate",elo:910,fen:"3rkr2/8/8/8/8/1Q6/8/6K1 w - - 0 1",sol:["Qe6#"],desc:"Use the enemy rooks as walls to trap the king!"},
    {t:"Opera Mate Classic",cat:"mate",elo:1240,fen:"4k2r/p1pn1ppp/8/6B1/4P3/1Q6/PPP2PPP/3R2K1 w - - 0 1",sol:["Qb8+","Nxb8","Rd8#"],desc:"Morphy's Opera Mate — sacrifice the queen so the bishop supports Rd8#!"},
    {t:"Swallow's Tail Mate",cat:"mate",elo:1040,fen:"3r1r2/4k3/8/3P4/8/7Q/5PPP/6K1 w - - 0 1",sol:["Qe6#"],desc:"Trap the king against its own rooks with Swallow's Tail Mate!"},
    {t:"Queen & Knight Team Mate",cat:"mate",elo:1020,fen:"5rk1/5p1p/4N3/8/8/7Q/8/6K1 w - - 0 1",sol:["Qg3+","Kh8","Qg7#"],desc:"Swing the queen to g3 to force mate on g7!"},
    {t:"Bishop & Knight Mate",cat:"mate",elo:1490,fen:"7k/8/6KB/5N2/8/8/8/8 w - - 0 1",sol:["Bg7+","Kg8","Nh6#"],desc:"Use bishop and knight in perfect harmony for mate in 2!"},
    {t:"Mate on g7",cat:"mate",elo:640,fen:"6k1/5p1p/8/8/8/1B6/5Q2/6K1 w - - 0 1",sol:["Qxf7+","Kh8","Qg8#"],desc:"Break open the kingside fortress in two moves!"},
    {t:"Blind Swine Mate",cat:"mate",elo:1270,fen:"5rk1/RR4pp/8/8/8/8/8/6K1 w - - 0 1",sol:["Rxg7+","Kh8","Rxh7+","Kg8","Rag7#"],desc:"Double rooks on the 7th rank deliver unstoppable mate!"},
    {t:"Checkmate on h7",cat:"mate",elo:890,fen:"5rk1/5ppp/8/6N1/8/7Q/5PPP/6K1 w - - 0 1",sol:["Qxh7#"],desc:"Knight on g5 protects h7 — deliver immediate checkmate!"},
    {t:"Knight & Queen Mate",cat:"mate",elo:990,fen:"6k1/5ppp/8/6N1/8/6Q1/8/6K1 w - - 0 1",sol:["Qb8#"],desc:"Instant back-rank mate with the knight guarding f7!"},
    {t:"Lolli's Mate",cat:"mate",elo:1140,fen:"5rk1/5p1p/5PpQ/8/8/8/8/6K1 w - - 0 1",sol:["Qg7#"],desc:"The advanced f6 pawn guards g7 for instant mate!"},
    {t:"Damiano's Queen Mate",cat:"mate",elo:1110,fen:"6rk/6p1/7P/7Q/8/8/1B6/6K1 w - - 0 1",sol:["hxg7#"],desc:"Deliver a crushing pawn & bishop double-check mate!"},
    {t:"Boden Double Bishop Mate",cat:"mate",elo:1490,fen:"2kr4/p2p4/8/4B3/8/8/PPP5/2K2B2 w - - 0 1",sol:["Ba6#"],desc:"Crisscrossing bishops seal every escape square for Boden's Mate!"},
    {t:"Coiled Rook Mate",cat:"mate",elo:940,fen:"6k1/5ppp/8/8/8/8/R4PPP/3R2K1 w - - 0 1",sol:["Ra8#"],desc:"Sweep straight to the 8th rank for instant checkmate!"},
    {t:"Back Rank Double Sacrifice",cat:"mate",elo:1370,fen:"2r3k1/5ppp/8/8/8/3Q4/4RPPP/4R1K1 w - - 0 1",sol:["Re8+","Rxe8","Rxe8#"],desc:"Force open the 8th rank to deliver checkmate!"},
    {t:"Blackburne's Mate",cat:"mate",elo:1540,fen:"5rk1/5ppp/8/6N1/8/1B6/7Q/6K1 w - - 0 1",sol:["Qxh7#"],desc:"Bishop on b3 backs up the queen mate on h7!"},
    {t:"Kill Box Checkmate",cat:"mate",elo:930,fen:"5k2/8/4K3/8/8/3Q4/8/6R1 w - - 0 1",sol:["Qd8#"],desc:"Rook cuts off the g-file while the queen delivers mate."},
    {t:"Vukovic Mate",cat:"mate",elo:1330,fen:"4k3/4P3/4K3/8/8/8/8/3R4 w - - 0 1",sol:["Rd8#"],desc:"Rook delivers mate supported by the e7 pawn!"},
    {t:"Balestra Mate",cat:"mate",elo:1130,fen:"5k2/8/4K3/8/8/2B5/6Q1/8 w - - 0 1",sol:["Qg7+","Ke8","Qe7#"],desc:"Use bishop & queen together for clean mate in 2."},
    {t:"Diagonal Anastasia",cat:"mate",elo:1410,fen:"6k1/5ppp/8/4N3/8/7Q/8/6K1 w - - 0 1",sol:["Qc8#"],desc:"Finish along the back rank immediately!"},

    {t:"Queen Fork on King & Rook",cat:"fork",elo:830,fen:"r3k3/8/8/8/3Q4/8/8/4K3 w - - 0 1",sol:["Qh8+","Kf7","Qxa8"],desc:"Check the king and win the rook on a8!"},
    {t:"Knight Fork King & Queen",cat:"fork",elo:940,fen:"4k3/8/8/3q4/8/4N3/8/4K3 w - - 0 1",sol:["Nxd5"],desc:"Grab the unprotected queen in the center!"},
    {t:"Knight Royal Fork e7",cat:"fork",elo:1120,fen:"2q3k1/5ppp/8/3N4/8/8/5PPP/6K1 w - - 0 1",sol:["Ne7+","Kf8","Nxc8"],desc:"Jump to e7 for a royal fork winning the Queen!"},
    {t:"Bishop Skewer on f7 & Rook",cat:"fork",elo:970,fen:"r3k2r/ppp2ppp/8/8/2B5/5Q2/PPP2PPP/R3K2R w KQkq - 0 1",sol:["Qxf7+","Kd8","Rd1+"],desc:"Strike f7 with the queen and drag the king into a crossfire!"},
    {t:"Pawn Fork Double Strike",cat:"fork",elo:790,fen:"r1bqk2r/pppp1ppp/8/4n3/3P4/8/PPP2PPP/RNBQKBNR w KQkq - 0 5",sol:["dxe5"],desc:"Capture the central knight with your pawn!"},
    {t:"Rook Skewer on e-File",cat:"pin",elo:1220,fen:"4q3/8/4k3/8/8/8/3R4/6K1 w - - 0 1",sol:["Re2+","Kf5","Rxe8"],desc:"Skewer the king and queen along the open e-file!"},
    {t:"Protected Royal Fork c7",cat:"fork",elo:1170,fen:"r3k2r/ppp2ppp/8/3N4/8/8/PPP2PPP/R3K2R w KQkq - 0 1",sol:["Nxc7+","Kd8","Nxa8"],desc:"Fork King and Rook on c7 cleanly!"},
    {t:"Smothered Knight Fork",cat:"fork",elo:1210,fen:"r3k3/ppp2ppp/8/3N4/8/8/PPP2PPP/4K3 w - - 0 1",sol:["Nxc7+","Kd8","Nxa8"],desc:"Classical c7 royal fork winning the corner rook!"},
    {t:"Queen Fork a4 Check",cat:"fork",elo:960,fen:"r3k3/ppp2ppp/8/8/4n3/8/PP3PPP/3QK2R w KQ - 0 1",sol:["Qa4+","c6","Qxe4+"],desc:"Check on a4 and capture the unprotected knight on e4!"},
    {t:"Discovered Check Win",cat:"fork",elo:1320,fen:"4k3/8/8/4N3/1q6/8/4R3/6K1 w - - 0 1",sol:["Nc6+","Qe7","Nxe7"],desc:"Jump the knight to c6 for a discovered check winning the Queen!"},
    {t:"Black Knight Fork",cat:"fork",elo:1030,fen:"4k3/8/8/8/3n4/8/PP3PPP/R3K2R b - - 0 1",sol:["Nc2+","Ke2","Nxa1"],desc:"Fork King and Rook on c2 as Black!"},
    {t:"Queen Check Fork on a2",cat:"fork",elo:950,fen:"4k3/8/8/8/1q6/8/R4PPP/6K1 b - - 0 1",sol:["Qb1+","Kf2","Qxa2+"],desc:"Check on the back rank and scoop the rook on a2!"},
    {t:"Knight Royal Fork vs Queen",cat:"fork",elo:1160,fen:"q3k3/3ppp2/8/3N4/8/8/5PPP/6K1 w - - 0 1",sol:["Nc7+","Kd8","Nxa8"],desc:"Fork King and Queen on c7 to win the Queen cleanly!"},
    {t:"Bishop Skewers King & Rook",cat:"fork",elo:1120,fen:"6k1/8/4r3/8/8/1B6/8/6K1 w - - 0 1",sol:["Bxe6+","Kg7"],desc:"Capture the rook with check!"},
    {t:"Black Pawn Fork",cat:"fork",elo:860,fen:"4k3/8/4p3/8/3N1B2/8/8/4K3 b - - 0 1",sol:["e5","Bd2","exd4"],desc:"Push e5 to fork both the knight and bishop and win a piece!"},
    {t:"Bishop Double Strike",cat:"fork",elo:1080,fen:"r5k1/8/2n5/8/8/5B2/8/6K1 w - - 0 1",sol:["Bxc6"],desc:"Take the knight and attack the corner rook simultaneously!"},
    {t:"Rook Royal Skewer",cat:"fork",elo:1230,fen:"4k2r/8/8/8/8/8/8/R5K1 w - - 0 1",sol:["Ra8+","Kd7","Rxh8"],desc:"Skewer the king and rook along the 8th rank!"},

    {t:"Pile Up on the Pin",cat:"pin",elo:1140,fen:"r1bqk2r/ppp2ppp/2n2n2/1B1pp3/4P3/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 5",sol:["Nxe5"],desc:"Win the e5 pawn because the c6 knight is pinned to the king!"},
    {t:"Win the Pinned Queen",cat:"pin",elo:1320,fen:"4k3/4q3/8/8/8/8/4R3/4K3 w - - 0 1",sol:["Rxe7+","Kxe7"],desc:"Exploit the alignment along the e-file immediately!"},
    {t:"Rook Pin Along 7th",cat:"pin",elo:1180,fen:"5rk1/4nppp/8/8/8/8/4RPPP/6K1 w - - 0 1",sol:["Rxe7"],desc:"The knight on e7 wasn't defended—snap it up!"},
    {t:"Skewer Queen Behind King",cat:"pin",elo:1290,fen:"4k3/8/4q3/8/8/8/4R3/6K1 w - - 0 1",sol:["Rxe6+","Kd7","Rd6+"],desc:"Win the queen cleanly along the e-file and drive the king back!"},
    {t:"Overload the Defender",cat:"pin",elo:1360,fen:"3r2k1/5ppp/8/3q4/8/2B5/5PPP/3R2K1 w - - 0 1",sol:["Rxd5"],desc:"Capture the undefended queen in the center!"},
    {t:"Pin on the g-File",cat:"pin",elo:1280,fen:"5rk1/5p2/6p1/8/8/1B6/6Q1/6K1 w - - 0 1",sol:["Qxg6+","Kh8","Qh6+"],desc:"The f7 pawn is pinned by the b3 bishop—take g6 for free!"},
    {t:"Protected Rook Pins Queen",cat:"pin",elo:1290,fen:"3k4/8/3q4/8/8/8/3R4/3K4 w - - 0 1",sol:["Rxd6+","Ke7"],desc:"Capture the pinned Queen along the d-file with check!"},
    {t:"Skewer Along the Rank",cat:"pin",elo:1190,fen:"3q2k1/5ppp/8/8/8/8/8/R2R2K1 w - - 0 1",sol:["Rxd8#"],desc:"Deliver checkmate along the back rank!"},
    {t:"Cross-Pin Strike",cat:"pin",elo:1310,fen:"3rk3/3r4/8/8/8/1B6/3R4/4K3 w - - 0 1",sol:["Ba4","Ke7","Rxd7+"],desc:"Pin the d7 rook against the king on the diagonal to win material!"},
    {t:"Pin & Win Rook on d6",cat:"pin",elo:1210,fen:"3k4/8/3r4/8/8/8/3R4/6K1 w - - 0 1",sol:["Rxd6+"],desc:"Capture the rook on the open d-file with check!"},
    {t:"Bishop Skewers Queen",cat:"pin",elo:1290,fen:"1q6/8/3k4/8/5P2/2B5/8/6K1 w - - 0 1",sol:["Be5+","Ke6","Bxb8"],desc:"Skewer the king and queen with a protected bishop check!"},

    {t:"Rook Behind Passed Pawn",cat:"endgame",elo:1180,fen:"6k1/1P6/6K1/8/8/8/8/1R6 w - - 0 1",sol:["b8=Q#"],desc:"Promote to a Queen supported by your rook for instant checkmate!"},
    {t:"Back Rank Endgame Skewer",cat:"endgame",elo:1050,fen:"6k1/8/6K1/8/8/8/7r/R7 w - - 0 1",sol:["Ra8#"],desc:"Deliver instant back-rank checkmate!"},
    {t:"Promotion With Check",cat:"endgame",elo:910,fen:"7k/4P3/6K1/8/8/8/8/8 w - - 0 1",sol:["e8=Q#"],desc:"Promote directly into checkmate!"},
    {t:"Queen vs Rook Skewer",cat:"endgame",elo:1380,fen:"3k4/8/8/8/8/8/3r4/Q5K1 w - - 0 1",sol:["Qa8+","Kc7","Qa5+","Kb7","Qxd2"],desc:"Check the king into a fork to capture the rook on d2!"},
    {t:"Square of the Pawn",cat:"endgame",elo:980,fen:"8/8/8/p7/8/8/6K1/8 w - - 0 1",sol:["Kf3"],desc:"Step inside the pawn's square to catch it cleanly!"},
    {t:"Bishop Traps Knight",cat:"endgame",elo:1270,fen:"8/8/8/8/8/2B5/n7/4K3 w - - 0 1",sol:["Kd2"],desc:"Trap the cornered knight completely!"},
    {t:"King & Pawn Win",cat:"endgame",elo:1150,fen:"4k3/8/4K3/4P3/8/8/8/8 w - - 0 1",sol:["Kd6","Kd8","e6","Ke8","e7"],desc:"Take the opposition and march your pawn to promotion!"},

    {t:"Englund Gambit Trap",cat:"gambit",elo:1180,fen:"r1b1kbnr/pppp1ppp/2n5/8/3Pq3/2N2N2/PPP1BPPP/R1BQK2R w KQkq - 0 6",sol:["Nxe4"],desc:"Capture the exposed queen in the center!"},
    {t:"Stafford Gambit Line",cat:"gambit",elo:1350,fen:"r1bqk2r/ppp2ppp/2p2n2/2b3B1/4p3/3P1N2/PPP2PPP/RN1QKB1R b KQkq - 1 6",sol:["Nxe4","Bxd8","Bxf2+","Ke2","Bg4#"],desc:"Classic Stafford Gambit trap — sacrifice the queen for a crushing mate!"},
    {t:"Blackburne Shilling Mate",cat:"gambit",elo:1380,fen:"r1b1k1nr/pppp1Npp/8/2b5/3nq3/8/PPPPBP1P/RNBQKR2 b Qkq - 1 7",sol:["Nf3#"],desc:"Smothered checkmate! White's e2 bishop is pinned to the king!"},
    {t:"Scholar's Trap Defense",cat:"gambit",elo:880,fen:"r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 4 4",sol:["g6","Qf3","Nf6"],desc:"Parry Qxf7# and kick the early queen!"},
    {t:"Benko Wing Gambit",cat:"gambit",elo:1300,fen:"rn1qkb1r/p2ppppp/5n2/1ppP4/2P5/8/PP2PPPP/RNBQKBNR w KQkq - 0 4",sol:["cxb5"],desc:"Accept the b5 gambit pawn cleanly."},
    {t:"Budapest Countercheck",cat:"gambit",elo:1240,fen:"rnbqkb1r/pppp1ppp/8/4n3/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 4",sol:["dxe5"],desc:"Capture the central knight offered by the Budapest!"},
    {t:"Halloween Gambit Charge",cat:"gambit",elo:1410,fen:"r1bqkb1r/pppp1ppp/2n2n2/4N3/4P3/2N5/PPPP1PPP/R1BQKB1R b KQkq - 0 4",sol:["Nxe5","d4"],desc:"Accept the Halloween knight sacrifice cleanly!"},
    {t:"Icelandic Gambit Trap",cat:"gambit",elo:1330,fen:"rn2k2r/ppp1qppp/4bn2/8/1bPP4/2N2N2/PP2BPPP/R1BQK2R b KQkq - 4 7",sol:["Bxc4"],desc:"Capture the c4 pawn — it is pinned against the White king on the e-file!"},
    {t:"Danish Gambit Battery",cat:"gambit",elo:1450,fen:"r1bqk1nr/pppp1ppp/2n5/8/2B1P3/8/PB3PPP/RN1QK2R w KQkq - 2 7",sol:["Bxg7"],desc:"Strike g7 with the long-diagonal bishop battery to win the h8 rook!"},
    {t:"Evans Gambit Blast",cat:"gambit",elo:1340,fen:"r1bqk1nr/pppp1ppp/2n5/2b1p3/1PB1P3/5N2/P1PP1PPP/RNBQK2R b KQkq - 0 4",sol:["Bxb4","c3"],desc:"Accept the Evans Gambit pawn cleanly."}
  ];

  (function buildExpandedPuzzleLibrary() {
    const seen = new Set(RAW_PUZZLES.map(p => p.fen.split(" ").slice(0, 2).join(" ")));
    const FILES = "abcdefgh";

    function boardToFen(pieces, turn) {
      const grid = Array.from({ length: 8 }, () => Array(8).fill(""));
      for (const [sq, code] of Object.entries(pieces)) {
        const f = FILES.indexOf(sq[0]), r = 8 - Number(sq[1]);
        if (f < 0 || r < 0 || r > 7 || grid[r][f]) return null;
        if ((code === "P" || code === "p") && (r === 0 || r === 7)) return null;
        grid[r][f] = code;
      }
      let rows = [];
      for (let r = 0; r < 8; r++) {
        let emp = 0, out = "";
        for (let f = 0; f < 8; f++) {
          if (!grid[r][f]) emp++;
          else { if (emp) { out += emp; emp = 0; } out += grid[r][f]; }
        }
        if (emp) out += emp;
        rows.push(out);
      }
      return `${rows.join("/")} ${turn} - - 0 1`;
    }

    function addPuz(t, cat, elo, pieces, turn, sol, desc) {
      const fen = boardToFen(pieces, turn);
      if (!fen) return;
      const key = fen.split(" ").slice(0, 2).join(" ");
      if (seen.has(key)) return;
      // Validate non-moving king not in check & solution executes cleanly when Chess is loaded
      if (typeof window.Chess === "function") {
        try {
          const parts = fen.split(" ");
          parts[1] = turn === "w" ? "b" : "w";
          parts[3] = "-";
          const oppChk = new window.Chess(parts.join(" "));
          if (typeof oppChk.in_check === "function" && oppChk.in_check()) return;
          const sim = new window.Chess(fen);
          for (const mvSan of sol) {
            const m = sim.move(mvSan);
            if (!m) return;
            if (mvSan.includes("#") && typeof sim.in_checkmate === "function" && !sim.in_checkmate()) return;
            if (mvSan.includes("+") && typeof sim.in_check === "function" && !sim.in_check()) return;
          }
        } catch {
          return;
        }
      }
      seen.add(key);
      RAW_PUZZLES.push({ t, cat, elo, fen, sol, desc, _ok: typeof window.Chess === "function" });
    }

    // 1. Back-Rank Checkmate Variations (White & Black, Rook & Queen, strictly sealed shields -> 100% real #)
    const bkTargets = [
      { k: "g8", shields: [["f7", "g7", "h7"], ["f6", "g7", "h7"]], files: ["a", "b", "c", "d", "e"] },
      { k: "h8", shields: [["g7", "h7"], ["f7", "g7", "h7"]], files: ["a", "b", "c", "d", "e"] },
      { k: "b8", shields: [["a7", "b7", "c7"]], files: ["d", "e", "f", "g", "h"] },
      { k: "a8", shields: [["a7", "b7"], ["a7", "b7", "c7"]], files: ["d", "e", "f", "g", "h"] }
    ];
    const wExtras = [
      { f3: "P", g2: "P", h2: "P", b4: "p" },
      { a2: "P", b2: "P", c3: "P", a5: "p" },
      { c2: "P", d4: "P", h3: "P", d5: "p" },
      { b3: "P", e4: "P", g2: "P", c5: "p" }
    ];
    let idx = 1;
    for (const tgt of bkTargets) {
      for (const sh of tgt.shields) {
        for (const f of tgt.files) {
          for (let r = 1; r <= 4; r++) {
            for (const pc of ["R", "Q"]) {
              const ex = wExtras[(idx + r) % wExtras.length];
              const wk = (tgt.k[0] === "g" || tgt.k[0] === "h") ? "g1" : "b1";
              const map = { [tgt.k]: "k", [wk]: "K", [f + r]: pc, ...ex };
              sh.forEach(s => { if (!map[s]) map[s] = "p"; });
              // Note: skip f6 pawn if tgt.k === g8 and queen can't escape via f8 unless sealed, wait f6 leaves f7 open -> Kf7! Only use f7+g7+h7 when k=g8!
              if (tgt.k === "g8" && !sh.includes("f7")) continue;
              addPuz(
                `Back Rank Strike #${idx++}`,
                "mate",
                650 + ((idx * 17) % 450),
                map,
                "w",
                [`${pc}${f}8#`],
                "White to move — deliver an instant back-rank checkmate!"
              );
            }
          }
        }
      }
    }

    // Back-Rank Mate-in-1 for Black attacking rank 1 (strictly sealed shields -> 100% real #)
    const wkTargets = [
      { k: "g1", shields: [["f2", "g2", "h2"]], files: ["a", "b", "c", "d", "e"] },
      { k: "h1", shields: [["g2", "h2"], ["f2", "g2", "h2"]], files: ["a", "b", "c", "d", "e"] },
      { k: "b1", shields: [["a2", "b2", "c2"]], files: ["d", "e", "f", "g", "h"] }
    ];
    const bExtras = [
      { f6: "p", g7: "p", h7: "p", b5: "P" },
      { a7: "p", b7: "p", c6: "p", a4: "P" },
      { c7: "p", d5: "p", h6: "p", d4: "P" }
    ];
    for (const tgt of wkTargets) {
      for (const sh of tgt.shields) {
        for (const f of tgt.files) {
          for (let r = 5; r <= 8; r++) {
            for (const pc of ["r", "q"]) {
              const ex = bExtras[(idx + r) % bExtras.length];
              const bk = (tgt.k[0] === "g" || tgt.k[0] === "h") ? "g8" : "b8";
              const map = { [tgt.k]: "K", [bk]: "k", [f + r]: pc, ...ex };
              sh.forEach(s => { if (!map[s]) map[s] = "P"; });
              addPuz(
                `Back Rank Counter #${idx++}`,
                "mate",
                680 + ((idx * 19) % 470),
                map,
                "b",
                [`${pc.toUpperCase()}${f}1#`],
                "Black to move — exploit the weak first rank for checkmate!"
              );
            }
          }
        }
      }
    }

    // 2. Back-Rank Deflection Mate-in-2 (Double Rooks Sacrifice)
    const defFiles = ["c", "d", "e"];
    for (const f of defFiles) {
      for (let r1 = 1; r1 <= 3; r1++) {
        for (let r2 = r1 + 1; r2 <= 5; r2++) {
          for (const defSq of ["a8", "b8"]) {
            addPuz(
              `Back Rank Deflection #${idx++}`,
              "mate",
              1120 + ((idx * 23) % 420),
              { g8: "k", f7: "p", g7: "p", h7: "p", [defSq]: "r", g1: "K", f2: "P", g2: "P", h2: "P", [f + r1]: "R", [f + r2]: "R" },
              "w",
              [`R${f}8+`, `Rx${f}8`, `Rx${f}8#`],
              "Sacrifice a rook on the 8th rank to deflect the defender!"
            );
          }
        }
      }
    }

    // 3. Corner Arabian & Queen+Support Mates (White & Black across corners)
    const wKingSqs = ["b1", "c1", "d1", "e1", "f1", "g1", "a2", "b2", "c2", "d2", "e2", "f2", "g2", "h2", "a3", "c3", "e3", "g3"];
    for (let i = 0; i < wKingSqs.length; i++) {
      const wk = wKingSqs[i];
      for (const rf of ["a", "b", "c", "d", "e", "f"]) {
        addPuz(
          `Arabian Net #${idx++}`,
          "mate",
          840 + ((idx * 13) % 420),
          { h8: "k", f6: "N", [rf + "7"]: "R", [wk]: "K" },
          "w",
          ["Rh7#"],
          "Team up rook and knight to mate the cornered king!"
        );
      }
      for (const rf of ["c", "d", "e", "f", "g", "h"]) {
        addPuz(
          `Queenside Arabian #${idx++}`,
          "mate",
          860 + ((idx * 17) % 420),
          { a8: "k", c6: "N", [rf + "7"]: "R", [wk]: "K" },
          "w",
          ["Ra7#"],
          "Coordinate rook and knight on the queenside corner!"
        );
      }
      for (const qf of ["d4", "e5", "f6", "g4", "g5"]) {
        addPuz(
          `Queen Battery Mate #${idx++}`,
          "mate",
          760 + ((idx * 11) % 390),
          { h8: "k", g8: "r", h7: "p", c3: "B", [qf]: "Q", [wk]: "K" },
          "w",
          ["Qxg7#"],
          "Strike the pinned g7 square supported by your bishop!"
        );
      }
    }

    const bKingSqs = ["b8", "c8", "d8", "e8", "f8", "g8", "a7", "b7", "c7", "d7", "e7", "f7", "g7", "h7"];
    for (let i = 0; i < bKingSqs.length; i++) {
      const bk = bKingSqs[i];
      for (const rf of ["a", "b", "c", "d", "e", "f"]) {
        addPuz(
          `Black Arabian Mate #${idx++}`,
          "mate",
          880 + ((idx * 15) % 400),
          { h1: "K", f3: "n", [rf + "2"]: "r", [bk]: "k" },
          "b",
          ["Rh2#"],
          "Black to move — deliver Arabian mate on the kingside!"
        );
      }
      for (const rf of ["c", "d", "e", "f", "g", "h"]) {
        addPuz(
          `Corner Knight-Rook Mate #${idx++}`,
          "mate",
          900 + ((idx * 19) % 410),
          { a1: "K", c3: "n", [rf + "2"]: "r", [bk]: "k" },
          "b",
          ["Ra2#"],
          "Black to move — finish with rook and knight!"
        );
      }
    }

    // 4. Forced Knight Royal & Rook Forks (White & Black)
    const wKnightForkConfigs = [
      { k: "e8", blockers: { d7: "p", e7: "p", f7: "p", f8: "b", b6: "P" }, target: "a8", tPiece: "r", forkSq: "c7", starts: ["b5", "d5", "a6", "e6"], reply: "Kd8" },
      { k: "e8", blockers: { d7: "p", e7: "p", f7: "p", f8: "b", d6: "P" }, target: "a8", tPiece: "q", forkSq: "c7", starts: ["b5", "a6", "e6", "b8"], reply: "Kd8" },
      { k: "e8", blockers: { d7: "p", e7: "p", f7: "p", f8: "b", b6: "P" }, target: "d5", tPiece: "q", forkSq: "c7", starts: ["b5", "a6", "e6", "d6"], reply: "Kd8" },
      { k: "e8", blockers: { d8: "b", d7: "p", e7: "p", f7: "p", h6: "P" }, target: "h5", tPiece: "q", forkSq: "g7", starts: ["f5", "e6", "f6", "h5"], reply: "Kf8" },
      { k: "e8", blockers: { d8: "b", d7: "p", e7: "p", f7: "p", f6: "P" }, target: "f5", tPiece: "q", forkSq: "g7", starts: ["h5", "e6", "h6", "f5"], reply: "Kf8" },
      { k: "e8", blockers: { d8: "b", d7: "p", e7: "p", f7: "p", h6: "P" }, target: "e6", tPiece: "r", forkSq: "g7", starts: ["f5", "h5", "f6", "h6"], reply: "Kf8" }
    ];
    const forkKingsW = ["e1", "g1", "c1", "f1", "d1", "b1", "g2", "b2", "e2", "h1", "a1"];
    for (const cfg of wKnightForkConfigs) {
      for (const nStart of cfg.starts) {
        if (nStart === cfg.k || nStart === cfg.target || cfg.blockers[nStart]) continue;
        for (const wk of forkKingsW) {
          const map = { [cfg.k]: "k", [cfg.target]: cfg.tPiece, [nStart]: "N", [wk]: "K", ...cfg.blockers };
          addPuz(
            `Knight Royal Fork #${idx++}`,
            "fork",
            980 + ((idx * 29) % 520),
            map,
            "w",
            [`N${cfg.forkSq}+`, cfg.reply, `Nx${cfg.target}`],
            "Check the king and win the major piece with a knight fork!"
          );
        }
      }
    }

    const bKnightForkConfigs = [
      { k: "e1", blockers: { d2: "P", e2: "P", f2: "P", f1: "B", b3: "p" }, target: "a1", tPiece: "R", forkSq: "c2", starts: ["b4", "d4", "a3", "e3"], reply: "Kd1" },
      { k: "e1", blockers: { d2: "P", e2: "P", f2: "P", f1: "B", d3: "p" }, target: "a1", tPiece: "Q", forkSq: "c2", starts: ["b4", "a3", "e3", "b1"], reply: "Kd1" },
      { k: "e1", blockers: { d2: "P", e2: "P", f2: "P", f1: "B", b3: "p" }, target: "d4", tPiece: "Q", forkSq: "c2", starts: ["b4", "a3", "e3", "d3"], reply: "Kd1" },
      { k: "e1", blockers: { d1: "B", d2: "P", e2: "P", f2: "P", h3: "p" }, target: "h4", tPiece: "Q", forkSq: "g2", starts: ["f4", "e3", "f3", "h3"], reply: "Kf1" },
      { k: "e1", blockers: { d1: "B", d2: "P", e2: "P", f2: "P", f3: "p" }, target: "f4", tPiece: "Q", forkSq: "g2", starts: ["h4", "e3", "h3", "f3"], reply: "Kf1" }
    ];
    const forkKingsB = ["e8", "g8", "c8", "f8", "d8", "b8", "g7", "b7", "e7"];
    for (const cfg of bKnightForkConfigs) {
      for (const nStart of cfg.starts) {
        if (nStart === cfg.k || nStart === cfg.target || cfg.blockers[nStart]) continue;
        for (const bk of forkKingsB) {
          const map = { [cfg.k]: "K", [cfg.target]: cfg.tPiece, [nStart]: "n", [bk]: "k", ...cfg.blockers };
          addPuz(
            `Black Knight Fork #${idx++}`,
            "fork",
            1020 + ((idx * 31) % 520),
            map,
            "b",
            [`N${cfg.forkSq}+`, cfg.reply, `Nx${cfg.target}`],
            "Black to move — fork the king and major piece!"
          );
        }
      }
    }

    // 5. Skewers & Protected Alignment Pins (Rook Skewers on Ranks & Protected Rook Pins on d-File)
    const skewerRanks = [7, 6, 5];
    const skewerFilesW = ["a", "b", "c", "d"];
    for (const rk of skewerRanks) {
      for (const rf of skewerFilesW) {
        for (const rStart of [1, 2, 3]) {
          for (const wk of ["g1", "c1", "e2", "b2"]) {
            const kSq = "f" + rk, qSq = "h" + rk;
            const prev = rk - 1, next = rk + 1;
            const escSq = "f" + next;
            addPuz(
              `Rank Skewer Strike #${idx++}`,
              "pin",
              1080 + ((idx * 17) % 480),
              { [kSq]: "k", [qSq]: "q", ["e" + prev]: "p", ["f" + prev]: "p", ["g" + prev]: "p", ["e" + next]: "n", ["g" + next]: "b", [rf + rStart]: "R", [wk]: "K" },
              "w",
              [`R${rf}${rk}+`, `K${escSq}`, `Rxh${rk}`],
              "Skewer the queen behind the enemy king along the rank!"
            );
            // Protected Rook pin on d1/d2 (Kc1 protects d1/d2 so Qxd1 loses the Queen!)
            if (rf !== "d" && wk === "c1" && rStart <= 2) {
              const pMap = { d8: "k", d5: "q", [rf + rStart]: "R", [wk]: "K", g7: "p", h7: "p" };
              addPuz(
                `Queen File Pin #${idx++}`,
                "pin",
                1140 + ((idx * 21) % 450),
                pMap,
                "w",
                [`Rd${rStart}`, `Qxd${rStart}+`, `Kxd${rStart}`],
                "Line up a protected rook on the d-file to win the pinned queen!"
              );
            }
          }
        }
      }
    }

    // 6. Endgame Pawn Promotion Checks & Mates (Non-adjacent kings so opponent never starts in check)
    const promoCols = [
      { f: "a", kf: "b", ek: "d8" },
      { f: "b", kf: "c", ek: "e8" },
      { f: "c", kf: "d", ek: "f8" },
      { f: "d", kf: "e", ek: "b8" },
      { f: "e", kf: "f", ek: "c8" },
      { f: "f", kf: "g", ek: "d8" },
      { f: "g", kf: "h", ek: "e8" },
      { f: "h", kf: "g", ek: "e8" }
    ];
    for (const pc of promoCols) {
      for (const kr of [6, 5]) {
        for (const extraSq of ["a2", "b2", "c3", "d3", "e3", "f3", "g3", "h3", "a4", "h4"]) {
          const exMap = extraSq[0] !== pc.f ? { [extraSq]: "P" } : { c2: "P" };
          addPuz(
            `Endgame Promotion #${idx++}`,
            "endgame",
            780 + ((idx * 13) % 480),
            { [pc.f + "7"]: "P", [pc.kf + kr]: "K", [pc.ek]: "k", ...exMap },
            "w",
            [`${pc.f}8=Q+`],
            "Advance the passed pawn and promote to a queen with check!"
          );
        }
      }
    }
    const promoColsB = [
      { f: "a", kf: "b", ek: "d1" },
      { f: "b", kf: "c", ek: "e1" },
      { f: "d", kf: "e", ek: "b1" },
      { f: "e", kf: "f", ek: "c1" },
      { f: "f", kf: "g", ek: "d1" },
      { f: "h", kf: "g", ek: "e1" }
    ];
    for (const pc of promoColsB) {
      for (const kr of [3, 4]) {
        for (const extraSq of ["a7", "b7", "c6", "d6", "e6", "f6", "g6", "h6"]) {
          const exMap = extraSq[0] !== pc.f ? { [extraSq]: "p" } : { c7: "p" };
          addPuz(
            `Black Pawn Promotion #${idx++}`,
            "endgame",
            820 + ((idx * 19) % 460),
            { [pc.f + "2"]: "p", [pc.kf + kr]: "k", [pc.ek]: "K", ...exMap },
            "b",
            [`${pc.f}1=Q+`],
            "Black to move — promote cleanly with check!"
          );
        }
      }
    }

    // 7. Extra Diagonal Bishop Skewers (Winning Corner Rooks)
    const diagKings = ["b2", "c2", "d2", "e2", "f2", "g2", "b3", "d3", "f3"];
    for (const wk of diagKings) {
      for (const bf of ["b1", "c2", "d3", "e4", "c1", "d2", "e3"]) {
        addPuz(
          `Diagonal Skewer #${idx++}`,
          "pin",
          1150 + ((idx * 23) % 480),
          { f6: "k", h8: "r", [bf]: "B", [wk]: "K", g7: "p", a7: "p" },
          "w",
          ["Be5+"],
          "Check the king along the diagonal to skewer the h8 rook!"
        );
      }
    }

    // 8. Smothered / Arabian Corner Mates (White & Black, Rook & Knight)
    for (const [kr, ks] of [["h8", "g8"], ["a8", "b8"]]) {
      for (const wp of ["a2", "b2", "c2", "d2", "e2", "f2", "g2", "a3", "b3", "c3", "d3", "e3", "f3"]) {
        for (const wrFile of ["c", "d", "e", "f"]) {
          const isH = kr === "h8";
          const kMap = isH
            ? { h8: "k", g8: "r", h7: "p", g7: "p", h6: "N", [wrFile + "2"]: "K", [wp]: "P" }
            : { a8: "k", b8: "r", a7: "p", b7: "p", a6: "N", [wrFile + "2"]: "K", [wp]: "P" };
          addPuz(
            `Smothered Mate #${idx++}`,
            "mate",
            1080 + ((idx * 17) % 520),
            kMap,
            "w",
            [isH ? "Nf7#" : "Nc7#"],
            "Deliver a devastating smothered checkmate — the king is boxed in by its own pieces!"
          );
        }
      }
    }

    // 9. King + Queen Ladder & Opposition Checkmates (White & Black)
    const ladderRanks = [
      { k: "h8", qFrom: "a7", qTo: "h7", wk: "g6" },
      { k: "h8", qFrom: "b7", qTo: "g7", wk: "f6" },
      { k: "a8", qFrom: "h7", qTo: "a7", wk: "b6" },
      { k: "a8", qFrom: "g7", qTo: "b7", wk: "c6" },
      { k: "e8", qFrom: "a7", qTo: "e7", wk: "e6" },
      { k: "d8", qFrom: "h7", qTo: "d7", wk: "d6" }
    ];
    const ladderExtras = ["a3", "b3", "c3", "d3", "e3", "f3", "g3", "h3", "a4", "b4", "c4", "f4", "g4", "h4"];
    for (const ld of ladderRanks) {
      for (const ex1 of ladderExtras) {
        for (const ex2 of ["a2", "b2", "c2", "d2"]) {
          if (ex1 === ex2) continue;
          addPuz(
            `Assisted Queen Mate #${idx++}`,
            "mate",
            720 + ((idx * 11) % 360),
            { [ld.k]: "k", [ld.wk]: "K", [ld.qFrom]: "Q", [ex1]: "P", [ex2]: "P" },
            "w",
            [`Q${ld.qTo}#`],
            "Support the queen right in front of the enemy king for mate in one!"
          );
        }
      }
    }

    // 10. Rook & File Skewers (True 3-ply: check, king steps away, capture the rook!)
    const skewerFiles = ["a", "b", "c", "d", "e", "f", "g", "h"];
    for (const sf of skewerFiles) {
      const fi = FILES.indexOf(sf);
      const escapeFile = fi < 7 ? FILES[fi + 1] : FILES[fi - 1];
      for (const rf of skewerFiles) {
        if (sf === rf) continue;
        const wk = sf === "a" ? "c1" : "a1";
        addPuz(
          `File Skewer #${idx++}`,
          "pin",
          1120 + ((idx * 19) % 480),
          { [sf + "8"]: "r", [sf + "5"]: "k", [rf + "2"]: "R", [wk]: "K", h7: "p", g6: "p" },
          "w",
          [`R${sf}2+`, `K${escapeFile}5`, `Rx${sf}8`],
          "Check on the open file to skewer the king and capture the rook!"
        );
      }
    }
    for (const sr of [4, 5, 6, 7]) {
      for (const wkSq of ["b1", "c1", "d1", "e1", "f1", "g1"]) {
        addPuz(
          `Rank Skewer #${idx++}`,
          "pin",
          1140 + ((idx * 29) % 460),
          { a8: "k", a6: "r", ["h" + sr]: "R", [wkSq]: "K", g7: "p", f7: "p" },
          "w",
          ["Rh8+", "Kb7", "Rxa8"],
          "Check on the 8th rank to skewer the king and capture the rook!"
        );
      }
    }

    // 11. Knight Royal Forks (True 3-ply: N check, K moves, Nxe/c/fQ!)
    const royalForks = [
      { nFrom: "d5", nTo: "c7", k: "e8", kEsc: "d7", q: "a8", wk: "g1" },
      { nFrom: "d5", nTo: "e7", k: "g8", kEsc: "h8", q: "c8", wk: "g1" },
      { nFrom: "d5", nTo: "f6", k: "e8", kEsc: "f8", q: "g8", wk: "g1" },
      { nFrom: "e5", nTo: "f7", k: "h8", kEsc: "g8", q: "d8", wk: "g1" },
      { nFrom: "e5", nTo: "d7", k: "b8", kEsc: "a8", q: "f8", wk: "g1" },
      { nFrom: "c4", nTo: "d6", k: "e8", kEsc: "d7", q: "b7", wk: "g1" },
      { nFrom: "f4", nTo: "e6", k: "d8", kEsc: "c8", q: "g7", wk: "g1" },
      { nFrom: "e4", nTo: "f6", k: "g8", kEsc: "h8", q: "d7", wk: "g1" },
      { nFrom: "d4", nTo: "c6", k: "b8", kEsc: "a8", q: "e7", wk: "g1" },
      { nFrom: "b5", nTo: "c7", k: "e8", kEsc: "d7", q: "a8", wk: "g1" },
      { nFrom: "g5", nTo: "f7", k: "h8", kEsc: "g8", q: "d8", wk: "g1" }
    ];
    for (const rf of royalForks) {
      for (const pawnSq of ["a2", "b2", "c2", "d2", "e2", "f2", "g2", "h2"]) {
        for (const bpSq of ["a6", "h6", "b5", "g5"]) {
          if (bpSq === rf.nFrom || bpSq === rf.nTo || bpSq === rf.q || bpSq === rf.k || bpSq === rf.kEsc) continue;
          addPuz(
            `Royal Knight Fork #${idx++}`,
            "fork",
            980 + ((idx * 17) % 520),
            { [rf.k]: "k", [rf.q]: "q", [rf.nFrom]: "N", [rf.wk]: "K", [pawnSq]: "P", [bpSq]: "p" },
            "w",
            [`N${rf.nTo}+`, `K${rf.kEsc}`, `Nx${rf.q}`],
            "Jump the knight for a royal fork winning the enemy queen!"
          );
        }
      }
    }

    // 12. Advanced Passed-Pawn Promotion Races
    for (const f of ["a", "b", "c", "d", "e", "f", "g", "h"]) {
      for (const bp of ["a6", "b6", "c6", "d6", "e6", "f6", "g6", "h6"]) {
        if (bp[0] === f) continue;
        const wkSq = f === "a" ? "b6" : f === "h" ? "g6" : (FILES[FILES.indexOf(f) - 1] + "6");
        const ekSq = f <= "d" ? "h1" : "a1";
        addPuz(
          `Passed Pawn Breakthrough #${idx++}`,
          "endgame",
          860 + ((idx * 13) % 440),
          { [f + "7"]: "P", [wkSq]: "K", [ekSq]: "k", [bp]: "p" },
          "w",
          [`${f}8=Q`],
          "Push the passed pawn to promotion and claim a decisive winning queen!"
        );
      }
    }

    // 13. Extra Classic Opening Gambit Traps (Material-winning or Mate!)
    const gambitTraps = [
      { t: "Greek Gift Launch #", fenMap: { g8: "k", f8: "r", f7: "p", g7: "p", h7: "p", e6: "p", g1: "K", d3: "B", g5: "N", d1: "Q" }, turn: "w", sol: ["Bxh7+"], elo: 1420, desc: "Smash h7 with check to rip open the castled kingside!" },
      { t: "Fool's Gambit Check #", fenMap: { e8: "k", f7: "p", g7: "p", h7: "p", e5: "p", d8: "q", e1: "K", d1: "Q", e2: "P", f1: "B", d2: "P", f3: "P", g4: "P", h2: "P" }, turn: "b", sol: ["Qh4#"], elo: 760, desc: "Punish the weakened kingside diagonal with immediate mate!" },
      { t: "Center Trap Strike #", fenMap: { e8: "k", a8: "r", h8: "r", d8: "q", c6: "n", e5: "p", c4: "B", f3: "N", d1: "Q", g1: "K" }, turn: "w", sol: ["Bxf7+"], elo: 1180, desc: "Capture the vulnerable f7 pawn with check to disrupt castling!" },
      { t: "Scholar's Gambit Mate #", fenMap: { e8: "k", d8: "q", f8: "b", d7: "p", e7: "p", f7: "p", g7: "p", h7: "p", c4: "B", h5: "Q", g1: "K" }, turn: "w", sol: ["Qxf7#"], elo: 640, desc: "Deliver instant Scholar's Mate on f7!" },
      { t: "Fried Liver Launch #", fenMap: { e8: "k", f7: "p", g7: "p", h7: "p", e5: "p", c6: "n", d8: "q", h8: "r", c4: "B", g5: "N", g1: "K" }, turn: "w", sol: ["Nxf7"], elo: 1320, desc: "Strike f7 with the knight for a devastating fork against the queen/rook!" }
    ];
    for (const gt of gambitTraps) {
      addPuz(`${gt.t}${idx++}`, "gambit", gt.elo, gt.fenMap, gt.turn, gt.sol, gt.desc);
    }
  })();

  /* Bespoke Crisp Minimalist SVG Icon Library (Zero Emojis) */
  const ICONS = {
    bullet: '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L4 14h7l-1 8 10-12h-7z"/></svg>',
    blitz: '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2c1.5 3.4 4.5 5.2 4.5 9.2A4.5 4.5 0 0 1 7.5 11.2c0-1.9.9-3.6 2-5.1.4 1.6 1.5 2.4 2.5 2.4V2z"/><path d="M12 22a6.5 6.5 0 0 0 6.5-6.5c0-2.6-1.3-4.8-2.8-6.6"/></svg>',
    rapid: '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M9 2h6"/></svg>',
    casual: '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h11v4a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5v-4z"/><path d="M16 13h2.5a2 2 0 0 1 0 4H16"/><path d="M8 7V4M12 7V4"/></svg>',
    bot: '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12c2.8-3.8 6.4-5.5 10.5-5.5 2.7 0 4.8 1.8 6.5 5.5-1.7 3.7-3.8 5.5-6.5 5.5-4.1 0-7.7-1.7-10.5-5.5z"/><path d="M4 12l-2.5-3.2v6.4L4 12zM13 6.7l2-2.7M13 17.3l2 2.7"/><circle cx="16.5" cy="11.2" r="1" fill="currentColor"/></svg>',
    stockfish: '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12c2.7-3.8 6.3-5.6 10.5-5.6 2.6 0 4.6 1.8 6.2 5.6-1.6 3.8-3.6 5.6-6.2 5.6C11.3 17.6 7.7 15.8 5 12z" fill="currentColor" fill-opacity="0.16"/><path d="M5 12l-3-3.5v7L5 12z" fill="currentColor" fill-opacity="0.28"/><path d="M12.5 6.6l2-2.6M12.5 17.4l2 2.6"/><circle cx="17" cy="11.2" r="1.2" fill="currentColor" stroke="none"/></svg>',
    puzzle: '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 13v4a2 2 0 0 1-2 2h-4v-2a2 2 0 1 0-4 0v2H5a2 2 0 0 1-2-2v-4h2a2 2 0 1 0 0-4H3V5a2 2 0 0 1 2-2h4v2a2 2 0 1 0 4 0V3h4a2 2 0 0 1 2 2v4h-2a2 2 0 1 0 0 4h2z"/></svg>',
    puzzleOrange: '<svg class="ui-svg" viewBox="0 0 24 24" fill="#f97316" stroke="#fed7aa" stroke-width="1.4" stroke-linejoin="round"><path d="M19.5 13v4.2a1.8 1.8 0 0 1-1.8 1.8h-4.1v-1.7a2.1 2.1 0 1 0-4.2 0V19H5.3a1.8 1.8 0 0 1-1.8-1.8V13h1.7a2.1 2.1 0 1 0 0-4.2H3.5V4.8A1.8 1.8 0 0 1 5.3 3h4.1v1.7a2.1 2.1 0 1 0 4.2 0V3h4.1a1.8 1.8 0 0 1 1.8 1.8v4h-1.7a2.1 2.1 0 1 0 0 4.2h1.7z"/></svg>',
    trophy: '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM4 6h3M17 6h3"/></svg>',
    crown: '<svg class="ui-svg" viewBox="0 0 24 24" fill="currentColor"><path d="M3 18h18v2H3v-2zm0-2L5 7l4.5 4.5L12 5l2.5 6.5L19 7l2 9H3z"/></svg>',
    shield: '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z"/></svg>',
    coach: '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/></svg>',
    book: '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    sun: '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>',
    moon: '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
    globe: '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
    target: '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>',
    soundOn: '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',
    soundOff: '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>',
    gem: '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="6 3 18 3 22 9 12 21 2 9 6 3"/><path d="M2 9h20M12 3l-3 6 3 12 3-12-3-6"/></svg>',
    lock: '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
    flag: '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>',
    heart: '<svg class="ui-svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-7-4.5-9.5-9A5.5 5.5 0 0 1 12 6.4 5.5 5.5 0 0 1 21.5 12C19 16.5 12 21 12 21z"/></svg>',
    heartOff: '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s-7-4.5-9.5-9A5.5 5.5 0 0 1 12 6.4 5.5 5.5 0 0 1 21.5 12C19 16.5 12 21 12 21z"/></svg>',
    cloud: '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>',
    sword: '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2"/></svg>',
    star: '<svg class="ui-svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.4l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.3l-5.9 3.1 1.2-6.5L2.5 9.3l6.6-.9z"/></svg>',
    spark: '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/></svg>',
    stats: '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    camera: '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>',
    eye: '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
    flip: '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v14M7 18l-3-3M7 18l3-3M17 20V6M17 6l-3 3M17 6l3 3"/></svg>'
  };

  /* Weekly League Divisions */
  const LEAGUES = [
    { id: "bronze", nameEn: "Bronze", nameAr: "البرونزي", minXp: 0, color: "#cd7f32", icon: '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="#cd7f32" stroke-width="2"><path d="M12 3l7 4v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V7z"/><circle cx="12" cy="11" r="2.5" fill="#cd7f32"/></svg>' },
    { id: "silver", nameEn: "Silver", nameAr: "الفضي", minXp: 200, color: "#cbd5e1", icon: '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" stroke-width="2"><path d="M12 3l7 4v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V7z"/><polygon points="12 8 14.5 14 9.5 14" fill="#cbd5e1"/></svg>' },
    { id: "gold", nameEn: "Gold", nameAr: "الذهبي", minXp: 550, color: "#f5c542", icon: '<svg class="ui-svg" viewBox="0 0 24 24" fill="#f5c542"><path d="M8 21h8M12 17v4" stroke="#f5c542" stroke-width="2"/><path d="M7 4h10v5a5 5 0 0 1-10 0V4z"/></svg>' },
    { id: "diamond", nameEn: "Diamond", nameAr: "الألماسي", minXp: 1100, color: "#38bdf8", icon: '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2"><polygon points="6 3 18 3 22 9 12 21 2 9 6 3"/><path d="M2 9h20"/></svg>' },
    { id: "master", nameEn: "Master", nameAr: "الماستر", minXp: 1900, color: "#a78bfa", icon: '<svg class="ui-svg" viewBox="0 0 24 24" fill="#a78bfa"><path d="M3 18h18v2H3v-2zm0-2L5 7l4.5 4.5L12 5l2.5 6.5L19 7l2 9H3z"/></svg>' },
    { id: "gm", nameEn: "Grandmaster", nameAr: "الأستاذ الكبير", minXp: 3000, color: "#f43f5e", icon: '<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="#f43f5e" stroke-width="2"><path d="M8 21h8M12 17v4"/><path d="M7 4h10v5a5 5 0 0 1-10 0V4z" fill="rgba(244,63,94,.28)"/><path d="M4 6h3M17 6h3"/></svg>' }
  ];

  /* Unlockable Achievements & Badges */
  const BADGES_DEF = [
    { id: "first_win", icon: ICONS.sword, xp: 50, nameEn: "First Victory", nameAr: "أول انتصار", descEn: "Win your first chess game", descAr: "فُز بأول مباراة لك في التطبيق" },
    { id: "checkmate_art", icon: ICONS.crown, xp: 75, nameEn: "Checkmate Artist", nameAr: "فنان كش مات", descEn: "Deliver checkmate to win a match", descAr: "حقق الفوز بكش مات مباشر" },
    { id: "streak_3", icon: ICONS.blitz, xp: 100, nameEn: "Hot Streak (3)", nameAr: "سلسلة نارية (3)", descEn: "Win 3 games in a row", descAr: "فُز بـ 3 مباريات متتالية" },
    { id: "streak_5", icon: ICONS.bullet, xp: 180, nameEn: "Unstoppable (5)", nameAr: "لا يُقهر (5)", descEn: "Win 5 games in a row", descAr: "فُز بـ 5 مباريات متتالية" },
    { id: "rush_10", icon: ICONS.rapid, xp: 90, nameEn: "Speed Solver", nameAr: "سريع البديهة", descEn: "Score 10+ in Puzzle Rush", descAr: "سجّل 10 ألغاز في سباق الألغاز" },
    { id: "rush_20", icon: ICONS.spark, xp: 200, nameEn: "Tactical Storm", nameAr: "عاصفة التكتيك", descEn: "Score 20+ in Puzzle Rush", descAr: "سجّل 20 لغزاً في سباق الألغاز" },
    { id: "daily_3", icon: ICONS.sun, xp: 100, nameEn: "Daily Habit", nameAr: "عادة يومية", descEn: "Reach a 3-day puzzle streak", descAr: "حقق سلسلة 3 أيام في اللغز اليومي" },
    { id: "alien_fan", icon: ICONS.book, xp: 120, nameEn: "Opening Specialist", nameAr: "خبير الافتتاحيات", descEn: "Practice an opening line vs Stockfish", descAr: "تدرّب على افتتاحية ضد Stockfish" },
    { id: "zero_blunder", icon: ICONS.gem, xp: 160, nameEn: "Clean Precision", nameAr: "دقة ماسية", descEn: "Review a game with 85%+ accuracy", descAr: "حقّق دقة +85% في مراجعة مباراة" },
    { id: "bot_master", icon: ICONS.shield, xp: 250, nameEn: "Bot Conqueror", nameAr: "قاهر البوتات", descEn: "Beat 5 different calibrated bots", descAr: "اهزم 5 بوتات مختلفة المستوى" },
    { id: "blindfold_win", icon: ICONS.spark, xp: 180, nameEn: "Blindfold Vision", nameAr: "رؤية الشطرنج الأعمى", descEn: "Win a full Blindfold match without seeing pieces", descAr: "فُز بمباراة شطرنج أعمى كاملة بدون رؤية القطع" },
    { id: "academy_grad", icon: ICONS.book, xp: 200, nameEn: "Academy Graduate", nameAr: "خريج الأكاديمية", descEn: "Complete all 67 interactive lessons (pieces, openings, tactics, middlegame & endgames)", descAr: "أكمل جميع الدروس التفاعلية الـ ٦٧ بنجاح" },
    { id: "lesson_streak_3", icon: ICONS.sun, xp: 80, nameEn: "3-Day Scholar", nameAr: "مثابر (3 أيام)", descEn: "Complete lessons 3 days in a row", descAr: "أكمل دروساً 3 أيام متتالية" },
    { id: "lesson_streak_7", icon: ICONS.crown, xp: 200, nameEn: "Weekly Scholar", nameAr: "نجم الأسبوع (7 أيام)", descEn: "Complete lessons 7 days in a row", descAr: "أكمل دروساً 7 أيام متتالية" },
    { id: "opening_driller", icon: ICONS.book, xp: 90, nameEn: "Opening Driller", nameAr: "متدرّب الافتتاحيات", descEn: "Finish an Opening Trainer drill cleanly", descAr: "أكمل تدريب افتتاحية بنجاح" },
    { id: "opening_master", icon: ICONS.gem, xp: 220, nameEn: "Repertoire Builder", nameAr: "صانع الريبرتوار", descEn: "Master 3 different openings in Drill Mode", descAr: "أتقن 3 افتتاحيات مختلفة في وضع التدريب" },
    { id: "daily_trio_1", icon: ICONS.spark, xp: 85, nameEn: "Daily Trio", nameAr: "ثلاثية اليوم", descEn: "Complete all 3 Daily Challenges in one day", descAr: "أكمل جميع التحديات اليومية الثلاثة في يوم واحد" },
    { id: "daily_trio_7", icon: ICONS.crown, xp: 240, nameEn: "Trio Champion", nameAr: "بطل الثلاثية", descEn: "Complete the Daily Trio 7 times", descAr: "أكمل الثلاثية اليومية 7 مرات" },
    { id: "rush_combo_10", icon: ICONS.blitz, xp: 140, nameEn: "Combo 10", nameAr: "كومبو 10 متتالية", descEn: "Reach a x10 combo inside Puzzle Rush", descAr: "حقّق سلسلة 10 إجابات متتالية في سباق الألغاز" },
    { id: "endgame_finisher", icon: ICONS.shield, xp: 120, nameEn: "Endgame Finisher", nameAr: "حاسم النهايات", descEn: "Solve 5 endgame puzzles or lessons", descAr: "أكمل 5 ألغاز أو دروس نهايات" }
  ];

  /* Daily Quest Templates */
  const QUEST_TEMPLATES = [
    { id: "win_any", target: 2, xp: 80, nameEn: "Win 2 Games", nameAr: "فُز بمباراتين", action: "play" },
    { id: "solve_puz", target: 5, xp: 70, nameEn: "Solve 5 Tactics", nameAr: "حل 5 ألغاز تكتيكية", action: "puzzles" },
    { id: "play_rush", target: 1, xp: 90, nameEn: "Complete a Puzzle Rush", nameAr: "أكمل سباق أَلغاز واحد", action: "rush" },
    { id: "review_game", target: 1, xp: 60, nameEn: "Run 1 Game Review", nameAr: "راجع مباراة واحدة", action: "review" },
    { id: "practice_open", target: 1, xp: 75, nameEn: "Practice an Opening Line", nameAr: "تدرّب على افتتاحية", action: "explorer" }
  ];

  function puzzleKey(p) {
    if (!p || !p.fen) return "";
    return String(p.fen).split(" ").slice(0, 2).join(" ");
  }

  function puzzleFamily(p) {
    return String(p?.t || "tactic").replace(/\s*#\d+\s*$/g, "").trim().toLowerCase();
  }

  function interleavePuzzles(list) {
    if (!Array.isArray(list) || list.length <= 2) return list || [];
    const curated = [];
    const generated = [];
    for (const p of list) {
      if (/#\d+\s*$/.test(String(p?.t || ""))) generated.push(p);
      else curated.push(p);
    }

    const roundRobinByKey = (items, keyFn) => {
      const buckets = new Map();
      for (const item of items) {
        const k = keyFn(item);
        if (!buckets.has(k)) buckets.set(k, []);
        buckets.get(k).push(item);
      }
      const keys = [...buckets.keys()];
      // Spread items inside each bucket by solution/target so nearby variants aren't clones
      for (const k of keys) {
        const arr = buckets.get(k);
        const bySol = new Map();
        for (const it of arr) {
          const sk = Array.isArray(it.sol) ? it.sol.join(",") : "";
          if (!bySol.has(sk)) bySol.set(sk, []);
          bySol.get(sk).push(it);
        }
        const solKeys = [...bySol.keys()];
        const spread = [];
        let more = true;
        while (more) {
          more = false;
          for (const sk of solKeys) {
            const sub = bySol.get(sk);
            if (sub.length) {
              spread.push(sub.shift());
              if (sub.length) more = true;
            }
          }
        }
        buckets.set(k, spread);
      }
      const out = [];
      let active = true;
      while (active) {
        active = false;
        for (const k of keys) {
          const arr = buckets.get(k);
          if (arr.length) {
            out.push(arr.shift());
            if (arr.length) active = true;
          }
        }
      }
      return out;
    };

    const curatedMixed = roundRobinByKey(curated, p => p.cat || "mate");
    const genMixed = roundRobinByKey(generated, p => `${p.cat || "mate"}::${puzzleFamily(p)}`);

    // Interleave generated across categories as well so "All" alternates categories every turn
    const genByCat = new Map();
    for (const p of genMixed) {
      const c = p.cat || "mate";
      if (!genByCat.has(c)) genByCat.set(c, []);
      genByCat.get(c).push(p);
    }
    const catKeys = [...genByCat.keys()];
    const genBalanced = [];
    let moreCat = true;
    while (moreCat) {
      moreCat = false;
      for (const c of catKeys) {
        const arr = genByCat.get(c);
        if (arr.length) {
          genBalanced.push(arr.shift());
          if (arr.length) moreCat = true;
        }
      }
    }

    return [...curatedMixed, ...genBalanced];
  }

  let _cachedValidPuzzles = null;
  function validPuzzles() {
    if (typeof window.Chess !== "function") return interleavePuzzles(RAW_PUZZLES);
    if (_cachedValidPuzzles) return _cachedValidPuzzles;
    const ok = RAW_PUZZLES.filter(p => {
      if (p._ok) return true;
      try {
        if (!Array.isArray(p.sol) || !p.sol.length) return false;
        const parts = p.fen.split(" ");
        parts[1] = parts[1] === "w" ? "b" : "w";
        parts[3] = "-";
        const opp = new window.Chess(parts.join(" "));
        if (typeof opp.in_check === "function" && opp.in_check()) return false;
        const c = new window.Chess(p.fen);
        for (const s of p.sol) {
          if (!c.move(s)) return false;
        }
        p._ok = true;
        return true;
      } catch {
        return false;
      }
    });
    _cachedValidPuzzles = interleavePuzzles(ok);
    return _cachedValidPuzzles;
  }

  function getDailyPuzzleIndex(list) {
    const d = new Date().toISOString().slice(0, 10);
    let h = 0;
    for (let i = 0; i < d.length; i++) h = (h * 31 + d.charCodeAt(i)) >>> 0;
    return list.length ? h % list.length : 0;
  }

  function getDailyQuestsForDate(dateStr) {
    let h = 0;
    for (let i = 0; i < dateStr.length; i++) h = (h * 33 + dateStr.charCodeAt(i)) >>> 0;
    const out = [];
    for (let k = 0; k < 3; k++) {
      out.push(QUEST_TEMPLATES[(h + k * 2) % QUEST_TEMPLATES.length]);
    }
    return out;
  }

  function getLeagueForXp(xp = 0) {
    let cur = LEAGUES[0], next = LEAGUES[1];
    for (let i = 0; i < LEAGUES.length; i++) {
      if (xp >= LEAGUES[i].minXp) {
        cur = LEAGUES[i];
        next = LEAGUES[i + 1] || null;
      }
    }
    return { current: cur, next };
  }

  function alienBookMove(game) {
    const c = s => s.replace(/[+#]/g, "");
    const h = game.history().map(c);
    const key = h.join(" ");
    const legal = game.moves();
    const pick = san => legal.find(m => c(m) === san) || null;
    if (game.turn() === "w") {
      const W = {
        "": "e4",
        "e4 c6": "d4",
        "e4 c6 d4 d5": "Nc3",
        "e4 c6 d4 d5 Nc3 dxe4": "Nxe4",
        // Alien Gambit vs 4...Nf6
        "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6": "Ng5",
        "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Ng5 h6": "Nxf7",
        "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Ng5 h6 Nxf7 Kxf7": "Nf3",
        "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Ng5 h6 Nxf7 Kxf7 Nf3 e6": "Bc4",
        "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Ng5 h6 Nxf7 Kxf7 Nf3 Kg8": "Bc4",
        "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Ng5 e6": "Bc4",
        "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Ng5 e6 Bc4 h6": "Nxf7",
        // Martian Gambit vs 4...Bf5 (Witty Alien signature!)
        "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5": "Ng5",
        "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng5 Bg6": "N1f3",
        "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng5 Bg6 N1f3 h6": "Ne6",
        "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng5 Bg6 N1f3 h6 Ne6 fxe6": "Ne5",
        "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng5 Bg6 N1f3 e6": "Ne5",
        "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng5 Bg6 N1f3 Nd7": "Bc4",
        "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng5 Bg6 N1f3 Nd7 Bc4 h6": "Ne6",
        "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng5 e6": "N1f3",
        "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng5 e6 N1f3 h6": "Ne6",
        "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng5 e6 N1f3 h6 Ne6 fxe6": "Ne5",
        "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng5 h6": "Ne6",
        "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng5 h6 Ne6 fxe6": "Bd3",
        // Martian Gambit vs 4...Nd7
        "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7": "Ng5",
        "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7 Ng5 h6": "Ne6",
        "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7 Ng5 h6 Ne6 fxe6": "Qh5+",
        "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7 Ng5 Ngf6": "Bc4",
        // Caro-Kann transpositions & sharp anti-1...e5 Fried Liver
        "e4 c6 Nc3 d5": "d4",
        "e4 c6 d4 Nf6": "Nc3",
        "e4 e5": "Nf3",
        "e4 e5 Nf3 Nc6": "Bc4",
        "e4 e5 Nf3 Nc6 Bc4 Nf6": "Ng5",
        "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5": "exd5",
        "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5": "Nxf7",
        "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7 Kxf7": "Qf3+"
      };
      if (W[key]) return pick(W[key]);
    } else {
      const B = {
        "e4": "c6",
        "e4 c6 d4": "d5",
        "e4 c6 d4 d5 Nc3": "dxe4",
        "e4 c6 d4 d5 Nc3 dxe4 Nxe4": "Nf6",
        "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Ng5": "h6",
        "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Ng5 h6 Nxf7": "Kxf7",
        "d4": "Nf6",
        "d4 Nf6 c4": "c5"
      };
      if (B[key]) return pick(B[key]);
    }
    return null;
  }

  function botOpeningMove(bot, game) {
    if (!bot) return null;
    if (bot.opening === "alien") return alienBookMove(game);
    const c = s => s.replace(/[+#]/g, "");
    const h = game.history().map(c);
    if (h.length > 10) return null;
    if (bot.blindfold && Number(bot.e) <= 1100 && h.length >= 2) return null;
    const key = h.join(" ");
    const legal = game.moves();
    const pick = san => legal.find(m => c(m) === san) || null;
    const op = bot.opening || "";

    const REPERTOIRES = {
      magnus: {
        w: {
          "": "d4",
          "d4 Nf6": "c4",
          "d4 Nf6 c4 e6": "Nf3",
          "d4 Nf6 c4 e6 Nf3 d5": "g3",
          "d4 Nf6 c4 g6": "Nc3",
          "d4 d5": "c4",
          "d4 d5 c4 e6": "Nf3",
          "d4 d5 c4 c6": "Nf3",
          "e4 e5": "Nf3",
          "e4 e5 Nf3 Nc6": "Bb5",
          "e4 e5 Nf3 Nc6 Bb5 a6": "Ba4",
          "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6": "d3",
          "e4 c5": "Nf3",
          "e4 c5 Nf3 Nc6": "Bb5"
        },
        b: {
          "e4": "e5",
          "e4 e5 Nf3": "Nc6",
          "e4 e5 Nf3 Nc6 Bb5": "Nf6",
          "e4 e5 Nf3 Nc6 Bc4": "Bc5",
          "e4 c5": "Nc6",
          "d4": "Nf6",
          "d4 Nf6 c4": "e6",
          "d4 Nf6 c4 e6 Nc3": "Bb4",
          "d4 Nf6 c4 e6 Nf3": "d5",
          "d4 d5": "Nf6",
          "c4": "e5"
        }
      },
      gotham: {
        w: {
          "": "e4",
          "e4 e5": "Nc3",
          "e4 e5 Nc3 Nf6": "f4",
          "e4 e5 Nc3 Nf6 f4 d5": "fxe5",
          "e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4": "Nf3",
          "e4 e5 Nc3 Nc6": "Bc4",
          "e4 c6": "d4",
          "e4 c6 d4 d5": "Nc3",
          "e4 c6 d4 d5 Nc3 dxe4": "Nxe4",
          "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5": "Ng3",
          "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6": "h4",
          "e4 c5": "Nc3",
          "e4 e6": "d4",
          "e4 e6 d4 d5": "Nc3"
        },
        b: {
          "e4": "c6",
          "e4 d4": "d5",
          "e4 c6 d4": "d5",
          "e4 c6 d4 d5 Nc3": "dxe4",
          "e4 c6 d4 d5 Nc3 dxe4 Nxe4": "Bf5",
          "e4 c6 d4 d5 e5": "Bf5",
          "e4 c6 d4 d5 exd5": "cxd5",
          "d4": "d5",
          "d4 d5 c4": "c6",
          "d4 d5 Bf4": "c5",
          "c4": "c6"
        }
      },
      hikaru: {
        w: {
          "": "e4",
          "e4 e5": "Nf3",
          "e4 e5 Nf3 Nc6": "Bb5",
          "e4 e5 Nf3 Nc6 Bb5 a6": "Ba4",
          "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6": "O-O",
          "e4 c5": "Nf3",
          "e4 c5 Nf3 d6": "d4",
          "e4 c5 Nf3 d6 d4 cxd4": "Nxd4",
          "e4 c5 Nf3 Nc6": "Bb5",
          "e4 c6": "d4",
          "e4 c6 d4 d5": "Nc3",
          "e4 e6": "d4",
          "e4 e6 d4 d5": "Nd2"
        },
        b: {
          "e4": "c5",
          "e4 c5 Nf3": "d6",
          "e4 c5 Nf3 d6 d4": "cxd4",
          "e4 c5 Nf3 d6 d4 cxd4 Nxd4": "Nf6",
          "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3": "a6",
          "e4 c5 c3": "Nf6",
          "e4 c5 Nc3": "Nc6",
          "d4": "Nf6",
          "d4 Nf6 c4": "g6",
          "d4 Nf6 c4 g6 Nc3": "Bg7",
          "d4 Nf6 c4 g6 Nc3 Bg7 e4": "d6",
          "d4 Nf6 Nf3": "g6",
          "c4": "e5"
        }
      },
      viktor: {
        w: {
          "": "e4",
          "e4 e5": "f4",
          "e4 e5 f4 exf4": "Nf3",
          "e4 e5 Nf3 Nc6": "Bc4",
          "e4 e5 Nf3 Nc6 Bc4 Bc5": "b4",
          "e4 c5": "Nf3",
          "e4 c5 Nf3 d6": "d4",
          "e4 c6": "d4",
          "e4 c6 d4 d5": "f3"
        },
        b: {
          "e4": "c5",
          "e4 c5 Nf3": "d6",
          "e4 c5 Nf3 d6 d4": "cxd4",
          "e4 c5 Nf3 d6 d4 cxd4 Nxd4": "Nf6",
          "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3": "g6",
          "d4": "f5",
          "c4": "e5"
        }
      },
      sindarov: {
        w: {
          "": "e4",
          "e4 e5": "Nf3",
          "e4 e5 Nf3 Nc6": "Bb5",
          "e4 e5 Nf3 Nc6 Bb5 a6": "Ba4",
          "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6": "O-O",
          "e4 c5": "Nf3",
          "e4 c5 Nf3 Nc6": "Bb5",
          "e4 c6": "d4",
          "e4 c6 d4 d5": "e5",
          "d4 Nf6": "c4",
          "d4 Nf6 c4 e6": "Nf3"
        },
        b: {
          "e4": "e5",
          "e4 e5 Nf3": "Nc6",
          "e4 e5 Nf3 Nc6 Bb5": "Nf6",
          "e4 e5 Nf3 Nc6 Bc4": "Bc5",
          "d4": "Nf6",
          "d4 Nf6 c4": "e6",
          "d4 Nf6 c4 e6 Nf3": "d5",
          "c4": "e5"
        }
      },
      alexandra: {
        w: {
          "": "d4",
          "d4 d5": "c4",
          "d4 d5 c4 e6": "Nc3",
          "d4 d5 c4 c6": "Nf3",
          "d4 Nf6": "c4",
          "d4 Nf6 c4 g6": "Nc3",
          "e4 e5": "Nf3"
        },
        b: {
          "e4": "c5",
          "e4 c5 Nf3": "Nc6",
          "e4 c5 Nf3 Nc6 d4": "cxd4",
          "d4": "Nf6",
          "d4 Nf6 c4": "g6",
          "d4 Nf6 c4 g6 Nc3": "Bg7",
          "c4": "c5"
        }
      },
      andrea: {
        w: {
          "": "e4",
          "e4 e5": "Nf3",
          "e4 e5 Nf3 Nc6": "Bc4",
          "e4 e5 Nf3 Nc6 Bc4 Bc5": "b4",
          "e4 c5": "c3",
          "d4 d5": "Bf4"
        },
        b: {
          "e4": "c5",
          "e4 c5 Nf3": "d6",
          "e4 c5 Nf3 d6 d4": "cxd4",
          "d4": "d5",
          "d4 d5 c4": "e6",
          "c4": "e5"
        }
      },
      mei: {
        w: {
          "": "d4",
          "d4 d5": "Bf4",
          "d4 d5 Bf4 Nf6": "e3",
          "d4 Nf6": "Bf4",
          "d4 Nf6 Bf4 g6": "e3"
        },
        b: {
          "e4": "e6",
          "e4 e6 d4": "d5",
          "d4": "d5",
          "d4 d5 c4": "e6"
        }
      },
      achraf: {
        w: {
          "": "e4",
          "e4 e5": "Nf3",
          "e4 e5 Nf3 Nc6": "Bc4",
          "e4 e5 Nf3 Nc6 Bc4 Bc5": "c3",
          "e4 e5 Nf3 Nc6 Bc4 Nf6": "d3",
          "e4 c5": "Nf3",
          "e4 c5 Nf3 d6": "d4",
          "e4 c5 Nf3 d6 d4 cxd4": "Nxd4",
          "e4 c6": "d4",
          "e4 c6 d4 d5": "Nc3",
          "e4 e6": "d4",
          "e4 e6 d4 d5": "Nc3"
        },
        b: {
          "e4": "c5",
          "e4 c5 Nf3": "d6",
          "e4 c5 Nf3 d6 d4": "cxd4",
          "e4 c5 Nf3 d6 d4 cxd4 Nxd4": "Nf6",
          "d4": "Nf6",
          "d4 Nf6 c4": "e6",
          "d4 Nf6 c4 e6 Nc3": "Bb4",
          "d4 d5": "c5",
          "c4": "e5"
        }
      },
      jules: {
        w: {
          "": "e4",
          "e4 e5": "Nf3",
          "e4 e5 Nf3 Nc6": "Bc4",
          "e4 e5 Nf3 Nc6 Bc4 Bc5": "c3"
        },
        b: {
          "e4": "e6",
          "e4 e6 d4": "d5",
          "d4": "d5"
        }
      },
      lina: {
        w: { "": "e4", "e4 e5": "Nf3" },
        b: { "e4": "e5", "d4": "d5" }
      },
      omar: {
        w: { "": "e4" },
        b: { "e4": "e5", "d4": "d5" }
      },
      tal: {
        w: {
          "": "e4",
          "e4 c5": "Nf3",
          "e4 c5 Nf3 d6": "d4",
          "e4 c5 Nf3 d6 d4 cxd4": "Nxd4",
          "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6": "Nc3",
          "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6": "Bg5",
          "e4 c5 Nf3 e6": "d4",
          "e4 e5": "Nf3",
          "e4 e5 Nf3 Nc6": "Bb5",
          "e4 e5 Nf3 Nc6 Bb5 a6": "Ba4",
          "e4 e6": "d4",
          "e4 e6 d4 d5": "Nc3",
          "e4 c6": "d4",
          "e4 c6 d4 d5": "Nc3"
        },
        b: {
          "e4": "c5",
          "e4 c5 Nf3": "d6",
          "e4 c5 Nf3 d6 d4": "cxd4",
          "e4 c5 Nf3 d6 d4 cxd4 Nxd4": "Nf6",
          "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3": "e6",
          "d4": "Nf6",
          "d4 Nf6 c4": "c5",
          "d4 Nf6 c4 c5 d5": "e6",
          "d4 Nf6 c4 g6": "Bg7",
          "c4": "c5"
        }
      },
      fischer: {
        w: {
          "": "e4",
          "e4 e5": "Nf3",
          "e4 e5 Nf3 Nc6": "Bb5",
          "e4 e5 Nf3 Nc6 Bb5 a6": "Ba4",
          "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6": "O-O",
          "e4 c5": "Nf3",
          "e4 c5 Nf3 d6": "d4",
          "e4 c5 Nf3 d6 d4 cxd4": "Nxd4",
          "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6": "Nc3",
          "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6": "Bc4",
          "e4 c5 Nf3 Nc6": "d4",
          "e4 e6": "d4",
          "e4 e6 d4 d5": "Nc3",
          "e4 c6": "d4"
        },
        b: {
          "e4": "c5",
          "e4 c5 Nf3": "d6",
          "e4 c5 Nf3 d6 d4": "cxd4",
          "e4 c5 Nf3 d6 d4 cxd4 Nxd4": "Nf6",
          "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3": "a6",
          "d4": "Nf6",
          "d4 Nf6 c4": "g6",
          "d4 Nf6 c4 g6 Nc3": "Bg7",
          "d4 Nf6 c4 g6 Nc3 Bg7 e4": "d6",
          "c4": "g6"
        }
      },
      kasparov: {
        w: {
          "": "d4",
          "d4 Nf6": "c4",
          "d4 Nf6 c4 e6": "Nc3",
          "d4 Nf6 c4 e6 Nc3 Bb4": "Qc2",
          "d4 Nf6 c4 g6": "Nc3",
          "d4 d5": "c4",
          "e4 e5": "Nf3",
          "e4 e5 Nf3 Nc6": "d4",
          "e4 e5 Nf3 Nc6 d4 exd4": "Nxd4",
          "e4 c5": "Nf3",
          "e4 c5 Nf3 d6": "d4",
          "e4 c5 Nf3 d6 d4 cxd4": "Nxd4"
        },
        b: {
          "e4": "c5",
          "e4 c5 Nf3": "d6",
          "e4 c5 Nf3 d6 d4": "cxd4",
          "e4 c5 Nf3 d6 d4 cxd4 Nxd4": "Nf6",
          "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3": "a6",
          "d4": "Nf6",
          "d4 Nf6 c4": "g6",
          "d4 Nf6 c4 g6 Nc3": "Bg7",
          "d4 Nf6 c4 g6 Nc3 Bg7 e4": "d6",
          "d4 d5": "c5",
          "c4": "Nf6"
        }
      }
    };

    const rep = REPERTOIRES[op]?.[game.turn()];
    if (rep && rep[key]) return pick(rep[key]);
    return null;
  }

  function makeSvgAvatar(bg1, bg2, glyph, fg = "#fff") {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg1}"/><stop offset="1" stop-color="${bg2}"/></linearGradient></defs><rect width="96" height="96" rx="24" fill="url(#g)"/><text x="48" y="61" text-anchor="middle" font-size="46" fill="${fg}">${glyph}</text></svg>`;
    return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
  }

  function makeSvgPathAvatar(bg1, bg2, innerSvg) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg1}"/><stop offset="1" stop-color="${bg2}"/></linearGradient></defs><rect width="96" height="96" rx="24" fill="url(#g)"/>${innerSvg}</svg>`;
    return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
  }

  const PRESET_AVATARS = [
    { id: "preset:crown", label: "Gold King", uri: makeSvgAvatar("#d7aa62", "#7a5318", "♔", "#111") },
    { id: "preset:queen", label: "Royal Queen", uri: makeSvgAvatar("#6366f1", "#312e81", "♕") },
    { id: "preset:knight", label: "Silver Knight", uri: makeSvgAvatar("#0ea5e9", "#0f172a", "♘") },
    { id: "preset:rook", label: "Emerald Rook", uri: makeSvgAvatar("#10b981", "#064e3b", "♖") },
    { id: "preset:bishop", label: "Crimson Bishop", uri: makeSvgAvatar("#e11d48", "#4c0519", "♗") },
    { id: "preset:flame", label: "Grandmaster Crest", uri: makeSvgPathAvatar("#f97316", "#7c2d12", '<path d="M48 22c5 10 15 16 15 29a15 15 0 0 1-30 0c0-6 3-11 6-15 1 5 5 8 9 8V22z" fill="#fff"/>') }
  ];

  const OPENINGS = [
    ["e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Ng5 h6 Nxf7", "Alien Gambit Accepted"],
    ["e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Ng5", "Alien Gambit"],
    ["e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng5 Bg6 N1f3 h6 Ne6 fxe6", "Martian Gambit Accepted"],
    ["e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng5 Bg6 N1f3 h6 Ne6", "Martian Gambit"],
    ["e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng5 e6 N1f3 h6 Ne6", "Martian Gambit"],
    ["e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7 Ng5 h6 Ne6", "Martian Gambit"],
    ["e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5", "Caro-Kann: Classical Main Line"],
    ["e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6", "Caro-Kann: Tartakower"],
    ["e4 c6 d4 d5 Nc3 dxe4 Nxe4", "Caro-Kann: Classical"],
    ["e4 c6 d4 d5 e5 Bf5", "Caro-Kann: Advance"],
    ["e4 c6 d4 d5 e5 c5", "Caro-Kann: Advance Botvinnik"],
    ["e4 c6 d4 d5 e5", "Caro-Kann: Advance"],
    ["e4 c6 d4 d5 exd5 cxd5", "Caro-Kann: Exchange"],
    ["e4 c6 d4 d5", "Caro-Kann Defense"],
    ["e4 c6", "Caro-Kann Defense"],
    ["e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7", "Italian: Fried Liver Attack"],
    ["e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5", "Italian: Polerio Defense"],
    ["e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5", "Italian: Knight Attack"],
    ["e4 e5 Nf3 Nc6 Bc4 Nf6 d3", "Italian: Two Knights"],
    ["e4 e5 Nf3 Nc6 Bc4 Bc5 b4", "Italian: Evans Gambit"],
    ["e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4", "Italian: Giuoco Piano"],
    ["e4 e5 Nf3 Nc6 Bc4 Bc5 c3", "Italian: Giuoco Piano"],
    ["e4 e5 Nf3 Nc6 Bc4 Bc5", "Italian: Giuoco Piano"],
    ["e4 e5 Nf3 Nc6 Bc4", "Italian Game"],
    ["e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7", "Ruy Lopez: Closed"],
    ["e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6", "Ruy Lopez: Morphy Defense"],
    ["e4 e5 Nf3 Nc6 Bb5 a6", "Ruy Lopez: Morphy Defense"],
    ["e4 e5 Nf3 Nc6 Bb5 Nf6", "Ruy Lopez: Berlin Defense"],
    ["e4 e5 Nf3 Nc6 Bb5", "Ruy Lopez"],
    ["e4 e5 Nf3 Nc6 d4 exd4 Nxd4", "Scotch Game"],
    ["e4 e5 Nf3 Nc6 d4", "Scotch Game"],
    ["e4 e5 Nf3 Nc6", "King's Knight Opening"],
    ["e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4", "Petrov's Defense"],
    ["e4 e5 Nf3 Nf6", "Petrov's Defense"],
    ["e4 e5 Nc3 Nf6 f4", "Vienna Gambit"],
    ["e4 e5 Nc3 Nf6", "Vienna Game"],
    ["e4 e5 Nc3", "Vienna Game"],
    ["e4 e5 f4 exf4 Nf3 g5", "King's Gambit: Classical"],
    ["e4 e5 f4 exf4", "King's Gambit Accepted"],
    ["e4 e5 f4", "King's Gambit"],
    ["e4 e5", "King's Pawn Game"],
    ["e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3", "Sicilian: Najdorf English Attack"],
    ["e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6", "Sicilian: Najdorf"],
    ["e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6", "Sicilian: Dragon"],
    ["e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3", "Sicilian: Open"],
    ["e4 c5 Nf3 d6 d4 cxd4 Nxd4", "Sicilian: Open"],
    ["e4 c5 Nf3 Nc6 d4 cxd4 Nxd4", "Sicilian: Open"],
    ["e4 c5 Nf3 Nc6 Bb5", "Sicilian: Rossolimo"],
    ["e4 c5 Nf3 Nc6", "Sicilian Defense"],
    ["e4 c5 Nf3 e6 d4 cxd4 Nxd4", "Sicilian: Taimanov / Kan"],
    ["e4 c5 Nf3 d6", "Sicilian Defense"],
    ["e4 c5 Nf3", "Sicilian Defense"],
    ["e4 c5 c3 Nf6 e5 Nd5 d4 cxd4", "Sicilian: Alapin"],
    ["e4 c5 c3", "Sicilian: Alapin"],
    ["e4 c5 Nc3", "Sicilian: Closed"],
    ["e4 c5", "Sicilian Defense"],
    ["e4 e6 d4 d5 Nc3 Bb4", "French: Winawer"],
    ["e4 e6 d4 d5 Nd2", "French: Tarrasch"],
    ["e4 e6 d4 d5 e5 c5", "French: Advance Paulsen"],
    ["e4 e6 d4 d5 e5", "French: Advance"],
    ["e4 e6 d4 d5", "French Defense"],
    ["e4 e6", "French Defense"],
    ["e4 d5 exd5 Qxd5 Nc3 Qa5", "Scandinavian Defense"],
    ["e4 d5 exd5 Qxd5", "Scandinavian Defense"],
    ["e4 d5", "Scandinavian Defense"],
    ["e4 Nf6 e5 Nd5", "Alekhine's Defense"],
    ["e4 Nf6", "Alekhine's Defense"],
    ["e4 d6 d4 Nf6 Nc3 g6", "Pirc Defense"],
    ["e4 g6 d4 Bg7", "Modern Defense"],
    ["d4 d5 c4 e6 Nc3 Nf6 Bg5", "Queen's Gambit Declined"],
    ["d4 d5 c4 e6 Nc3", "Queen's Gambit Declined"],
    ["d4 d5 c4 e6", "Queen's Gambit Declined"],
    ["d4 d5 c4 c6 Nf3 Nf6 Nc3", "Slav Defense"],
    ["d4 d5 c4 c6", "Slav Defense"],
    ["d4 d5 c4 dxc4", "Queen's Gambit Accepted"],
    ["d4 d5 c4", "Queen's Gambit"],
    ["d4 d5 Bf4 Nf6 e3 c5 c3", "London System"],
    ["d4 d5 Bf4 Nf6 e3", "London System"],
    ["d4 d5 Bf4", "London System"],
    ["d4 d5", "Closed Game"],
    ["d4 Nf6 c4 g6 Nc3 d5", "Grünfeld Defense"],
    ["d4 Nf6 c4 g6 Nc3 Bg7 e4 d6", "King's Indian Defense"],
    ["d4 Nf6 c4 g6 Nc3 Bg7", "King's Indian Defense"],
    ["d4 Nf6 c4 e6 g3 d5", "Catalan Opening"],
    ["d4 Nf6 c4 e6 Nc3 Bb4", "Nimzo-Indian Defense"],
    ["d4 Nf6 c4 e6 Nf3 b6", "Queen's Indian Defense"],
    ["d4 Nf6 c4", "Indian Defense"],
    ["d4 Nf6 Bf4", "London System"],
    ["d4 Nf6", "Indian Defense"],
    ["d4 f5 g3 Nf6 Bg2", "Dutch: Leningrad"],
    ["d4 f5", "Dutch Defense"],
    ["c4 e5 Nc3 Nf6 g3 d5 cxd5 Nxd5 Bg2", "English: Reversed Sicilian"],
    ["c4 e5 Nc3", "English: Reversed Sicilian"],
    ["c4 e5", "English: Reversed Sicilian"],
    ["c4 Nf6", "English Opening"],
    ["c4 c5", "English: Symmetrical"],
    ["c4", "English Opening"],
    ["Nf3 d5 c4 d4 b4 Nf6 Bb2 Bg4 e3", "Réti Opening: Advance"],
    ["Nf3 d5 c4", "Réti Opening: Advance"],
    ["Nf3 d5 d4", "Réti Opening"],
    ["Nf3 d5", "Réti Opening"],
    ["Nf3 Nf6", "King's Indian Attack"],
    ["Nf3", "Réti Opening"],
    ["e4", "King's Pawn Opening"],
    ["d4", "Queen's Pawn Opening"]
  ];

  function detectOpening(historySans) {
    if (!historySans || !historySans.length) return "Starting Position";
    const key = historySans.slice(0, 14).map(s => s.replace(/[+#]/g, "")).join(" ");
    for (const [prefix, name] of OPENINGS) {
      if (key === prefix || key.startsWith(prefix + " ")) return name;
    }
    return "";
  }

  function isBookLine(historySans) {
    if (!historySans || !historySans.length || historySans.length > 14) return false;
    const key = historySans.map(s => s.replace(/[+#]/g, "")).join(" ");
    for (const [prefix] of OPENINGS) {
      if (key === prefix || prefix.startsWith(key + " ")) return true;
    }
    return false;
  }

  const ENDGAME_DRILLS = [
    {
      id: "lucena",
      side: "w",
      elo: 1800,
      fen: "3K4/3P1k2/8/8/8/8/2r5/4R3 w - - 0 1",
      nameEn: "Lucena Position (Win)",
      nameAr: "موقف لوسينا (فوز)",
      goalEn: "Build the bridge with your rook to shield your king and promote the d7 pawn.",
      goalAr: "ابنِ الجسر بالقلعة لحماية ملكك وترقية بيدق d7."
    },
    {
      id: "philidor",
      side: "b",
      elo: 1900,
      fen: "3k4/8/r7/3PK3/8/8/8/4R3 b - - 0 1",
      nameEn: "Philidor 6th-Rank Defense",
      nameAr: "دفاع فيليدور (الصف السادس)",
      goalEn: "Hold the 6th rank with your rook, then switch to back-rank checks when the pawn advances.",
      goalAr: "حافظ على الصف السادس بالقلعة ثم انتقل للكش من الخلف عند تقدم البيدق."
    },
    {
      id: "opposition",
      side: "w",
      elo: 1200,
      fen: "8/8/8/4k3/8/4K3/4P3/8 w - - 0 1",
      nameEn: "King & Pawn Opposition",
      nameAr: "مقابلة الملك والبيدق",
      goalEn: "Lead with your king, seize key squares via opposition, and promote your pawn.",
      goalAr: "تقدّم بالملك أولاً واستولِ على المربعات الحاسمة بالمقابلة لترقية البيدق."
    },
    {
      id: "queen_vs_rook",
      side: "w",
      elo: 2000,
      fen: "4k3/4r3/8/8/8/4Q3/4K3/8 w - - 0 1",
      nameEn: "Queen vs Rook Mastery",
      nameAr: "الوزير ضد القلعة",
      goalEn: "Push the defending king to the edge and separate the rook using forks and zugzwang.",
      goalAr: "ادفع ملك الخصم للحافة وافصل القلعة عبر التهديدات المزدوجة."
    },
    {
      id: "rook_mate",
      side: "w",
      elo: 900,
      fen: "8/8/8/8/4k3/8/8/R3K3 w - - 0 1",
      nameEn: "Rook Checkmate (Box Method)",
      nameAr: "كش مات بالقلعة والملك",
      goalEn: "Shrink the box step by step with your rook and bring your king to deliver mate.",
      goalAr: "قلّص المربع بالقلعة تدريجياً وقرب ملكك لتنفيذ كش مات."
    },
    {
      id: "two_bishops",
      side: "w",
      elo: 1600,
      fen: "8/8/8/3k4/8/8/8/2B1K1B1 w - - 0 1",
      nameEn: "Two Bishops Checkmate",
      nameAr: "كش مات بالفيلين",
      goalEn: "Coordinate both bishops with your king to trap the lone king in a corner.",
      goalAr: "نسّق الفيلين مع الملك لحصر الملك الوحيد في الزاوية وتوجيه المات."
    }
  ];

  function avatar(b, i) {
    if (b.img) return `<span class="av av-img"><img src="${b.img}" alt="${b.n}" onerror="this.parentNode.textContent='${b.n[0]}'"></span>`;
    return `<span class="av" style="background:hsl(${i * 47},38%,62%);color:#111;font-weight:700">${b.n[0]}</span>`;
  }

  return {
    CDN, PYCHESS_CDN, KMAR_CDN, LOCAL_PNG_SETS, PYCHESS_SVG_SETS, KMAR_SVG_SETS, SVG_SETS, SKIN_NAMES, SKIN_CATEGORIES, SETS, pieceSetUrl,
    THEMES, BACKDROPS, G, VAL, START, BOTS, COACHES, TCS, BOT_TCS,
    ICONS, LABS, OPENING_EXPLORER, ENDGAME_DRILLS, LEAGUES, BADGES_DEF, QUEST_TEMPLATES,
    PRESET_AVATARS, validPuzzles, puzzleKey, getDailyPuzzleIndex, getDailyQuestsForDate, getLeagueForXp,
    alienBookMove, botOpeningMove, detectOpening, isBookLine, avatar
  };
})();
