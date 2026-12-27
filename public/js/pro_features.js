/* Chessium Pro Suite: Multi-Premove Virtual Engine, Blindfold Scaling, Interactive Lessons & Profile Analytics */
window.CHESSIUM_PRO = (() => {
  const BLINDFOLD_ELOS = [400, 800, 1100, 1500, 1800, 2300, 2792, 2804];

  function buildBlindfoldBotConfig(baseBot, customElo) {
    const rawElo = Number(customElo);
    const elo = BLINDFOLD_ELOS.includes(rawElo) ? rawElo : (baseBot?.e || 2804);
    if (elo <= 1100) {
      const map = {
        400: { depth: 2, multipv: 8, maxDrop: 320, temp: 185, blunder: 0.24, ms: 260 },
        800: { depth: 3, multipv: 6, maxDrop: 170, temp: 95, blunder: 0.11, ms: 320 },
        1100: { depth: 4, multipv: 4, maxDrop: 90, temp: 48, blunder: 0.04, ms: 380 }
      };
      const cfg = map[elo] || map[800];
      return {
        ...baseBot,
        e: elo,
        elo,
        tier: "multipv",
        ...cfg,
        t: `Blindfold · ${elo} Elo`
      };
    }
    const msMap = { 1500: 650, 1800: 950, 2300: 1250, 2792: 1850, 2804: 2100 };
    const uciMap = { 1500: 1580, 1800: 1880, 2300: 2380, 2792: 2980, 2804: 3050 };
    return {
      ...baseBot,
      e: elo,
      elo,
      uciElo: uciMap[elo] || Math.min(3190, elo + 100),
      tier: "uci_elo",
      ms: msMap[elo] || 1100,
      t: `Blindfold · ${elo} Elo`
    };
  }

  /* ---------- Unlimited Multi-Premove Virtual Board Engine ---------- */
  const FILES = "abcdefgh";

  function parseFenPieces(fen) {
    const pieces = new Map();
    const boardPart = String(fen || "").split(" ")[0] || "";
    const ranks = boardPart.split("/");
    if (ranks.length !== 8) return pieces;
    for (let rIdx = 0; rIdx < 8; rIdx++) {
      let fIdx = 0;
      const rankNum = 8 - rIdx;
      for (const ch of ranks[rIdx]) {
        if (ch >= "1" && ch <= "8") {
          fIdx += Number(ch);
        } else if (fIdx < 8) {
          const color = ch === ch.toUpperCase() ? "w" : "b";
          const type = ch.toLowerCase();
          pieces.set(FILES[fIdx] + rankNum, { color, type });
          fIdx++;
        }
      }
    }
    return pieces;
  }

  function applyPremoveToMap(pieces, pm) {
    if (!pm || !pm.from || !pm.to) return;
    const moving = pieces.get(pm.from);
    if (!moving) return;
    const targetBefore = pieces.get(pm.to);
    pieces.delete(pm.from);

    // En-passant virtual cleanup when pawn moves diagonally onto an empty square
    if (moving.type === "p" && pm.from[0] !== pm.to[0] && !targetBefore) {
      const epSq = pm.to[0] + pm.from[1];
      const epPc = pieces.get(epSq);
      if (epPc && epPc.color !== moving.color && epPc.type === "p") {
        pieces.delete(epSq);
      }
    }

    let nextType = moving.type;
    if (moving.type === "p" && (pm.to[1] === "8" || pm.to[1] === "1")) {
      nextType = pm.promotion && ["q", "r", "b", "n"].includes(pm.promotion) ? pm.promotion : "q";
    }
    pieces.set(pm.to, { color: moving.color, type: nextType });

    // Virtual castling rook shift
    if (moving.type === "k") {
      const homeRank = moving.color === "w" ? "1" : "8";
      if (pm.from === "e" + homeRank && pm.to === "g" + homeRank) {
        const rk = pieces.get("h" + homeRank);
        if (rk && rk.type === "r" && rk.color === moving.color) {
          pieces.delete("h" + homeRank);
          pieces.set("f" + homeRank, { color: moving.color, type: "r" });
        }
      } else if (pm.from === "e" + homeRank && pm.to === "c" + homeRank) {
        const rk = pieces.get("a" + homeRank);
        if (rk && rk.type === "r" && rk.color === moving.color) {
          pieces.delete("a" + homeRank);
          pieces.set("d" + homeRank, { color: moving.color, type: "r" });
        }
      }
    }
  }

  function projectVirtualBoard(fen, queue = []) {
    const basePieces = parseFenPieces(fen);
    const pieces = new Map();
    for (const [k, v] of basePieces.entries()) pieces.set(k, { ...v });

    const list = Array.isArray(queue) ? queue : [];
    for (const pm of list) {
      applyPremoveToMap(pieces, pm);
    }

    const vacatedSquares = new Set();
    const ghostPieces = new Map();
    for (const [sq, basePc] of basePieces.entries()) {
      if (!pieces.has(sq)) vacatedSquares.add(sq);
    }
    for (const [sq, vPc] of pieces.entries()) {
      const basePc = basePieces.get(sq);
      if (!basePc || basePc.color !== vPc.color || basePc.type !== vPc.type) {
        ghostPieces.set(sq, vPc);
      }
    }

    return {
      basePieces,
      pieces,
      vacatedSquares,
      ghostPieces,
      get(sq) {
        return pieces.get(sq) || null;
      }
    };
  }

  function isPseudoPremovePattern(piece, from, to) {
    if (!piece || !from || !to || from === to) return false;
    const f1 = FILES.indexOf(from[0]);
    const r1 = Number(from[1]);
    const f2 = FILES.indexOf(to[0]);
    const r2 = Number(to[1]);
    if (f1 < 0 || f2 < 0 || r1 < 1 || r1 > 8 || r2 < 1 || r2 > 8) return false;
    const df = f2 - f1;
    const dr = r2 - r1;
    const adf = Math.abs(df);
    const adr = Math.abs(dr);

    switch (piece.type) {
      case "p": {
        const dir = piece.color === "w" ? 1 : -1;
        const startRank = piece.color === "w" ? 2 : 7;
        if (df === 0 && dr === dir) return true;
        if (df === 0 && r1 === startRank && dr === 2 * dir) return true;
        if (adf === 1 && dr === dir) return true;
        return false;
      }
      case "n":
        return (adf === 1 && adr === 2) || (adf === 2 && adr === 1);
      case "b":
        return adf > 0 && adf === adr;
      case "r":
        return (adf === 0 && adr > 0) || (adr === 0 && adf > 0);
      case "q":
        return (adf > 0 && adf === adr) || (adf === 0 && adr > 0) || (adr === 0 && adf > 0);
      case "k": {
        if (adf <= 1 && adr <= 1 && (adf + adr > 0)) return true;
        const homeRank = piece.color === "w" ? 1 : 8;
        if (from === ("e" + homeRank) && r2 === homeRank && (to === ("g" + homeRank) || to === ("c" + homeRank))) return true;
        return false;
      }
      default:
        return false;
    }
  }

  function canPiecePremove(fen, queue, sq, humanColor) {
    const proj = projectVirtualBoard(fen, queue);
    const p = proj.get(sq);
    return p && p.color === humanColor ? p : null;
  }

  function validateAndEnqueuePremove(fen, queue, from, to, humanColor, promotion = "q") {
    const cur = Array.isArray(queue) ? queue.map(x => ({ ...x })) : [];
    if (!from || !to || from === to) return { ok: false, queue: cur, reason: "same_square" };
    const proj = projectVirtualBoard(fen, cur);
    const pc = proj.get(from);
    if (!pc || pc.color !== humanColor) return { ok: false, queue: cur, reason: "no_piece" };
    if (!isPseudoPremovePattern(pc, from, to)) return { ok: false, queue: cur, reason: "pattern" };
    const isPromo = pc.type === "p" && ((humanColor === "w" && to[1] === "8") || (humanColor === "b" && to[1] === "1"));
    const promoPiece = isPromo ? (promotion && ["q", "r", "b", "n"].includes(promotion) ? promotion : "q") : undefined;
    cur.push({
      from,
      to,
      promotion: promoPiece,
      color: humanColor,
      piece: pc.type
    });
    return { ok: true, queue: cur, isPromotion: isPromo };
  }

  function consumeNextPremove(legalMoves, queue, defaultPromo = "q") {
    const list = Array.isArray(queue) ? queue.map(x => ({ ...x })) : [];
    if (!list.length) return { matched: null, remaining: [], invalidated: false };
    const head = list[0];
    const m = (Array.isArray(legalMoves) ? legalMoves : []).find(x => x.from === head.from && x.to === head.to);
    if (!m) {
      return { matched: null, remaining: [], invalidated: true };
    }
    const isPromo = Boolean(m.flags && m.flags.includes("p"));
    const promo = isPromo ? (head.promotion || defaultPromo || "q") : undefined;
    return {
      matched: { move: m, from: head.from, to: head.to, promotion: promo },
      remaining: list.slice(1),
      invalidated: false
    };
  }

  /* ---------- Interactive Chess Academy (23 Sequential Lessons Led by Your Selected Coach) ---------- */
  const CLEAN_LESSONS = [
    {
      id: "piece_pawn",
      category: "pieces",
      levelEn: "Piece 1 · Beginner",
      levelAr: "القطعة ١ · مبتدئ",
      titleEn: "The Pawn: Advance & Capture",
      titleAr: "البيدق: التقدم والأكل المائل",
      descEn: "Learn how pawns push 1 or 2 squares forward, capture diagonally, and promote at the end.",
      descAr: "تعلّم حركة البيدق للأمام خطوة أو خطوتين، الأكل قطرياً، والترقية عند الوصول للنهاية.",
      xp: 35,
      steps: [
        {
          fen: "2k5/8/8/3p4/8/8/4P3/4K3 w - - 0 1",
          side: "w",
          demoSq: "e2",
          demoTargets: ["e3", "e4"],
          promptEn: "On its starting rank, a Pawn can push 1 or 2 squares forward (never backward!). Push e2 two squares to e4.",
          promptAr: "من مربع البداية يستطيع البيدق التقدم خطوة أو خطوتين للأمام (ولا يعود للخلف). ادفع البيدق من e2 إلى e4!",
          expected: "e4",
          reply: "Kb7",
          explainEn: "Great! Pawns move straight ahead 1 square at a time—or 2 on their very first move.",
          explainAr: "أحسنت! البيدق يتقدم مستقيماً مربعاً واحداً، أو مربعين في حركته الأولى فقط."
        },
        {
          fen: "8/1k6/8/3p4/4P3/8/8/4K3 w - - 1 2",
          side: "w",
          demoSq: "e4",
          demoTargets: ["d5", "e5"],
          promptEn: "Pawns move straight ahead, but they CAPTURE diagonally forward! Take the Black pawn on d5.",
          promptAr: "البيدق يمشي للأمام لكنه يأكل بشكل قطري! التقط بيدق الأسود في d5.",
          expected: "exd5",
          reply: "Kc7",
          explainEn: "Spot on! A pawn attacks only the two squares diagonally ahead of it.",
          explainAr: "ممتاز! البيدق يهدد ويأكل فقط في المربعين القطريين أمامه."
        },
        {
          fen: "8/2k5/8/3P4/8/8/8/4K3 w - - 1 3",
          side: "w",
          demoSq: "d5",
          demoTargets: ["d6"],
          promptEn: "Keep marching your passed pawn straight toward the 8th rank! Push d5 to d6.",
          promptAr: "واصل التقدم بالبيدق السالك نحو الصف الأخير! ادفع d5 إلى d6.",
          expected: "d6+",
          reply: "Kb7",
          explainEn: "Check! The pawn pushes the Black king aside and gets closer to promotion.",
          explainAr: "كش! البيدق يبعد ملك الأسود ويقترب خطوة من الترقية."
        },
        {
          fen: "8/1k6/3P4/8/8/8/8/4K3 w - - 1 4",
          side: "w",
          demoSq: "d6",
          demoTargets: ["d7"],
          promptEn: "One step from promotion! Advance your pawn from d6 to d7.",
          promptAr: "خطوة واحدة تفصلك عن الترقية! تقدّم بالبيدق من d6 إلى d7.",
          expected: "d7",
          reply: "Ka7",
          explainEn: "Now your pawn reaches the last rank next move—get ready to promote!",
          explainAr: "النقلة القادمة يصل البيدق للصف الثامن—استعد للترقية!"
        },
        {
          fen: "8/k2P4/8/8/8/8/8/4K3 w - - 1 5",
          side: "w",
          demoSq: "d7",
          demoTargets: ["d8"],
          promptEn: "When a pawn reaches the last rank, it promotes! Push to d8 and promote to a Queen (d8=Q).",
          promptAr: "عند وصول البيدق للصف الأخير يترقّى! ادفع البيدق إلى d8 ورقِّه إلى وزير!",
          expected: "d8=Q",
          reply: null,
          explainEn: "Promotion complete! A humble Pawn becomes the mighty Queen.",
          explainAr: "اكتملت الترقية! البيدق البسيط تحوّل إلى أقوى قطعة في الرقعة."
        }
      ]
    },
    {
      id: "piece_knight",
      category: "pieces",
      levelEn: "Piece 2 · Beginner",
      levelAr: "القطعة ٢ · مبتدئ",
      titleEn: "The Knight: L-Shape Jump",
      titleAr: "الحصان: القفز على شكل L",
      descEn: "Master the only piece that leaps over others in an L-shape (2 squares + 1 side).",
      descAr: "أتقِن القطعة الوحيدة التي تقفز فوق القطع بحركة حرف L (مربعان + مربع جانبي).",
      xp: 35,
      steps: [
        {
          fen: "8/3k4/4q3/8/8/4P3/3PPP2/4K1N1 w - - 0 1",
          side: "w",
          demoSq: "g1",
          demoTargets: ["f3", "h3"],
          promptEn: "Only the Knight can jump over pawns! Move in an L-shape (2 up, 1 left) from g1 to f3.",
          promptAr: "الحصان هو القطعة الوحيدة التي تقفز فوق البيادق! اقفز على شكل L (خطوتان للأمام وواحدة يساراً) إلى f3.",
          expected: "Nf3",
          reply: "Qe5",
          explainEn: "Notice how your Knight jumped right over your own pawn wall! Black's Queen just stepped into your Knight's range.",
          explainAr: "لاحظ كيف قفز الحصان فوق البيادق! الآن دخل وزير الأسود في مرمى حصانك."
        },
        {
          fen: "8/3k4/8/4q3/8/4PN2/3PPP2/4K3 w - - 2 2",
          side: "w",
          demoSq: "f3",
          demoTargets: ["e5", "g5", "d4", "h4", "h2"],
          promptEn: "Capture the enemy Queen on e5 with an L-shaped Knight jump and give check!",
          promptAr: "التقط وزير الخصم في e5 بقفزة حصان على شكل L مع كش ملك!",
          expected: "Nxe5+",
          reply: null,
          explainEn: "Boom! Knights thrive in closed positions where other pieces are blocked.",
          explainAr: "ضربة موفقة! الحصان يتألق في الوضعيات المغلقة لسهولة قفزه."
        }
      ]
    },
    {
      id: "piece_bishop",
      category: "pieces",
      levelEn: "Piece 3 · Beginner",
      levelAr: "القطعة ٣ · مبتدئ",
      titleEn: "The Bishop: Diagonal Sniping",
      titleAr: "الفيل: القنص على الأقطار",
      descEn: "Slide smoothly along open diagonals and strike long-range targets across the board.",
      descAr: "تحرك بسلاسة على الأقطار المفتوحة واقنص أهداف الخصم من بعيد.",
      xp: 35,
      steps: [
        {
          fen: "8/2r2k2/8/8/8/8/8/2B1K3 w - - 0 1",
          side: "w",
          demoSq: "c1",
          demoTargets: ["d2", "e3", "f4", "g5", "h6", "b2", "a3"],
          promptEn: "Bishops glide any distance along open diagonals. Slide your dark-squared Bishop from c1 to f4 to target the Rook on c7!",
          promptAr: "الفيل يتحرك أي مسافة على القطر المفتوح فقط. حرّك فيلك من c1 إلى f4 لتهديد القلعة في c7!",
          expected: "Bf4",
          reply: "Ke6",
          explainEn: "A Bishop stays on its starting square color forever—and Black forgot to move the Rook!",
          explainAr: "الفيل يبقى دائماً على نفس لون مربعه—والأسود نسي إبعاد قلعته!"
        },
        {
          fen: "8/2r5/4k3/8/5B2/8/8/4K3 w - - 2 2",
          side: "w",
          demoSq: "f4",
          demoTargets: ["e5", "d6", "c7", "g5", "h6", "e3", "g3"],
          promptEn: "Spot the long diagonal strike! Capture the Black rook on c7 with your Bishop.",
          promptAr: "راقب القطر الطويل! التقط قلعة الأسود في c7 بالفيل.",
          expected: "Bxc7",
          reply: null,
          explainEn: "Bishops excel in open endgames where they control both sides of the board.",
          explainAr: "الفيل يتفوق في المربعات المفتوحة لأنه يسيطر على أقطار بعيدة بسرعة."
        }
      ]
    },
    {
      id: "piece_rook",
      category: "pieces",
      levelEn: "Piece 4 · Beginner",
      levelAr: "القطعة ٤ · مبتدئ",
      titleEn: "The Rook: Ranks & Files",
      titleAr: "القلعة: السيطرة على الصفوف والأعمدة",
      descEn: "Command vertical files and horizontal ranks to deliver checks and sweep enemy pieces.",
      descAr: "انطلق في الأعمدة والصفوف المستقيمة لتوجيه كش ملك واصطياد القطع.",
      xp: 40,
      steps: [
        {
          fen: "6kr/8/8/8/8/8/8/R3K3 w - - 0 1",
          side: "w",
          demoSq: "a1",
          demoTargets: ["a8", "b1", "c1", "d1", "a4"],
          promptEn: "Rooks race straight up files and across ranks. Fly up the a-file to a8 to deliver check!",
          promptAr: "القلعة تنطلق في خط مستقيم عمودياً وأفقياً. اصعد على العمود a إلى a8 لتوجيه كش ملك!",
          expected: "Ra8+",
          reply: "Kf7",
          explainEn: "Check! The king steps forward—now sweep straight across the 8th rank to capture the Black rook!",
          explainAr: "كش ملك! تحرّك الملك للأمام—الآن امشِ أفقياً على الصف الثامن والتقط القلعة!"
        },
        {
          fen: "R6r/5k2/8/8/8/8/8/4K3 w - - 0 2",
          side: "w",
          demoSq: "a8",
          demoTargets: ["h8", "a7", "a6", "a1"],
          promptEn: "Sweep horizontally across the 8th rank and capture the rook on h8.",
          promptAr: "تحرّك أفقياً عبر الصف الثامن والتقط القلعة في h8.",
          expected: "Rxh8",
          reply: null,
          explainEn: "Well done! Put your Rooks on open files where no pawns block their path.",
          explainAr: "رائع! ضع قلاعك دائماً على الأعمدة المفتوحة لتصل لأقصى قوتها."
        }
      ]
    },
    {
      id: "piece_queen",
      category: "pieces",
      levelEn: "Piece 5 · Beginner",
      levelAr: "القطعة ٥ · مبتدئ",
      titleEn: "The Queen: All-Line Powerhouse",
      titleAr: "الوزير: سيدة الخطوط المستقيمة والقطرية",
      descEn: "Combine Rook and Bishop movement in one Queen—attack straight up files and diagonally.",
      descAr: "اجمع قوة القلعة والفيل في الوزير؛ هاجم عمودياً ثم التقط قطرياً في نقلتين.",
      xp: 40,
      steps: [
        {
          fen: "6k1/r4pp1/7p/8/8/1Q6/8/4K3 w - - 0 1",
          side: "w",
          demoSq: "b3",
          demoTargets: ["b8", "c4", "d5", "e6", "f7", "a4"],
          promptEn: "The Queen moves like a Rook AND a Bishop. First, race straight up the b-file to b8 with check!",
          promptAr: "الوزير يجمع حركة القلعة والفيل معاً. أولاً، اصعد مستقيماً إلى b8 بكش ملك!",
          expected: "Qb8+",
          reply: "Kh7",
          explainEn: "Now use the Queen's diagonal power from b8 to capture the Black rook on a7!",
          explainAr: "الآن استخدم الحركة القطرية للوزير من b8 لالتقاط قلعة الأسود في a7!"
        },
        {
          fen: "1Q6/r4ppk/7p/8/8/8/8/4K3 w - - 0 2",
          side: "w",
          demoSq: "b8",
          demoTargets: ["a7", "h8", "b1", "c7"],
          promptEn: "Capture the undefended rook diagonally on a7!",
          promptAr: "التقط القلعة المكشوفة قطرياً في a7!",
          expected: "Qxa7",
          reply: null,
          explainEn: "Unstoppable! Worth 9 points, the Queen dominates open boards—just keep her safe from cheaper pieces.",
          explainAr: "مذهل! الوزير يساوي 9 نقاط؛ استخدمه بذكاء واحمه من القطع الأقل قيمة."
        }
      ]
    },
    {
      id: "piece_king",
      category: "pieces",
      levelEn: "Piece 6 · Beginner",
      levelAr: "القطعة ٦ · مبتدئ",
      titleEn: "The King & Safe Castling",
      titleAr: "الملك والتبييت الآمن",
      descEn: "Step 1 square safely in any direction, then learn Castling to shelter your King.",
      descAr: "تعلّم خطوة الملك الواحدة في كل اتجاه، ثم التبييت لإبعاد الملك عن الخطر.",
      xp: 40,
      steps: [
        {
          fen: "4k3/p7/8/8/8/8/P7/4K3 w - - 0 1",
          side: "w",
          demoSq: "e1",
          demoTargets: ["d1", "d2", "e2", "f2", "f1"],
          promptEn: "The King steps 1 square in any direction (and can never move into check). Step forward to e2.",
          promptAr: "الملك يتحرك مربعاً واحداً في أي اتجاه (ولا يدخل في تهديد أبداً). تقدّم إلى e2.",
          expected: "Ke2",
          reply: "Kd7",
          explainEn: "Great! In the endgame your King becomes an active fighter—keep marching toward the center!",
          explainAr: "ممتاز! في النهايات يتحول الملك لمقاتل نشط—واصل التقدم نحو الوسط!"
        },
        {
          fen: "8/p2k4/8/8/8/8/P3K3/8 w - - 2 2",
          side: "w",
          demoSq: "e2",
          demoTargets: ["d2", "d3", "e3", "f3", "f2", "d1", "e1", "f1"],
          promptEn: "Activate your King another step up the board! Move from e2 to e3.",
          promptAr: "نشّط ملكك خطوة أخرى للأمام! تحرّك من e2 إلى e3.",
          expected: "Ke3",
          reply: "Kd6",
          explainEn: "The central squares are calling—one more diagonal or straight step claims d4!",
          explainAr: "مربعات الوسط قريبة—خطوة واحدة إضافية تسيطر على d4!"
        },
        {
          fen: "8/p7/3k4/8/8/4K3/P7/8 w - - 4 3",
          side: "w",
          demoSq: "e3",
          demoTargets: ["d4", "e4", "f4", "d3", "f3", "d2", "e2", "f2"],
          promptEn: "Claim the central outpost d4 while keeping safe distance from the Black king.",
          promptAr: "سيطر على المربع المركزي d4 مع الحفاظ على مسافة آمنة من ملك الأسود.",
          expected: "Kd4",
          reply: null,
          explainEn: "Perfect! An active centralized King controls key squares and decides pawn endgames.",
          explainAr: "مثالي! الملك المركزي النشط يسيطر على المربعات الحاسمة ويحسم نهايات البيادق."
        }
      ]
    },
    {
      id: "basics_capture",
      category: "basics",
      levelEn: "Basics · Beginner",
      levelAr: "الأساسيات · مبتدئ",
      titleEn: "Piece Values & Smart Captures",
      titleAr: "قيمة القطع وأين تأكل بذكاء",
      descEn: "Learn the point chart (Pawn 1, Knight/Bishop 3, Rook 5, Queen 9) and pick the richest capture.",
      descAr: "اعرف قيمة القطع (بيدق 1، حصان/فيل 3، قلعة 5، وزير 9) واختر المكسب الأكبر.",
      xp: 45,
      steps: [
        {
          fen: "4k3/8/1n3r2/8/3B4/8/8/4K3 w - - 0 1",
          side: "w",
          demoSq: "d4",
          demoTargets: ["b6", "f6"],
          promptEn: "Pawn=1, Knight=3, Rook=5. Both Black pieces are unprotected—capture the higher-value Rook on f6!",
          promptAr: "بيدق=1، حصان=3، قلعة=5. القطعتان غير محميتين—التقط القطعة الأعلى قيمة (القلعة في f6)!",
          expected: "Bxf6",
          reply: null,
          explainEn: "Smart choice! You won 5 points instead of 3. Always scan which target is worth more and check if it's defended.",
          explainAr: "اختيار ذكي! كسبت 5 نقاط بدلاً من 3. افحص دائماً قيمة الهدف وهل هو محمي أم لا."
        }
      ]
    },
    {
      id: "opening_center",
      category: "opening",
      levelEn: "Opening · Beginner",
      levelAr: "الافتتاح · مبتدئ",
      titleEn: "Control the Center & Develop",
      titleAr: "فتح الوسط وتطوير القطع",
      descEn: "Master the 3 golden opening rules: claim center squares, develop Knights & Bishops, and castle early.",
      descAr: "أتقِن القواعد الثلاث الذهبية للافتتاح: السيطرة على الوسط، نشر الأحصنة والأفيال، والتبييت المبكر.",
      xp: 50,
      steps: [
        {
          fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
          side: "w",
          demoSq: "e2",
          demoTargets: ["e3", "e4"],
          promptEn: "Rule 1 — Open the center! Push your king pawn to e4 to fight for central squares d5 and f5.",
          promptAr: "القاعدة ١ — افتح الوسط! ادفع بيدق الملك إلى e4 للسيطرة على المربعات المركزية.",
          expected: "e4",
          reply: "e5",
          explainEn: "Now develop a Knight toward the center and attack Black's e5 pawn!",
          explainAr: "الآن طوّر الحصان نحو الوسط وهدّد بيدق الأسود في e5!"
        },
        {
          fen: "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2",
          side: "w",
          demoSq: "g1",
          demoTargets: ["f3"],
          promptEn: "Rule 2 — Knights before Bishops! Develop your knight to f3 attacking e5.",
          promptAr: "القاعدة ٢ — انشر الحصان نحو الوسط! حرّك الحصان إلى f3 لتهديد e5.",
          expected: "Nf3",
          reply: "Nc6",
          explainEn: "Solid! Next, bring out your light-squared Bishop to aim directly at Black's weakest square: f7.",
          explainAr: "ممتاز! الآن طوّر الفيل ليستهدف أضعف نقطة لدى الأسود (f7)."
        },
        {
          fen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3",
          side: "w",
          demoSq: "f1",
          demoTargets: ["c4", "b5"],
          promptEn: "Develop your Bishop to c4, controlling the center and clearing the way to castle!",
          promptAr: "طوّر الفيل إلى c4 للسيطرة على الوسط وتفريغ طريق التبييت!",
          expected: "Bc4",
          reply: "Bc5",
          explainEn: "Now both kingside minor pieces are out—castle immediately to keep your King safe!",
          explainAr: "الآن خرجت قطعك الخفيفة—بيّت فوراً لحماية ملكك!"
        },
        {
          fen: "r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4",
          side: "w",
          demoSq: "e1",
          demoTargets: ["g1"],
          promptEn: "Rule 3 — Castle early! Play O-O to safeguard your King and activate the h1 rook.",
          promptAr: "القاعدة ٣ — التبييت المبكر! العب O-O لتأمين الملك وتجهيز القلعة للوسط.",
          expected: "O-O",
          reply: null,
          explainEn: "Textbook opening! Center control + fast development + safe King = winning middlegame foundation.",
          explainAr: "افتتاح مثالي! سيطرة على الوسط + انتشار سريع + ملك آمن = أساس قوي لوسط الدور."
        }
      ]
    },
    {
      id: "fork_royal",
      category: "tactics",
      levelEn: "Middlegame · Beginner",
      levelAr: "وسط الدور · مبتدئ",
      titleEn: "The Royal Knight Fork",
      titleAr: "شوكة الحصان الملكية",
      descEn: "Attack the Black king and queen at the same time with one knight jump.",
      descAr: "هاجم الملك والوزير معاً بقفزة حصان واحدة لتكسب الوزير في وسط الدور.",
      xp: 45,
      steps: [
        {
          fen: "4k3/1q6/8/5N2/8/8/8/4K3 w - - 0 1",
          side: "w",
          demoSq: "f5",
          demoTargets: ["d6"],
          promptEn: "Jump with your knight to check the Black king and fork the queen on b7.",
          promptAr: "اقفز بالحصان لتوجيه كش للملك وتهديد الوزير في b7 معاً.",
          expected: "Nd6+",
          reply: "Kd7",
          explainEn: "The king has to move—now capture the queen on b7!",
          explainAr: "اضطر الملك للحركة—التقط الوزير في b7 الآن!"
        },
        {
          fen: "8/1q1k4/3N4/8/8/8/8/4K3 w - - 0 2",
          side: "w",
          demoSq: "d6",
          demoTargets: ["b7"],
          promptEn: "Capture the Black queen to seal the fork.",
          promptAr: "التقط وزير الأسود لإتمام الشوكة.",
          expected: "Nxb7",
          reply: null,
          explainEn: "Clean win! Always watch for knight forks targeting king + queen.",
          explainAr: "مكسب نظيف! راقب دائماً شوكات الحصان بين الملك والوزير."
        }
      ]
    },
    {
      id: "pin_exploit",
      category: "tactics",
      levelEn: "Middlegame · Beginner",
      levelAr: "وسط الدور · مبتدئ",
      titleEn: "Exploiting the Pin",
      titleAr: "استغلال التثبيت",
      descEn: "Attack an immobile pinned piece with a lower-value pawn to win material.",
      descAr: "هاجم القطعة المثبتة أمام ملكها ببيدق بسيط لكسب مادة مجانية.",
      xp: 45,
      steps: [
        {
          fen: "4k3/8/4n3/8/3P4/8/4R3/4K3 w - - 0 1",
          side: "w",
          demoSq: "d4",
          demoTargets: ["d5"],
          promptEn: "Black's knight on e6 is pinned to the king by your rook. Attack it with your pawn!",
          promptAr: "حصان الأسود في e6 مثبت أمام الملك؛ هاجمه بالبيدق الآن!",
          expected: "d5",
          reply: "Kf7",
          explainEn: "The knight couldn't escape because of the pin—capture it now!",
          explainAr: "لم يستطع الحصان الهرب بسبب التثبيت—التقطه بالبيدق الآن!"
        },
        {
          fen: "8/5k2/4n3/3P4/8/8/4R3/4K3 w - - 0 2",
          side: "w",
          demoSq: "d5",
          demoTargets: ["e6"],
          promptEn: "Win the pinned knight cleanly with your pawn.",
          promptAr: "اكسب الحصان المثبت بالبيدق.",
          expected: "dxe6+",
          reply: null,
          explainEn: "Rule of thumb: attack a pinned piece with pawns whenever possible!",
          explainAr: "قاعدة ذهبية: هاجم القطعة المثبتة بالبيادق كلما أمكن."
        }
      ]
    },
    {
      id: "skewer_rook",
      category: "tactics",
      levelEn: "Middlegame · Beginner",
      levelAr: "وسط الدور · مبتدئ",
      titleEn: "The X-Ray Skewer",
      titleAr: "السيخ القاتل (Skewer)",
      descEn: "Check the king so it must step aside, leaving the rook behind it undefended.",
      descAr: "كش الملك ليجبر على التنحي وتأخذ القلعة المختبئة خلفه.",
      xp: 50,
      steps: [
        {
          fen: "r3k3/8/8/8/8/8/1R6/4K3 w - - 0 1",
          side: "w",
          demoSq: "b2",
          demoTargets: ["b8"],
          promptEn: "Black's king stands in front of its rook on a8. Deliver a skewer on the 8th rank!",
          promptAr: "ملك الأسود يقف أمام قلعته في الصف الثامن؛ نفّذ السيخ الآن!",
          expected: "Rb8+",
          reply: "Kf7",
          explainEn: "Now capture the stranded rook on a8!",
          explainAr: "الآن التقط القلعة المكشوفة في a8!"
        },
        {
          fen: "rR6/5k2/8/8/8/8/8/4K3 w - - 0 2",
          side: "w",
          demoSq: "b8",
          demoTargets: ["a8"],
          promptEn: "Take the rook on a8.",
          promptAr: "التقط القلعة في a8.",
          expected: "Rxa8",
          reply: null,
          explainEn: "Skewers punish aligned high-value pieces along files, ranks, or diagonals.",
          explainAr: "السيخ يعاقب اصطفاف الملك والقطع الثقيلة على نفس الخط."
        }
      ]
    },
    {
      id: "discovered_attack",
      category: "tactics",
      levelEn: "Middlegame · Intermediate",
      levelAr: "وسط الدور · متوسط",
      titleEn: "Discovered Check Tactics",
      titleAr: "الكش المكشوف القاتل",
      descEn: "Move a shielding bishop with check threat while uncovering your rook's check.",
      descAr: "أزح الفيل المهاجم لتكشف كش القلعة وتقتنص قطعة ثمينة بالوقت نفسه.",
      xp: 55,
      steps: [
        {
          fen: "4k3/8/8/8/q3B3/8/4R3/6K1 w - - 0 1",
          side: "w",
          demoSq: "e4",
          demoTargets: ["c6"],
          promptEn: "Move your bishop to c6 to attack the queen on a4 while your rook delivers discovered check!",
          promptAr: "حرّك الفيل إلى c6 لمهاجمة الوزير في a4 بينما تفتح كش القلعة!",
          expected: "Bc6+",
          reply: "Kf7",
          explainEn: "Because Black had to answer the rook's check, the queen on a4 is yours!",
          explainAr: "بما أن الأسود اضطر لإنقاذ ملكه من كش القلعة، وزير a4 مجاني الآن!"
        },
        {
          fen: "8/5k2/2B5/8/q7/8/4R3/6K1 w - - 0 2",
          side: "w",
          demoSq: "c6",
          demoTargets: ["a4"],
          promptEn: "Capture the Black queen on a4.",
          promptAr: "التقط وزير الأسود في a4.",
          expected: "Bxa4",
          reply: null,
          explainEn: "Discovered checks turn a normal capture threat into an unstoppable double blow!",
          explainAr: "الكش المكشوف يحوّل أي تهديد إلى ضربة مزدوجة لا تُصد!"
        }
      ]
    },
    {
      id: "back_rank_mate",
      category: "attack",
      levelEn: "Attack · Beginner",
      levelAr: "الهجوم · مبتدئ",
      titleEn: "Back Rank Checkmate",
      titleAr: "كش مات الصف الخلفي",
      descEn: "Deliver mate to a king trapped behind its own back-rank pawn wall.",
      descAr: "وجّه كش مات لملك محاصر خلف جدار بيادقه في الصف الثامن.",
      xp: 50,
      steps: [
        {
          fen: "6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1",
          side: "w",
          demoSq: "d1",
          demoTargets: ["d8"],
          promptEn: "Black's back rank is unguarded. Checkmate in 1!",
          promptAr: "الصف الثامن للأسود بلا حراسة؛ كش مات في نقلة واحدة!",
          expected: "Rd8#",
          reply: null,
          explainEn: "Checkmate! Remember to create luft (...h6 or ...g6) in your own games.",
          explainAr: "كش مات! لا تنسَ فتح مربع هروب لملكك في نهايات القلاع."
        }
      ]
    },
    {
      id: "deflection_sac",
      category: "attack",
      levelEn: "Attack · Intermediate",
      levelAr: "الهجوم · متوسط",
      titleEn: "Deflection Tactic",
      titleAr: "تكتيك التشتيت",
      descEn: "Lure the enemy queen away from guarding the back rank to force checkmate.",
      descAr: "اسحب وزير الخصم بعيداً عن حراسة الصف الخلفي لتفرض كش مات.",
      xp: 65,
      steps: [
        {
          fen: "6k1/p4ppp/1q6/8/Q7/7P/5PP1/3R2K1 w - - 0 1",
          side: "w",
          demoSq: "a4",
          demoTargets: ["a7"],
          promptEn: "Black's queen on b6 guards the d8 mate square. Attack the queen and lure it away!",
          promptAr: "وزير الأسود في b6 يحرس مربع المات d8؛ هاجمه واسحبه بعيداً عن الحراسة!",
          expected: "Qxa7",
          reply: "Qxa7",
          explainEn: "Black fell for the deflection! Now deliver back-rank checkmate!",
          explainAr: "وقع الأسود في فخ التشتيت! وجّه كش مات في الصف الخلفي الآن!"
        },
        {
          fen: "6k1/q4ppp/8/8/8/7P/5PP1/3R2K1 w - - 0 2",
          side: "w",
          demoSq: "d1",
          demoTargets: ["d8"],
          promptEn: "Deliver back-rank checkmate!",
          promptAr: "وجّه كش مات في الصف الخلفي!",
          expected: "Rd8#",
          reply: null,
          explainEn: "Checkmate! An overloaded defender cannot guard two critical points at once.",
          explainAr: "كش مات! المدافع المثقل لا يمكنه حماية نقطتين مهمتين في وقت واحد."
        }
      ]
    },
    {
      id: "greek_gift_sac",
      category: "attack",
      levelEn: "Attack · Intermediate",
      levelAr: "الهجوم · متوسط",
      titleEn: "The Greek Gift (Bxh7+)",
      titleAr: "هدية الإغريق (Bxh7+)",
      descEn: "Sacrifice the light-squared bishop on h7 to drag the enemy king into a mating net.",
      descAr: "ضحِّ بالفيل على h7 لكشف ملك الخصم وشن هجوم كش مات مباشر.",
      xp: 75,
      steps: [
        {
          fen: "r1bq1rk1/pppn1ppp/4p3/3p4/3P4/3BPN2/PPPN1PPP/R2Q1RK1 w - - 0 1",
          side: "w",
          demoSq: "d3",
          demoTargets: ["h7"],
          promptEn: "No Black knight guards h7. Unleash the classic bishop sacrifice on h7!",
          promptAr: "لا يوجد حصان يدافع عن h7؛ نفّذ التضحية الشهيرة بالفيل على h7!",
          expected: "Bxh7+",
          reply: "Kxh7",
          explainEn: "Black accepts the bishop. Bring the knight in with check!",
          explainAr: "قبل الأسود التضحية؛ أدخل الحصان مع كش ملك!"
        },
        {
          fen: "r1bq1r2/pppn1ppk/4p3/3p4/3P4/4PN2/PPPN1PPP/R2Q1RK1 w - - 0 2",
          side: "w",
          demoSq: "f3",
          demoTargets: ["g5"],
          promptEn: "Jump your knight into g5 with check.",
          promptAr: "اقفز بالحصان إلى g5 مع كش ملك.",
          expected: "Ng5+",
          reply: "Kg8",
          explainEn: "Now swing the queen to h5 to threaten mate on h7.",
          explainAr: "الآن انقل الوزير إلى h5 لتهديد كش مات قاتل!"
        },
        {
          fen: "r1bq1rk1/pppn1pp1/4p3/3p2N1/3P4/4P3/PPPN1PPP/R2Q1RK1 w - - 0 3",
          side: "w",
          demoSq: "d1",
          demoTargets: ["h5"],
          promptEn: "Deploy your queen to h5 to seal the mating net.",
          promptAr: "انقل الوزير إلى h5 لإتمام الهجوم.",
          expected: "Qh5",
          reply: null,
          explainEn: "Textbook Greek Gift! White threatens Qh7# and attacks f7.",
          explainAr: "تنفيذ نموذجي! الأبيض يهدد Qh7# والضغط على f7."
        }
      ]
    },
    {
      id: "king_opposition",
      category: "endgame",
      levelEn: "Endgame · Intermediate",
      levelAr: "النهايات · متوسط",
      titleEn: "King Ahead of the Pawn",
      titleAr: "تقدّم الملك أمام البيدق",
      descEn: "In pawn endgames, lead with your king to control promotion squares before pushing.",
      descAr: "في نهايات البيادق، قدّم ملكك أولاً لاحتلال المربعات الحاسمة قبل دفع البيدق.",
      xp: 65,
      steps: [
        {
          fen: "8/3k4/8/8/4K3/3P4/8/8 w - - 0 1",
          side: "w",
          demoSq: "e4",
          demoTargets: ["d5"],
          promptEn: "Seize the key square in front of your pawn by stepping your king onto the 5th rank!",
          promptAr: "سيطر على المربع الحاسم أمام بيدقك بتقديم الملك إلى الصف الخامس!",
          expected: "Kd5",
          reply: "Kc7",
          explainEn: "Great! Keep leading with the king toward e6/c6 to shepherd the pawn home.",
          explainAr: "ممتاز! واصل قيادة الملك للأمام لمرافقة البيدق نحو الترقية."
        }
      ]
    },
    {
      id: "endgame_rook_mate",
      category: "endgame",
      levelEn: "Endgame · Beginner",
      levelAr: "النهايات · مبتدئ",
      titleEn: "Rook & King Checkmate",
      titleAr: "كش مات القلعة والملك",
      descEn: "Use King opposition on the edge of the board, then deliver the finishing Rook mate.",
      descAr: "حاصر ملك الخصم على حافة الرقعة بملكك، ثم نفّذ كش مات بالقلعة.",
      xp: 65,
      steps: [
        {
          fen: "7k/8/8/6K1/8/8/1R6/8 w - - 0 1",
          side: "w",
          demoSq: "g5",
          demoTargets: ["g6"],
          promptEn: "Step your King directly opposite the enemy's edge box (Kg6) to trap him on the 8th rank!",
          promptAr: "قدّم ملكك إلى g6 لتغلق مربعات الهروب وتحاصر الملك الأسود في الصف الثامن!",
          expected: "Kg6",
          reply: "Kg8",
          explainEn: "Black's king is boxed in with only g8! Now slide your Rook to the 8th rank for checkmate.",
          explainAr: "الآن الملك الأسود محاصر تماماً! اصعد بالقلعة إلى الصف الثامن لتنفيذ كش مات."
        },
        {
          fen: "6k1/8/6K1/8/8/8/1R6/8 w - - 0 2",
          side: "w",
          demoSq: "b2",
          demoTargets: ["b8"],
          promptEn: "Deliver checkmate with your Rook on the 8th rank!",
          promptAr: "نفّذ كش مات بالقلعة في الصف الثامن!",
          expected: "Rb8#",
          reply: null,
          explainEn: "Checkmate! King + Rook cooperation is a must-know endgame weapon.",
          explainAr: "كش مات! تعاون الملك والقلعة هو أهم سلاح يجب إتقانه في نهايات المباريات."
        }
      ]
    },
    {
      id: "open_london",
      category: "opening",
      levelEn: "Opening · London System",
      levelAr: "الافتتاحيات · نظام لندن",
      titleEn: "The London System Setup",
      titleAr: "نظام لندن (الهرم الصلب)",
      descEn: "Master the famous London pyramid (d4, Bf4, e3, Nf3, c3, Bd3) against almost anything.",
      descAr: "أتقن هرم نظام لندن الشهير (d4 ثم Bf4 ثم e3 ثم Nf3 و c3 و Bd3) لبناء وسط صلب وهجوم على الجناح الملكي.",
      xp: 70,
      steps: [
        {
          fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
          side: "w",
          demoSq: "d2",
          demoTargets: ["d4"],
          promptEn: "Launch the London System by staking your claim in the center with 1. d4!",
          promptAr: "ابدأ نظام لندن بالسيطرة على الوسط عبر نقلة 1. d4!",
          expected: "d4",
          reply: "d5",
          explainEn: "Great start! Now bring out your dark-squared bishop BEFORE playing e3 so it never gets trapped inside the pawn chain.",
          explainAr: "بداية ممتازة! الآن أخرج فيل المربعات الداكنة قبل لعب e3 حتى لا يُحبس خلف البيادق."
        },
        {
          fen: "rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2",
          side: "w",
          demoSq: "c1",
          demoTargets: ["f4"],
          promptEn: "Play the signature London System move: develop your dark-squared bishop outside the pawn chain to f4!",
          promptAr: "العب نقلة نظام لندن المميزة: طوّر فيل c1 إلى f4 خارج سلسلة البيادق!",
          expected: "Bf4",
          reply: "Nf6",
          explainEn: "That's the London Bishop on f4, eyeing e5 and c7! Next, fortify d4 with the solid pyramid base.",
          explainAr: "هذا هو فيل لندن على f4! الآن ادعم بيدق الوسط بتكوين قاعدة الهرم."
        },
        {
          fen: "rnbqkb1r/ppp1pppp/5n2/3p4/3P1B2/8/PPP1PPPP/RN1QKBNR w KQkq - 2 3",
          side: "w",
          demoSq: "e2",
          demoTargets: ["e3"],
          promptEn: "Support the center and open the diagonal for your light-squared bishop with e3!",
          promptAr: "ادعم بيدق d4 وافتح الطريق للفيل الأبيض بنقلة e3!",
          expected: "e3",
          reply: "e6",
          explainEn: "Rock-solid triangle base! Now develop your kingside knight toward e5.",
          explainAr: "قاعدة صلبة للغاية! الآن طوّر حصان جناح الملك للسيطرة على e5."
        },
        {
          fen: "rnbqkb1r/ppp2ppp/4pn2/3p4/3P1B2/4P3/PPP2PPP/RN1QKBNR w KQkq - 0 4",
          side: "w",
          demoSq: "g1",
          demoTargets: ["f3"],
          promptEn: "Develop your knight to f3 to control e5 and prepare castling.",
          promptAr: "طوّر الحصان إلى f3 للسيطرة على مربع e5 والتحضير للتبييت.",
          expected: "Nf3",
          reply: "Be7",
          explainEn: "Awesome! Complete the famous London pawn pyramid (c3-d4-e3) so d4 is unbreakable and Qa4/Qb3 lines stay open.",
          explainAr: "ممتاز! الآن أكمل الهرم الدفاعي لبيدق d4 بنقلة c3."
        },
        {
          fen: "rnbqk2r/ppp1bppp/4pn2/3p4/3P1B2/4PN2/PPP2PPP/RN1QKB1R w KQkq - 2 5",
          side: "w",
          demoSq: "c2",
          demoTargets: ["c3"],
          promptEn: "Complete the London pawn triangle with c3!",
          promptAr: "أكمل مثلث بيادق لندن الصلب بنقلة c3!",
          expected: "c3",
          reply: "O-O",
          explainEn: "Beautiful pyramid! Now aim your light-squared bishop directly at Black's castled king.",
          explainAr: "مثلث مثالي! الآن وجّه فيل f1 نحو جناح ملك الخصم."
        },
        {
          fen: "rnbq1rk1/ppp1bppp/4pn2/3p4/3P1B2/2P1PN2/PP3PPP/RN1QKB1R w KQ - 1 6",
          side: "w",
          demoSq: "f1",
          demoTargets: ["d3"],
          promptEn: "Place your light-squared bishop on d3, eyeing h7 and e4!",
          promptAr: "ضع الفيل الأبيض على d3 موجهاً أنظاره نحو h7!",
          expected: "Bd3",
          reply: null,
          explainEn: "Complete London System! From here you castle, plant a knight on e5, and attack the kingside.",
          explainAr: "اكتمل نظام لندن بنجاح! بعد التبييت والقفز بالحصان إلى e5 يصبح هجومك قوياً جداً."
        }
      ]
    },
    {
      id: "open_italian",
      category: "opening",
      levelEn: "Opening · e4 Classic",
      levelAr: "الافتتاحيات · كلاسيكي",
      titleEn: "Italian Game (Giuoco Piano)",
      titleAr: "الافتتاح الإيطالي (Giuoco Piano)",
      descEn: "Target the weak f7 square early, build the central duo c3+d4, and seize fast kingside play.",
      descAr: "استهدف نقطة f7 الضعيفة مبكراً، ثم جهّز كسر الوسط المثالي عبر c3 ثم d4.",
      xp: 65,
      steps: [
        {
          fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
          side: "w",
          demoSq: "e2",
          demoTargets: ["e4"],
          promptEn: "Open the game boldly with the King's Pawn: 1. e4!",
          promptAr: "افتح اللعب بقوة بدفع بيدق الملك إلى e4!",
          expected: "e4",
          reply: "e5",
          explainEn: "Classical response! Now develop your knight with tempo against e5.",
          explainAr: "رد كلاسيكي! الآن طوّر الحصان مع مهاجمة بيدق e5."
        },
        {
          fen: "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2",
          side: "w",
          demoSq: "g1",
          demoTargets: ["f3"],
          promptEn: "Develop your knight to f3 attacking Black's e5 pawn.",
          promptAr: "طوّر الحصان إلى f3 لمهاجمة بيدق e5 فوراً.",
          expected: "Nf3",
          reply: "Nc6",
          explainEn: "Black defends e5. Now bring out your Italian bishop targeting the vulnerable f7 pawn!",
          explainAr: "الخصم حمى e5. الآن وجّه الفيل نحو نقطة الضعف f7!"
        },
        {
          fen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3",
          side: "w",
          demoSq: "f1",
          demoTargets: ["c4"],
          promptEn: "Play 3. Bc4 to enter the Italian Game!",
          promptAr: "العب 3. Bc4 للدخول في الافتتاح الإيطالي!",
          expected: "Bc4",
          reply: "Bc5",
          explainEn: "Giuoco Piano! Prepare a huge central pawn duo by playing c3 first so you can push d4 with tempo.",
          explainAr: "الآن هيّئ لكسر الوسط القوي عبر تحضير نقلة c3 قبل d4!"
        },
        {
          fen: "r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4",
          side: "w",
          demoSq: "c2",
          demoTargets: ["c3"],
          promptEn: "Play c3 to prepare the central breakthrough d4!",
          promptAr: "العب c3 لتمهيد التقدم ببيدق d4 في الوسط!",
          expected: "c3",
          reply: "Nf6",
          explainEn: "Perfect preparation! Strike in the center right away while attacking Black's c5 bishop.",
          explainAr: "تحضير ممتاز! الآن اضرب في الوسط فوراً مع كسب زمن على الفيل."
        },
        {
          fen: "r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/2P2N2/PP1P1PPP/RNBQK2R w KQkq - 1 5",
          side: "w",
          demoSq: "d2",
          demoTargets: ["d4"],
          promptEn: "Strike the center with d4, claiming massive space!",
          promptAr: "اضرب الوسط بنقلة d4 لتحصد مساحة واسعة وتفتح الخطوط!",
          expected: "d4",
          reply: null,
          explainEn: "Textbook Italian center break! After exd4 cxd4 Bb4+, you keep booming central pawns and rapid development.",
          explainAr: "ضربة مثالية في الافتتاح الإيطالي! السيطرة على d4 و e4 تمنحك تفوقاً كبيراً."
        }
      ]
    },
    {
      id: "open_queens_gambit",
      category: "opening",
      levelEn: "Opening · d4 Classic",
      levelAr: "الافتتاحيات · جامبيت الوزير",
      titleEn: "Queen's Gambit Mastery",
      titleAr: "جامبيت الوزير (Queen's Gambit)",
      descEn: "Use the flank c-pawn to deflect Black's d5 pawn, seize central control, and pin the f6 knight.",
      descAr: "تحدَّ وسط الخصم ببيدق الجناح c4، ثم طوّر الحصان والفيل للضغط المستمر على d5.",
      xp: 65,
      steps: [
        {
          fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
          side: "w",
          demoSq: "d2",
          demoTargets: ["d4"],
          promptEn: "Start the Queen's Gambit by claiming the d4 square.",
          promptAr: "ابدأ جامبيت الوزير بالسيطرة على الوسط بنقلة 1. d4.",
          expected: "d4",
          reply: "d5",
          explainEn: "Now offer the famous Queen's Gambit with c4—attacking d5 from the flank!",
          explainAr: "الآن قدّم التضحية الوهمية بنقلة c4 للضغط على بيدق d5 من الجناح!"
        },
        {
          fen: "rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2",
          side: "w",
          demoSq: "c2",
          demoTargets: ["c4"],
          promptEn: "Push 2. c4 to challenge Black's center pawn!",
          promptAr: "ادفع البيدق إلى c4 لمهاجمة وسط الأسود!",
          expected: "c4",
          reply: "e6",
          explainEn: "Queen's Gambit Declined! Pile more pressure on d5 by developing the queenside knight.",
          explainAr: "جامبيت الوزير المرفوض! الآن زد الضغط على d5 بتطوير حصان الوزير."
        },
        {
          fen: "rnbqkbnr/ppp2ppp/4p3/3p4/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3",
          side: "w",
          demoSq: "b1",
          demoTargets: ["c3"],
          promptEn: "Develop your knight to c3, adding pressure to d5.",
          promptAr: "طوّر الحصان إلى c3 لتعزيز الضغط على الوسط.",
          expected: "Nc3",
          reply: "Nf6",
          explainEn: "Pin that defending knight to Black's Queen!",
          explainAr: "الآن اربط الحصان المدافع بالوزير الأسود!"
        },
        {
          fen: "rnbqkb1r/ppp2ppp/4pn2/3p4/2PP4/2N5/PP2PPPP/R1BQKBNR w KQkq - 2 4",
          side: "w",
          demoSq: "c1",
          demoTargets: ["g5"],
          promptEn: "Play Bg5 to pin the f6 knight and put maximum pressure on d5!",
          promptAr: "العب Bg5 لربط الحصان وإحكام السيطرة على مربعات الوسط!",
          expected: "Bg5",
          reply: null,
          explainEn: "Classic QGD! Every white piece works in harmony against Black's center.",
          explainAr: "ممتاز! هذا هو الهيكل الكلاسيكي القوي لجامبيت الوزير."
        }
      ]
    },
    {
      id: "open_alien_gambit",
      category: "opening",
      levelEn: "Opening · Gambit",
      levelAr: "الافتتاحيات · هجوم الفضائي",
      titleEn: "Alien Gambit vs Caro-Kann",
      titleAr: "جامبيت الفضائي ضد كارو-كان",
      descEn: "Surprise Caro-Kann players by jumping Ng5 and sacrificing on f7 to rip open the Black King!",
      descAr: "فاجئ لاعبي دفاع كارو-كان بالقفز بالحصان إلى g5 ثم التضحية الشرسة على f7!",
      xp: 75,
      steps: [
        {
          fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
          side: "w",
          demoSq: "e2",
          demoTargets: ["e4"],
          promptEn: "Open with 1. e4 against Black's setup.",
          promptAr: "ابدأ بنقلة 1. e4 للتحضير للهجوم.",
          expected: "e4",
          reply: "c6",
          explainEn: "Caro-Kann! Seize the full center immediately with d4.",
          explainAr: "الأسود لعب كارو-كان! سيطر على الوسط فوراً بنقلة d4."
        },
        {
          fen: "rnbqkbnr/pp1ppppp/2p5/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2",
          side: "w",
          demoSq: "d2",
          demoTargets: ["d4"],
          promptEn: "Build the two-pawn center with 2. d4!",
          promptAr: "ابنِ جدار الوسط بنقلة 2. d4!",
          expected: "d4",
          reply: "d5",
          explainEn: "Develop your knight to c3 to defend e4.",
          explainAr: "طوّر الحصان إلى c3 لحماية بيدق e4."
        },
        {
          fen: "rnbqkbnr/pp2pppp/2p5/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 3",
          side: "w",
          demoSq: "b1",
          demoTargets: ["c3"],
          promptEn: "Develop the knight to c3.",
          promptAr: "طوّر الحصان إلى c3.",
          expected: "Nc3",
          reply: "dxe4",
          explainEn: "Recapture with the knight and jump straight toward the kingside!",
          explainAr: "استعد البيدق بالحصان ليتمركز بقوة في الوسط."
        },
        {
          fen: "rnbqkbnr/pp2pppp/2p5/8/3Pp3/2N5/PPP2PPP/R1BQKBNR w KQkq - 0 4",
          side: "w",
          demoSq: "c3",
          demoTargets: ["e4"],
          promptEn: "Recapture Nxe4!",
          promptAr: "استعد البيدق بنقلة Nxe4!",
          expected: "Nxe4",
          reply: "Nf6",
          explainEn: "Here is the Alien trick: instead of trading or retreating, leap to g5 teasing f7!",
          explainAr: "هنا تبدأ الخدعة: بدلاً من التبديل، اقفز بالحصان نحو g5 لتهديد f7!"
        },
        {
          fen: "rnbqkb1r/pp2pppp/2p2n2/8/3PN3/8/PPP2PPP/R1BQKBNR w KQkq - 1 5",
          side: "w",
          demoSq: "e4",
          demoTargets: ["g5"],
          promptEn: "Play the provocative 5. Ng5!",
          promptAr: "اقفز بالحصان إلى g5 لاستفزاز دفاع الأسود!",
          expected: "Ng5",
          reply: "h6",
          explainEn: "Black played ...h6 thinking you'll retreat. Trigger the Alien Gambit by sacrificing on f7!",
          explainAr: "الأسود لعب h6 ظناً أنك ستتراجع! فجّر الموقف بتضحية جامبيت الفضائي على f7!"
        },
        {
          fen: "rnbqkb1r/pp2ppp1/2p2n1p/6N1/3P4/8/PPP2PPP/R1BQKBNR w KQkq - 0 6",
          side: "w",
          demoSq: "g5",
          demoTargets: ["f7"],
          promptEn: "Unleash Nxf7!! Forking Queen & Rook to force Black's King out!",
          promptAr: "نفّذ التضحية الشهيرة Nxf7!! لفضح ملك الأسود وإخراج قطعه!",
          expected: "Nxf7",
          reply: null,
          explainEn: "Alien Gambit unleashed! After Kxf7 Bc4+, White launches a ferocious attack on the exposed king.",
          explainAr: "نجاح مبهر! بعد أكل الحصان بالملك تنطلق هجمة عنيفة بـ Bc4+ ثم Nf3 والتبييت."
        }
      ]
    },
    {
      id: "open_sicilian_open",
      category: "opening",
      levelEn: "Opening · Sharp",
      levelAr: "الافتتاحيات · هجوم صقلي",
      titleEn: "Open Sicilian Attack",
      titleAr: "الهجوم الصقلي المفتوح",
      descEn: "Challenge the Sicilian (1...c5) directly by opening lines with d4, centralizing your knight, and seizing rapid lead.",
      descAr: "واجه الدفاع الصقلي بأكثر الخطوط نشاطاً عبر فتح الوسط بنقلة d4 وتمركز القطع السريع.",
      xp: 65,
      steps: [
        {
          fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
          side: "w",
          demoSq: "e2",
          demoTargets: ["e4"],
          promptEn: "Start with 1. e4.",
          promptAr: "ابدأ بنقلة 1. e4.",
          expected: "e4",
          reply: "c5",
          explainEn: "Against the Sicilian Defense, prepare the early d4 break with Nf3!",
          explainAr: "ضد الدفاع الصقلي، جهّز لكسر الوسط السريع بنقلة Nf3!"
        },
        {
          fen: "rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2",
          side: "w",
          demoSq: "g1",
          demoTargets: ["f3"],
          promptEn: "Develop your knight to f3.",
          promptAr: "طوّر الحصان إلى f3.",
          expected: "Nf3",
          reply: "d6",
          explainEn: "Now break open the center immediately with d4!",
          explainAr: "الآن افتح الوسط مباشرة بنقلة d4!"
        },
        {
          fen: "rnbqkbnr/pp2pppp/3p4/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3",
          side: "w",
          demoSq: "d2",
          demoTargets: ["d4"],
          promptEn: "Push 3. d4 to enter the Open Sicilian!",
          promptAr: "ادفع البيدق إلى d4 لبدء الصقلي المفتوح!",
          expected: "d4",
          reply: "cxd4",
          explainEn: "Recapture with your knight onto the monster d4 outpost!",
          explainAr: "استعد البيدق بالحصان ليتحكم في وسط الرقعة بالكامل."
        },
        {
          fen: "rnbqkbnr/pp2pppp/3p4/8/3pP3/5N2/PPP2PPP/RNBQKB1R w KQkq - 0 4",
          side: "w",
          demoSq: "f3",
          demoTargets: ["d4"],
          promptEn: "Recapture Nxd4!",
          promptAr: "العب Nxd4 لتمركز الحصان في الوسط!",
          expected: "Nxd4",
          reply: "Nf6",
          explainEn: "Black attacks e4—defend it naturally while developing your second knight!",
          explainAr: "الأسود يهدد بيدق e4 — احمِه بتطوير الحصان الثاني!"
        },
        {
          fen: "rnbqkb1r/pp2pppp/3p1n2/8/3NP3/8/PPP2PPP/RNBQKB1R w KQkq - 1 5",
          side: "w",
          demoSq: "b1",
          demoTargets: ["c3"],
          promptEn: "Defend e4 and develop with Nc3!",
          promptAr: "احمِ e4 وطوّر حصانك إلى c3!",
          expected: "Nc3",
          reply: null,
          explainEn: "Open Sicilian complete! You hold a huge development lead and clear plans like Be3, f3, Qd2, O-O-O.",
          explainAr: "اكتمل الافتتاح الصقلي المفتوح! لديك انتشار متفوق وخطط هجومية قوية مثل Be3 و Qd2."
        }
      ]
    },
    {
      id: "open_ruy_lopez",
      category: "opening",
      levelEn: "Opening · Championship",
      levelAr: "الافتتاحيات · روي لوبيز",
      titleEn: "Ruy Lopez (Spanish Opening)",
      titleAr: "الافتتاح الإسباني (روي لوبيز)",
      descEn: "The grandmaster favorite for centuries: pressure the c6 defender, tuck the bishop cleanly to a4, and castle.",
      descAr: "الافتتاح المفضل لدى أبطال العالم: اضغط على حصان c6، تراجع بالفيل بذكاء إلى a4 ثم بيّت بسرعة.",
      xp: 65,
      steps: [
        {
          fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
          side: "w",
          demoSq: "e2",
          demoTargets: ["e4"],
          promptEn: "Open with 1. e4.",
          promptAr: "ابدأ بنقلة 1. e4.",
          expected: "e4",
          reply: "e5",
          explainEn: "Attack e5 immediately with your knight.",
          explainAr: "هاجم بيدق e5 فوراً بالحصان."
        },
        {
          fen: "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2",
          side: "w",
          demoSq: "g1",
          demoTargets: ["f3"],
          promptEn: "Play 2. Nf3.",
          promptAr: "العب 2. Nf3.",
          expected: "Nf3",
          reply: "Nc6",
          explainEn: "Now put indirect pressure on Black's e5 pawn by attacking its defender on c6!",
          explainAr: "الآن اضغط على بيدق e5 بشكل غير مباشر عبر مهاجمة الحصان الحامي في c6!"
        },
        {
          fen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3",
          side: "w",
          demoSq: "f1",
          demoTargets: ["b5"],
          promptEn: "Play 3. Bb5 to enter the Ruy Lopez!",
          promptAr: "العب 3. Bb5 للدخول في الافتتاح الإسباني!",
          expected: "Bb5",
          reply: "a6",
          explainEn: "Black challenges the bishop with ...a6 (Morphy Defense). Preserve your powerful Spanish bishop on the a4-e8 diagonal!",
          explainAr: "الأسود يطرد الفيل بنقلة a6. تراجع به بذكاء للحفاظ على الضغط على الوتر القوي!"
        },
        {
          fen: "r1bqkbnr/1ppp1ppp/p1n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4",
          side: "w",
          demoSq: "b5",
          demoTargets: ["a4"],
          promptEn: "Retreat neatly to Ba4 keeping the pin tension.",
          promptAr: "تراجع بالفيل إلى a4 مع إبقاء الضغط قائماً.",
          expected: "Ba4",
          reply: "Nf6",
          explainEn: "Castle immediately! The e4 pawn is tactically safe because Re1 will win e5 back with interest.",
          explainAr: "بيّت الآن! بيدق e4 محمي تكتيكياً لأن Re1 ستسترده بأفضلية كبيرة."
        },
        {
          fen: "r1bqkb1r/1ppp1ppp/p1n2n2/4p3/B3P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 2 5",
          side: "w",
          demoSq: "e1",
          demoTargets: ["g1"],
          promptEn: "Castle kingside (O-O)!",
          promptAr: "أمّن الملك بالتبييت القصير (O-O)!",
          expected: "O-O",
          reply: null,
          explainEn: "Textbook Ruy Lopez! You're castled, flexible, and ready to build with Re1, c3, and d4.",
          explainAr: "إنجاز رائع! أتممت الافتتاح الإسباني الكلاسيكي بنجاح واستقرار."
        }
      ]
    },
    {
      id: "basics_castling",
      category: "pieces",
      levelEn: "Rules · King Safety",
      levelAr: "الأساسيات · التبييت",
      titleEn: "Castling: Protect Your King",
      titleAr: "التبييت: حماية الملك وتنشيط القلعة",
      descEn: "Learn both kingside (O-O) and queenside (O-O-O) castling to shelter your king and connect your rooks.",
      descAr: "تعلّم التبييت القصير (O-O) والطويل (O-O-O) لحماية ملكك وإدخال قلعتك فوراً في المعركة.",
      xp: 35,
      steps: [
        {
          fen: "r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4",
          side: "w",
          demoSq: "e1",
          demoTargets: ["g1"],
          promptEn: "Slide your king two squares toward the h1 rook to castle kingside (O-O).",
          promptAr: "حرّك ملكك مربعين نحو القلعة h1 لتنفيذ التبييت القصير (O-O).",
          expected: "O-O",
          reply: "O-O",
          explainEn: "Awesome! In one move your king hides safely behind pawns and your rook jumps to f1—now activate that rook!",
          explainAr: "ممتاز! بنقلة واحدة اختبأ ملكك بأمان وقفزت القلعة إلى f1—الآن نشّط تلك القلعة!"
        },
        {
          fen: "r1bq1rk1/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 w - - 6 5",
          side: "w",
          demoSq: "f1",
          demoTargets: ["e1"],
          promptEn: "Slide the newly freed Rook from f1 to e1 to support your central e4 pawn!",
          promptAr: "حرّك القلعة التي تحررت للتو من f1 إلى e1 لدعم بيدق الوسط e4!",
          expected: "Re1",
          reply: null,
          explainEn: "King safety plus Rook activity—that is the true magic of castling.",
          explainAr: "أمان الملك مع نشاط القلعة—هذه هي الفائدة الحقيقية للتبييت."
        }
      ]
    },
    {
      id: "basics_castling_long",
      category: "pieces",
      levelEn: "Rules · Long Castle",
      levelAr: "الأساسيات · التبييت الطويل",
      titleEn: "Queenside Castling (O-O-O)",
      titleAr: "التبييت الطويل (O-O-O)",
      descEn: "Castle to the queenside to shelter your king and launch your rook straight onto the d-file.",
      descAr: "نفّذ التبييت الطويل لحماية ملكك وإنزال القلعة مباشرة على العمود d النشط.",
      xp: 35,
      steps: [
        {
          fen: "r1bqkbnr/ppp1pppp/2n5/3p4/3P4/2NB4/PPPQPPPP/R3K1NR w KQkq - 2 5",
          side: "w",
          demoSq: "e1",
          demoTargets: ["c1"],
          promptEn: "Castle queenside (O-O-O) — slide your king two squares left toward the a1 rook!",
          promptAr: "نفّذ التبييت الطويل (O-O-O) بتحريك الملك مربعين نحو اليسار باتجاه القلعة a1!",
          expected: "O-O-O",
          reply: null,
          explainEn: "Perfect! Queenside castling brings the rook straight to the active d-file.",
          explainAr: "رائع! التبييت الطويل يضع القلعة مباشرة على العمود d النشط."
        }
      ]
    },
    {
      id: "basics_en_passant",
      category: "pieces",
      levelEn: "Rules · Special Capture",
      levelAr: "الأساسيات · الأخذ بالتجاوز",
      titleEn: "En Passant Capture",
      titleAr: "الأخذ بالتجاوز (En Passant)",
      descEn: "Catch an enemy pawn that sprints two squares right past your advanced fifth-rank pawn.",
      descAr: "تعلّم أسر بيدق الخصم الذي يقفز مربعين بجانب بيدقك المتقدم في الصف الخامس.",
      xp: 35,
      steps: [
        {
          fen: "rnbqkbnr/ppp1pppp/8/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 2",
          side: "w",
          demoSq: "e5",
          demoTargets: ["d6"],
          promptEn: "Black just pushed d7-d5! Capture en passant with exd6.",
          promptAr: "لعب الأسود d7-d5 للتو! التقطه بالتجاوز عبر exd6.",
          expected: "exd6",
          reply: null,
          explainEn: "Textbook en passant! You must take immediately on the next move or the right disappears.",
          explainAr: "ممتاز! الأخذ بالتجاوز متاح في النقلة التالية مباشرة فقط، وبعدها يختفي الحق."
        }
      ]
    },
    {
      id: "open_french",
      category: "opening",
      levelEn: "Opening · Solid Counter",
      levelAr: "الافتتاحيات · الدفاع الفرنسي",
      titleEn: "French Defense Setup",
      titleAr: "أساسيات الدفاع الفرنسي",
      descEn: "Challenge 1.e4 with a resilient pawn chain e6-d5 and pressure White's center immediately.",
      descAr: "واجه 1.e4 بسلسلة بيادق صلبة e6-d5 وابدأ الضغط على وسط الأبيض فوراً.",
      xp: 55,
      steps: [
        {
          fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
          side: "w",
          demoSq: "e2",
          demoTargets: ["e4"],
          promptEn: "Claim the center with 1. e4.",
          promptAr: "سيطر على الوسط بنقلة 1. e4.",
          expected: "e4",
          reply: "e6",
          explainEn: "Black plays 1...e6 preparing ...d5 — seize the full pawn center!",
          explainAr: "رد الأسود بـ 1...e6 تحضيراً لـ d5 — خذ الوسط بالكامل!"
        },
        {
          fen: "rnbqkbnr/pppp1ppp/4p3/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2",
          side: "w",
          demoSq: "d2",
          demoTargets: ["d4"],
          promptEn: "Build the classical center with 2. d4.",
          promptAr: "ابنِ الوسط الكلاسيكي بنقلة 2. d4.",
          expected: "d4",
          reply: "d5",
          explainEn: "Black hits e4! Defend cleanly while developing with Nc3.",
          explainAr: "الأسود يهاجم e4! دافع مع النشر بنقلة Nc3."
        },
        {
          fen: "rnbqkbnr/ppp2ppp/4p3/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 3",
          side: "w",
          demoSq: "b1",
          demoTargets: ["c3"],
          promptEn: "Play 3. Nc3 to guard e4 and prepare central action.",
          promptAr: "العب 3. Nc3 لحماية e4 وتحضير الضغط في الوسط.",
          expected: "Nc3",
          reply: null,
          explainEn: "Classic French Main Line reached! You control the center with flexible development.",
          explainAr: "وصلت إلى الخط الرئيسي للدفاع الفرنسي بنجاح مع انتشار ممتاز!"
        }
      ]
    },
    {
      id: "open_caro_kann",
      category: "opening",
      levelEn: "Opening · Rock Solid",
      levelAr: "الافتتاحيات · الكارو-كان",
      titleEn: "Caro-Kann Main Line",
      titleAr: "الخط الرئيسي لدفاع كارو-كان",
      descEn: "Meet the reliable Caro-Kann with classical central development and an active centralized knight.",
      descAr: "واجه دفاع كارو-كان الصلب بانتشار كلاسيكي في الوسط وحصان نشط في e4.",
      xp: 55,
      steps: [
        {
          fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
          side: "w",
          demoSq: "e2",
          demoTargets: ["e4"],
          promptEn: "Start with 1. e4.",
          promptAr: "ابدأ بنقلة 1. e4.",
          expected: "e4",
          reply: "c6",
          explainEn: "Against 1...c6 take the full center with d4!",
          explainAr: "ضد 1...c6 استولِ على الوسط بـ d4!"
        },
        {
          fen: "rnbqkbnr/pp1ppppp/2p5/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2",
          side: "w",
          demoSq: "d2",
          demoTargets: ["d4"],
          promptEn: "Play 2. d4.",
          promptAr: "العب 2. d4.",
          expected: "d4",
          reply: "d5",
          explainEn: "Protect e4 by developing the knight to c3.",
          explainAr: "احمِ بيدق e4 بنشر الحصان إلى c3."
        },
        {
          fen: "rnbqkbnr/pp2pppp/2p5/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 3",
          side: "w",
          demoSq: "b1",
          demoTargets: ["c3"],
          promptEn: "Play 3. Nc3.",
          promptAr: "العب 3. Nc3.",
          expected: "Nc3",
          reply: "dxe4",
          explainEn: "Recapture with the knight to dominate the center.",
          explainAr: "استعد البيدق بالحصان للهيمنة على الوسط."
        },
        {
          fen: "rnbqkbnr/pp2pppp/2p5/8/3Pp3/2N5/PPP2PPP/R1BQKBNR w KQkq - 0 4",
          side: "w",
          demoSq: "c3",
          demoTargets: ["e4"],
          promptEn: "Recapture Nxe4 to complete the setup.",
          promptAr: "استعد البيدق بنقلة Nxe4 لإتمام الافتتاح.",
          expected: "Nxe4",
          reply: null,
          explainEn: "Clean Caro-Kann Classical! Your knight commands the board from e4.",
          explainAr: "ممتاز! حصانك في e4 يسيطر على الرقعة بمرونة عالية."
        }
      ]
    },
    {
      id: "open_scandinavian",
      category: "opening",
      levelEn: "Opening · Tempo Play",
      levelAr: "الافتتاحيات · الاسكندنافي",
      titleEn: "Scandinavian Defense Punish",
      titleAr: "مواجهة الدفاع الاسكندنافي",
      descEn: "Accept the central trade and win immediate development tempo by chasing Black's early queen.",
      descAr: "اقبل التكسير في الوسط واكسب وقت انتشار سريع بمطاردة وزير الأسود المبكر.",
      xp: 45,
      steps: [
        {
          fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
          side: "w",
          demoSq: "e2",
          demoTargets: ["e4"],
          promptEn: "Open with 1. e4.",
          promptAr: "ابدأ بـ 1. e4.",
          expected: "e4",
          reply: "d5",
          explainEn: "Accept the pawn immediately with exd5!",
          explainAr: "خذ البيدق فوراً بـ exd5!"
        },
        {
          fen: "rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2",
          side: "w",
          demoSq: "e4",
          demoTargets: ["d5"],
          promptEn: "Capture exd5.",
          promptAr: "التقط البيدق exd5.",
          expected: "exd5",
          reply: "Qxd5",
          explainEn: "Black brought the queen out too early — attack it with Nc3 while developing!",
          explainAr: "الأسود أخرج وزيره مبكراً — هاجمه بـ Nc3 مع كسب وقت الانتشار!"
        },
        {
          fen: "rnb1kbnr/ppp1pppp/8/3q4/8/8/PPPP1PPP/RNBQKBNR w KQkq - 0 3",
          side: "w",
          demoSq: "b1",
          demoTargets: ["c3"],
          promptEn: "Play 3. Nc3 attacking the queen!",
          promptAr: "العب 3. Nc3 لمهاجمة الوزير!",
          expected: "Nc3",
          reply: null,
          explainEn: "Textbook tempo gain! You develop a minor piece for free while the queen retreats.",
          explainAr: "ممتاز! طورت حصانك مجاناً بينما يضطر الوزير للتراجع."
        }
      ]
    },
    {
      id: "open_scotch",
      category: "opening",
      levelEn: "Opening · Open Center",
      levelAr: "الافتتاحيات · الاسكتلندي",
      titleEn: "Scotch Game",
      titleAr: "الافتتاح الاسكتلندي",
      descEn: "Blast the center open on move 3 with d4 to gain fast piece activity and attacking diagonals.",
      descAr: "افتح الوسط مبكراً في النقلة الثالثة بـ d4 للحصول على نشاط سريع للقطع وأوتار هجومية.",
      xp: 55,
      steps: [
        {
          fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
          side: "w",
          demoSq: "e2",
          demoTargets: ["e4"],
          promptEn: "Start with 1. e4.",
          promptAr: "ابدأ بنقلة 1. e4.",
          expected: "e4",
          reply: "e5",
          explainEn: "Develop with tempo: Nf3!",
          explainAr: "انشر حصانك بـ Nf3!"
        },
        {
          fen: "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2",
          side: "w",
          demoSq: "g1",
          demoTargets: ["f3"],
          promptEn: "Play 2. Nf3.",
          promptAr: "العب 2. Nf3.",
          expected: "Nf3",
          reply: "Nc6",
          explainEn: "Strike the center right away with 3. d4!",
          explainAr: "اضرب الوسط فوراً بنقلة 3. d4!"
        },
        {
          fen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3",
          side: "w",
          demoSq: "d2",
          demoTargets: ["d4"],
          promptEn: "Play 3. d4 to enter the Scotch Game!",
          promptAr: "العب 3. d4 للدخول في الافتتاح الاسكتلندي!",
          expected: "d4",
          reply: "exd4",
          explainEn: "Recapture with Nxd4 and claim central space!",
          explainAr: "استعد البيدق بـ Nxd4 وسيطر على الوسط!"
        },
        {
          fen: "r1bqkbnr/pppp1ppp/2n5/8/3pP3/5N2/PPP2PPP/RNBQKB1R w KQkq - 0 4",
          side: "w",
          demoSq: "f3",
          demoTargets: ["d4"],
          promptEn: "Recapture 4. Nxd4.",
          promptAr: "العب 4. Nxd4.",
          expected: "Nxd4",
          reply: null,
          explainEn: "Open, dynamic Scotch position! Kasparov's famous weapon against 1...e5.",
          explainAr: "وضعية اسكتلندية مفتوحة وممتازة — سلاح كاسباروف الشهير ضد 1...e5!"
        }
      ]
    },
    {
      id: "open_vienna",
      category: "opening",
      levelEn: "Opening · Attacking",
      levelAr: "الافتتاحيات · فيينا",
      titleEn: "Vienna Game",
      titleAr: "افتتاح فيينا الهجومي",
      descEn: "Guard e4 with Nc3 first, keeping f2-f4 flexible and aiming straight at the weak f7 square.",
      descAr: "احمِ e4 بحصان c3 أولاً مع إبقاء فكرة f4 متاحة واستهداف المربع الضعيف f7.",
      xp: 50,
      steps: [
        {
          fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
          side: "w",
          demoSq: "e2",
          demoTargets: ["e4"],
          promptEn: "Start with 1. e4.",
          promptAr: "ابدأ بنقلة 1. e4.",
          expected: "e4",
          reply: "e5",
          explainEn: "Play 2. Nc3 to enter the Vienna Game.",
          explainAr: "العب 2. Nc3 للدخول في افتتاح فيينا."
        },
        {
          fen: "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2",
          side: "w",
          demoSq: "b1",
          demoTargets: ["c3"],
          promptEn: "Develop the knight to c3.",
          promptAr: "انشر الحصان إلى c3.",
          expected: "Nc3",
          reply: "Nf6",
          explainEn: "Aim your bishop at the vulnerable f7 pawn with Bc4!",
          explainAr: "وجّه فيلك نحو البيدق الضعيف f7 بنقلة Bc4!"
        },
        {
          fen: "rnbqkb1r/pppp1ppp/5n2/4p3/4P3/2N5/PPPP1PPP/R1BQKBNR w KQkq - 2 3",
          side: "w",
          demoSq: "f1",
          demoTargets: ["c4"],
          promptEn: "Play 3. Bc4.",
          promptAr: "العب 3. Bc4.",
          expected: "Bc4",
          reply: null,
          explainEn: "Great attacking Vienna! You're ready for d3, f4, or tricky tactical ideas.",
          explainAr: "ممتاز! وضعية فيينا هجومية ومرنة للغاية."
        }
      ]
    },
    {
      id: "open_kings_indian",
      category: "opening",
      levelEn: "Opening · Big Center",
      levelAr: "الافتتاحيات · الهندي الملكي",
      titleEn: "King's Indian: Full Center",
      titleAr: "مواجهة الدفاع الهندي الملكي",
      descEn: "Claim a glorious three-pawn center against Black's fianchetto setup.",
      descAr: "استولِ على وسط كامل بثلاثة بيادق ضد إعداد الفيل الجناحي للأسود.",
      xp: 55,
      steps: [
        {
          fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
          side: "w",
          demoSq: "d2",
          demoTargets: ["d4"],
          promptEn: "Start with 1. d4.",
          promptAr: "ابدأ بنقلة 1. d4.",
          expected: "d4",
          reply: "Nf6",
          explainEn: "Grab extra queenside space with 2. c4!",
          explainAr: "اخطف مساحة إضافية بنقلة 2. c4!"
        },
        {
          fen: "rnbqkb1r/pppppppp/5n2/8/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 1 2",
          side: "w",
          demoSq: "c2",
          demoTargets: ["c4"],
          promptEn: "Play 2. c4.",
          promptAr: "العب 2. c4.",
          expected: "c4",
          reply: "g6",
          explainEn: "Prepare e4 by developing Nc3.",
          explainAr: "حضّر e4 بنشر الحصان إلى c3."
        },
        {
          fen: "rnbqkb1r/pppppp1p/5np1/8/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3",
          side: "w",
          demoSq: "b1",
          demoTargets: ["c3"],
          promptEn: "Play 3. Nc3.",
          promptAr: "العب 3. Nc3.",
          expected: "Nc3",
          reply: "Bg7",
          explainEn: "Now expand with 4. e4 to seize the classical pawn trio!",
          explainAr: "الآن توسّع بنقلة 4. e4 للسيطرة الكاملة على الوسط!"
        },
        {
          fen: "rnbqk2r/ppppppbp/5np1/8/2PP4/2N5/PP2PPPP/R1BQKBNR w KQkq - 2 4",
          side: "w",
          demoSq: "e2",
          demoTargets: ["e4"],
          promptEn: "Push 4. e4.",
          promptAr: "ادفع 4. e4.",
          expected: "e4",
          reply: null,
          explainEn: "Dream pawn center c4-d4-e4! Classic King's Indian battle ahead.",
          explainAr: "وسط مثالي c4-d4-e4! استعداد رائع لمعركة الهندي الملكي."
        }
      ]
    },
    {
      id: "open_slav",
      category: "opening",
      levelEn: "Opening · Classical d4",
      levelAr: "الافتتاحيات · الدفاع السلافي",
      titleEn: "Slav Defense Classical",
      titleAr: "مواجهة الدفاع السلافي",
      descEn: "Develop smoothly against the ultra-solid Slav pawn wall c6-d5.",
      descAr: "انشر قطعك بسلاسة ضد الجدار الدفاعي الصلب c6-d5 في الدفاع السلافي.",
      xp: 55,
      steps: [
        {
          fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
          side: "w",
          demoSq: "d2",
          demoTargets: ["d4"],
          promptEn: "Play 1. d4.",
          promptAr: "العب 1. d4.",
          expected: "d4",
          reply: "d5",
          explainEn: "Challenge d5 immediately with 2. c4.",
          explainAr: "هاجم d5 فوراً بنقلة 2. c4."
        },
        {
          fen: "rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2",
          side: "w",
          demoSq: "c2",
          demoTargets: ["c4"],
          promptEn: "Play 2. c4.",
          promptAr: "العب 2. c4.",
          expected: "c4",
          reply: "c6",
          explainEn: "Develop harmoniously with 3. Nf3.",
          explainAr: "انشر حصانك بنقلة 3. Nf3."
        },
        {
          fen: "rnbqkbnr/pp2pppp/2p5/3p4/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3",
          side: "w",
          demoSq: "g1",
          demoTargets: ["f3"],
          promptEn: "Play 3. Nf3.",
          promptAr: "العب 3. Nf3.",
          expected: "Nf3",
          reply: "Nf6",
          explainEn: "Add more pressure on d5 with 4. Nc3!",
          explainAr: "زد الضغط على d5 بنقلة 4. Nc3!"
        },
        {
          fen: "rnbqkb1r/pp2pppp/2p2n2/3p4/2PP4/5N2/PP2PPPP/RNBQKB1R w KQkq - 2 4",
          side: "w",
          demoSq: "b1",
          demoTargets: ["c3"],
          promptEn: "Play 4. Nc3.",
          promptAr: "العب 4. Nc3.",
          expected: "Nc3",
          reply: null,
          explainEn: "Harmonious Slav Main Line! Your pieces control every central square.",
          explainAr: "انتشار كلاسيكي متناغم ضد السلافي!"
        }
      ]
    },
    {
      id: "open_nimzo_indian",
      category: "opening",
      levelEn: "Opening · Grandmaster",
      levelAr: "الافتتاحيات · نيمزو-إنديان",
      titleEn: "Nimzo-Indian Defense",
      titleAr: "مواجهة نيمزو-إنديان",
      descEn: "Meet the sharp ...Bb4 pin like a grandmaster using the flexible Classical 4. Qc2!",
      descAr: "واجه ربط الفيل ...Bb4 بأسلوب الأساتذة الكبار عبر النقلة الكلاسيكية المرنة 4. Qc2!",
      xp: 60,
      steps: [
        {
          fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
          side: "w",
          demoSq: "d2",
          demoTargets: ["d4"],
          promptEn: "Play 1. d4.",
          promptAr: "العب 1. d4.",
          expected: "d4",
          reply: "Nf6",
          explainEn: "Follow up with 2. c4.",
          explainAr: "تابع بنقلة 2. c4."
        },
        {
          fen: "rnbqkb1r/pppppppp/5n2/8/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 1 2",
          side: "w",
          demoSq: "c2",
          demoTargets: ["c4"],
          promptEn: "Play 2. c4.",
          promptAr: "العب 2. c4.",
          expected: "c4",
          reply: "e6",
          explainEn: "Play 3. Nc3 inviting the Nimzo-Indian pin.",
          explainAr: "العب 3. Nc3 لتطوير الحصان."
        },
        {
          fen: "rnbqkb1r/pppp1ppp/4pn2/8/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3",
          side: "w",
          demoSq: "b1",
          demoTargets: ["c3"],
          promptEn: "Play 3. Nc3.",
          promptAr: "العب 3. Nc3.",
          expected: "Nc3",
          reply: "Bb4",
          explainEn: "Prevent doubled c-pawns and prepare e4 with 4. Qc2!",
          explainAr: "امنع البيادق المزدوجة وحضّر e4 بنقلة 4. Qc2!"
        },
        {
          fen: "rnbqk2r/pppp1ppp/4pn2/8/1bPP4/2N5/PP2PPPP/R1BQKBNR w KQkq - 2 4",
          side: "w",
          demoSq: "d1",
          demoTargets: ["c2"],
          promptEn: "Play 4. Qc2 (Classical Variation).",
          promptAr: "العب 4. Qc2 لحماية الحصان والوسط.",
          expected: "Qc2",
          reply: null,
          explainEn: "World-class Nimzo-Indian structure! If ...Bxc3+, Qxc3 keeps a spotless pawn structure.",
          explainAr: "ممتاز! وضعية احترافية ضد نيمزو-إنديان تحافظ على هيكل بيادق سليم."
        }
      ]
    },
    {
      id: "open_english",
      category: "opening",
      levelEn: "Opening · Flank",
      levelAr: "الافتتاحيات · الإنجليزي",
      titleEn: "English Opening",
      titleAr: "الافتتاح الإنجليزي",
      descEn: "Control d5 from the flank with c4, Nc3, and a powerful fianchettoed light-square bishop.",
      descAr: "سيطر على مربع d5 من الجناح بنقلات c4 و Nc3 وتجهيز الفيل في وتر g2 الطويل.",
      xp: 50,
      steps: [
        {
          fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
          side: "w",
          demoSq: "c2",
          demoTargets: ["c4"],
          promptEn: "Open with 1. c4 (English Opening).",
          promptAr: "ابدأ بنقلة 1. c4 (الافتتاح الإنجليزي).",
          expected: "c4",
          reply: "e5",
          explainEn: "Reinforce d5 control with 2. Nc3.",
          explainAr: "عزّز السيطرة على d5 بنقلة 2. Nc3."
        },
        {
          fen: "rnbqkbnr/pppp1ppp/8/4p3/2P5/8/PP1PPPPP/RNBQKBNR w KQkq - 0 2",
          side: "w",
          demoSq: "b1",
          demoTargets: ["c3"],
          promptEn: "Play 2. Nc3.",
          promptAr: "العب 2. Nc3.",
          expected: "Nc3",
          reply: "Nf6",
          explainEn: "Prepare Bg2 with 3. g3 to dominate the long diagonal!",
          explainAr: "حضّر فيل g2 بنقلة 3. g3 للسيطرة على الوتر الطويل!"
        },
        {
          fen: "rnbqkb1r/pppp1ppp/5n2/4p3/2P5/2N5/PP1PPPPP/R1BQKBNR w KQkq - 2 3",
          side: "w",
          demoSq: "g2",
          demoTargets: ["g3"],
          promptEn: "Play 3. g3.",
          promptAr: "العب 3. g3.",
          expected: "g3",
          reply: null,
          explainEn: "Botvinnik/Carlsen English setup! Rich positional play ahead.",
          explainAr: "إعداد إنجليزي رائع بأسلوب بوتفينيك وكارلسن!"
        }
      ]
    },
    {
      id: "open_evans_gambit",
      category: "opening",
      levelEn: "Opening · Gambit",
      levelAr: "الافتتاحيات · جامبيت إيفانز",
      titleEn: "Evans Gambit Attack",
      titleAr: "جامبيت إيفانز الهجومي",
      descEn: "Sacrifice the b-pawn to deflect Black's bishop and build a thunderous central attack!",
      descAr: "ضحِّ ببيدق b4 لإبعاد فيل الأسود وبناء هجوم كاسح في الوسط!",
      xp: 65,
      steps: [
        {
          fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
          side: "w",
          demoSq: "e2",
          demoTargets: ["e4"],
          promptEn: "Open with 1. e4.",
          promptAr: "ابدأ بنقلة 1. e4.",
          expected: "e4",
          reply: "e5",
          explainEn: "Play 2. Nf3.",
          explainAr: "العب 2. Nf3."
        },
        {
          fen: "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2",
          side: "w",
          demoSq: "g1",
          demoTargets: ["f3"],
          promptEn: "Play 2. Nf3.",
          promptAr: "العب 2. Nf3.",
          expected: "Nf3",
          reply: "Nc6",
          explainEn: "Target f7 with 3. Bc4.",
          explainAr: "استهدف f7 بنقلة 3. Bc4."
        },
        {
          fen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3",
          side: "w",
          demoSq: "f1",
          demoTargets: ["c4"],
          promptEn: "Play 3. Bc4.",
          promptAr: "العب 3. Bc4.",
          expected: "Bc4",
          reply: "Bc5",
          explainEn: "Launch the famous Evans Gambit: 4. b4!!",
          explainAr: "أطلق جامبيت إيفانز الشهير: 4. b4!!"
        },
        {
          fen: "r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4",
          side: "w",
          demoSq: "b2",
          demoTargets: ["b4"],
          promptEn: "Offer the b-pawn with 4. b4!",
          promptAr: "ضحِّ ببيدق b4 بنقلة 4. b4!",
          expected: "b4",
          reply: "Bxb4",
          explainEn: "Gain tempo and prepare d4 with 5. c3!",
          explainAr: "اكسب الوقت وحضّر d4 بنقلة 5. c3!"
        },
        {
          fen: "r1bqk1nr/pppp1ppp/2n5/4p3/1bB1P3/5N2/P1PP1PPP/RNBQK2R w KQkq - 0 5",
          side: "w",
          demoSq: "c2",
          demoTargets: ["c3"],
          promptEn: "Play 5. c3 to drive the bishop away!",
          promptAr: "العب 5. c3 لطرد الفيل وفتح الوسط!",
          expected: "c3",
          reply: null,
          explainEn: "Electric Evans Gambit attack! Next comes d4 smashing open the center.",
          explainAr: "هجوم ناري! النقلة التالية d4 لفتح الوسط والانقضاض على الملك!"
        }
      ]
    },
    {
      id: "tactic_double_check",
      category: "tactics",
      levelEn: "Tactics · Forcing",
      levelAr: "التكتيك · الكش المزدوج",
      titleEn: "Double Check Power",
      titleAr: "قوة الكش المزدوج",
      descEn: "Deliver check from two pieces at once — the only legal reply is moving the king!",
      descAr: "وجّه كشاً من قطعتين في وقت واحد — الرد الوحيد الممكن هو تحريك الملك!",
      xp: 55,
      steps: [
        {
          fen: "4k3/8/8/8/4N3/8/4R3/4K3 w - - 0 1",
          side: "w",
          demoSq: "e4",
          demoTargets: ["f6"],
          promptEn: "Move the knight to deliver a double check with both the Knight and the Rook!",
          promptAr: "حرّك الحصان لتوجيه كش مزدوج بالحصان والقلعة معاً!",
          expected: "Nf6+",
          reply: null,
          explainEn: "Unstoppable double check! Neither piece can be blocked or captured.",
          explainAr: "كش مزدوج لا يُصدّ! لا يمكن أكل أو تغطية أي من القطعتين."
        }
      ]
    },
    {
      id: "tactic_remove_defender",
      category: "tactics",
      levelEn: "Tactics · Combination",
      levelAr: "التكتيك · إزالة الحامي",
      titleEn: "Removing the Defender",
      titleAr: "إزالة القطعة الحامية",
      descEn: "Eliminate the piece defending the back rank and crash through for checkmate!",
      descAr: "أزل القطعة التي تحمي الصف الخلفي ثم اخترق مباشرة نحو كش مات!",
      xp: 55,
      steps: [
        {
          fen: "2r3k1/5ppp/8/8/3Q4/5N2/5PPP/3R2K1 w - - 0 1",
          side: "w",
          demoSq: "d4",
          demoTargets: ["d8"],
          promptEn: "Force the rook away by sacrificing on d8!",
          promptAr: "أجبر القلعة على المغادرة بتضحية حاسمة في d8!",
          expected: "Qd8+",
          reply: "Rxd8",
          explainEn: "Now recapture on d8 for instant checkmate!",
          explainAr: "الآن استعد في d8 لتسديد كش مات فوري!"
        },
        {
          fen: "3r2k1/5ppp/8/8/8/5N2/5PPP/3R2K1 w - - 0 2",
          side: "w",
          demoSq: "d1",
          demoTargets: ["d8"],
          promptEn: "Finish with Rxd8#!",
          promptAr: "انهِ المباراة بنقلة Rxd8#!",
          expected: "Rxd8#",
          reply: null,
          explainEn: "Classic back-rank removal checkmate!",
          explainAr: "كش مات كلاسيكي بإزالة الحامي في الصف الخلفي!"
        }
      ]
    },
    {
      id: "tactic_smothered_mate",
      category: "tactics",
      levelEn: "Tactics · Legendary",
      levelAr: "التكتيك · مات الخنق",
      titleEn: "Smothered Mate (Queen Sac!)",
      titleAr: "كش مات الخنق (تضحية الوزير!)",
      descEn: "Seal Black's king behind its own rook with a famous queen sacrifice for knight mate!",
      descAr: "احصر ملك الأسود خلف قلعته بتضحية الوزير الأسطورية ثم وجّه مات الحصان!",
      xp: 75,
      steps: [
        {
          fen: "6rk/6pp/7N/8/8/8/8/3Q3K w - - 0 1",
          side: "w",
          demoSq: "d1",
          demoTargets: ["d5"],
          promptEn: "Threaten Nf7# and Qg8+ with Qd5!",
          promptAr: "هدّد بـ Nf7# و Qg8+ عبر نقلة Qd5!",
          expected: "Qd5",
          reply: "Rf8",
          explainEn: "Now execute the brilliant sacrifice Qg8+!",
          explainAr: "الآن نفّذ التضحية المذهلة Qg8+!"
        },
        {
          fen: "5r1k/6pp/7N/3Q4/8/8/8/7K w - - 2 2",
          side: "w",
          demoSq: "d5",
          demoTargets: ["g8"],
          promptEn: "Sacrifice the queen on g8!",
          promptAr: "ضحِّ بالوزير على g8!",
          expected: "Qg8+",
          reply: "Rxg8",
          explainEn: "Deliver the legendary smothered mate: Nf7#!",
          explainAr: "وجّه مات الخنق الأسطوري: Nf7#!"
        },
        {
          fen: "6rk/6pp/7N/8/8/8/8/7K w - - 0 3",
          side: "w",
          demoSq: "h6",
          demoTargets: ["f7"],
          promptEn: "Play Nf7#!",
          promptAr: "العب Nf7#!",
          expected: "Nf7#",
          reply: null,
          explainEn: "Masterpiece! Every escape square around Black's king is blocked by its own pieces.",
          explainAr: "تحفة تكتيكية! كل مربعات هروب الملك مغلقة بقطعه هو!"
        }
      ]
    },
    {
      id: "tactic_overload",
      category: "tactics",
      levelEn: "Tactics · Motif",
      levelAr: "التكتيك · الحارس المرهق",
      titleEn: "Overloaded Defender",
      titleAr: "القطعة المرهقة بالدفاع",
      descEn: "Exploit a piece forced to guard two critical threats at the exact same moment.",
      descAr: "استغل قطعة مضطرة لحماية تهديدين خطيرين في اللحظة نفسها.",
      xp: 55,
      steps: [
        {
          fen: "3r2k1/5ppp/8/4q3/8/8/2Q2PPP/3R2K1 w - - 0 1",
          side: "w",
          demoSq: "d1",
          demoTargets: ["d8"],
          promptEn: "Capture the rook with check (Rxd8+) to overload Black's queen!",
          promptAr: "خذ القلعة مع كش (Rxd8+) لاستغلال ثقل الواجب على وزير الأسود!",
          expected: "Rxd8+",
          reply: "Qe8",
          explainEn: "Black's queen was forced onto e8 — take it for checkmate!",
          explainAr: "اضطر الوزير للتراجع إلى e8 — التقطه لتسديد كش مات!"
        },
        {
          fen: "3Rq1k1/5ppp/8/8/8/8/2Q2PPP/6K1 w - - 1 2",
          side: "w",
          demoSq: "d8",
          demoTargets: ["e8"],
          promptEn: "Finish with Rxe8#!",
          promptAr: "انهِها بنقلة Rxe8#!",
          expected: "Rxe8#",
          reply: null,
          explainEn: "Brilliant deflection and checkmate!",
          explainAr: "تحويل مسار رائع وكش مات حاسم!"
        }
      ]
    },
    {
      id: "tactic_zwischenzug",
      category: "tactics",
      levelEn: "Tactics · Intermediate",
      levelAr: "التكتيك · النقلة البينية",
      titleEn: "Between-Move (Zwischenzug)",
      titleAr: "النقلة البينية (Zwischenzug)",
      descEn: "Instead of trading passively, sneak in a sharp tactical pin to win key central initiative.",
      descAr: "بدلاً من التكسير السلبي، أدخل ربطاً تكتيكياً حاداً لانتزاع المبادرة.",
      xp: 50,
      steps: [
        {
          fen: "r1bqk2r/pppp1ppp/2n2n2/2b1p3/4P3/2NP1N2/PPP2PPP/R1BQKB1R w KQkq - 0 5",
          side: "w",
          demoSq: "c1",
          demoTargets: ["g5"],
          promptEn: "Pin Black's active f6 knight to the queen with Bg5!",
          promptAr: "اربط حصان f6 بالوزير بنقلة Bg5!",
          expected: "Bg5",
          reply: "h6",
          explainEn: "Now capture Bxf6 to disrupt Black's kingside structure!",
          explainAr: "الآن العب Bxf6 لإرباك هيكل بيادق جناح الملك!"
        },
        {
          fen: "r1bqk2r/pppp1pp1/2n2n1p/2b1p1B1/4P3/2NP1N2/PPP2PPP/R2QKB1R w KQkq - 0 6",
          side: "w",
          demoSq: "g5",
          demoTargets: ["f6"],
          promptEn: "Capture Bxf6!",
          promptAr: "العب Bxf6!",
          expected: "Bxf6",
          reply: null,
          explainEn: "Strong practical play! Always scan forcing intermediate moves before recapturing.",
          explainAr: "أداء تكتيكي ممتاز! ابحث دائماً عن النقلات البينية الإجبارية."
        }
      ]
    },
    {
      id: "endgame_lucena",
      category: "endgame",
      levelEn: "Endgame · Essential",
      levelAr: "النهايات · لوسينا",
      titleEn: "Lucena: Building the Bridge",
      titleAr: "موقف لوسينا: بناء الجسر",
      descEn: "Lift your rook to the 4th rank so you can shelter your king from vertical checks and promote.",
      descAr: "ارفع قلعتك إلى الصف الرابع لتغطية ملكك من الكشات وترقية البيدق بنجاح.",
      xp: 70,
      steps: [
        {
          fen: "1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1",
          side: "w",
          demoSq: "c1",
          demoTargets: ["c4"],
          promptEn: "Lift the rook to the 4th rank (Rc4) to build the winning bridge!",
          promptAr: "ارفع القلعة إلى الصف الرابع (Rc4) لبناء الجسر الحاسم!",
          expected: "Rc4",
          reply: "Kd7",
          explainEn: "Now swing the rook to d4+ to keep the enemy king cut off!",
          explainAr: "الآن وجّه القلعة إلى d4+ لقطع الطريق على ملك الخصم!"
        },
        {
          fen: "1K6/1P1k4/8/8/2R5/8/r7/8 w - - 2 2",
          side: "w",
          demoSq: "c4",
          demoTargets: ["d4"],
          promptEn: "Check with Rd4+!",
          promptAr: "وجّه كشاً عبر Rd4+!",
          expected: "Rd4+",
          reply: null,
          explainEn: "Classic Lucena technique! Your king escapes and the b-pawn marches to promotion.",
          explainAr: "تقنية لوسينا الكلاسيكية! سيهرب ملكك ويتوّج البيدق وزيراً."
        }
      ]
    },
    {
      id: "endgame_rule_of_square",
      category: "endgame",
      levelEn: "Endgame · Calculation",
      levelAr: "النهايات · قاعدة المربع",
      titleEn: "Rule of the Square",
      titleAr: "قاعدة المربع في النهايات",
      descEn: "Step inside the pawn's promotion square so your king catches the runaway passed pawn!",
      descAr: "ادخل مربع البيدق الهارب ليتمكن ملكك من اللحاق به وإيقاف ترقيته!",
      xp: 45,
      steps: [
        {
          fen: "7k/8/8/p7/8/8/6K1/8 w - - 0 1",
          side: "w",
          demoSq: "g2",
          demoTargets: ["f3"],
          promptEn: "Black's a-pawn threatens to run! Step toward it with Kf3.",
          promptAr: "بيدق الأسود يهدد بالهروب! اقترب منه فوراً بـ Kf3.",
          expected: "Kf3",
          reply: "a4",
          explainEn: "Keep marching straight inside the square with Ke3!",
          explainAr: "واصل الزحف نحو المربع بنقلة Ke3!"
        },
        {
          fen: "7k/8/8/8/p7/5K2/8/8 w - - 0 2",
          side: "w",
          demoSq: "f3",
          demoTargets: ["e3"],
          promptEn: "Play Ke3 to stay inside the promotion square!",
          promptAr: "العب Ke3 للبقاء داخل مربع الترقية!",
          expected: "Ke3",
          reply: null,
          explainEn: "Spot on! If you know the Rule of the Square, you can calculate pawn races in one second.",
          explainAr: "رائع! قاعدة المربع تمنحك حساب سباق البيادق في ثانية واحدة."
        }
      ]
    },
    /* === TACTICS (+8) === */
    {
      id: "tactic_skewer_bishop",
      category: "tactics",
      levelEn: "Tactics · Intermediate",
      levelAr: "التكتيك · متوسط",
      titleEn: "Diagonal Bishop Skewer",
      titleAr: "السيخ القطري بالفيل",
      descEn: "Use a protected bishop check to force the king aside and win the queen behind it.",
      descAr: "وجّه كش ملك محمي بالفيل لإجبار الملك على الابتعاد واقتناص الوزير خلفه.",
      xp: 55,
      steps: [
        {
          fen: "1q6/8/3k4/8/5P2/2B5/8/6K1 w - - 0 1",
          side: "w",
          demoSq: "c3",
          demoTargets: ["e5"],
          promptEn: "Your f4 pawn guards e5! Slide your Bishop to e5 to skewer the Black King and Queen.",
          promptAr: "بيدق f4 يحمي مربع e5! حرّك فيلك إلى e5 لعمل سيخ بين الملك والوزير.",
          expected: "Be5+",
          reply: "Ke6",
          explainEn: "Check! The King must step off the diagonal, leaving the Queen defenseless on b8.",
          explainAr: "كش! يضطر الملك للتحرك ويترك الوزير مكشوفاً على b8."
        },
        {
          fen: "1q6/8/4k3/4B3/5P2/8/8/6K1 w - - 0 2",
          side: "w",
          demoSq: "e5",
          demoTargets: ["b8"],
          promptEn: "Finish the skewer! Capture the Black Queen on b8.",
          promptAr: "أكمل السيخ! التقط وزير الأسود على مربع b8.",
          expected: "Bxb8",
          reply: null,
          explainEn: "Clean win! Always scan diagonals where the enemy King stands in front of a Queen or Rook.",
          explainAr: "مكسب نظيف! افحص دائماً الأقطار التي يقف فيها الملك أمام قطعة ثمينة."
        }
      ]
    },
    {
      id: "tactic_decoy_sac",
      category: "tactics",
      levelEn: "Tactics · Intermediate",
      levelAr: "التكتيك · متوسط",
      titleEn: "Royal Fork on c7",
      titleAr: "الشوكة الملكية على c7",
      descEn: "Exploit an uncastled king and exposed corner rook with a classic Knight check on c7.",
      descAr: "استغل بقاء الملك في الوسط بضربة حصان على c7 تلتقط القلعة في الزاوية.",
      xp: 55,
      steps: [
        {
          fen: "r3k2r/ppp2ppp/2n5/3N4/8/8/PPP2PPP/R3K2R w KQkq - 0 1",
          side: "w",
          demoSq: "d5",
          demoTargets: ["c7"],
          promptEn: "Black left c7 undefended! Leap your Knight to c7 to fork the King and the a8 Rook.",
          promptAr: "مربع c7 غير محمي! اقفز بالحصان إلى c7 لعمل شوكة بين الملك وقلعة a8.",
          expected: "Nxc7+",
          reply: "Kd8",
          explainEn: "Royal fork! Because it's check, Black has no time to save the rook in the corner.",
          explainAr: "شوكة ملكية! لأنها كش ملك لا يملك الأسود وقتاً لإنقاذ قلعته."
        },
        {
          fen: "r2k3r/ppN2ppp/2n5/8/8/8/PPP2PPP/R3K2R w KQ - 1 2",
          side: "w",
          demoSq: "c7",
          demoTargets: ["a8"],
          promptEn: "Claim your prize — capture the Rook on a8!",
          promptAr: "احصد الجائزة — التقط القلعة على مربع a8!",
          expected: "Nxa8",
          reply: null,
          explainEn: "A clean rook up! Always watch the c7/c2 squares when the opponent delays castling.",
          explainAr: "مكسب قلعة كاملة! راقب دائماً مربعَي c7 وc2 قبل التبييت."
        }
      ]
    },
    {
      id: "tactic_discovered_queen",
      category: "tactics",
      levelEn: "Tactics · Advanced",
      levelAr: "التكتيك · متقدم",
      titleEn: "Discovered Check Wins the Queen",
      titleAr: "كش مكشوف يربح الوزير",
      descEn: "Jump your knight aside to unleash a deadly Rook check while attacking the enemy Queen.",
      descAr: "حرّك الحصان لكشف كش القلعة على العمود e مع مهاجمة الوزير في الوقت نفسه.",
      xp: 60,
      steps: [
        {
          fen: "4k3/8/8/4N3/1q6/8/4R3/6K1 w - - 0 1",
          side: "w",
          demoSq: "e5",
          demoTargets: ["c6"],
          promptEn: "Your Rook aims straight at Black's King through the Knight! Move Nc6+ to unleash a discovered check and attack the Queen.",
          promptAr: "قلعتك تصوّب نحو ملك الأسود عبر الحصان! العب Nc6+ لكشف الكش ومهاجمة الوزير معاً.",
          expected: "Nc6+",
          reply: "Qe7",
          explainEn: "Black blocked the check with the Queen — now capture it for free!",
          explainAr: "اضطر الأسود لحجب الكش بالوزير — التقطه الآن!"
        },
        {
          fen: "4k3/4q3/2N5/8/8/8/4R3/6K1 w - - 0 2",
          side: "w",
          demoSq: "c6",
          demoTargets: ["e7"],
          promptEn: "Capture the Black Queen on e7 with your Knight!",
          promptAr: "التقط وزير الأسود على مربع e7 بالحصان!",
          expected: "Nxe7",
          reply: null,
          explainEn: "Discovered checks are lethal because your moving piece gets a free attack while the King must react.",
          explainAr: "الكش المكشوف سلاح فتاك لأن القطعة المتحركة تهاجم بحرية أثناء إجبار الملك على الرد."
        }
      ]
    },
    {
      id: "tactic_xray_attack",
      category: "tactics",
      levelEn: "Tactics · Intermediate",
      levelAr: "التكتيك · متوسط",
      titleEn: "X-Ray Back-Rank Deflection",
      titleAr: "أشعة إكس لكسر الصف الأخير",
      descEn: "Double rooks on the e-file and sacrifice the front rook so the back rook mates.",
      descAr: "ضاعف القلاع على العمود e وضحِّ بالقلعة الأمامية لتُتمّ الخلفية الكش مات.",
      xp: 55,
      steps: [
        {
          fen: "2r3k1/5ppp/8/8/8/3Q4/4RPPP/4R1K1 w - - 0 1",
          side: "w",
          demoSq: "e2",
          demoTargets: ["e8"],
          promptEn: "Black's back rank is defended only once! Force the issue with Re8+.",
          promptAr: "الصف الأخير لدى الأسود محمي بقلعة واحدة فقط! اضغط بـ Re8+.",
          expected: "Re8+",
          reply: "Rxe8",
          explainEn: "Deflection worked! Now your second Rook X-rays straight onto e8 with mate.",
          explainAr: "نجح التضحية والإبعاد! الآن القلعة الثانية تصعد إلى e8 بكش مات."
        },
        {
          fen: "4r1k1/5ppp/8/8/8/3Q4/5PPP/4R1K1 w - - 0 2",
          side: "w",
          demoSq: "e1",
          demoTargets: ["e8"],
          promptEn: "Recapture on e8 for checkmate!",
          promptAr: "استعد القلعة على e8 لتحقيق كش مات!",
          expected: "Rxe8#",
          reply: null,
          explainEn: "Checkmate! Always count defenders vs attackers along the back rank.",
          explainAr: "كش مات! احسب دائماً عدد المهاجمين مقابل المدافعين على الصف الأخير."
        }
      ]
    },
    {
      id: "tactic_clearance_sac",
      category: "tactics",
      levelEn: "Tactics · Advanced",
      levelAr: "التكتيك · متقدم",
      titleEn: "Opera Mate Queen Sacrifice",
      titleAr: "تضحية الوزير (مات الأوبرا)",
      descEn: "Sacrifice the Queen on b8 to deflect the knight and open the d-file for Rook + Bishop mate.",
      descAr: "ضحِّ بالوزير على b8 لإبعاد الحصان وفتح عمود d لكش مات بالقلعة والفيل.",
      xp: 65,
      steps: [
        {
          fen: "4k2r/p1pn1ppp/8/6B1/4P3/1Q6/PPP2PPP/3R2K1 w - - 0 1",
          side: "w",
          demoSq: "b3",
          demoTargets: ["b8"],
          promptEn: "Channel Paul Morphy! Sacrifice your Queen with Qb8+ to force the knight off d7.",
          promptAr: "بأسلوب بول مورفي! ضحِّ بالوزير بـ Qb8+ لإجبار الحصان على مغادرة d7.",
          expected: "Qb8+",
          reply: "Nxb8",
          explainEn: "The d-file just opened wide! Drop the Rook to d8 backed by your g5 Bishop.",
          explainAr: "انفتح عمود d تماماً! اهبط بالقلعة إلى d8 بحماية فيل g5."
        },
        {
          fen: "1n2k2r/p1p2ppp/8/6B1/4P3/8/PPP2PPP/3R2K1 w - - 0 2",
          side: "w",
          demoSq: "d1",
          demoTargets: ["d8"],
          promptEn: "Deliver Opera Mate with Rd8#!",
          promptAr: "نفّذ مات الأوبرا بنقلة Rd8#!",
          expected: "Rd8#",
          reply: null,
          explainEn: "Masterpiece! The Bishop protects d8 and cuts off every escape square.",
          explainAr: "تحفة فنية! الفيل يحمي القلعة ويغلق جميع مخارج الملك."
        }
      ]
    },
    {
      id: "tactic_back_rank_bishop",
      category: "tactics",
      levelEn: "Tactics · Intermediate",
      levelAr: "التكتيك · متوسط",
      titleEn: "Queen Deflection + Back-Rank Mate",
      titleAr: "إبعاد الحارس ومات الصف الأخير",
      descEn: "Deflect the rook guarding the 8th rank to deliver an unstoppable rook checkmate.",
      descAr: "أبعد القلعة التي تحمي الصف الأخير لتُنهي المباراة بكش مات حاسم.",
      xp: 60,
      steps: [
        {
          fen: "3r2k1/5ppp/8/8/8/1B6/4QPPP/4R1K1 w - - 0 1",
          side: "w",
          demoSq: "e2",
          demoTargets: ["e8"],
          promptEn: "Black's rook defends e8 alone! Force a deflection with Qe8+.",
          promptAr: "قلعة الأسود تحمي e8 وحدها! أجبرها على الابتعاد بنقلة Qe8+.",
          expected: "Qe8+",
          reply: "Rxe8",
          explainEn: "Now capture back on e8 with Rxe8# for instant checkmate!",
          explainAr: "الآن التقط القلعة بـ Rxe8# لتحقيق كش مات فوري!"
        },
        {
          fen: "4r1k1/5ppp/8/8/8/1B6/5PPP/4R1K1 w - - 0 2",
          side: "w",
          demoSq: "e1",
          demoTargets: ["e8"],
          promptEn: "Recapture on e8 for checkmate!",
          promptAr: "استعد على e8 لتحقيق كش مات!",
          expected: "Rxe8#",
          reply: null,
          explainEn: "Decisive deflection! Always count attackers versus defenders on the back rank.",
          explainAr: "إبعاد حاسم! احسب دائماً المهاجمين مقابل المدافعين على الصف الأخير."
        }
      ]
    },
    {
      id: "tactic_arabian_mate",
      category: "tactics",
      levelEn: "Tactics · Beginner",
      levelAr: "التكتيك · مبتدئ",
      titleEn: "Arabian Corner Checkmate",
      titleAr: "كش مات الزاوية (المات العربي)",
      descEn: "Use a Knight protecting the 8th rank to seal the cornered enemy King for mate.",
      descAr: "استخدم الحصان لحماية القلعة على الصف الأخير وتطويق الملك في الزاوية.",
      xp: 45,
      steps: [
        {
          fen: "7k/5ppp/5N2/8/8/8/1R4PP/6K1 w - - 0 1",
          side: "w",
          demoSq: "b2",
          demoTargets: ["b8"],
          promptEn: "Your Knight on f6 controls g8 and h7! Lift your Rook straight to b8 for checkmate.",
          promptAr: "حصانك على f6 يغلق g8 وh7! اصعد بالقلعة إلى b8 لتحقيق كش مات.",
          expected: "Rb8#",
          reply: null,
          explainEn: "Spotless! Knight + Rook corner mates win countless endgames.",
          explainAr: "مثالية! تعاون الحصان والقلعة ضد ملك الزاوية يحسم كثيراً من المباريات."
        }
      ]
    },
    {
      id: "tactic_boden_mate",
      category: "tactics",
      levelEn: "Tactics · Intermediate",
      levelAr: "التكتيك · متوسط",
      titleEn: "Boden's Double-Bishop Mate",
      titleAr: "مات بودن بالفيلين",
      descEn: "Crisscross both bishops onto the castled queenside king for an unforgettable mate.",
      descAr: "اقطع كل مربعات هروب الملك المبيّت طويلًا بتقاطع الفيلين.",
      xp: 55,
      steps: [
        {
          fen: "2kr4/p2p4/8/4B3/8/8/PPP5/2K2B2 w - - 0 1",
          side: "w",
          demoSq: "f1",
          demoTargets: ["a6"],
          promptEn: "Your e5 Bishop already guards b8 and d6! Swing the other Bishop to a6 for instant mate.",
          promptAr: "فيل e5 يحاصر b8 وd6! وجّه الفيل الآخر إلى a6 لتحقيق كش مات فوري.",
          expected: "Ba6#",
          reply: null,
          explainEn: "Boden's Mate! Opposite-colored diagonal slicing leaves the king zero safe squares.",
          explainAr: "مات بودن! تقاطع الفيلين على أقطار معاكسة يخنق الملك تماماً."
        }
      ]
    },

    /* === MIDDLEGAME (+10) === */
    {
      id: "mid_outpost_knight",
      category: "middlegame",
      levelEn: "Middlegame · Strategy",
      levelAr: "وسط اللعب · استراتيجية",
      titleEn: "Plant a Knight Outpost",
      titleAr: "تثبيت الحصان في موقع متقدم",
      descEn: "Anchor your knight deep on e5 where no enemy pawn can kick it away.",
      descAr: "ثبّت حصانك في مربع e5 المركزي لتفرض ضغطاً خانقاً على معسكر الخصم.",
      xp: 50,
      steps: [
        {
          fen: "r1bq1rk1/pp2bppp/2n1pn2/3p4/2PP4/2N2NP1/PP2PPBP/R1BQ1RK1 w - - 0 8",
          side: "w",
          demoSq: "f3",
          demoTargets: ["e5"],
          promptEn: "Jump your Knight to the commanding central outpost on e5!",
          promptAr: "اقفز بحصانك إلى الموقع المتقدم القوي في وسط الرقعة على e5!",
          expected: "Ne5",
          reply: "Nxe5",
          explainEn: "Black traded Knights — recapture with your pawn to seize space and drive the f6 knight back!",
          explainAr: "بادل الأسود الحصانين — استعد بالبيدق لكسب المساحة وإبعاد حصان f6!"
        },
        {
          fen: "r1bq1rk1/pp2bppp/4pn2/3pn3/2PP4/2N3P1/PP2PPBP/R1BQ1RK1 w - - 0 9",
          side: "w",
          demoSq: "d4",
          demoTargets: ["e5"],
          promptEn: "Recapture with dxe5 to gain a fierce space advantage!",
          promptAr: "استعد ببيدق d4 على e5 لفرض أفضلية المساحة!",
          expected: "dxe5",
          reply: null,
          explainEn: "Strong! Even when an outpost piece gets traded, your recapturing pawn often wins you the center.",
          explainAr: "ممتاز! حتى عند تبادل الحصان المتقدم يمنحك البيدق سيطرة قوية على الوسط."
        }
      ]
    },
    {
      id: "mid_open_file_rook",
      category: "middlegame",
      levelEn: "Middlegame · Rooks",
      levelAr: "وسط اللعب · القلاع",
      titleEn: "Claim the Open e-File",
      titleAr: "السيطرة على العمود المفتوح",
      descEn: "Bring your rook to the central file before your opponent contests it.",
      descAr: "ادفع قلعتك إلى العمود المركزي المفتوح لتفرض المبادرة في وسط اللعب.",
      xp: 45,
      steps: [
        {
          fen: "r4rk1/ppp2ppp/2n1bn2/3p4/3P4/2N1PN2/PPP2PPP/R2Q1RK1 w - - 0 10",
          side: "w",
          demoSq: "f1",
          demoTargets: ["e1"],
          promptEn: "Activate your Rook onto the central e-file with Re1!",
          promptAr: "نشّط قلعتك على العمود المركزي e بنقلة Re1!",
          expected: "Re1",
          reply: "Rfe8",
          explainEn: "Now your pieces coordinate smoothly around the center — prepare e4 or Ne5!",
          explainAr: "الآن تتناسق قطعك حول الوسط — مهّد لدفعة e4 أو قفزة Ne5!"
        },
        {
          fen: "r3r1k1/ppp2ppp/2n1bn2/3p4/3P4/2N1PN2/PPP2PPP/R2QR1K1 w - - 2 11",
          side: "w",
          demoSq: "f3",
          demoTargets: ["e5"],
          promptEn: "Anchor your Knight on e5 to tighten central control.",
          promptAr: "ثبّت حصانك على e5 لإحكام السيطرة على الوسط.",
          expected: "Ne5",
          reply: null,
          explainEn: "Great middlegame harmony: Rooks belong on central/open files supporting your active minor pieces.",
          explainAr: "تناسق رائع في وسط اللعب: القلاع تنشط على الأعمدة المفتوحة وتدعم القطع الخفيفة."
        }
      ]
    },
    {
      id: "mid_pawn_break",
      category: "middlegame",
      levelEn: "Middlegame · Structure",
      levelAr: "وسط اللعب · البيادق",
      titleEn: "Central Pawn Break & Pin",
      titleAr: "كسر الوسط والربط",
      descEn: "Use timely pawn tension in the center to open lines for your developing pieces.",
      descAr: "استغل التوتر في الوسط لفتح الخطوط أمام قطعك قبل الهجوم.",
      xp: 45,
      steps: [
        {
          fen: "rnbq1rk1/pp2bppp/4pn2/2pp4/2PP4/2N2N2/PP2PPPP/R1BQKB1R w KQ - 0 6",
          side: "w",
          demoSq: "c4",
          demoTargets: ["d5"],
          promptEn: "Release the tension in the center cleanly with cxd5!",
          promptAr: "افتح التوتر في الوسط بطريقة سليمة بنقلة cxd5!",
          expected: "cxd5",
          reply: "exd5",
          explainEn: "Now Black's c8-bishop diagonal opened, while your dark-squared bishop can pin the f6 knight!",
          explainAr: "الآن اربط حصان f6 بوزير الأسود لفرض ضغط فوري على الوسط!"
        },
        {
          fen: "rnbq1rk1/pp2bppp/5n2/2pp4/3P4/2N2N2/PP2PPPP/R1BQKB1R w KQ - 0 7",
          side: "w",
          demoSq: "c1",
          demoTargets: ["g5"],
          promptEn: "Pin the f6 knight with Bg5!",
          promptAr: "اربط حصان f6 بنقلة Bg5!",
          expected: "Bg5",
          reply: null,
          explainEn: "Textbook Carlsbad/QGD middlegame plan: open lines, pin f6, and pressure d5!",
          explainAr: "خطة نموذجية في وسط اللعب: افتح الخطوط، اربط f6، واضغط على d5!"
        }
      ]
    },
    {
      id: "mid_bishop_pair",
      category: "middlegame",
      levelEn: "Middlegame · Strategy",
      levelAr: "وسط اللعب · استراتيجية",
      titleEn: "Open the Center with e4",
      titleAr: "فتح الوسط بدفعة e4",
      descEn: "When both bishops aim at the kingside, blast the center open with e4.",
      descAr: "عندما تنشط فيلاك نحو جناح الملك، افتح الوسط بدفعة e4 القوية.",
      xp: 50,
      steps: [
        {
          fen: "r2q1rk1/ppp2ppp/2nb1n2/3p4/3P4/2NBPN2/PPP2PPP/R2Q1RK1 w - - 0 8",
          side: "w",
          demoSq: "e3",
          demoTargets: ["e4"],
          promptEn: "Your pieces are fully developed! Strike the center with e4.",
          promptAr: "قطعك مطوّرة بالكامل! اضرب الوسط بدفعة e4.",
          expected: "e4",
          reply: "dxe4",
          explainEn: "Recapture with the Knight to keep both Bishops alive and dominating the open diagonals!",
          explainAr: "استعد بالحصان لإبقاء الفيلين نشطين على الأقطار المفتوحة!"
        },
        {
          fen: "r2q1rk1/ppp2ppp/2nb1n2/8/3Pp3/2NB1N2/PPP2PPP/R2Q1RK1 w - - 0 9",
          side: "w",
          demoSq: "c3",
          demoTargets: ["e4"],
          promptEn: "Recapture cleanly with Nxe4!",
          promptAr: "استعد البيدق بـ Nxe4!",
          expected: "Nxe4",
          reply: null,
          explainEn: "Awesome! Open centers reward piece activity and the bishop pair.",
          explainAr: "رائع! الوسط المفتوح يكافئ نشاط القطع وثنائية الفيل."
        }
      ]
    },
    {
      id: "mid_prophylaxis",
      category: "middlegame",
      levelEn: "Middlegame · Defense",
      levelAr: "وسط اللعب · وقاية",
      titleEn: "Prophylaxis: Stop Threats First",
      titleAr: "التفكير الوقائي وإحباط خطة الخصم",
      descEn: "Before launching your attack, prevent annoying pins like ...Bg4 and keep your bishop safe.",
      descAr: "قبل بدء الهجوم امنع ربط ...Bg4 وحافظ على سلامة فيلك القوي.",
      xp: 45,
      steps: [
        {
          fen: "r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1 w - - 2 6",
          side: "w",
          demoSq: "h2",
          demoTargets: ["h3"],
          promptEn: "Black wants ...Bg4 pinning your knight! Play the calm prophylactic move h3.",
          promptAr: "ينوي الأسود لعب ...Bg4 لربط حصانك! امنعه بالنقلة الوقائية الهادئة h3.",
          expected: "h3",
          reply: "Be6",
          explainEn: "Now tuck your strong bishop back to b3 so trading gives you an open a-file!",
          explainAr: "الآن تراجع بفيلك إلى b3 ليبقى فاعلاً ويمسك وتر f7!"
        },
        {
          fen: "r2q1rk1/ppp2ppp/2npbn2/2b1p3/2B1P3/2NP1N1P/PPP2PP1/R1BQ1RK1 w - - 3 7",
          side: "w",
          demoSq: "c4",
          demoTargets: ["b3"],
          promptEn: "Retreat calmly to b3, keeping tension on e6 and f7.",
          promptAr: "تراجع بهدوء إلى b3 للحفاظ على ضغط القطر الطويل.",
          expected: "Bb3",
          reply: null,
          explainEn: "Grandmaster habit: always ask 'What is my opponent threatening next?' before moving.",
          explainAr: "عادة الأساتذة الكبار: اسأل دائماً «ماذا يخطط خصمي؟» قبل كل نقلة."
        }
      ]
    },
    {
      id: "mid_minority_attack",
      category: "middlegame",
      levelEn: "Middlegame · Structure",
      levelAr: "وسط اللعب · هيكل البيادق",
      titleEn: "Solidify the Pawn Chain",
      titleAr: "دعم سلسلة البيادق والسيطرة",
      descEn: "Maintain a strong central pawn chain while keeping your light-squared bishop active.",
      descAr: "حافظ على تماسك سلسلة البيادق المركزية وافتح طريق فيلك نحو الميدان.",
      xp: 45,
      steps: [
        {
          fen: "r2q1rk1/pp3ppp/2nbpn2/2pp4/2PP4/2N1PN2/PP3PPP/R1BQ1RK1 w - - 0 9",
          side: "w",
          demoSq: "b2",
          demoTargets: ["b3"],
          promptEn: "Prepare Bb2 to fianchetto your bishop onto the long diagonal with b3!",
          promptAr: "مهّد لتطوير الفيل على القطر الطويل بنقلة b3!",
          expected: "b3",
          reply: "cxd4",
          explainEn: "Recapture with exd4 — keep your central d4 outpost solid and open the e-file!",
          explainAr: "استعد ببيدق e3 لتحافظ على قوة الوسط وتفتح العمود e!"
        },
        {
          fen: "r2q1rk1/pp3ppp/2nbpn2/3p4/2Pp4/1PN1PN2/P4PPP/R1BQ1RK1 w - - 0 10",
          side: "w",
          demoSq: "e3",
          demoTargets: ["d4"],
          promptEn: "Recapture with exd4 to unleash your c1 bishop!",
          promptAr: "استعد ببيدق e3 على d4 لإطلاق فيل c1!",
          expected: "exd4",
          reply: null,
          explainEn: "Nice positional play! Pawn recaptures toward the center create open files and safe anchors.",
          explainAr: "أداء موضعي ممتاز! استعادة البيادق باتجاه الوسط تخلق أعمدة مفتوحة."
        }
      ]
    },
    {
      id: "mid_weak_squares",
      category: "middlegame",
      levelEn: "Middlegame · Maneuver",
      levelAr: "وسط اللعب · مناورة",
      titleEn: "Re-route & Build a Center",
      titleAr: "إعادة توجيه الحصان وتدعيم المركز",
      descEn: "In closed French-style chains, reinforce d4 with c3 and maneuver knights toward the kingside.",
      descAr: "في الوضعيات المغلقة عزّز بيدق d4 بـ c3 ووجّه حصانك نحو جناح الملك.",
      xp: 50,
      steps: [
        {
          fen: "r1bq1rk1/pp1nbppp/2p1p3/3pP3/3P4/2NB1N2/PPP2PPP/R2Q1RK1 w - - 0 9",
          side: "w",
          demoSq: "c3",
          demoTargets: ["e2"],
          promptEn: "Make room for c3! Reroute the c3 knight to e2 so you can reinforce d4.",
          promptAr: "أفسح المجال لبيدق c3! وجّه الحصان إلى e2 لتدعيم مربع d4.",
          expected: "Ne2",
          reply: "c5",
          explainEn: "Black hits d4 immediately! Lock down the chain with c3.",
          explainAr: "هاجم الأسود بيدق d4! ثبّت السلسلة الآن بنقلة c3."
        },
        {
          fen: "r1bq1rk1/pp1nbppp/4p3/2ppP3/3P4/3B1N2/PPP1NPPP/R2Q1RK1 w - - 0 10",
          side: "w",
          demoSq: "c2",
          demoTargets: ["c3"],
          promptEn: "Support your d4 pawn chain firmly with c3!",
          promptAr: "ادعم سلسلة البيادق بثبات عبر c3!",
          expected: "c3",
          reply: null,
          explainEn: "Textbook maneuvering! Now your knight can hop to f4 or g3 to target Black's kingside.",
          explainAr: "مناورة نموذجية! يمكن لحصانك الآن الانتقال إلى f4 أو g3 لمهاجمة الملك."
        }
      ]
    },
    {
      id: "mid_trade_when_ahead",
      category: "middlegame",
      levelEn: "Middlegame · Conversion",
      levelAr: "وسط اللعب · حسم الأفضلية",
      titleEn: "Contest & Simplify Open Files",
      titleAr: "منافسة الأعمدة المفتوحة والتبسيط",
      descEn: "Use rook centralization and timely trades to neutralize counterplay.",
      descAr: "استفد من مركزية القلاع والتبسيط المحسوب لإزالة فرص الخصم.",
      xp: 45,
      steps: [
        {
          fen: "r4rk1/ppp2ppp/3q4/3p4/3P4/3Q4/PPP2PPP/R4RK1 w - - 0 1",
          side: "w",
          demoSq: "f1",
          demoTargets: ["e1"],
          promptEn: "Seize the open e-file immediately with Rfe1!",
          promptAr: "سيطر على العمود المفتوح فوراً بنقلة Rfe1!",
          expected: "Rfe1",
          reply: "Rfe8",
          explainEn: "Trade off the opposing rook on e8 to simplify smoothly into an easier endgame.",
          explainAr: "بادل القلعة المنافسة لتبسيط الوضعية نحو نهاية أسهل."
        },
        {
          fen: "r3r1k1/ppp2ppp/3q4/3p4/3P4/3Q4/PPP2PPP/R3R1K1 w - - 2 2",
          side: "w",
          demoSq: "e1",
          demoTargets: ["e8"],
          promptEn: "Exchange rooks cleanly with Rxe8+!",
          promptAr: "بادل القلاع بـ Rxe8+!",
          expected: "Rxe8+",
          reply: "Rxe8",
          explainEn: "Solid technique: trading removes tactical tricks when converting or defending.",
          explainAr: "أسلوب متين: التبسيط السليم يقلل التعقيدات والمفاجآت التكتيكية."
        }
      ]
    },
    {
      id: "mid_centralize_queen",
      category: "middlegame",
      levelEn: "Middlegame · Coordination",
      levelAr: "وسط اللعب · تناسق القطع",
      titleEn: "Trade the Active Bishop",
      titleAr: "تحييد فيل الخصم النشط",
      descEn: "Challenge the opponent's strongest attacking bishop while opening the f-file for your rook.",
      descAr: "تحدَّ أقوى فيل مهاجم لدى الخصم مع فتح عمود f لقلعتك.",
      xp: 45,
      steps: [
        {
          fen: "r2q1rk1/ppp2ppp/2n2n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1 w - - 0 7",
          side: "w",
          demoSq: "c1",
          demoTargets: ["e3"],
          promptEn: "Neutralize Black's pressure on f2 by challenging their c5 Bishop with Be3!",
          promptAr: "أزل ضغط الأسود على f2 بتحدي فيل c5 بنقلة Be3!",
          expected: "Be3",
          reply: "Bxe3",
          explainEn: "Recapture with the f-pawn — your f-file opens straight onto f7 for your Rook!",
          explainAr: "استعد ببيدق f — سيُفتح عمود f لقلعتك ضد مربع f7 مباشرة!"
        },
        {
          fen: "r2q1rk1/ppp2ppp/2n2n2/4p3/2B1P3/2NPbN2/PPP2PPP/R2Q1RK1 w - - 0 8",
          side: "w",
          demoSq: "f2",
          demoTargets: ["e3"],
          promptEn: "Recapture with fxe3 to activate your Rook along the half-open f-file!",
          promptAr: "استعد ببيدق f2 لتنشيط قلعتك على العمود شبه المفتوح!",
          expected: "fxe3",
          reply: null,
          explainEn: "Don't fear 'doubled' pawns when they reinforce the center and open an attacking file for your Rook.",
          explainAr: "لا تخف من البيادق المزدوجة عندما تدعم الوسط وتفتح عموداً للهجوم!"
        }
      ]
    },
    {
      id: "mid_king_safety",
      category: "middlegame",
      levelEn: "Middlegame · King Safety",
      levelAr: "وسط اللعب · أمان الملك",
      titleEn: "Castle Early & Lock the Center",
      titleAr: "التبييت المبكر وتأمين الوسط",
      descEn: "Get your King out of the center first, then reinforce your e4 pawn smoothly.",
      descAr: "أبعد ملكك عن وسط الرقعة مبكراً ثم ادعم بيدق e4 بثبات.",
      xp: 40,
      steps: [
        {
          fen: "r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4",
          side: "w",
          demoSq: "e1",
          demoTargets: ["g1"],
          promptEn: "Before pushing more pawns, tuck your King into safety with O-O!",
          promptAr: "قبل تحريك المزيد من البيادق، أمّن ملكك بالتبييت O-O!",
          expected: "O-O",
          reply: "O-O",
          explainEn: "Now stabilize your center with d3 so your c1 bishop joins the game!",
          explainAr: "الآن ثبّت الوسط بنقلة d3 ليدخل فيلك c1 إلى المعركة!"
        },
        {
          fen: "r1bq1rk1/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 w - - 6 5",
          side: "w",
          demoSq: "d2",
          demoTargets: ["d3"],
          promptEn: "Play d3 to defend e4 and open the diagonal for your dark-squared bishop.",
          promptAr: "العب d3 لحماية e4 وفتح قطر الفيل.",
          expected: "d3",
          reply: null,
          explainEn: "Rock-solid opening-to-middlegame transition: safe King, protected center, free bishops!",
          explainAr: "انتقال مثالي من الافتتاح إلى وسط اللعب: ملك آمن، وسط محمي، وفيلة نشطة!"
        }
      ]
    },

    /* === ENDGAMES (+6) === */
    {
      id: "endgame_queen_mate",
      category: "endgame",
      levelEn: "Endgame · Essential Mate",
      levelAr: "النهايات · كش مات أساسي",
      titleEn: "Queen & King Checkmate",
      titleAr: "كش مات بالوزير والملك",
      descEn: "Deliver the decisive kiss-of-death mate with your King supporting the Queen.",
      descAr: "نفّذ كش مات الوزير المدعوم بالملك دون الوقوع في مأزق التعادل (Stalemate).",
      xp: 40,
      steps: [
        {
          fen: "7k/5Q2/5K2/8/8/8/8/8 w - - 0 1",
          side: "w",
          demoSq: "f7",
          demoTargets: ["g7"],
          promptEn: "Your King guards g7! Slide the Queen right in front of the Black King for checkmate.",
          promptAr: "ملكك يحمي مربع g7! قرّب الوزير أمام ملك الأسود لتحقيق كش مات.",
          expected: "Qg7#",
          reply: null,
          explainEn: "Clean! Always double-check it's CHECK before stepping in so you never stalemate.",
          explainAr: "رائع! تأكد دائماً أن النقلة كش ملك لتفادي التعادل بالخنق."
        }
      ]
    },
    {
      id: "endgame_philidor",
      category: "endgame",
      levelEn: "Endgame · Defense",
      levelAr: "النهايات · دفاع",
      titleEn: "Active King & Rook Recapture",
      titleAr: "نشاط الملك في نهايات القلاع",
      descEn: "In rook endings, keep your King active and stop enemy infiltration quickly.",
      descAr: "في نهايات القلاع استخدم ملكك بفاعلية لإيقاف اختراق الخصم.",
      xp: 50,
      steps: [
        {
          fen: "8/4k3/4R3/4p3/8/8/4K3/4r3 b - - 0 1",
          side: "b",
          demoSq: "e7",
          demoTargets: ["e6"],
          promptEn: "White sacrificed blindly on e6! Capture the hanging Rook with your King (Kxe6).",
          promptAr: "أخطأ الأبيض باللعب على e6! التقط القلعة بملكك فوراً (Kxe6).",
          expected: "Kxe6",
          reply: null,
          explainEn: "Active kings decide rook endgames — grab checks and loose pieces immediately!",
          explainAr: "نشاط الملك يحسم نهايات القلاع — التقط القطع المكشوفة فوراً!"
        }
      ]
    },
    {
      id: "endgame_passed_pawn",
      category: "endgame",
      levelEn: "Endgame · Conversion",
      levelAr: "النهايات · ترقية البيدق",
      titleEn: "Promote & Centralize the Queen",
      titleAr: "الترقية والسيطرة بالوزير",
      descEn: "Promote your passed pawn cleanly, then give a centralizing check to dominate the board.",
      descAr: "رقِّ بيدقك السالك ثم وجّه كش ملك يضع الوزير في وسط الرقعة.",
      xp: 45,
      steps: [
        {
          fen: "8/1P3k2/8/8/8/8/6P1/6K1 w - - 0 1",
          side: "w",
          demoSq: "b7",
          demoTargets: ["b8"],
          promptEn: "Black's king is far too late! Push to b8 and promote to a Queen (b8=Q).",
          promptAr: "ملك الأسود بعيد جداً! ادفع البيدق إلى b8 ورقِّه إلى وزير!",
          expected: "b8=Q",
          reply: "Kf6",
          explainEn: "Now check with Qf4+ to activate your Queen and shield your kingside pawns!",
          explainAr: "الآن وجّه كشاً بـ Qf4+ لتفعيل الوزير وحماية بيادقك!"
        },
        {
          fen: "1Q6/8/5k2/8/8/8/6P1/6K1 w - - 1 2",
          side: "w",
          demoSq: "b8",
          demoTargets: ["f4"],
          promptEn: "Centralize your new Queen with Qf4+!",
          promptAr: "مركِز وزيرك الجديد بكش ملك على f4!",
          expected: "Qf4+",
          reply: null,
          explainEn: "Perfect conversion! An active Queen cuts off the enemy King and ends the game fast.",
          explainAr: "حسم مثالي! الوزير النشط يقطع طريق الملك المنافس ويحسم المباراة بسرعة."
        }
      ]
    },
    {
      id: "endgame_rook_behind",
      category: "endgame",
      levelEn: "Endgame · Tarrasch's Rule",
      levelAr: "النهايات · قاعدة تاراش",
      titleEn: "Rook Behind the Passed Pawn",
      titleAr: "القلعة خلف البيدق السالك",
      descEn: "Back up your passed pawn from behind so promotion arrives with deadly force.",
      descAr: "ضع القلعة خلف بيدقك السالك لتهيئ ترقية قاتلة في الصف الأخير.",
      xp: 50,
      steps: [
        {
          fen: "6k1/1P6/6K1/8/8/8/8/1R6 w - - 0 1",
          side: "w",
          demoSq: "b7",
          demoTargets: ["b8"],
          promptEn: "Your Rook defends b8 from behind! Promote straight into checkmate (b8=Q#).",
          promptAr: "قلعتك تحمي مربع b8 من الخلف! رقِّ البيدق مباشرة إلى كش مات (b8=Q#)!",
          expected: "b8=Q#",
          reply: null,
          explainEn: "Tarrasch's Rule in action: Rooks belong BEHIND passed pawns—yours and your opponent's!",
          explainAr: "قاعدة تاراش الذهبية: القلعة مكانها خلف البيدق السالك سواء كان لك أو لخصمك!"
        }
      ]
    },
    {
      id: "endgame_active_king",
      category: "endgame",
      levelEn: "Endgame · Fundamentals",
      levelAr: "النهايات · أساسيات",
      titleEn: "Sprint Your King to the Center",
      titleAr: "إيقاظ الملك نحو الوسط في النهايات",
      descEn: "Once queens leave the board, your King becomes a powerful fighting piece—centralize immediately!",
      descAr: "عند اختفاء الوزراء يتحول الملك إلى مقاتل رئيسي — أسرع به إلى الوسط!",
      xp: 45,
      steps: [
        {
          fen: "8/5ppp/8/4k3/8/4P3/5PPP/6K1 w - - 0 1",
          side: "w",
          demoSq: "g1",
          demoTargets: ["f1"],
          promptEn: "Black's King is already dominating the center! Begin marching immediately with Kf1.",
          promptAr: "ملك الأسود يتقدم نحو الوسط! ابدأ السباق فوراً بنقلة Kf1.",
          expected: "Kf1",
          reply: "Kd5",
          explainEn: "Keep marching straight to e2 toward the center squares!",
          explainAr: "واصل التقدم مباشرة نحو e2 ومربعات الوسط!"
        },
        {
          fen: "8/5ppp/8/3k4/8/4P3/5PPP/5K2 w - - 2 2",
          side: "w",
          demoSq: "f1",
          demoTargets: ["e2"],
          promptEn: "Step into e2 to contest the center!",
          promptAr: "تقدّم إلى e2 لمنافسة السيطرة على الوسط!",
          expected: "Ke2",
          reply: null,
          explainEn: "Remember: in the endgame, an idle King loses pawns and games.",
          explainAr: "تذكّر: في النهايات، الملك الكسول يخسر البيادق والمباراة."
        }
      ]
    },
    {
      id: "endgame_opposition_win",
      category: "endgame",
      levelEn: "Endgame · Opposition",
      levelAr: "النهايات · المقابلة",
      titleEn: "Winning King & Pawn Opposition",
      titleAr: "الفوز بالمقابلة في نهاية الملك والبيدق",
      descEn: "Keep your King ahead of your pawn and push decisively when seizing the key squares.",
      descAr: "ابقَ بملكك أمام البيدق ثم ادفع البيدق في التوقيت الدقيق لفرض الترقية.",
      xp: 55,
      steps: [
        {
          fen: "4k3/8/4K3/4P3/8/8/8/8 w - - 0 1",
          side: "w",
          demoSq: "e6",
          demoTargets: ["d6"],
          promptEn: "Step sideways to d6 to keep the opposition and prepare e6!",
          promptAr: "تحرّك جانبياً إلى d6 للحفاظ على التفوق والتمهيد لدفعة e6!",
          expected: "Kd6",
          reply: "Kd8",
          explainEn: "Now push e6! Because your King is ahead, Black cannot block the promotion.",
          explainAr: "الآن ادفع e6! طالما ملكك متقدم فلن يستطيع الأسود إيقاف الترقية."
        },
        {
          fen: "3k4/8/3K4/4P3/8/8/8/8 w - - 2 2",
          side: "w",
          demoSq: "e5",
          demoTargets: ["e6"],
          promptEn: "Advance the pawn to e6 with total control!",
          promptAr: "ادفع البيدق إلى e6 مع سيطرة كاملة على مربع الترقية!",
          expected: "e6",
          reply: "Ke8",
          explainEn: "After e6 Ke8 e7 Kf7 Kd7 promotes cleanly! Key squares win every King + Pawn ending.",
          explainAr: "ممتاز! بعد e7 ثم Kd7 تصبح الترقية مضمونة تماماً."
        }
      ]
    }
  ];

  /* ---------- Chess.com-style "Tricky" (!?) Practical Threat Detector ---------- */
  function isTrickyMove({
    prevFen,
    mv,
    moverBefore = 0,
    moverAfter = 0,
    cpLoss = 0,
    matched = false,
    isBook = false,
    isSacrifice = false,
    isMiss = false,
    oppElo = 1200,
    ChessCtor = null
  } = {}) {
    if (!prevFen || !mv || isBook || isSacrifice || isMiss || matched) return false;
    const C = ChessCtor || (typeof Chess !== "undefined" ? Chess : null);
    if (!C) return false;

    const rating = Number(oppElo) || 1200;
    const maxCpLoss = rating <= 1200 ? 175 : rating <= 1800 ? 155 : 130;
    if (cpLoss < 20 || cpLoss > maxCpLoss) return false;
    if (moverAfter < -280 || moverBefore < -360) return false;

    const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
    const pcVal = VAL[mv.piece] || 0;
    const capVal = mv.captured ? (VAL[mv.captured] || 0) : 0;

    try {
      const post = new C(prevFen);
      const played = post.move({ from: mv.from, to: mv.to, promotion: mv.promotion });
      if (!played) return false;

      const oppMoves = post.moves({ verbose: true });
      const attackersOnTarget = oppMoves.filter(m => m.to === played.to && m.captured);
      const cheapestAtt = attackersOnTarget.reduce((min, m) => Math.min(min, VAL[m.piece] || 9), 99);

      // 1. Speculative practical sacrifice onto a defended/attacked square (not a simple equal recapture)
      const isSpeculativeSac = pcVal >= 3 && attackersOnTarget.length > 0 && (pcVal - capVal >= 2 || cheapestAtt < pcVal) && moverAfter >= -160;

      // Flip turn to inspect immediate practical threats created by the move
      const parts = post.fen().split(" ");
      parts[1] = played.color;
      parts[3] = "-";
      const threatPos = new C(parts.join(" "));
      let threatMoves = [];
      try { threatMoves = threatPos.moves({ verbose: true }); } catch {}

      let givesMateThreat = false;
      let heavyAttacks = 0;
      let attackedTargets = new Set();
      for (const tm of threatMoves) {
        if (tm.san.includes("#")) { givesMateThreat = true; break; }
        if (tm.from === played.to && tm.captured) {
          const targetVal = VAL[tm.captured] || 0;
          if (targetVal >= Math.max(3, pcVal) || (targetVal >= 3 && !oppMoves.some(om => om.to === tm.to))) {
            attackedTargets.add(tm.to);
          }
        }
        if (tm.captured && (VAL[tm.captured] || 0) >= 5 && (VAL[tm.captured] || 0) > (VAL[tm.piece] || 0)) {
          heavyAttacks++;
        }
      }

      const givesCheck = played.san.includes("+");
      const createsForkOrDoubleThreat = attackedTargets.size >= 2 || (givesCheck && attackedTargets.size >= 1);
      const aggressiveQueenOrRookThreat = heavyAttacks > 0 && !(played.captured && pcVal === capVal);

      // Avoid tagging simple passive backward retreats or routine pawn recaptures
      const fromRank = Number(played.from[1]), toRank = Number(played.to[1]);
      const forwardPush = played.color === "w" ? toRank >= fromRank : toRank <= fromRank;
      if (!forwardPush && !givesCheck && !givesMateThreat && !createsForkOrDoubleThreat) return false;

      return Boolean(
        isSpeculativeSac ||
        givesMateThreat ||
        createsForkOrDoubleThreat ||
        (givesCheck && pcVal >= 3 && cpLoss <= maxCpLoss - 10) ||
        aggressiveQueenOrRookThreat
      );
    } catch {
      return false;
    }
  }

  function computeProfileAnalytics(games, lessonsDoneIds, detectOpeningFn) {
    const list = Array.isArray(games) ? games : [];
    const white = { played: 0, wins: 0, draws: 0, losses: 0, winRate: 0 };
    const black = { played: 0, wins: 0, draws: 0, losses: 0, winRate: 0 };
    const byMode = { play: 0, train: 0, coach: 0, online: 0, local2p: 0 };
    const openingsMap = new Map();

    for (const g of list) {
      if (!g) continue;
      const col = g.humanColor === "b" ? black : white;
      const dMode = g.displayMode === "local2p" ? "local2p" : (g.mode || "play");
      if (byMode[dMode] !== undefined) byMode[dMode]++;

      // Exclude pass-and-play neutral matches from individual White/Black personal win-rate skew unless counted separately
      if (dMode !== "local2p") {
        col.played++;
        if (g.result === "win") col.wins++;
        else if (g.result === "draw") col.draws++;
        else col.losses++;
      }

      if (typeof detectOpeningFn === "function" && g.pgn) {
        const sans = String(g.pgn)
          .replace(/\{[^}]*\}/g, " ")
          .replace(/\[[^\]]*\]/g, " ")
          .replace(/\d+\.+/g, " ")
          .replace(/\b(1-0|0-1|1\/2-1\/2|\*)\b/g, " ")
          .trim()
          .split(/\s+/)
          .filter(Boolean);
        const opName = detectOpeningFn(sans);
        if (opName && opName !== "Starting Position") {
          const cur = openingsMap.get(opName) || { name: opName, played: 0, wins: 0, draws: 0, losses: 0 };
          cur.played++;
          if (dMode !== "local2p") {
            if (g.result === "win") cur.wins++;
            else if (g.result === "draw") cur.draws++;
            else cur.losses++;
          }
          openingsMap.set(opName, cur);
        }
      }
    }

    white.winRate = white.played ? Math.round((white.wins / white.played) * 100) : 0;
    black.winRate = black.played ? Math.round((black.wins / black.played) * 100) : 0;

    const topOpenings = [...openingsMap.values()]
      .sort((a, b) => b.played - a.played || b.wins - a.wins)
      .slice(0, 5)
      .map(o => {
        const decided = o.wins + o.draws + o.losses;
        return { ...o, winRate: decided ? Math.round((o.wins / decided) * 100) : 0 };
      });

    return {
      totalGames: list.length,
      white,
      black,
      byMode,
      lessonsDone: Array.isArray(lessonsDoneIds) ? lessonsDoneIds.length : 0,
      lessonsTotal: CLEAN_LESSONS.length,
      topOpenings
    };
  }

  /* ---------- Online Auth Gate, Post-Login Onboarding & Replay Acceleration ---------- */
  function canPlayOnline(user) {
    const hasUid = Boolean(user && typeof user.uid === "string" && user.uid.trim().length > 0);
    return {
      allowed: hasUid,
      reason: hasUid ? "ok" : "auth_required"
    };
  }

  function hasEstablishedCloudProfile(cloud) {
    if (!cloud || typeof cloud !== "object") return false;
    const onlineGames = (Number(cloud.bulletGames) || 0) + (Number(cloud.blitzGames) || 0) + (Number(cloud.rapidGames) || 0);
    const botElo = Number(cloud.botElo) || 800;
    const wonBots = Number(cloud.wonBots) || 0;
    return onlineGames > 0 || wonBots > 0 || botElo !== 800 || Boolean(cloud.bio) || Boolean(cloud.country) || Boolean(cloud.avatar);
  }

  function shouldTriggerOnboarding({ user, cloudProfile = null, onboardedUids = {}, justLoggedIn = false } = {}) {
    if (!user || typeof user.uid !== "string" || !user.uid.trim()) return false;
    const uid = user.uid.trim();
    if (onboardedUids && onboardedUids[uid] === true) return false;
    if (justLoggedIn) return true;
    return !hasEstablishedCloudProfile(cloudProfile);
  }

  function getFastForwardDelayMs(stepCount = 0) {
    const step = Math.max(0, Number(stepCount) || 0);
    return Math.max(55, Math.round(185 * Math.pow(0.84, step)));
  }

  /* ---------- Clock Start Rules & Online Matchmaking Helpers ---------- */
  function isClockActiveForMatch({ tcMinutes = 0, ended = null, gameOver = false, plyCount = 0, mode = "play", onlineStatus = null } = {}) {
    if (!Number(tcMinutes) || tcMinutes <= 0) return false;
    if (ended || gameOver) return false;
    if (mode === "puzzle" || mode === "analyze" || mode === "lesson") return false;
    if (mode === "online" && onlineStatus !== "playing") return false;
    // Standard live chess rule: clocks do not tick during Move 1 (ply 0 or ply 1);
    // counting begins only after both White and Black have made their first move (ply >= 2).
    return Number(plyCount) >= 2;
  }

  function shouldApplyMoveIncrement({ tcMinutes = 0, tcIncrement = 0, plyCountBeforeMove = 0, mode = "play" } = {}) {
    if (!Number(tcMinutes) || tcMinutes <= 0 || !Number(tcIncrement) || tcIncrement <= 0) return false;
    if (mode === "puzzle" || mode === "analyze" || mode === "lesson") return false;
    // Only add increment once clocks have actually started (ply >= 2 before the move, i.e., Move 2 onward).
    return Number(plyCountBeforeMove) >= 2;
  }

  function shouldHideOpponentPiecesInOnline({ mode = "play", onlineStatus = null } = {}) {
    return mode === "online" && onlineStatus !== "playing" && onlineStatus !== "ended";
  }

  function areMatchSidesCompatible(sideA = "r", sideB = "r") {
    const a = (sideA === "w" || sideA === "b") ? sideA : "r";
    const b = (sideB === "w" || sideB === "b") ? sideB : "r";
    if (a === "r" || b === "r") return true;
    return a !== b;
  }

  function resolveOnlineWaitingSide(preferredSide = "r") {
    return preferredSide === "b" ? "b" : "w";
  }

  function shouldShowWelcomeGate({ user = null, authReady = false, guestDismissed = false, isOnboarding = false, searchParams = "" } = {}) {
    if (!authReady) return false;
    if (user && typeof user.uid === "string" && user.uid.trim().length > 0) return false;
    if (isOnboarding || String(searchParams || "").includes("onboarding=1")) return false;
    return !guestDismissed;
  }

  function mergeOnlineLeaderboard(serverList = [], cloudList = [], cat = "blitz") {
    const safeCat = (cat === "bullet" || cat === "rapid") ? cat : "blitz";
    const byKey = new Map();
    const ingest = (item, isCloud) => {
      if (!item || typeof item !== "object") return;
      const uid = typeof item.uid === "string" ? item.uid.trim() : "";
      const name = String(item.name || item.displayName || "Player").trim().slice(0, 32) || "Player";
      const elo = isCloud ? Number(item[safeCat]) : Number(item.elo);
      const catGames = isCloud ? (Number(item[safeCat + "Games"]) || 0) : (Number(item.catGames) || 0);
      const games = Number(item.games) || catGames;
      if (!Number.isFinite(elo) || (catGames <= 0 && elo === 800)) return;
      const key = uid ? `uid:${uid}` : `name:${name.toLowerCase()}`;
      const existing = byKey.get(key);
      const candidate = {
        uid,
        name,
        country: typeof item.country === "string" ? item.country.slice(0, 12) : "",
        elo: Math.max(100, Math.min(3500, Math.round(elo))),
        catGames: Math.max(0, Math.round(catGames)),
        provisional: catGames < 4,
        games: Math.max(0, Math.round(games)),
        verified: Boolean(item.verified)
      };
      if (!existing || candidate.catGames > existing.catGames || (candidate.catGames === existing.catGames && candidate.elo > existing.elo)) {
        byKey.set(key, candidate);
      }
    };
    (Array.isArray(cloudList) ? cloudList : []).forEach(x => ingest(x, true));
    (Array.isArray(serverList) ? serverList : []).forEach(x => ingest(x, false));
    return [...byKey.values()]
      .sort((a, b) => {
        const aEst = a.catGames >= 4 ? 1 : 0;
        const bEst = b.catGames >= 4 ? 1 : 0;
        if (bEst !== aEst) return bEst - aEst;
        return b.elo - a.elo || b.catGames - a.catGames;
      })
      .slice(0, 15);
  }

  /* ---------- Calibrated Real-Elo Bot Engine & Move Selector ---------- */
  function getCalibratedBotProfile(bot = {}) {
    const elo = Math.max(400, Math.min(3190, Number(bot?.e ?? bot?.elo ?? 1500) || 1500));
    if (elo <= 550) {
      return { mode: "multipv", elo, depth: 2, multipv: 8, maxDrop: 340, temp: 195, blunder: 0.25, spotMate: 0.58, tactLock: 9999, ms: Number(bot?.ms) || 260 };
    }
    if (elo <= 950) {
      return { mode: "multipv", elo, depth: 3, multipv: 6, maxDrop: 170, temp: 92, blunder: 0.11, spotMate: 0.85, tactLock: 350, ms: Number(bot?.ms) || 320 };
    }
    if (elo <= 1250) {
      return { mode: "multipv", elo, depth: 5, multipv: 4, maxDrop: 85, temp: 42, blunder: 0.035, spotMate: 0.96, tactLock: 180, ms: Number(bot?.ms) || 400 };
    }
    if (elo <= 1650) {
      return { mode: "multipv", elo, depth: 7, multipv: 4, maxDrop: 44, temp: 20, blunder: 0.01, spotMate: 0.99, tactLock: 85, ms: Number(bot?.ms) || 720 };
    }
    if (elo <= 1960) {
      return { mode: "multipv", elo, depth: 8, multipv: 3, maxDrop: 24, temp: 10, blunder: 0, spotMate: 1, tactLock: 42, ms: Number(bot?.ms) || 980 };
    }
    if (elo <= 2120) {
      return { mode: "multipv", elo, depth: 9, multipv: 3, maxDrop: 16, temp: 7, blunder: 0, spotMate: 1, tactLock: 32, ms: Number(bot?.ms) || 1140 };
    }
    if (elo < 2600) {
      return { mode: "multipv", elo, depth: 9, multipv: 3, maxDrop: 12, temp: 5, blunder: 0, spotMate: 1, tactLock: 24, ms: Number(bot?.ms) || 1350 };
    }
    return {
      mode: "full",
      elo,
      multipv: 1,
      uciLimitStrength: false,
      ms: Math.max(1500, Number(bot?.ms) || 1950)
    };
  }

  function pickCalibratedCandidate(candsInput, bot = {}, rng = Math.random) {
    const rawList = candsInput instanceof Map
      ? [...candsInput.values()]
      : (Array.isArray(candsInput) ? candsInput : []);
    const list = rawList.filter(x => x && x.move && Number.isFinite(Number(x.cp))).sort((a, b) => b.cp - a.cp);
    if (!list.length) return null;
    if (list.length === 1) return list[0].move;

    const prof = (bot && bot.mode && typeof bot.tactLock === "number") ? bot : getCalibratedBotProfile(bot);
    const bestCp = list[0].cp;
    const secondCp = list[1].cp;
    const gap = bestCp - secondCp;

    if (bestCp >= 9000) {
      const spot = prof.spotMate ?? 0.99;
      if (spot >= 1 || rng() < spot) return list[0].move;
    }

    if (gap >= (prof.tactLock ?? 60)) {
      return list[0].move;
    }

    if (bestCp >= 350 && prof.elo >= 800 && rng() < (prof.elo >= 1500 ? 0.94 : 0.72)) {
      return list[0].move;
    }

    const blunderRate = Math.max(0, Number(prof.blunder) || 0);
    if (blunderRate > 0 && rng() < blunderRate) {
      const maxBlunderDrop = prof.elo <= 550 ? 620 : prof.elo <= 950 ? 380 : 240;
      const weak = list.filter(x => (bestCp - x.cp) >= 70 && (bestCp - x.cp) <= maxBlunderDrop);
      if (weak.length) return weak[Math.floor(rng() * weak.length)].move;
      const alt = list.slice(1);
      return alt[Math.floor(rng() * alt.length)].move;
    }

    const maxDrop = Math.max(1, Number(prof.maxDrop) || 18);
    let pool = list.filter(x => (bestCp - x.cp) <= maxDrop);
    if (prof.elo >= 1500) {
      const safe = pool.filter(x => !(bestCp >= -50 && x.cp <= -140));
      if (safe.length) pool = safe;
    }
    if (!pool.length) return list[0].move;
    if (pool.length === 1) return pool[0].move;

    const temp = Math.max(1, Number(prof.temp) || 10);
    const weights = pool.map(x => Math.exp(-(bestCp - x.cp) / temp));
    const sum = weights.reduce((a, c) => a + c, 0);
    let r = rng() * sum;
    for (let i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) return pool[i].move;
    }
    return pool[0].move;
  }

  /* ---------- Win-Probability Game Review Classification & Sacrifice Detector ---------- */
  function computeWinProb(cp = 0) {
    const val = Math.max(-2500, Math.min(2500, Number(cp) || 0));
    return 1 / (1 + Math.exp(-0.00368208 * val));
  }

  function isPieceSacrificeMove({ prevFen, mv, moverBefore = 0, moverAfter = 0, cpLoss = 0, matched = false, ChessCtor = null, VAL = null } = {}) {
    if (!mv || !prevFen || !ChessCtor) return false;
    const valMap = VAL || { p: 1, n: 3, b: 3, r: 5, q: 9 };
    const capVal = mv.captured ? (valMap[mv.captured] || 0) : 0;
    const pcVal = valMap[mv.piece] || 0;
    if (mv.piece === "p") return false;
    if (moverBefore > 520 || moverAfter < -30 || cpLoss > 25) return false;
    if (!matched && cpLoss > 18) return false;
    try {
      const after = new ChessCtor(prevFen);
      const played = after.move({ from: mv.from, to: mv.to, promotion: mv.promotion });
      if (!played) return false;

      // 1. Direct destination sacrifice onto mv.to
      const oppCaps = after.moves({ verbose: true }).filter(x => x.to === mv.to && x.captured);
      if (oppCaps.length) {
        oppCaps.sort((a, b) => (valMap[a.piece] || 9) - (valMap[b.piece] || 9));
        const cheapest = oppCaps[0];
        const netRisk = pcVal - capVal;
        const isForcingKingSac = Boolean(mv.san && mv.san.includes("+") && cheapest.piece === "k");
        if (isForcingKingSac) return true;
        if (netRisk >= 2 || (valMap[cheapest.piece] || 9) < pcVal) {
          const branch = new ChessCtor(after.fen());
          branch.move(cheapest);
          const recaps = branch.moves({ verbose: true }).filter(x => x.to === mv.to && x.captured);
          const maxRecap = recaps.reduce((mx, r) => Math.max(mx, valMap[r.captured] || 0), 0);
          if (netRisk >= 2 && maxRecap < netRisk) return true;
        }
      }

      // 2. Deflection / counter-attacking sacrifice: leaves another valuable piece (>= 3) cleanly hanging
      if ((matched || cpLoss <= 12) && moverAfter >= -20 && !mv.san?.includes("#")) {
        const oppAllCaps = after.moves({ verbose: true }).filter(x => x.captured && x.to !== mv.to);
        for (const oc of oppAllCaps) {
          const hungVal = valMap[oc.captured] || 0;
          const attVal = valMap[oc.piece] || 9;
          if (hungVal < 3) continue;
          if (attVal >= hungVal && capVal >= hungVal) continue;
          const b2 = new ChessCtor(after.fen());
          b2.move(oc);
          const recaps = b2.moves({ verbose: true }).filter(r => r.to === oc.to && r.captured);
          const maxRecap = recaps.reduce((mx, r) => Math.max(mx, valMap[r.captured] || 0), 0);
          if (hungVal - maxRecap >= 2) return true;
        }
      }
      return false;
    } catch {
      return false;
    }
  }

  function evaluateReviewMove({
    cpLoss = 0,
    beforeMoverCp = 0,
    afterMoverCp = 0,
    matchedBest = false,
    isSacrifice = false,
    isGreat = false,
    isBook = false,
    isMiss = false,
    isTricky = false,
    isCheckmate = false
  } = {}) {
    const loss = Math.max(0, Number(cpLoss) || 0);
    const beforeCp = Number(beforeMoverCp) || 0;
    const afterCp = Number(afterMoverCp) || 0;
    const wpBefore = computeWinProb(beforeCp);
    const wpAfter = computeWinProb(afterCp);
    const wpLoss = matchedBest ? 0 : Math.max(0, wpBefore - wpAfter);

    if (isBook && loss <= 35) return { code: "book", label: "Book", sym: "B", cls: "b-book", wpLoss };
    if (isSacrifice && loss <= 25 && afterCp >= -30) return { code: "bril", label: "Brilliant", sym: "!!", cls: "b-bril", wpLoss };
    if (isGreat && loss <= 12) return { code: "great", label: "Great", sym: "!", cls: "b-great", wpLoss };
    if (matchedBest || loss <= 12) return { code: "best", label: "Best", sym: "★", cls: "b-best", wpLoss };
    if (isTricky && loss > 12 && loss <= 175 && wpLoss < 0.14) return { code: "tricky", label: "Tricky", sym: "!?", cls: "b-tricky", wpLoss };

    const missedMateToNonWin = beforeCp >= 9000 && afterCp < 450;
    const isBlunder = !isCheckmate && (
      (wpLoss >= 0.20 && afterCp < 450) ||
      (beforeCp >= -150 && afterCp <= -120 && loss >= 210) ||
      missedMateToNonWin ||
      (loss >= 320 && afterCp < 450)
    );
    if (isBlunder) return { code: "blun", label: "Blunder", sym: "??", cls: "b-blun", wpLoss };

    const autoMiss = !isCheckmate && (
      isMiss ||
      (beforeCp >= 9000 && afterCp >= 200) ||
      (beforeCp >= 200 && afterCp >= -60 && afterCp <= 115 && loss >= 120)
    );
    if (autoMiss && loss <= 420) return { code: "miss", label: "Miss", sym: "✕", cls: "b-miss", wpLoss };

    if (wpLoss >= 0.10 || (loss >= 120 && afterCp < 500)) {
      return { code: "mist", label: "Mistake", sym: "?", cls: "b-mist", wpLoss };
    }
    if (wpLoss >= 0.045 || (loss >= 55 && afterCp < 550)) {
      return { code: "inac", label: "Inaccuracy", sym: "?!", cls: "b-inac", wpLoss };
    }
    if (loss <= 35) return { code: "exc", label: "Excellent", sym: "+", cls: "b-exc", wpLoss };
    return { code: "good", label: "Good", sym: "✓", cls: "b-good", wpLoss };
  }

  /* ---------- WDL Estimator ---------- */
  function estimateWdlFromCp(cpWhite = 0) {
    const val = Math.max(-2500, Math.min(2500, Number(cpWhite) || 0));
    const winProb = (s) => 1 / (1 + Math.exp(-0.00368208 * s));
    const pW = winProb(val - 120);
    const pL = winProb(-val - 120);
    let w = Math.round(pW * 100);
    let l = Math.round(pL * 100);
    let d = 100 - w - l;
    if (d < 0) {
      if (w >= l) w += d;
      else l += d;
      d = 0;
    }
    return { w, d, l };
  }

  /* ---------- Account Isolation & Auth Helpers ---------- */
  function isSafeAvatarUrl(raw) {
    if (typeof raw !== "string") return false;
    const val = raw.trim();
    if (!val) return false;
    if (/^preset:[a-z0-9_-]{1,24}$/i.test(val)) return true;
    if (/^\/assets\/[a-z0-9_./-]{1,120}\.(png|jpe?g|webp)$/i.test(val) && !val.includes("..")) return true;
    if (/^https:\/\/lh[0-9a-z-]*\.googleusercontent\.com\/[A-Za-z0-9_./=-]{4,300}$/i.test(val)) return true;
    if (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]{10,64000}$/.test(val)) return true;
    return false;
  }

  function resolveAccountSwitchAction({ prevUid = null, nextUid = null, nextVerified = false, lastHandledKey = "" } = {}) {
    const cleanPrev = typeof prevUid === "string" && prevUid.trim() ? prevUid.trim() : null;
    const cleanNext = typeof nextUid === "string" && nextUid.trim() ? nextUid.trim() : null;
    const verifiedFlag = cleanNext ? (nextVerified ? "1" : "0") : "0";
    const key = `${cleanNext || "guest"}:${verifiedFlag}`;
    if (lastHandledKey && lastHandledKey === key && cleanPrev === cleanNext) {
      return { action: "skip", key, switchedAccount: false };
    }
    if (!cleanNext) {
      return { action: "signout", key, switchedAccount: Boolean(cleanPrev) };
    }
    if (cleanPrev !== cleanNext) {
      return { action: "switch", key, switchedAccount: true };
    }
    return { action: "verifyChange", key, switchedAccount: false };
  }

  function mergeCloudProfileForAccount({ baseState = {}, cloudProfile = null, user = null, hasPendingLocalEdit = false } = {}) {
    const out = { ...baseState };
    const safeUserPhoto = isSafeAvatarUrl(user?.photoURL || "") ? String(user.photoURL).trim() : "";
    const fallbackName = String(user?.displayName || user?.email?.split("@")[0] || "Chessium Player").trim().slice(0, 32) || "Chessium Player";

    if (cloudProfile && typeof cloudProfile === "object") {
      // Authoritative identity fields: never let stale local/previous-account identity override this account's cloud profile
      if (!hasPendingLocalEdit) {
        out.avatar = isSafeAvatarUrl(cloudProfile.avatar) ? String(cloudProfile.avatar).trim() : "";
        out.nick = (typeof cloudProfile.displayName === "string" && cloudProfile.displayName.trim())
          ? cloudProfile.displayName.trim().slice(0, 32)
          : fallbackName;
        out.bio = typeof cloudProfile.bio === "string" ? cloudProfile.bio.slice(0, 80) : "";
        out.country = typeof cloudProfile.country === "string" ? cloudProfile.country.slice(0, 12) : "";
      } else {
        if (!out.avatar && isSafeAvatarUrl(cloudProfile.avatar)) out.avatar = String(cloudProfile.avatar).trim();
        if ((!out.nick || out.nick === "Chessium Player") && cloudProfile.displayName) out.nick = String(cloudProfile.displayName).trim().slice(0, 32);
      }

      const cloudElo = Number(cloudProfile.botElo);
      const cloudPeak = Number(cloudProfile.peakElo);
      const cloudPuz = Number(cloudProfile.puzElo);
      if (hasPendingLocalEdit) {
        out.elo = Math.max(Number(out.elo) || 800, Number.isFinite(cloudElo) ? cloudElo : 800);
        out.peakElo = Math.max(out.elo, Number(out.peakElo) || 800, Number.isFinite(cloudPeak) ? cloudPeak : 800);
        out.puzElo = Math.max(Number(out.puzElo) || 800, Number.isFinite(cloudPuz) ? cloudPuz : 800);
      } else {
        out.elo = Number.isFinite(cloudElo) ? cloudElo : 800;
        out.peakElo = Math.max(out.elo, Number.isFinite(cloudPeak) ? cloudPeak : out.elo);
        out.puzElo = Number.isFinite(cloudPuz) ? cloudPuz : 800;
      }

      ["bullet", "blitz", "rapid"].forEach((cat) => {
        const cg = Number(cloudProfile[cat + "Games"]) || 0;
        const lg = Number(out[cat + "Games"]) || 0;
        if (typeof cloudProfile[cat] === "number" && (!hasPendingLocalEdit || cg >= lg)) {
          out[cat] = cloudProfile[cat];
          out[cat + "Games"] = cg;
        }
      });

      const takeNum = (targetKey, cloudKey, fallback = 0) => {
        const cv = Number(cloudProfile[cloudKey]);
        if (!Number.isFinite(cv)) return;
        out[targetKey] = hasPendingLocalEdit ? Math.max(Number(out[targetKey]) || fallback, cv) : cv;
      };
      takeNum("won", "wonBots", 0);
      takeNum("puzStreak", "puzStreak", 0);
      takeNum("winStreak", "winStreak", 0);
      takeNum("bestWinStreak", "bestWinStreak", 0);
      takeNum("rushBest3", "rushBest3", 0);
      takeNum("rushBest5", "rushBest5", 0);
      takeNum("rushBestSurv", "rushBestSurv", 0);
      takeNum("leagueXp", "leagueXp", 0);

      if (Array.isArray(cloudProfile.badges)) {
        const cleanCloudBadges = cloudProfile.badges.filter(x => typeof x === "string" && x.length > 0);
        out.badges = hasPendingLocalEdit
          ? [...new Set([...(Array.isArray(out.badges) ? out.badges : []), ...cleanCloudBadges])].slice(0, 24)
          : [...new Set(cleanCloudBadges)].slice(0, 24);
      }
      if (Array.isArray(cloudProfile.ratingHistory) && cloudProfile.ratingHistory.length) {
        out.ratingHistory = (hasPendingLocalEdit && Array.isArray(out.ratingHistory) && out.ratingHistory.length > cloudProfile.ratingHistory.length)
          ? out.ratingHistory.slice(-30)
          : cloudProfile.ratingHistory.slice(-30);
      }
      if (typeof cloudProfile.lastDailyDate === "string") {
        if (!hasPendingLocalEdit || !out.lastDailyDate || cloudProfile.lastDailyDate > out.lastDailyDate) {
          out.lastDailyDate = cloudProfile.lastDailyDate;
        }
      }
      if (cloudProfile.uiLang === "ar" || cloudProfile.uiLang === "en") out.uiLang = cloudProfile.uiLang;
      if (typeof cloudProfile.backdrop === "number") out.backdrop = cloudProfile.backdrop;
      if (["inside", "outside", "off"].includes(cloudProfile.coordMode)) {
        out.coordMode = cloudProfile.coordMode;
        out.coords = cloudProfile.coordMode === "inside";
      }
      if (["wood", "glass", "tournament"].includes(cloudProfile.soundPack)) out.soundPack = cloudProfile.soundPack;
      if (typeof cloudProfile.confetti === "boolean") out.confetti = cloudProfile.confetti;
      if (typeof cloudProfile.threatWarn === "boolean") out.threatWarn = cloudProfile.threatWarn;
      if (typeof cloudProfile.coachId === "string") out.coachId = cloudProfile.coachId;
      out.dark = true;
      return out;
    }

    // Brand-new account with no Firestore doc yet: seed only from this user's Auth info, never stale data
    if (!hasPendingLocalEdit) {
      out.avatar = safeUserPhoto;
      out.nick = fallbackName;
      out.bio = "";
      out.country = "";
    } else if (!out.avatar && safeUserPhoto) {
      out.avatar = safeUserPhoto;
    }
    return out;
  }

  /* ---------- Smart End-Game Move Badge Selector ---------- */
  const END_BADGE_META = {
    bril:   { code: "bril",   sym: "!!", cls: "mc-bril",   en: "Brilliant",  ar: "عبقرية",       group: "hi",  priority: 100 },
    tricky: { code: "tricky", sym: "!?", cls: "mc-tricky", en: "Tricky",     ar: "ماكرة",        group: "hi",  priority: 95 },
    great:  { code: "great",  sym: "!",  cls: "mc-great",  en: "Great",      ar: "رائعة",        group: "pos", priority: 82 },
    best:   { code: "best",   sym: "★",  cls: "mc-best",   en: "Best",       ar: "الأفضل",       group: "pos", priority: 72 },
    exc:    { code: "exc",    sym: "+",  cls: "mc-exc",    en: "Excellent",  ar: "ممتازة",       group: "pos", priority: 60 },
    good:   { code: "good",   sym: "✓",  cls: "mc-good",   en: "Good",       ar: "جيدة",         group: "pos", priority: 50 },
    book:   { code: "book",   sym: "B",  cls: "mc-book",   en: "Book",       ar: "نظرية",        group: "pos", priority: 40 },
    inac:   { code: "inac",   sym: "?!", cls: "mc-inac",   en: "Inaccuracy", ar: "غير دقيقة",    group: "err", priority: 45 },
    mist:   { code: "mist",   sym: "?",  cls: "mc-mist",   en: "Mistake",    ar: "خطأ",          group: "err", priority: 68 },
    miss:   { code: "miss",   sym: "✕",  cls: "mc-miss",   en: "Miss",       ar: "فرصة ضائعة",   group: "err", priority: 78 },
    blun:   { code: "blun",   sym: "??", cls: "mc-blun",   en: "Blunder",    ar: "خطأ فادح",     group: "err", priority: 85 }
  };

  function pickSmartEndBadges(rawCounts = {}, limit = 3) {
    const cap = Math.max(1, Math.min(6, Number(limit) || 3));
    const codes = Object.keys(END_BADGE_META);
    const counts = {};
    for (const k of codes) {
      counts[k] = Math.max(0, Math.round(Number(rawCounts?.[k]) || 0));
    }
    const nonZero = codes.filter(k => counts[k] > 0);
    if (!nonZero.length) {
      return ["bril", "best", "good"].slice(0, cap).map(k => ({
        ...END_BADGE_META[k],
        count: 0,
        labelEn: END_BADGE_META[k].en,
        labelAr: END_BADGE_META[k].ar
      }));
    }

    const picked = [];
    const take = (k) => {
      if (!k || picked.includes(k) || counts[k] <= 0 || picked.length >= cap) return false;
      picked.push(k);
      return true;
    };

    // 1. Always showcase signature highlights when they happened
    take("bril");
    take("tricky");

    // 2. Always include the single highest-count remaining category (e.g., Good 48 or Best 14)
    const byCountDesc = (a, b) => (counts[b] - counts[a]) || (END_BADGE_META[b].priority - END_BADGE_META[a].priority);
    const remainingTop = nonZero.filter(k => !picked.includes(k)).sort(byCountDesc);
    if (remainingTop.length && picked.length < cap) {
      take(remainingTop[0]);
    }

    // 3. Ensure balanced storytelling: include top critical error if none yet and slots remain
    const hasErr = picked.some(k => END_BADGE_META[k].group === "err");
    if (!hasErr && picked.length < cap) {
      const errPool = ["blun", "miss", "mist", "inac"].filter(k => counts[k] > 0 && !picked.includes(k));
      if (errPool.length) {
        errPool.sort((a, b) => (END_BADGE_META[b].priority + counts[b] * 2) - (END_BADGE_META[a].priority + counts[a] * 2));
        take(errPool[0]);
      }
    }

    // 4. Fill remaining slots with next highest-count / highest-impact categories
    const rest = nonZero.filter(k => !picked.includes(k)).sort(byCountDesc);
    for (const k of rest) {
      if (picked.length >= cap) break;
      take(k);
    }

    // Sort displayed slots naturally: highlights -> positive/volume -> errors
    const groupOrder = { hi: 0, pos: 1, err: 2 };
    picked.sort((a, b) => {
      const gDiff = groupOrder[END_BADGE_META[a].group] - groupOrder[END_BADGE_META[b].group];
      if (gDiff !== 0) return gDiff;
      return (counts[b] - counts[a]) || (END_BADGE_META[b].priority - END_BADGE_META[a].priority);
    });

    const pluralEn = {
      bril: "Brilliant",
      tricky: "Tricky",
      great: "Great",
      best: "Best",
      exc: "Excellent",
      good: "Good",
      book: "Book",
      inac: "Inaccuracies",
      mist: "Mistakes",
      miss: "Misses",
      blun: "Blunders"
    };
    const pluralAr = {
      bril: "عبقرية",
      tricky: "ماكرة",
      great: "رائعة",
      best: "الأفضل",
      exc: "ممتازة",
      good: "جيدة",
      book: "نظرية",
      inac: "غير دقيقة",
      mist: "أخطاء",
      miss: "فرص ضائعة",
      blun: "أخطاء فادحة"
    };

    return picked.map(k => {
      const meta = END_BADGE_META[k];
      const n = counts[k];
      return {
        ...meta,
        count: n,
        labelEn: n === 1 ? meta.en : (pluralEn[k] || meta.en),
        labelAr: n === 1 ? meta.ar : (pluralAr[k] || meta.ar)
      };
    });
  }

  function shouldEnablePerfLite({
    deviceMemory = 0,
    hardwareConcurrency = 0,
    reducedMotion = false,
    isCoarsePointer = false,
    viewportWidth = 1024
  } = {}) {
    if (reducedMotion) return true;
    const mem = Number(deviceMemory) || 0;
    const cores = Number(hardwareConcurrency) || 0;
    const vw = Number(viewportWidth) || 0;
    if (mem > 0 && mem <= 4) return true;
    if (cores > 0 && cores <= 4) return true;
    if (isCoarsePointer && mem === 0 && (cores === 0 || cores <= 6)) return true;
    if (isCoarsePointer && vw > 0 && vw <= 420 && mem > 0 && mem <= 4) return true;
    return false;
  }

  return {
    BLINDFOLD_ELOS,
    LESSONS: CLEAN_LESSONS,
    isTrickyMove,
    buildBlindfoldBotConfig,
    getCalibratedBotProfile,
    pickCalibratedCandidate,
    computeWinProb,
    isPieceSacrificeMove,
    evaluateReviewMove,
    computeProfileAnalytics,
    projectVirtualBoard,
    canPiecePremove,
    isPseudoPremovePattern,
    validateAndEnqueuePremove,
    consumeNextPremove,
    canPlayOnline,
    hasEstablishedCloudProfile,
    shouldTriggerOnboarding,
    getFastForwardDelayMs,
    isClockActiveForMatch,
    shouldApplyMoveIncrement,
    shouldHideOpponentPiecesInOnline,
    areMatchSidesCompatible,
    resolveOnlineWaitingSide,
    shouldShowWelcomeGate,
    mergeOnlineLeaderboard,
    estimateWdlFromCp,
    isSafeAvatarUrl,
    resolveAccountSwitchAction,
    mergeCloudProfileForAccount,
    pickSmartEndBadges,
    shouldEnablePerfLite
  };
})();
