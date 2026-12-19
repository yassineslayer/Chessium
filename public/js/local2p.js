/* Chessium Pass & Play (Two Players on One Phone) Pure Logic Helpers */
window.CHESSIUM_LOCAL2P = (() => {
  function defaultNames(lang = "en") {
    return lang === "ar"
      ? { whiteName: "اللاعب ١", blackName: "اللاعب ٢" }
      : { whiteName: "Player 1", blackName: "Player 2" };
  }

  function clipName(raw, fallback) {
    const clean = String(raw ?? "").replace(/\s+/g, " ").trim().slice(0, 20);
    return clean || fallback;
  }

  function normalizeNames(whiteRaw, blackRaw, lang = "en") {
    const defs = defaultNames(lang);
    return {
      whiteName: clipName(whiteRaw, defs.whiteName),
      blackName: clipName(blackRaw, defs.blackName)
    };
  }

  function swapNames(cfg, lang = "en") {
    const norm = normalizeNames(cfg?.blackName, cfg?.whiteName, lang);
    return {
      whiteName: norm.whiteName,
      blackName: norm.blackName
    };
  }

  function shouldHideLiveAssist(mode, ended, gameOver) {
    return mode === "local2p" && !ended && !gameOver;
  }

  function shouldAutoFlipOnTurn(mode, ended, gameOver, currentTurn, currentFlipped, autoFlip = true) {
    if (mode === "local2p" && !ended && !gameOver) {
      if (!autoFlip) return false;
      return currentTurn === "b";
    }
    return Boolean(currentFlipped);
  }

  function shouldInvertBlackPieces(mode, ended, gameOver, autoFlip = true) {
    return mode === "local2p" && !ended && !gameOver && !autoFlip;
  }

  function buildLocal2PResignEnd(turn, whiteName, blackName, lang = "en") {
    const loser = turn === "b" ? "b" : "w";
    const winner = loser === "w" ? "b" : "w";
    const loserName = loser === "w"
      ? clipName(whiteName, defaultNames(lang).whiteName)
      : clipName(blackName, defaultNames(lang).blackName);
    const winnerName = winner === "w"
      ? clipName(whiteName, defaultNames(lang).whiteName)
      : clipName(blackName, defaultNames(lang).blackName);
    return {
      winner,
      text: lang === "ar"
        ? `استسلام ${loserName} — فاز ${winnerName}`
        : `${loserName} resigned — ${winnerName} wins`,
      sub: lang === "ar"
        ? `فاز ${winner === "w" ? "الأبيض" : "الأسود"} بالاستسلام`
        : `${winner === "w" ? "White" : "Black"} wins by resignation`
    };
  }

  function resolveLocal2PResult({ ended, inCheckmate, gameOver, inStalemate, turn, whiteName, blackName, lang = "en" }) {
    const defs = defaultNames(lang);
    const wName = clipName(whiteName, defs.whiteName);
    const bName = clipName(blackName, defs.blackName);

    if (ended) {
      if (ended.winner === null) {
        return {
          winnerColor: null,
          score: 0.5,
          t: ended.text || (lang === "ar" ? "تعادل بالاتفاق" : "Draw by agreement"),
          s: ended.sub || (lang === "ar" ? "اتفق اللاعبان على التعادل" : "Both players agreed to a draw"),
          pill: lang === "ar" ? "تعادل" : "DRAW",
          headline: lang === "ar" ? "تعادل" : "Draw"
        };
      }
      if (ended.winner === "w" || ended.winner === "b") {
        const wc = ended.winner;
        const wLabel = wc === "w" ? wName : bName;
        const sideLbl = lang === "ar" ? (wc === "w" ? "الأبيض" : "الأسود") : (wc === "w" ? "White" : "Black");
        return {
          winnerColor: wc,
          score: 1,
          t: ended.text || (lang === "ar" ? `فاز ${wLabel}` : `${wLabel} wins`),
          s: ended.sub || (lang === "ar" ? `فوز ${sideLbl}` : `${sideLbl} wins`),
          pill: lang === "ar" ? `فوز ${sideLbl}` : `${sideLbl.toUpperCase()} WINS`,
          headline: lang === "ar" ? `فاز ${wLabel}!` : `${wLabel} Wins!`
        };
      }
      if (ended.loser === "w" || ended.loser === "b") {
        const wc = ended.loser === "w" ? "b" : "w";
        const wLabel = wc === "w" ? wName : bName;
        const lLabel = ended.loser === "w" ? wName : bName;
        const sideLbl = lang === "ar" ? (wc === "w" ? "الأبيض" : "الأسود") : (wc === "w" ? "White" : "Black");
        return {
          winnerColor: wc,
          score: 1,
          t: lang === "ar" ? `انتهى وقت ${lLabel} — فاز ${wLabel}` : `Time out — ${wLabel} wins`,
          s: lang === "ar" ? `فوز ${sideLbl} بالوقت` : `${sideLbl} wins on time`,
          pill: lang === "ar" ? `فوز ${sideLbl}` : `${sideLbl.toUpperCase()} WINS`,
          headline: lang === "ar" ? `فاز ${wLabel}!` : `${wLabel} Wins!`
        };
      }
    }

    if (inCheckmate) {
      const wc = turn === "w" ? "b" : "w";
      const wLabel = wc === "w" ? wName : bName;
      const sideLbl = lang === "ar" ? (wc === "w" ? "الأبيض" : "الأسود") : (wc === "w" ? "White" : "Black");
      return {
        winnerColor: wc,
        score: 1,
        t: lang === "ar" ? `كش مات — فاز ${wLabel}` : `Checkmate — ${wLabel} wins`,
        s: lang === "ar" ? `فوز ${sideLbl} بكش مات` : `${sideLbl} wins by checkmate`,
        pill: lang === "ar" ? `فوز ${sideLbl}` : `${sideLbl.toUpperCase()} WINS`,
        headline: lang === "ar" ? `فاز ${wLabel}!` : `${wLabel} Wins!`
      };
    }

    if (gameOver) {
      return {
        winnerColor: null,
        score: 0.5,
        t: lang === "ar" ? "تعادل" : "Draw",
        s: inStalemate
          ? (lang === "ar" ? "تعادل بالجمود (Stalemate)" : "Stalemate")
          : (lang === "ar" ? "تعادل بقانون الشطرنج" : "Draw by rule"),
        pill: lang === "ar" ? "تعادل" : "DRAW",
        headline: lang === "ar" ? "تعادل" : "Draw"
      };
    }

    return null;
  }

  return {
    defaultNames,
    normalizeNames,
    swapNames,
    shouldHideLiveAssist,
    shouldAutoFlipOnTurn,
    shouldInvertBlackPieces,
    buildLocal2PResignEnd,
    resolveLocal2PResult
  };
})();
