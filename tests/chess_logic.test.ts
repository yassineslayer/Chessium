import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { Chess } from 'chess.js';

function loadBrowserData() {
  const root = process.cwd();
  const dataCode = fs.readFileSync(path.join(root, 'public/js/data.js'), 'utf8');

  // Bridge chess.js v1.4 API (compatible with legacy 0.10 move/turn used by validPuzzles)
  function ChessBridge(fen?: string) {
    const c = fen ? new Chess(fen) : new Chess();
    return {
      move(san: string) {
        try {
          return c.move(san);
        } catch {
          return null;
        }
      },
      history() {
        return c.history();
      },
      turn() {
        return c.turn();
      },
      moves() {
        return c.moves();
      }
    };
  }

  const sandbox: Record<string, unknown> = {
    window: { Chess: ChessBridge },
    Date,
    Math,
    encodeURIComponent
  };
  (sandbox.window as Record<string, unknown>).window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(dataCode, sandbox);
  return (sandbox.window as Record<string, any>).CHESSIUM_DATA;
}

const DATA = loadBrowserData();

test('validPuzzles returns at least 1000 puzzles and every puzzle executes cleanly', () => {
  const list = DATA.validPuzzles();
  assert.ok(list.length >= 1000, `Expected >= 1000 valid puzzles, got ${list.length}`);

  for (const p of list) {
    const c = new Chess(p.fen);
    assert.ok(Array.isArray(p.sol) && p.sol.length >= 1, `Puzzle "${p.t}" missing solution`);
    for (const san of p.sol) {
      let moved = null;
      try {
        moved = c.move(san);
      } catch {
        moved = null;
      }
      assert.ok(moved, `Illegal puzzle move "${san}" in "${p.t}" (FEN: ${p.fen})`);
    }
  }
});

test('all Opening Explorer lines play legally and have bilingual notes', () => {
  assert.ok(DATA.OPENING_EXPLORER.length >= 25, 'Expected rich opening encyclopedia');
  for (const op of DATA.OPENING_EXPLORER) {
    const c = new Chess();
    assert.ok(op.moves.length >= 4, `Opening ${op.id} too short`);
    assert.equal(op.notesEn.length, op.moves.length, `Opening ${op.id} notesEn mismatch`);
    assert.equal(op.notesAr.length, op.moves.length, `Opening ${op.id} notesAr mismatch`);
    for (const san of op.moves) {
      const m = c.move(san);
      assert.ok(m, `Illegal opening move "${san}" in ${op.id}`);
    }
    const detected = DATA.detectOpening(op.moves);
    assert.ok(detected.length > 0, `detectOpening failed for ${op.id}`);
    assert.equal(DATA.isBookLine(op.moves.slice(0, 4)), true, `isBookLine failed for ${op.id}`);
  }
});

test('detectOpening and isBookLine handle empty and non-book lines safely', () => {
  assert.equal(DATA.detectOpening([]), 'Starting Position');
  assert.equal(DATA.isBookLine([]), false);
  assert.equal(DATA.isBookLine(['Nh3', 'Na6', 'Rg1', 'Rb8']), false);
  assert.match(DATA.detectOpening(['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Nf6', 'Ng5']), /Alien Gambit/);
  assert.equal(DATA.detectOpening(['e4', 'c6', 'd4', 'd5']), 'Caro-Kann Defense');
});

test('Witty Alien bot plays both Alien Gambit (4...Nf6) and Martian Gambit (4...Bf5) and Caro-Kann as Black', () => {
  const alienBot = DATA.BOTS.find((b: any) => b.opening === 'alien');
  assert.ok(alienBot, 'Witty Alien bot should exist');
  assert.equal(alienBot.n, 'Witty Alien');
  assert.equal(alienBot.e, 2181);
  assert.equal(alienBot.tag, 'Alien & Martian');
  assert.equal(alienBot.statusText, 'Playing Alien & Martian Gambit');
  assert.match(alienBot.t, /2181 FIDE/);

  // 1. White bot plays Alien Gambit against 4...Nf6 (1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nf6 5.Ng5 h6 6.Nxf7)
  const cWhite = new Chess();
  const bridgeWhite = {
    history: () => cWhite.history(),
    moves: () => cWhite.moves(),
    turn: () => cWhite.turn()
  };
  const humanCaro = ['c6', 'd5', 'dxe4', 'Nf6', 'h6'];
  const expectedWhiteAlien = ['e4', 'd4', 'Nc3', 'Nxe4', 'Ng5', 'Nxf7'];
  for (let i = 0; i < expectedWhiteAlien.length; i++) {
    const san = DATA.alienBookMove(bridgeWhite);
    assert.equal(san, expectedWhiteAlien[i], `Expected White Alien Gambit move at step ${i}`);
    const mv = cWhite.move(san);
    assert.ok(mv);
    if (i === 4) assert.equal(DATA.detectOpening(cWhite.history()), 'Alien Gambit');
    if (humanCaro[i]) cWhite.move(humanCaro[i]);
  }
  assert.equal(DATA.detectOpening(cWhite.history()), 'Alien Gambit Accepted');

  // 2. White bot plays Martian Gambit against 4...Bf5 (1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Bf5 5.Ng5 Bg6 6.Nf3 h6 7.Ne6 fxe6 8.Ne5)
  const cMartian = new Chess();
  const bridgeMartian = {
    history: () => cMartian.history(),
    moves: () => cMartian.moves(),
    turn: () => cMartian.turn()
  };
  const humanClassicalCaro = ['c6', 'd5', 'dxe4', 'Bf5', 'Bg6', 'h6', 'fxe6'];
  const expectedWhiteMartian = ['e4', 'd4', 'Nc3', 'Nxe4', 'Ng5', 'N1f3', 'Ne6', 'Ne5'];
  for (let i = 0; i < expectedWhiteMartian.length; i++) {
    const san = DATA.alienBookMove(bridgeMartian);
    assert.equal(san, expectedWhiteMartian[i], `Expected White Martian Gambit move at step ${i}`);
    const mv = cMartian.move(san);
    assert.ok(mv);
    if (i === 6) assert.equal(DATA.detectOpening(cMartian.history()), 'Martian Gambit');
    if (humanClassicalCaro[i]) cMartian.move(humanClassicalCaro[i]);
  }
  assert.equal(DATA.detectOpening(cMartian.history()), 'Martian Gambit Accepted');

  // 3. Black bot answers 1.e4 with Caro-Kann through Kxf7
  const cBlack = new Chess();
  const bridgeBlack = {
    history: () => cBlack.history(),
    moves: () => cBlack.moves(),
    turn: () => cBlack.turn()
  };
  const whiteSequence = ['e4', 'd4', 'Nc3', 'Nxe4', 'Ng5', 'Nxf7'];
  const expectedBlackCaro = ['c6', 'd5', 'dxe4', 'Nf6', 'h6', 'Kxf7'];
  for (let i = 0; i < whiteSequence.length; i++) {
    cBlack.move(whiteSequence[i]);
    const san = DATA.alienBookMove(bridgeBlack);
    assert.equal(san, expectedBlackCaro[i], `Expected Black Caro-Kann response at step ${i}`);
    const mv = cBlack.move(san);
    assert.ok(mv);
  }
  assert.equal(DATA.detectOpening(cBlack.history()), 'Alien Gambit Accepted');
});

test('leagues and daily quests compute deterministically', () => {
  assert.equal(DATA.getLeagueForXp(0).current.id, 'bronze');
  assert.equal(DATA.getLeagueForXp(600).current.id, 'gold');
  assert.equal(DATA.getLeagueForXp(3500).current.id, 'gm');
  assert.equal(DATA.getLeagueForXp(3500).next, null);

  const q1 = DATA.getDailyQuestsForDate('2026-12-07');
  const q2 = DATA.getDailyQuestsForDate('2026-12-07');
  assert.equal(q1.length, 3);
  assert.deepEqual(q1.map((x: any) => x.id), q2.map((x: any) => x.id));
});

test('server-side Elo K-factor & rating calculation produce valid bounded deltas', () => {
  function computeChessKFactor(elo: number, prevCatGames: number) {
    if (prevCatGames < 4) return [140, 110, 85, 65][prevCatGames] || 65;
    if (prevCatGames < 15) return 40;
    if (elo < 2100) return 32;
    if (elo < 2400) return 20;
    return 10;
  }
  function updateElo(rA: number, rB: number, scoreA: number, gamesA: number) {
    const expA = 1 / (1 + Math.pow(10, (rB - rA) / 400));
    const k = computeChessKFactor(rA, gamesA);
    return Math.max(100, Math.round(rA + k * (scoreA - expA)));
  }

  assert.equal(computeChessKFactor(800, 0), 140);
  assert.equal(computeChessKFactor(1500, 10), 40);
  assert.equal(computeChessKFactor(2200, 50), 20);

  const afterWin = updateElo(800, 800, 1, 0);
  assert.equal(afterWin, 870);
  const afterLoss = updateElo(800, 800, 0, 0);
  assert.equal(afterLoss, 730);
  const floorClamp = updateElo(100, 1500, 0, 0);
  assert.equal(floorClamp, 100);
});

test('all ENDGAME_DRILLS have valid FENs, legal moves, and bilingual metadata', () => {
  assert.ok(Array.isArray(DATA.ENDGAME_DRILLS) && DATA.ENDGAME_DRILLS.length >= 6);
  for (const eg of DATA.ENDGAME_DRILLS) {
    const c = new Chess(eg.fen);
    assert.ok(c.moves().length > 0, `Endgame drill ${eg.id} must have legal moves`);
    assert.equal(c.turn(), eg.side, `Endgame drill ${eg.id} turn mismatch`);
    const parts = eg.fen.split(' ');
    parts[1] = parts[1] === 'w' ? 'b' : 'w';
    const opp = new Chess(parts.join(' '));
    assert.equal(opp.inCheck(), false, `Endgame drill ${eg.id} non-moving side must not already be in check`);
    assert.ok(eg.nameEn && eg.nameAr && eg.goalEn && eg.goalAr, `Endgame drill ${eg.id} missing bilingual text`);
  }
});

function loadLocal2P() {
  const root = process.cwd();
  const code = fs.readFileSync(path.join(root, 'public/js/local2p.js'), 'utf8');
  const sandbox: Record<string, unknown> = { window: {} };
  (sandbox.window as Record<string, unknown>).window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return (sandbox.window as Record<string, any>).CHESSIUM_LOCAL2P;
}

const LOCAL2P = loadLocal2P();

test('Pass & Play normalizes and swaps player names cleanly in EN and AR', () => {
  assert.deepEqual({ ...LOCAL2P.normalizeNames('', '   ', 'en') }, { whiteName: 'Player 1', blackName: 'Player 2' });
  assert.deepEqual({ ...LOCAL2P.normalizeNames('', '', 'ar') }, { whiteName: 'اللاعب ١', blackName: 'اللاعب ٢' });
  const custom = { ...LOCAL2P.normalizeNames('  Ahmed  ', 'Sara', 'en') };
  assert.deepEqual(custom, { whiteName: 'Ahmed', blackName: 'Sara' });
  assert.deepEqual({ ...LOCAL2P.swapNames(custom, 'en') }, { whiteName: 'Sara', blackName: 'Ahmed' });
});

test('Pass & Play hides live assist during play and flips per turn until game over', () => {
  assert.equal(LOCAL2P.shouldHideLiveAssist('local2p', null, false), true);
  assert.equal(LOCAL2P.shouldHideLiveAssist('local2p', { winner: 'w' }, false), false);
  assert.equal(LOCAL2P.shouldHideLiveAssist('local2p', null, true), false);
  assert.equal(LOCAL2P.shouldHideLiveAssist('play', null, false), false);

  assert.equal(LOCAL2P.shouldAutoFlipOnTurn('local2p', null, false, 'w', true), false);
  assert.equal(LOCAL2P.shouldAutoFlipOnTurn('local2p', null, false, 'b', false), true);
  assert.equal(LOCAL2P.shouldAutoFlipOnTurn('local2p', { winner: 'b' }, false, 'w', true), true);
});

test('Pass & Play resignation, checkmate, timeout, and draw outcomes stay neutral and accurate', () => {
  const resignWhite = LOCAL2P.buildLocal2PResignEnd('w', 'Ali', 'Omar', 'en');
  assert.equal(resignWhite.winner, 'b');
  assert.match(resignWhite.text, /Ali resigned — Omar wins/);

  const resWin = LOCAL2P.resolveLocal2PResult({
    ended: null,
    inCheckmate: true,
    gameOver: true,
    inStalemate: false,
    turn: 'w',
    whiteName: 'Ali',
    blackName: 'Omar',
    lang: 'en'
  });
  assert.equal(resWin.winnerColor, 'b');
  assert.equal(resWin.pill, 'BLACK WINS');
  assert.equal(resWin.headline, 'Omar Wins!');

  const resDraw = LOCAL2P.resolveLocal2PResult({
    ended: { winner: null, text: 'Draw by agreement', sub: 'Agreed' },
    inCheckmate: false,
    gameOver: false,
    inStalemate: false,
    turn: 'b',
    whiteName: 'Ali',
    blackName: 'Omar',
    lang: 'en'
  });
  assert.equal(resDraw.winnerColor, null);
  assert.equal(resDraw.score, 0.5);
  assert.equal(resDraw.pill, 'DRAW');
});

test('Pass & Play supports fixed board mode (autoFlip = false) and Black piece inversion only when fixed & live', () => {
  assert.equal(LOCAL2P.shouldAutoFlipOnTurn('local2p', null, false, 'b', false, false), false);
  assert.equal(LOCAL2P.shouldAutoFlipOnTurn('local2p', null, false, 'w', false, false), false);

  assert.equal(LOCAL2P.shouldInvertBlackPieces('local2p', null, false, false), true);
  assert.equal(LOCAL2P.shouldInvertBlackPieces('local2p', null, false, true), false);
  assert.equal(LOCAL2P.shouldInvertBlackPieces('local2p', { winner: 'w' }, false, false), false);
  assert.equal(LOCAL2P.shouldInvertBlackPieces('local2p', null, true, false), false);
  assert.equal(LOCAL2P.shouldInvertBlackPieces('play', null, false, false), false);
});

function loadProFeatures() {
  const root = process.cwd();
  const code = fs.readFileSync(path.join(root, 'public/js/pro_features.js'), 'utf8');
  const sandbox: Record<string, unknown> = { window: {} };
  (sandbox.window as Record<string, unknown>).window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return (sandbox.window as Record<string, any>).CHESSIUM_PRO;
}

const PRO = loadProFeatures();

test('Hikaru Nakamura & Blindfold Hikaru exist in DATA.BOTS and scale smoothly from 400 to 2792 Elo', () => {
  const hikaruMain = DATA.BOTS.find((b: any) => b.n === 'Hikaru Nakamura');
  assert.ok(hikaruMain, 'Hikaru Nakamura bot should be registered in DATA.BOTS');
  assert.equal(hikaruMain.e, 2792);
  assert.ok(hikaruMain.uciElo >= 2792);

  const hikaruBlind = DATA.BOTS.find((b: any) => b.id === 'hikaru_blind' || b.blindfold);
  assert.ok(hikaruBlind, 'Hikaru (Blindfold) bot should be registered in DATA.BOTS');
  assert.equal(hikaruBlind.n, 'Hikaru (Blindfold)');
  assert.equal(hikaruBlind.e, 2792);

  const b800 = PRO.buildBlindfoldBotConfig(hikaruBlind, 800);
  assert.equal(b800.e, 800);
  assert.equal(b800.elo, 800);
  assert.equal(b800.tier, 'multipv');

  const b1800 = PRO.buildBlindfoldBotConfig(hikaruBlind, 1800);
  assert.equal(b1800.e, 1800);
  assert.equal(b1800.elo, 1800);
  assert.equal(b1800.tier, 'uci_elo');

  const b2792 = PRO.buildBlindfoldBotConfig(hikaruBlind, 2792);
  assert.equal(b2792.e, 2792);
  assert.equal(b2792.tier, 'uci_elo');
});

test('Interactive Academy has 67 sequential coach-led lessons (pieces -> basics -> openings -> tactics -> middlegame -> endgame) with legal moves', () => {
  assert.equal(PRO.LESSONS.length, 67);
  const expectedFirstSix = ['piece_pawn', 'piece_knight', 'piece_bishop', 'piece_rook', 'piece_queen', 'piece_king'];
  assert.deepEqual([...PRO.LESSONS.slice(0, 6).map((x: any) => x.id)], expectedFirstSix);
  assert.equal(PRO.LESSONS[6].id, 'basics_capture');
  assert.equal(PRO.LESSONS[7].id, 'opening_center');
  assert.ok(PRO.LESSONS.some((x: any) => x.id === 'open_london'), 'London System lesson should exist');
  assert.ok(PRO.LESSONS.filter((x: any) => x.category === 'opening').length >= 15, 'Should include rich interactive opening lessons');

  for (const lesson of PRO.LESSONS) {
    assert.ok(lesson.id && lesson.titleEn && lesson.titleAr && lesson.descEn && lesson.descAr);
    assert.ok(Array.isArray(lesson.steps) && lesson.steps.length >= 1);
    for (const step of lesson.steps) {
      assert.ok(step.promptEn && step.promptAr, `Missing prompt in ${lesson.id}`);
      assert.ok(step.demoSq && Array.isArray(step.demoTargets) && step.demoTargets.length >= 1, `Missing demoTargets in ${lesson.id}`);
      const c = new Chess(step.fen);
      assert.equal(c.turn(), step.side, `Turn mismatch in ${lesson.id}`);
      const mv = c.move(step.expected);
      assert.ok(mv, `Expected move "${step.expected}" illegal in ${lesson.id} (FEN: ${step.fen})`);
      if (step.reply) {
        const rep = c.move(step.reply);
        assert.ok(rep, `Reply move "${step.reply}" illegal in ${lesson.id} after ${step.expected}`);
      }
    }
  }
});

test('Multi-premove virtual engine chains unlimited moves, handles castling & promotion, and pops sequentially', () => {
  const startFen = new Chess().fen();
  let queue: any[] = [];

  // Chain 1. e4, 2. Nf3, 3. Bc4, 4. O-O all ahead of time as White
  const seq: [string, string][] = [
    ['e2', 'e4'],
    ['g1', 'f3'],
    ['f1', 'c4'],
    ['e1', 'g1']
  ];
  for (const [from, to] of seq) {
    const res = PRO.validateAndEnqueuePremove(startFen, queue, from, to, 'w', 'q');
    assert.equal(res.ok, true, `Expected premove ${from}->${to} to queue cleanly`);
    queue = res.queue;
  }
  assert.equal(queue.length, 4);

  // Virtual board shows castled King on g1, Rook on f1, Bishop on c4, Knight on f3, Pawn on e4
  const proj = PRO.projectVirtualBoard(startFen, queue);
  assert.equal(proj.get('g1')?.type, 'k');
  assert.equal(proj.get('f1')?.type, 'r');
  assert.equal(proj.get('c4')?.type, 'b');
  assert.equal(proj.get('f3')?.type, 'n');
  assert.equal(proj.get('e4')?.type, 'p');
  assert.equal(proj.get('e1'), null);
  assert.equal(proj.vacatedSquares.has('e2'), true);

  // Chaining a 5th move from the virtual c4 Bishop square works seamlessly
  const c4Piece = PRO.canPiecePremove(startFen, queue, 'c4', 'w');
  assert.equal(c4Piece?.type, 'b');
  const fifth = PRO.validateAndEnqueuePremove(startFen, queue, 'c4', 'f7', 'w', 'q');
  assert.equal(fifth.ok, true);
  assert.equal(fifth.queue.length, 5);

  // Invalid geometry (Bishop c4 -> c6 straight) is rejected without mutating existing queue
  const bad = PRO.validateAndEnqueuePremove(startFen, fifth.queue, 'c4', 'c6', 'w', 'q');
  assert.equal(bad.ok, false);
  assert.equal(bad.queue.length, 5);

  // Sequential consumption on White's turns preserves remaining queue
  const g = new Chess();
  let activeQ = fifth.queue;
  const r1 = PRO.consumeNextPremove(g.moves({ verbose: true }), activeQ, 'q');
  assert.ok(r1.matched);
  assert.equal(r1.matched.from + r1.matched.to, 'e2e4');
  assert.equal(r1.remaining.length, 4);
  g.move({ from: r1.matched.from, to: r1.matched.to });
  g.move('e5');
  activeQ = r1.remaining;

  const r2 = PRO.consumeNextPremove(g.moves({ verbose: true }), activeQ, 'q');
  assert.ok(r2.matched);
  assert.equal(r2.matched.from + r2.matched.to, 'g1f3');
  assert.equal(r2.remaining.length, 3);
  g.move({ from: r2.matched.from, to: r2.matched.to });
  g.move('Bc5');
  activeQ = r2.remaining;

  // Now White has Bc4 queued; play Bc4, then Black plays Qe7 (not blocking O-O, wait let's test illegal clear)
  const r3 = PRO.consumeNextPremove(g.moves({ verbose: true }), activeQ, 'q');
  assert.ok(r3.matched);
  assert.equal(r3.matched.from + r3.matched.to, 'f1c4');
  g.move({ from: r3.matched.from, to: r3.matched.to });
  // Suppose Black puts White in check with Bxf2+ so O-O becomes illegal!
  g.move('Bxf2+');
  const r4 = PRO.consumeNextPremove(g.moves({ verbose: true }), r3.remaining, 'q');
  assert.equal(r4.matched, null);
  assert.equal(r4.invalidated, true);
  assert.equal(r4.remaining.length, 0);

  // Promotion premove keeps chosen promotion piece (e.g., Knight 'n')
  const promoFen = '4k3/3P4/8/8/8/8/8/4K3 w - - 0 1';
  const promoRes = PRO.validateAndEnqueuePremove(promoFen, [], 'd7', 'd8', 'w', 'n');
  assert.equal(promoRes.ok, true);
  assert.equal(promoRes.isPromotion, true);
  assert.equal(promoRes.queue[0].promotion, 'n');
  const promoProj = PRO.projectVirtualBoard(promoFen, promoRes.queue);
  assert.equal(promoProj.get('d8')?.type, 'n');
});

test('Profile analytics computes White/Black win rates, excludes Pass & Play skew, and ranks openings', () => {
  const sampleGames = [
    { mode: 'play', humanColor: 'w', result: 'win', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6' },
    { mode: 'play', humanColor: 'w', result: 'loss', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6' },
    { mode: 'train', humanColor: 'b', result: 'win', pgn: '1. e4 c6 2. d4 d5' },
    { mode: 'play', displayMode: 'local2p', humanColor: 'w', result: 'win', pgn: '1. d4 d5 2. c4 e6' }
  ];
  const stats = PRO.computeProfileAnalytics(sampleGames, ['piece_pawn', 'piece_knight'], DATA.detectOpening);
  assert.equal(stats.totalGames, 4);
  assert.equal(stats.white.played, 2);
  assert.equal(stats.white.wins, 1);
  assert.equal(stats.white.winRate, 50);
  assert.equal(stats.black.played, 1);
  assert.equal(stats.black.wins, 1);
  assert.equal(stats.black.winRate, 100);
  assert.equal(stats.byMode.local2p, 1);
  assert.equal(stats.byMode.train, 1);
  assert.equal(stats.lessonsDone, 2);
  assert.equal(stats.lessonsTotal, 67);
  assert.equal(stats.topOpenings[0].name, 'Ruy Lopez: Morphy Defense');
  assert.equal(stats.topOpenings[0].played, 2);
});

test('Online auth gate blocks guest play and allows signed-in accounts', () => {
  assert.deepEqual({ ...PRO.canPlayOnline(null) }, { allowed: false, reason: 'auth_required' });
  assert.deepEqual({ ...PRO.canPlayOnline({}) }, { allowed: false, reason: 'auth_required' });
  assert.deepEqual({ ...PRO.canPlayOnline({ uid: '   ' }) }, { allowed: false, reason: 'auth_required' });
  assert.deepEqual({ ...PRO.canPlayOnline({ uid: 'user_abc_123' }) }, { allowed: true, reason: 'ok' });
});

test('Post-login onboarding triggers for newly signed-in users and skips established or completed UIDs', () => {
  assert.equal(PRO.shouldTriggerOnboarding({ user: null, justLoggedIn: true }), false);

  // Freshly signed in user without onboarded flag -> shows Coach grid -> Profile onboarding
  assert.equal(
    PRO.shouldTriggerOnboarding({
      user: { uid: 'u1' },
      cloudProfile: null,
      onboardedUids: {},
      justLoggedIn: true
    }),
    true
  );

  // Even with cloud profile on an explicit sign-in where UID has not completed onboarding -> shows onboarding
  assert.equal(
    PRO.shouldTriggerOnboarding({
      user: { uid: 'u1' },
      cloudProfile: { botElo: 1200, wonBots: 3 },
      onboardedUids: {},
      justLoggedIn: true
    }),
    true
  );

  // Already marked onboarded for that UID -> never repeats
  assert.equal(
    PRO.shouldTriggerOnboarding({
      user: { uid: 'u1' },
      cloudProfile: null,
      onboardedUids: { u1: true },
      justLoggedIn: true
    }),
    false
  );

  // Existing session reload for established user -> does not interrupt Home
  assert.equal(
    PRO.shouldTriggerOnboarding({
      user: { uid: 'u2' },
      cloudProfile: { blitzGames: 4, botElo: 800 },
      onboardedUids: {},
      justLoggedIn: false
    }),
    false
  );
  assert.equal(PRO.hasEstablishedCloudProfile({ botElo: 800, wonBots: 0 }), false);
  assert.equal(PRO.hasEstablishedCloudProfile({ bio: 'Tactician' }), true);
});

test('Long-press replay fast-forward smoothly accelerates and clamps at 55ms minimum', () => {
  const d0 = PRO.getFastForwardDelayMs(0);
  const d3 = PRO.getFastForwardDelayMs(3);
  const d6 = PRO.getFastForwardDelayMs(6);
  const d20 = PRO.getFastForwardDelayMs(20);
  assert.equal(d0, 185);
  assert.ok(d3 < d0 && d3 > d6);
  assert.ok(d6 <= d3);
  assert.equal(d20, 55);
});

test('Chess clock and increment remain paused on Move 1 (ply 0 & 1) and activate starting Move 2 (ply >= 2)', () => {
  // Ply 0 (before 1. e4) and Ply 1 (after 1. e4, before 1...e5) must NEVER tick
  assert.equal(PRO.isClockActiveForMatch({ tcMinutes: 3, plyCount: 0, mode: 'play' }), false);
  assert.equal(PRO.isClockActiveForMatch({ tcMinutes: 3, plyCount: 1, mode: 'play' }), false);
  assert.equal(PRO.isClockActiveForMatch({ tcMinutes: 3, plyCount: 0, mode: 'online', onlineStatus: 'playing' }), false);
  assert.equal(PRO.isClockActiveForMatch({ tcMinutes: 3, plyCount: 1, mode: 'online', onlineStatus: 'playing' }), false);

  // Waiting online match must never tick even with clock set
  assert.equal(PRO.isClockActiveForMatch({ tcMinutes: 3, plyCount: 2, mode: 'online', onlineStatus: 'waiting' }), false);
  assert.equal(PRO.isClockActiveForMatch({ tcMinutes: 3, plyCount: 2, mode: 'online', onlineStatus: null }), false);

  // Once both players completed Move 1 (ply >= 2) and online match is playing, clocks activate
  assert.equal(PRO.isClockActiveForMatch({ tcMinutes: 3, plyCount: 2, mode: 'play' }), true);
  assert.equal(PRO.isClockActiveForMatch({ tcMinutes: 3, plyCount: 2, mode: 'local2p' }), true);
  assert.equal(PRO.isClockActiveForMatch({ tcMinutes: 3, plyCount: 2, mode: 'online', onlineStatus: 'playing' }), true);

  // Increment is NOT added on 1. e4 (plyBeforeMove=0) or 1...e5 (plyBeforeMove=1), only from Move 2 (plyBeforeMove >= 2)
  assert.equal(PRO.shouldApplyMoveIncrement({ tcMinutes: 3, tcIncrement: 2, plyCountBeforeMove: 0, mode: 'play' }), false);
  assert.equal(PRO.shouldApplyMoveIncrement({ tcMinutes: 3, tcIncrement: 2, plyCountBeforeMove: 1, mode: 'play' }), false);
  assert.equal(PRO.shouldApplyMoveIncrement({ tcMinutes: 3, tcIncrement: 2, plyCountBeforeMove: 2, mode: 'play' }), true);
});

test('Online matchmaking hides opponent pieces until opponent joins and respects side preferences', () => {
  assert.equal(PRO.shouldHideOpponentPiecesInOnline({ mode: 'online', onlineStatus: null }), true);
  assert.equal(PRO.shouldHideOpponentPiecesInOnline({ mode: 'online', onlineStatus: 'waiting' }), true);
  assert.equal(PRO.shouldHideOpponentPiecesInOnline({ mode: 'online', onlineStatus: 'playing' }), false);
  assert.equal(PRO.shouldHideOpponentPiecesInOnline({ mode: 'online', onlineStatus: 'ended' }), false);
  assert.equal(PRO.shouldHideOpponentPiecesInOnline({ mode: 'play', onlineStatus: null }), false);

  assert.equal(PRO.areMatchSidesCompatible('w', 'b'), true);
  assert.equal(PRO.areMatchSidesCompatible('w', 'r'), true);
  assert.equal(PRO.areMatchSidesCompatible('b', 'r'), true);
  assert.equal(PRO.areMatchSidesCompatible('r', 'r'), true);
  assert.equal(PRO.areMatchSidesCompatible('w', 'w'), false);
  assert.equal(PRO.areMatchSidesCompatible('b', 'b'), false);

  assert.equal(PRO.resolveOnlineWaitingSide('b'), 'b');
  assert.equal(PRO.resolveOnlineWaitingSide('w'), 'w');
  assert.equal(PRO.resolveOnlineWaitingSide('r'), 'w');
});

test('metadata.json does not request microphone permission at startup', () => {
  const meta = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'metadata.json'), 'utf8'));
  assert.equal(meta.name, 'Chessium');
  assert.deepEqual(meta.requestFramePermissions, []);
});

test('shouldShowWelcomeGate enforces Sign-In-First entry without flashing before auth readiness', () => {
  assert.equal(PRO.shouldShowWelcomeGate({ user: null, authReady: false, guestDismissed: false }), false);
  assert.equal(PRO.shouldShowWelcomeGate({ user: { uid: 'u1' }, authReady: true, guestDismissed: false }), false);
  assert.equal(PRO.shouldShowWelcomeGate({ user: null, authReady: true, guestDismissed: false }), true);
  assert.equal(PRO.shouldShowWelcomeGate({ user: null, authReady: true, guestDismissed: true }), false);
  assert.equal(PRO.shouldShowWelcomeGate({ user: null, authReady: true, guestDismissed: false, isOnboarding: true }), false);
  assert.equal(PRO.shouldShowWelcomeGate({ user: null, authReady: true, guestDismissed: false, searchParams: '?onboarding=1' }), false);
});

test('mergeOnlineLeaderboard deduplicates live and cloud entries and ranks established ratings first', () => {
  const serverRows = [
    { uid: 'u1', name: 'Amine', country: 'MA', elo: 1420, catGames: 12, verified: true },
    { uid: 'u2', name: 'Rookie', elo: 1650, catGames: 2, verified: true }
  ];
  const cloudRows = [
    { uid: 'u1', displayName: 'Amine', country: 'MA', blitz: 1380, blitzGames: 10, verified: true },
    { uid: 'u3', displayName: 'Sara', country: 'EG', blitz: 1510, blitzGames: 8, verified: true }
  ];
  const merged = [...PRO.mergeOnlineLeaderboard(serverRows, cloudRows, 'blitz')];
  assert.equal(merged.length, 3);
  assert.equal(merged[0].uid, 'u3');
  assert.equal(merged[0].elo, 1510);
  assert.equal(merged[1].uid, 'u1');
  assert.equal(merged[1].elo, 1420);
  assert.equal(merged[1].catGames, 12);
  assert.equal(merged[2].uid, 'u2');
  assert.equal(merged[2].provisional, true);
});

test('Pre-publish SEO, OpenGraph, PWA precache, Welcome Gate, and Legal modal assets exist cleanly', () => {
  const root = process.cwd();
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const sw = fs.readFileSync(path.join(root, 'public/sw.js'), 'utf8');
  assert.ok(fs.existsSync(path.join(root, 'public/og-chessium.jpg')), 'public/og-chessium.jpg should exist');
  assert.match(html, /property="og:image"[^>]*og-chessium\.jpg/);
  assert.match(html, /name="twitter:card"\s+content="summary_large_image"/);
  assert.match(html, /application\/ld\+json/);
  assert.match(html, /id="welcomeGateView"/);
  assert.match(html, /id="legalOv"/);
  assert.match(sw, /\/og-chessium\.jpg/);
});

test('Firestore UserAccount blueprint, firestore.rules allowlists, and client profile payload stay synchronized', () => {
  const root = process.cwd();
  const bp = JSON.parse(fs.readFileSync(path.join(root, 'firebase-blueprint.json'), 'utf8'));
  const rules = fs.readFileSync(path.join(root, 'firestore.rules'), 'utf8');
  const clientCode = fs.readFileSync(path.join(root, 'public/js/firebase-client.js'), 'utf8');

  const bpKeys = Object.keys(bp.entities.UserAccount.properties).sort();
  const mAllowed = clientCode.match(/const ALLOWED_USER_KEYS = new Set\(\[([\s\S]*?)\]\);/);
  assert.ok(mAllowed, 'ALLOWED_USER_KEYS should exist in firebase-client.js');
  const allowedKeys = [...mAllowed[1].matchAll(/"([^"]+)"/g)].map(m => m[1]).sort();
  assert.deepEqual(allowedKeys, bpKeys);

  const mRulesHasOnly = rules.match(/function isValidUserAccount[\s\S]*?data\.keys\(\)\.hasOnly\(\[([\s\S]*?)\]\)/);
  assert.ok(mRulesHasOnly, 'isValidUserAccount hasOnly list should exist in firestore.rules');
  const rulesHasOnlyKeys = [...mRulesHasOnly[1].matchAll(/'([^']+)'/g)].map(m => m[1]).sort();
  assert.deepEqual(rulesHasOnlyKeys, bpKeys);

  const mAdded = rules.match(/addedKeys\(\)\.hasOnly\(\[([\s\S]*?)\]\)/);
  const mChanged = rules.match(/changedKeys\(\)\.hasOnly\(\[([\s\S]*?)\]\)/);
  assert.ok(mAdded && mChanged, 'addedKeys and changedKeys allowlists should exist in firestore.rules');
  assert.deepEqual([...mAdded[1].matchAll(/'([^']+)'/g)].map(m => m[1]).sort(), bpKeys);
  assert.deepEqual([...mChanged[1].matchAll(/'([^']+)'/g)].map(m => m[1]).sort(), bpKeys);

  // Verify every coach ID in data.js is accepted by blueprint & rules
  const allowedCoachIds = bp.entities.UserAccount.properties.coachId.enum;
  for (const c of DATA.COACHES) {
    assert.ok(allowedCoachIds.includes(c.id), `Coach ID ${c.id} missing from UserAccount schema enum`);
  }

  // Simulate sanitizeProfilePayload in isolation with extreme/corrupt state values
  const bodyWithoutImports = clientCode
    .replace(/import\s+[\s\S]*?from\s+"[^"]+";\s*/g, '')
    .replace(/export\s+/g, '');
  const sandbox: Record<string, any> = {
    window: {},
    navigator: { onLine: true },
    TextEncoder,
    serverTimestamp: () => ({ _type: 'serverTimestamp' }),
    initializeApp: () => ({}),
    getAuth: () => ({}),
    onAuthStateChanged: () => {},
    GoogleAuthProvider: function () {},
    OAuthProvider: function () {},
    signInWithPopup: async () => {},
    signInWithEmailAndPassword: async () => {},
    createUserWithEmailAndPassword: async () => {},
    updateProfile: async () => {},
    sendEmailVerification: async () => {},
    sendPasswordResetEmail: async () => {},
    signOut: async () => {},
    reload: async () => {},
    getFirestore: () => ({}),
    initializeFirestore: () => ({}),
    enableNetwork: async () => {},
    disableNetwork: async () => {},
    setLogLevel: () => {},
    doc: () => ({}),
    getDoc: async () => ({ exists: () => false }),
    getDocFromServer: async () => ({ exists: () => false }),
    getDocs: async () => ({ docs: [] }),
    setDoc: async () => {},
    updateDoc: async () => {},
    collection: () => ({}),
    query: () => ({}),
    where: () => ({}),
    orderBy: () => ({}),
    limit: () => ({})
  };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(bodyWithoutImports, sandbox);

  const sanitize = sandbox.window.ChessiumAuth._sanitizeProfilePayload;
  assert.equal(typeof sanitize, 'function');

  const dirtyState = {
    nick: '   ',
    avatar: 'A'.repeat(70000),
    bio: 'B'.repeat(400),
    country: 'MAROC_LONG_COUNTRY_CODE_OVER_32_CHARS_XYZ',
    elo: -50,
    peakElo: 9999,
    puzElo: 'invalid',
    won: 99,
    theme: 99,
    coachId: 'invalid_coach',
    badges: ['first_game', 123, '', ...Array.from({ length: 30 }, (_, i) => `b_${i}`)],
    ratingHistory: [50, 1200, 9999, ...Array.from({ length: 40 }, () => 1500)]
  };
  const fakeUser = {
    uid: '8cmfiEzI7kXTxxYLaeYquQuJsyh1',
    displayName: 'بطل الشطرنج',
    email: 'aq849309@gmail.com',
    providerData: [{ providerId: 'google.com' }]
  };

  const createPayload = sanitize(dirtyState, fakeUser, true);
  assert.equal(createPayload.uid, fakeUser.uid);
  assert.equal(createPayload.provider, 'google');
  assert.ok(createPayload.displayName.length >= 1 && createPayload.displayName.length <= 64);
  assert.ok(createPayload.avatar.length <= 65000);
  assert.ok(createPayload.bio.length <= 240);
  assert.ok(createPayload.country.length <= 32);
  assert.ok(createPayload.botElo >= 100 && createPayload.botElo <= 3500);
  assert.ok(createPayload.peakElo >= createPayload.botElo && createPayload.peakElo <= 3500);
  assert.ok(createPayload.puzElo >= 100 && createPayload.puzElo <= 3500);
  assert.equal(createPayload.wonBots, 20);
  assert.equal(createPayload.coachId, 'atlas');
  assert.ok(createPayload.badges.length <= 24);
  assert.ok(createPayload.ratingHistory.length <= 30);
  assert.ok(createPayload.createdAt && createPayload.updatedAt);

  for (const k of Object.keys(createPayload)) {
    assert.ok(bpKeys.includes(k), `Unexpected key ${k} in createPayload`);
  }
  for (const req of bp.entities.UserAccount.required) {
    assert.ok(req in createPayload, `Missing required key ${req} in createPayload`);
  }

  const updatePayload = sanitize(dirtyState, fakeUser, false);
  assert.equal('uid' in updatePayload, false);
  assert.equal('createdAt' in updatePayload, false);
  assert.ok('updatedAt' in updatePayload);
});

function loadBotChat() {
  const root = process.cwd();
  const code = fs.readFileSync(path.join(root, 'public/js/bot_dialogue.js'), 'utf8');
  const sandbox: Record<string, unknown> = { window: {} };
  (sandbox.window as Record<string, unknown>).window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return (sandbox.window as Record<string, any>).CHESSIUM_BOT_CHAT;
}

const BOT_CHAT = loadBotChat();

test('Only online matches display the player self profile bar', () => {
  assert.equal(BOT_CHAT.shouldHidePlayerSelfBar('online'), false);
  assert.equal(BOT_CHAT.shouldHidePlayerSelfBar('play'), true);
  assert.equal(BOT_CHAT.shouldHidePlayerSelfBar('train'), true);
  assert.equal(BOT_CHAT.shouldHidePlayerSelfBar('local2p'), true);
  assert.equal(BOT_CHAT.shouldHidePlayerSelfBar('puzzle'), true);
  assert.equal(BOT_CHAT.shouldHidePlayerSelfBar('analyze'), true);
  assert.equal(BOT_CHAT.shouldHidePlayerSelfBar('coach'), true);
  assert.equal(BOT_CHAT.shouldHidePlayerSelfBar('lesson'), true);
});

test('Play bars and Bots CTAs use unified matte Royal Blue without green buttons', () => {
  const css = fs.readFileSync(path.join(process.cwd(), 'public/css/styles.css'), 'utf8');
  assert.match(css, /\.hero-play-btn\{[^}]*background:var\(--pri\)/s);
  assert.match(css, /\.bots-cta-pri\{[^}]*background:var\(--pri\)/s);
  assert.match(css, /\.bots-mode-toggle button\.on\{[^}]*background:var\(--pri\)/s);
  assert.equal(css.includes('#8ec356'), false);
  assert.equal(css.includes('#72a83c'), false);
  assert.match(css, /body\.ingame\.hide-self-bar \.player\.player-self/);
});

test('Coach local reply handles forced mate scores without ~93.1 pawn artifacts', () => {
  const appCode = fs.readFileSync(path.join(process.cwd(), 'public/js/app.js'), 'utf8');
  assert.ok(appCode.includes('const isMateEval = /[-+]?M\\d+/i.test(evalText || bestLine?.eval || "") || cpLoss >= 2000;'));
  assert.ok(appCode.includes('myEvalSeq !== liveEvalSeq'));
});

test('Every bot in DATA.BOTS has deterministic bilingual move dialogue with zero Gemini mentions', () => {
  const sampleMoves = [
    { eventType: 'start', move: null, ply: 0 },
    { eventType: 'move', move: { san: 'e4', from: 'e2', to: 'e4', piece: 'p', flags: 'b' }, ply: 1 },
    { eventType: 'move', move: { san: 'O-O', from: 'e1', to: 'g1', piece: 'k', flags: 'k' }, ply: 10 },
    { eventType: 'move', move: { san: 'Bb5+', from: 'f1', to: 'b5', piece: 'b', flags: 'n' }, ply: 12 },
    { eventType: 'move', move: { san: 'Qxd8+', from: 'd1', to: 'd8', piece: 'q', captured: 'q', flags: 'c' }, ply: 22 },
    { eventType: 'move', move: { san: 'Nxf6', from: 'g4', to: 'f6', piece: 'n', captured: 'p', flags: 'c' }, ply: 18 },
    { eventType: 'move', move: { san: 'e8=Q', from: 'e7', to: 'e8', piece: 'p', promotion: 'q', flags: 'p' }, ply: 48 },
    { eventType: 'move', move: { san: 'Rc1', from: 'a1', to: 'c1', piece: 'r', flags: 'n' }, ply: 24 },
    { eventType: 'win', move: null, ply: 50 },
    { eventType: 'loss', move: null, ply: 50 },
    { eventType: 'draw', move: null, ply: 50 }
  ];

  for (const botObj of DATA.BOTS) {
    for (const l of ['en', 'ar']) {
      for (const s of sampleMoves) {
        const res = BOT_CHAT.getBotMoveDialogue({ bot: botObj, eventType: s.eventType, move: s.move, ply: s.ply, lang: l });
        assert.ok(res.text && res.text.length >= 6, `Missing dialogue for ${botObj.n} (${l}, ${s.eventType})`);
        assert.equal(/gemini/i.test(res.text), false, `Dialogue must not mention Gemini: ${res.text}`);
      }
    }
  }
});

test('Mei, Jules, Viktor, and Witty Alien include authentic cultural & signature phrases per move', () => {
  const meiBot = DATA.BOTS.find((b: any) => b.n === 'Mei');
  const julesBot = DATA.BOTS.find((b: any) => b.n === 'Jules');
  const viktorBot = DATA.BOTS.find((b: any) => b.n === 'Viktor');
  const alienBot = DATA.BOTS.find((b: any) => b.opening === 'alien');

  for (const l of ['en', 'ar']) {
    const meiLine = BOT_CHAT.getBotMoveDialogue({ bot: meiBot, eventType: 'move', move: { san: 'Nf3', from: 'g1', to: 'f3', piece: 'n', flags: 'n' }, ply: 12, lang: l });
    assert.match(meiLine.text, /[\u4E00-\u9FFF]/, `Expected Chinese characters in Mei (${l}): ${meiLine.text}`);

    const julesLine = BOT_CHAT.getBotMoveDialogue({ bot: julesBot, eventType: 'move', move: { san: 'Bb5+', from: 'f1', to: 'b5', piece: 'b', flags: 'n' }, ply: 12, lang: l });
    assert.match(julesLine.text, /Échec|Voilà|Mon ami|Magnifique|Attention/i, `Expected French words in Jules (${l}): ${julesLine.text}`);

    const viktorLine = BOT_CHAT.getBotMoveDialogue({ bot: viktorBot, eventType: 'move', move: { san: 'Qh5+', from: 'd1', to: 'h5', piece: 'q', flags: 'n' }, ply: 12, lang: l });
    assert.match(viktorLine.text, /Jaque|Toma|Órale|Ándale|Cuidado|amigo/i, `Expected Mexican Spanish words in Viktor (${l}): ${viktorLine.text}`);

    const alienSac = BOT_CHAT.getBotMoveDialogue({ bot: alienBot, eventType: 'move', move: { san: 'Nxf7', from: 'g5', to: 'f7', piece: 'n', captured: 'p', flags: 'c' }, ply: 11, lang: l });
    assert.equal(alienSac.category, 'gambitSac');
    assert.match(alienSac.text, /Nxf7/);
    assert.match(alienSac.text, /legacy|ليغاسي/i);

    const martianSac = BOT_CHAT.getBotMoveDialogue({ bot: alienBot, eventType: 'move', move: { san: 'Ne6', from: 'g5', to: 'e6', piece: 'n', flags: 'n' }, ply: 13, lang: l });
    assert.equal(martianSac.category, 'martianSac');
    assert.match(martianSac.text, /Ne6/);
    assert.match(martianSac.text, /Mars|المريخ/i);
  }
});

test('GothamChess (Levy Rozman, 2318 FIDE) is registered with portrait and bespoke bilingual dialogue', () => {
  const gotham = DATA.BOTS.find((b: any) => /gotham/i.test(b.n));
  assert.ok(gotham, 'GothamChess bot should be present in DATA.BOTS');
  assert.equal(gotham.e, 2318);
  assert.equal(gotham.elo, 2318);
  assert.equal(gotham.img, './assets/aistudio/1797186374946_3cda1ecf.jpg');
  assert.match(gotham.t, /Levy Rozman/);
  assert.equal(fs.existsSync(path.join(process.cwd(), 'public', gotham.img)), true);

  for (const l of ['en', 'ar']) {
    const start = BOT_CHAT.getBotMoveDialogue({ bot: gotham, eventType: 'start', ply: 0, lang: l });
    assert.equal(start.botKey, 'gotham');
    assert.ok(start.text.length >= 10);

    const rookMove = BOT_CHAT.getBotMoveDialogue({ bot: gotham, eventType: 'move', move: { san: 'Re1', from: 'a1', to: 'e1', piece: 'r', flags: 'n' }, ply: 18, lang: l });
    assert.equal(rookMove.botKey, 'gotham');
    assert.match(rookMove.text, /ROOOOK|القلعة/);
  }
});

test('Achraf Chess (1900 Elo) is registered with portrait, opening book, and bespoke bilingual dialogue', () => {
  const achraf = DATA.BOTS.find((b: any) => /achraf/i.test(b.n));
  assert.ok(achraf, 'Achraf Chess bot should be present in DATA.BOTS');
  assert.equal(achraf.n, 'Achraf Chess');
  assert.equal(achraf.e, 1900);
  assert.equal(achraf.elo, 1900);
  assert.equal(achraf.img, './assets/aistudio/image_8f929c72_1524f0f3.jpg');
  assert.equal(fs.existsSync(path.join(process.cwd(), 'public', achraf.img)), true);

  const g = new Chess();
  const whiteOpen = DATA.botOpeningMove(achraf, {
    history: () => g.history(),
    moves: () => g.moves(),
    turn: () => g.turn()
  });
  assert.equal(whiteOpen, 'e4');
  g.move('e4');
  const blackReply = DATA.botOpeningMove(achraf, {
    history: () => g.history(),
    moves: () => g.moves(),
    turn: () => g.turn()
  });
  assert.equal(blackReply, 'c5');

  for (const l of ['en', 'ar']) {
    const start = BOT_CHAT.getBotMoveDialogue({ bot: achraf, eventType: 'start', ply: 0, lang: l });
    assert.equal(start.botKey, 'achraf');
    assert.match(start.text, /Achraf|أشرف/i);
    assert.match(BOT_CHAT.getBotPickerIntro(achraf, l), /1900/);
  }
});

test('Magnus Carlsen (2804 FIDE) is registered with portrait, opening book, and bespoke bilingual dialogue', () => {
  const magnus = DATA.BOTS.find((b: any) => /magnus/i.test(b.n));
  assert.ok(magnus, 'Magnus Carlsen bot should be present in DATA.BOTS');
  assert.equal(magnus.n, 'Magnus Carlsen');
  assert.equal(magnus.e, 2804);
  assert.equal(magnus.elo, 2804);
  assert.ok(magnus.uciElo >= 3000);
  assert.equal(magnus.img, './assets/aistudio/1797199729538_dc7ab514.jpg');
  assert.equal(fs.existsSync(path.join(process.cwd(), 'public', magnus.img)), true);

  const g = new Chess();
  const whiteOpen = DATA.botOpeningMove(magnus, {
    history: () => g.history(),
    moves: () => g.moves(),
    turn: () => g.turn()
  });
  assert.equal(whiteOpen, 'd4');
  g.move('e4');
  const blackReply = DATA.botOpeningMove(magnus, {
    history: () => g.history(),
    moves: () => g.moves(),
    turn: () => g.turn()
  });
  assert.equal(blackReply, 'e5');

  for (const l of ['en', 'ar']) {
    const start = BOT_CHAT.getBotMoveDialogue({ bot: magnus, eventType: 'start', ply: 0, lang: l });
    assert.equal(start.botKey, 'magnus');
    assert.match(start.text, /Magnus|ماغنوس/i);
    assert.match(BOT_CHAT.getBotPickerIntro(magnus, l), /2804/);
  }
});

test('Magnus (Blindfold) (2804 FIDE) is registered with blindfold portrait, customElo, and bespoke bilingual dialogue', () => {
  const magnusBlind = DATA.BOTS.find((b: any) => b.n === 'Magnus (Blindfold)' || b.id === 'magnus_blind');
  assert.ok(magnusBlind, 'Magnus (Blindfold) bot should be present in DATA.BOTS');
  assert.equal(magnusBlind.n, 'Magnus (Blindfold)');
  assert.equal(magnusBlind.e, 2804);
  assert.equal(magnusBlind.blindfold, true);
  assert.equal(magnusBlind.customElo, true);
  assert.equal(magnusBlind.img, './assets/aistudio/1797200164835_af85d440.jpg');
  assert.equal(fs.existsSync(path.join(process.cwd(), 'public', magnusBlind.img)), true);

  const bConfig = PRO.buildBlindfoldBotConfig(magnusBlind, 2804);
  assert.equal(bConfig.e, 2804);
  assert.equal(bConfig.tier, 'uci_elo');
  assert.equal(bConfig.uciElo, 3050);

  for (const l of ['en', 'ar']) {
    const start = BOT_CHAT.getBotMoveDialogue({ bot: magnusBlind, eventType: 'start', ply: 0, lang: l });
    assert.equal(start.botKey, 'magnus_blind');
    assert.match(start.text, /Magnus|ماغنوس/i);
    assert.match(BOT_CHAT.getBotPickerIntro(magnusBlind, l), /Magnus|ماغنوس/i);
  }
});

test('Play Hub header has clean minimalist layout with only title and no pawn icon or live meta', () => {
  const html = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
  assert.ok(html.includes('id="lblPlayHubTitle">Play</h3>'));
  assert.ok(!html.includes('class="hub-pawn-ico"'));
  assert.ok(!html.includes('id="hubLiveMeta"'));
  assert.ok(!html.includes('id="wsPill"'));
});

test('Personality bots play legal signature openings and have calibrated real strength tiers', () => {
  const gotham = DATA.BOTS.find((b: any) => b.opening === 'gotham');
  const hikaru = DATA.BOTS.find((b: any) => b.n === 'Hikaru Nakamura');
  const viktor = DATA.BOTS.find((b: any) => b.opening === 'viktor');
  assert.ok(gotham && hikaru && viktor);
  assert.ok(gotham.ms >= 1200 && gotham.uciElo >= gotham.elo);
  assert.ok(hikaru.ms >= 1800 && hikaru.uciElo >= hikaru.elo);

  const cGotham = new Chess();
  cGotham.move('e4');
  const gBlackReply = DATA.botOpeningMove(gotham, {
    history: () => cGotham.history(),
    moves: () => cGotham.moves(),
    turn: () => cGotham.turn()
  });
  assert.equal(gBlackReply, 'c6');

  const cHikaru = new Chess();
  cHikaru.move('e4');
  const hBlackReply = DATA.botOpeningMove(hikaru, {
    history: () => cHikaru.history(),
    moves: () => cHikaru.moves(),
    turn: () => cHikaru.turn()
  });
  assert.equal(hBlackReply, 'c5');
});

test('Every bot has country flag, tier group, and authentic bilingual hero picker intro', () => {
  const validGroups = new Set(['starter', 'club', 'masters']);
  for (const b of DATA.BOTS) {
    assert.ok(b.flag && b.flag.length >= 1, `Missing flag on bot ${b.n}`);
    assert.ok(validGroups.has(b.group), `Invalid group "${b.group}" on bot ${b.n}`);
    const enIntro = BOT_CHAT.getBotPickerIntro(b, 'en');
    const arIntro = BOT_CHAT.getBotPickerIntro(b, 'ar');
    assert.ok(enIntro.length >= 15, `Missing EN picker intro for ${b.n}`);
    assert.ok(arIntro.length >= 15, `Missing AR picker intro for ${b.n}`);
  }
  const gotham = DATA.BOTS.find((b: any) => /gotham/i.test(b.n));
  const alien = DATA.BOTS.find((b: any) => b.opening === 'alien');
  assert.match(BOT_CHAT.getBotPickerIntro(gotham, 'en'), /chill guy/i);
  assert.match(BOT_CHAT.getBotPickerIntro(alien, 'en'), /My gambiiit! My legacyyyy!/i);
});

test('Full-page Bots screen, white comic speech bubbles, and upgraded Hikaru Gemini AI prompt are wired cleanly', () => {
  const root = process.cwd();
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'public/css/styles.css'), 'utf8');
  const srv = fs.readFileSync(path.join(root, 'server.js'), 'utf8');

  assert.match(html, /id="botsPage"[\s\S]*id="botsHeroAv"[\s\S]*id="botsHeroQuote"[\s\S]*id="botsGridSections"[\s\S]*id="botsStickyBar"/);
  assert.match(html, /closePlayHub\(\);askNew\('play'\)/);
  assert.doesNotMatch(html, /closePlayHub\(\);askNew\('train'\)/);
  assert.doesNotMatch(html, /id="botsModeSeg"/);
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');
  assert.match(appCode, /const isLocked = false;/);
  assert.match(appCode, /botObj\?\.opening === "omar" \|\| botObj\?\.opening === "lina"\)\s*return 0;/);
  assert.doesNotMatch(appCode, /idx < \(S\.won \|\| 0\)/);
  assert.doesNotMatch(appCode, /botsLockedNote/);
  assert.match(css, /\.bots-comic-bubble/);
  assert.match(css, /\.coach-speech[\s\S]*background:#ffffff/);
  assert.match(css, /\.bot-speech[\s\S]*background:#ffffff/);
  assert.match(srv, /name:\s*'Hikaru Nakamura'/);
  assert.match(srv, /model:\s*'gemini-4-hydrogen'/);
  assert.match(srv, /ThinkingLevel\.MEDIUM/);
});

test('Hikaru updated portrait plus Mikhail Tal (2705), Bobby Fischer (2785), and Garry Kasparov (2851) are registered cleanly', () => {
  const hikaruBot = DATA.BOTS.find((b: any) => b.n === 'Hikaru Nakamura');
  const hikaruCoach = DATA.COACHES.find((c: any) => c.id === 'atlas');
  assert.ok(hikaruBot && hikaruCoach);
  assert.equal(hikaruBot.img, './assets/aistudio/1797287788060_ed935f93.jpg');
  assert.equal(hikaruCoach.img, './assets/aistudio/1797287788060_ed935f93.jpg');
  assert.equal(fs.existsSync(path.join(process.cwd(), 'public', hikaruBot.img)), true);

  const legends = [
    { name: 'Mikhail Tal', elo: 2705, key: 'tal', img: './assets/aistudio/1797288207746_c611f688.jpg', whiteOpen: 'e4', blackReplyToE4: 'c5' },
    { name: 'Bobby Fischer', elo: 2785, key: 'fischer', img: './assets/aistudio/1797287961701_73cb9b9f.jpg', whiteOpen: 'e4', blackReplyToE4: 'c5' },
    { name: 'Garry Kasparov', elo: 2851, key: 'kasparov', img: './assets/aistudio/1797288379867_3059fa95.jpg', whiteOpen: 'd4', blackReplyToE4: 'c5' }
  ];

  for (const spec of legends) {
    const botObj = DATA.BOTS.find((b: any) => b.n === spec.name);
    assert.ok(botObj, `${spec.name} should be in DATA.BOTS`);
    assert.equal(botObj.e, spec.elo);
    assert.equal(botObj.elo, spec.elo);
    assert.equal(botObj.img, spec.img);
    assert.equal(fs.existsSync(path.join(process.cwd(), 'public', botObj.img)), true);

    const g = new Chess();
    const wMove = DATA.botOpeningMove(botObj, { history: () => g.history(), moves: () => g.moves(), turn: () => g.turn() });
    assert.equal(wMove, spec.whiteOpen);
    g.move('e4');
    const bMove = DATA.botOpeningMove(botObj, { history: () => g.history(), moves: () => g.moves(), turn: () => g.turn() });
    assert.equal(bMove, spec.blackReplyToE4);

    for (const l of ['en', 'ar']) {
      const dlg = BOT_CHAT.getBotMoveDialogue({ bot: botObj, eventType: 'start', ply: 0, lang: l });
      assert.equal(dlg.botKey, spec.key);
      assert.ok(dlg.text.length >= 10);
      assert.match(BOT_CHAT.getBotPickerIntro(botObj, l), new RegExp(String(spec.elo)));
    }
  }
});

test('GothamChess and Magnus Carlsen are registered as Coaches and selected coach guides both Puzzles and Lessons', () => {
  const root = process.cwd();
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');
  const srvCode = fs.readFileSync(path.join(root, 'server.js'), 'utf8');

  const gothamCoach = DATA.COACHES.find((c: any) => c.id === 'gotham');
  const magnusCoach = DATA.COACHES.find((c: any) => c.id === 'magnus');
  assert.ok(gothamCoach && magnusCoach, 'GothamChess and Magnus Carlsen should be in DATA.COACHES');
  assert.equal(gothamCoach.n, 'GothamChess');
  assert.equal(magnusCoach.n, 'Magnus Carlsen');
  assert.equal(fs.existsSync(path.join(root, 'public', gothamCoach.img)), true);
  assert.equal(fs.existsSync(path.join(root, 'public', magnusCoach.img)), true);

  assert.match(srvCode, /gotham:\s*\{[\s\S]*name:\s*'GothamChess'/);
  assert.match(srvCode, /magnus:\s*\{[\s\S]*name:\s*'Magnus Carlsen'/);
  assert.match(srvCode, /puzzle_guide/);
  assert.match(srvCode, /lesson_guide/);

  // Verify lessons and puzzles both use selected getCoach() instead of hardcoded Hikaru
  assert.match(appCode, /function showLessonCoachBubble\(\)[\s\S]*const c = getCoach\(\);[\s\S]*showCoachBubble\(text,\s*acts,\s*"stockfish",\s*c\.id\)/);
  assert.match(appCode, /function showPuzzleCoachBubble\([\s\S]*const c = getCoach\(\);[\s\S]*showCoachBubble\(text,\s*acts,\s*"stockfish",\s*c\.id\)/);
  assert.match(appCode, /function loadPuzzle\([\s\S]*showPuzzleCoachBubble\("start"\)/);
  assert.doesNotMatch(appCode, /mode === "lesson" \? D\.COACHES\[0\]/);
});

test('Hikaru Blindfold uses updated portrait, Coaches have famous quotes/styles, Settings Coach Picker & Board Review speech bubble work cleanly', () => {
  const root = process.cwd();
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'public/css/styles.css'), 'utf8');
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');
  const srvCode = fs.readFileSync(path.join(root, 'server.js'), 'utf8');

  const hikaruBlind = DATA.BOTS.find((b: any) => b.id === 'hikaru_blind');
  assert.ok(hikaruBlind, 'Hikaru (Blindfold) bot should be registered');
  assert.equal(hikaruBlind.img, './assets/aistudio/1797289506036_1cd8b78b.jpg');
  assert.equal(fs.existsSync(path.join(root, 'public', hikaruBlind.img)), true);

  for (const c of DATA.COACHES) {
    assert.ok(c.short && c.short.length >= 2, `Coach ${c.id} needs short label`);
    assert.ok(c.quoteEn && c.quoteEn.length >= 15, `Coach ${c.id} needs quoteEn`);
    assert.ok(c.quoteAr && c.quoteAr.length >= 15, `Coach ${c.id} needs quoteAr`);
    assert.equal(fs.existsSync(path.join(root, 'public', c.img)), true);
  }
  const magnusCoach = DATA.COACHES.find((c: any) => c.id === 'magnus');
  const gothamCoach = DATA.COACHES.find((c: any) => c.id === 'gotham');
  const atlasCoach = DATA.COACHES.find((c: any) => c.id === 'atlas');
  assert.match(magnusCoach.quoteEn, /highest rated chess player in history/i);
  assert.match(gothamCoach.quoteEn, /THE ROOOOK/i);
  assert.match(atlasCoach.quoteEn, /Takes, takes, takes/i);

  assert.ok(html.includes('id="coachPickerOv"'));
  assert.ok(html.includes('id="coachPickerMount"'));
  assert.ok(html.includes('id="onbCoachPickerMount"'));
  assert.ok(html.includes('id="setCoachPreviewBtn"'));
  assert.match(css, /\.coach-pick-grid/);
  assert.match(css, /\.coach-pick-bubble/);
  assert.match(css, /\.coach-pick-cta[^}]*background:var\(--pri\)/s);

  assert.doesNotMatch(appCode, /function showCoachBubble\([^)]*\)\s*\{\s*if\s*\(reviewMode\)\s*return;/);
  assert.match(appCode, /function enterBoardReview[\s\S]*showReviewMoveCoachBubble\(\)/);
  assert.match(appCode, /function jumpToReview[\s\S]*showReviewMoveCoachBubble\(\)/);
  assert.match(appCode, /function navFwd[\s\S]*showReviewMoveCoachBubble\(\)/);
  assert.match(appCode, /function navBack[\s\S]*showReviewMoveCoachBubble\(\)/);
  assert.match(appCode, /function buildReviewMoveCoachMessage\(/);
  assert.match(srvCode, /review_move/);
  assert.match(srvCode, /THE ROOOOK|Takes, takes, takes/);
});

test('Javokhir Sindarov (2782), Alexandra Botez (2044), and Andrea Botez (1837) are registered cleanly and Ryan is removed', () => {
  const root = process.cwd();
  assert.equal(DATA.BOTS.some((b: any) => /\bryan\b/i.test(b.n)), false, 'Ryan should be removed from DATA.BOTS');
  assert.equal(BOT_CHAT.BOT_KEYS.includes('ryan'), false, 'ryan should be removed from BOT_CHAT');

  const specs = [
    { name: 'Andrea Botez', elo: 1837, key: 'andrea', group: 'club', img: './assets/aistudio/1797290764342_87db0504.jpg', whiteOpen: 'e4', blackReplyToE4: 'c5' },
    { name: 'Alexandra Botez', elo: 2044, key: 'alexandra', group: 'club', img: './assets/aistudio/1797290799246_5c291c0f.jpg', whiteOpen: 'd4', blackReplyToE4: 'c5' },
    { name: 'Javokhir Sindarov', elo: 2782, key: 'sindarov', group: 'masters', img: './assets/aistudio/1797290900946_adecf751.jpg', whiteOpen: 'e4', blackReplyToE4: 'e5' }
  ];

  for (const sp of specs) {
    const botObj = DATA.BOTS.find((b: any) => b.n === sp.name);
    assert.ok(botObj, `${sp.name} should exist in DATA.BOTS`);
    assert.equal(botObj.e, sp.elo);
    assert.equal(botObj.elo, sp.elo);
    assert.equal(botObj.group, sp.group);
    assert.equal(botObj.img, sp.img);
    assert.equal(fs.existsSync(path.join(root, 'public', botObj.img)), true);

    const g = new Chess();
    assert.equal(DATA.botOpeningMove(botObj, { history: () => g.history(), moves: () => g.moves(), turn: () => g.turn() }), sp.whiteOpen);
    g.move('e4');
    assert.equal(DATA.botOpeningMove(botObj, { history: () => g.history(), moves: () => g.moves(), turn: () => g.turn() }), sp.blackReplyToE4);

    for (const l of ['en', 'ar']) {
      const dlg = BOT_CHAT.getBotMoveDialogue({ bot: botObj, eventType: 'start', ply: 0, lang: l });
      assert.equal(dlg.botKey, sp.key);
      assert.ok(dlg.text.length >= 15);
      assert.match(BOT_CHAT.getBotPickerIntro(botObj, l), new RegExp(String(sp.elo)));
    }
  }
});

test('Alexandra & Andrea Botez are Coaches with preloaded zero-Gemini puzzle coach phrases across all 8 coaches', () => {
  const root = process.cwd();
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');
  const srvCode = fs.readFileSync(path.join(root, 'server.js'), 'utf8');

  const alex = DATA.COACHES.find((c: any) => c.id === 'alexandra');
  const andrea = DATA.COACHES.find((c: any) => c.id === 'andrea');
  assert.ok(alex && andrea, 'Both Botez sisters should be registered in DATA.COACHES');
  assert.match(alex.n, /Alexandra Botez/);
  assert.match(andrea.n, /Andrea Botez/);
  assert.match(srvCode, /alexandra:\s*\{/);
  assert.match(srvCode, /andrea:\s*\{/);

  for (const c of DATA.COACHES) {
    assert.ok(BOT_CHAT.COACH_PUZZLE_KEYS.includes(c.id), `PUZZLE_COACH_BANK missing ${c.id}`);
    for (const l of ['en', 'ar']) {
      for (const stage of ['start', 'progress', 'wrong', 'deep', 'hint', 'solved']) {
        const line = BOT_CHAT.getPuzzleCoachDialogue({
          coachId: c.id,
          cat: 'fork',
          stage,
          mvMeta: { piece: 'n', from: 'd5', to: 'c7', isCheck: true, isCapture: true, isMate: false, isPromo: false },
          puzzleTitle: 'Royal Fork',
          lang: l,
          stepSeed: 1
        });
        assert.ok(line.length >= 12, `Empty puzzle coach line for ${c.id}/${l}/${stage}`);
      }
    }
  }

  // Zero-Gemini in Puzzle Coach AI handler
  const askFnMatch = appCode.match(/function askPuzzleCoachAI\(\)\s*\{[\s\S]*?\n\}/);
  assert.ok(askFnMatch, 'askPuzzleCoachAI should exist as synchronous function');
  assert.doesNotMatch(askFnMatch[0], /requestCoachReply|\/api\/coach/);
});

test('All puzzles in validPuzzles() pass strict legality, checkmate/check notation, and tactical gain verification', () => {
  const puzzles = DATA.validPuzzles();
  assert.ok(puzzles.length >= 1400, `Expected >= 1400 sound puzzles, got ${puzzles.length}`);

  const VAL: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  const matDiff = (chess: any, side: string) => {
    let d = 0;
    for (const row of chess.board()) {
      for (const sq of row) {
        if (sq && sq.type !== 'k') d += sq.color === side ? VAL[sq.type] : -VAL[sq.type];
      }
    }
    return d;
  };

  for (const p of puzzles) {
    const parts = p.fen.split(' ');
    const turn = parts[1];
    const oppTurn = turn === 'w' ? 'b' : 'w';
    const oppCheck = new Chess(`${parts[0]} ${oppTurn} - - 0 1`);
    assert.equal(oppCheck.inCheck(), false, `Opponent king in check at start of puzzle "${p.t}"`);

    const c = new Chess(p.fen);
    const startMat = matDiff(c, turn);
    for (const san of p.sol) {
      const mv = c.move(san);
      assert.ok(mv, `Illegal solution move ${san} in puzzle "${p.t}"`);
      if (san.includes('#')) assert.equal(c.isCheckmate(), true, `False # on ${san} in "${p.t}"`);
      if (c.isCheckmate()) assert.equal(san.includes('#'), true, `Missing # on mate move ${san} in "${p.t}"`);
      if (san.includes('+') && !san.includes('#')) assert.equal(c.inCheck(), true, `False + on ${san} in "${p.t}"`);
    }
    if (!c.isCheckmate()) {
      const endMat = matDiff(c, turn);
      const mvCount = Math.ceil(p.sol.length / 2);
      const hasPromo = p.sol.some((s: string) => s.includes('='));
      assert.ok(endMat - startMat >= 0, `Puzzle "${p.t}" loses material (${endMat - startMat})`);
      if (mvCount === 1) {
        assert.ok(endMat > startMat || hasPromo, `Weak 1-move non-winning puzzle "${p.t}"`);
      }
    }
  }
});

test('Game Review uses real Stockfish MultiPV-2 analysis and History supports direct match Review', () => {
  const appCode = fs.readFileSync(path.join(process.cwd(), 'public/js/app.js'), 'utf8');
  assert.match(appCode, /engine\.postMessage\("setoption name MultiPV value 2"\)/);
  assert.match(appCode, /secondGapCp/);
  assert.match(appCode, /pvLineSan/);
  assert.match(appCode, /oppThreatSan/);
  assert.match(appCode, /hungPieces/);
  assert.match(appCode, /loadSavedGame\(\$\{i\},\s*true\)/);
  assert.match(appCode, /function loadSavedGame\(idx,\s*autoReview = false\)/);
  assert.match(appCode, /if \(autoReview\) openAnalysis\(\);/);
});

test('Sticky bots hero header, non-repeating coach review phrases, and Settings-only coach in Play Coach', () => {
  const root = process.cwd();
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'public/css/styles.css'), 'utf8');
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');
  const srvCode = fs.readFileSync(path.join(root, 'server.js'), 'utf8');

  // 1. Sticky top bar + bot hero card inside #botsPage with overflow-x: clip on html/body
  assert.match(html, /<div class="bots-sticky-head" id="botsStickyHead">[\s\S]*class="bots-topbar"[\s\S]*id="botsHeroCard"/);
  assert.match(css, /html\{overflow-x:clip\}/);
  assert.match(css, /\.bots-sticky-head\{\s*position:sticky;top:0;/);

  // 2. Non-repeating catchphrases across all coaches in move-by-move review
  const reviewMoveBlock = appCode.slice(
    appCode.indexOf('function buildReviewMoveCoachMessage('),
    appCode.indexOf('function buildLocalStockfishCoachReply(')
  );
  assert.equal(/Takes, takes, takes|أكل، أكل، أكل|Danger levels!!|Watch out for a Botez Gambit!|LET'S GO!!/.test(reviewMoveBlock), false);
  const styleTagBlock = appCode.slice(
    appCode.indexOf('function getCoachStyleTag('),
    appCode.indexOf('function buildReviewMoveCoachMessage(')
  );
  assert.equal(/Takes, takes, takes|أكل، أكل، أكل|Danger levels!|Zero Botez Gambits|It's just chess/.test(styleTagBlock), false);
  assert.match(srvCode, /Do NOT repeat signature catchphrases/);

  // 3. Play Coach uses Settings coach read-only (#activeCoachPlayCard) with no coach picker grid
  assert.equal(html.includes('id="coachCards"'), false);
  assert.match(html, /id="coachNg"[\s\S]*id="activeCoachPlayCard"/);
  assert.equal(/function renderCoachCards\b/.test(appCode), false);
  assert.match(appCode, /function renderActiveCoachPlayPreview\(/);
});

test('Coach matches give pre-move opening advice at start and GG congratulations at match end', () => {
  const root = process.cwd();
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');

  assert.match(appCode, /function getCoachMatchStartAdvice\(/);
  assert.match(appCode, /function getCoachMatchEndGreeting\(/);
  assert.match(appCode, /if \(mode === "coach"\) \{\s*const startTip = getCoachMatchStartAdvice\(/);
  assert.match(appCode, /const endMsg = getCoachMatchEndGreeting\(activeCoach, R\.score, R\);/);
  assert.match(appCode, /if \(gid !== myGid \|\| myEvalSeq !== liveEvalSeq \|\| ended \|\| game\.game_over\(\)\) return;/);

  for (const c of DATA.COACHES) {
    assert.match(appCode, new RegExp(`${c.id}:\\s*(isWhite|\\\`GG|\"GG)`), `Start/End coach bank missing ${c.id}`);
  }
  assert.match(appCode, /played a really nice game/);
  assert.match(appCode, /لعبت مباراة جميلة جداً/);
});

test('Lessons Academy is visible on Home & Play Hub with category tabs, London System + openings, and Coach bubble above board', () => {
  const root = process.cwd();
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');

  assert.match(html, /id="homeAcademyBtn"[^>]*onclick="openLessonsModal\(\)"/);
  assert.match(html, /id="btnHubAcademy"[^>]*onclick="closePlayHub\(\);openLessonsModal\(\)"/);
  assert.match(html, /id="lessonsCatSeg"[\s\S]*data-cat="pieces"[\s\S]*data-cat="opening"[\s\S]*data-cat="tactics"[\s\S]*data-cat="endgame"/);
  assert.match(appCode, /function setLessonCat\(cat\)/);
  assert.match(appCode, /function startLesson\(idx\)[\s\S]*show\("game"\);[\s\S]*loadLessonStep\(0\);/);
  const showLessonFn = appCode.slice(
    appCode.indexOf('function showLessonCoachBubble()'),
    appCode.indexOf('async function askLessonCoachAI()')
  );
  assert.match(showLessonFn, /text = basePrompt;/);
  assert.doesNotMatch(showLessonFn, /coachTag|c\.short|GothamChess:|Magnus:/);
  assert.match(showLessonFn, /showCoachBubble\(text,\s*acts,\s*"stockfish",\s*c\.id\)/);

  const css = fs.readFileSync(path.join(root, 'public/css/styles.css'), 'utf8');
  assert.match(css, /body\.review-mode #ptop,body\.review-mode #pbot\{display:none!important\}/);
  assert.match(css, /body\.ingame\.review-mode\.has-coach-bubble \.board-backdrop\{width:min\(100%,calc\(100dvh - 246px\)\);max-width:100vw/);
});

test('Chess.com Tricky (!? purple) classification, coach review commentary, and enlarged borderless board badges work cleanly', () => {
  const root = process.cwd();
  const css = fs.readFileSync(path.join(root, 'public/css/styles.css'), 'utf8');
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');

  // 1. Borderless & enlarged .sq-badge plus purple .b-tricky styling
  const sqBadgeRule = css.match(/\.sq-badge\{[^}]+\}/)?.[0] || '';
  assert.ok(sqBadgeRule, '.sq-badge CSS rule should exist');
  assert.match(sqBadgeRule, /border:\s*0/);
  assert.doesNotMatch(sqBadgeRule, /2px solid #fff/);
  assert.match(sqBadgeRule, /width:\s*46%;\s*height:\s*46%/);
  assert.match(css, /\.sq-badge\.b-tricky\{background:#7b61ff/);
  assert.match(css, /\.sq\.sq-tricky::before/);
  assert.match(css, /\.b-tricky\{background:#7b61ff/);

  // 2. App classification & review wiring
  assert.match(appCode, /tricky:\s*'<svg/);
  assert.match(appCode, /if \(isTricky && cpLoss > 12 && cpLoss <= 175\) return \{ code: "tricky", label: "Tricky", sym: "!\?", cls: "b-tricky" \};/);
  assert.match(appCode, /if \(code === "tricky"\)/);
  assert.match(appCode, /\["!\? Tricky",\s*rev\.counts\.tricky \|\| 0\]/);

  // 3. Real board tactical behavior of PRO.isTrickyMove
  // Speculative Alien Gambit knight sacrifice Nxf7 creating royal fork / exposed king pressure
  const alienFen = 'rnbqkb1r/pp2ppp1/2p2n1p/6N1/3P4/8/PPP2PPP/R1BQKBNR w KQkq - 0 6';
  const alienChess = new Chess(alienFen);
  const sacMv = alienChess.move('Nxf7');
  assert.equal(
    PRO.isTrickyMove({
      prevFen: alienFen,
      mv: sacMv,
      moverBefore: 20,
      moverAfter: -55,
      cpLoss: 75,
      matched: false,
      oppElo: 1200,
      ChessCtor: Chess
    }),
    true
  );

  // Best engine move (cpLoss = 0) or passive quiet pawn move is NOT Tricky
  const quietFen = new Chess().fen();
  const quietChess = new Chess(quietFen);
  const quietMv = quietChess.move('a3');
  assert.equal(
    PRO.isTrickyMove({
      prevFen: quietFen,
      mv: quietMv,
      moverBefore: 20,
      moverAfter: -25,
      cpLoss: 45,
      matched: false,
      oppElo: 1200,
      ChessCtor: Chess
    }),
    false
  );
  assert.equal(
    PRO.isTrickyMove({
      prevFen: alienFen,
      mv: sacMv,
      moverBefore: 20,
      moverAfter: 20,
      cpLoss: 0,
      matched: true,
      oppElo: 1200,
      ChessCtor: Chess
    }),
    false
  );
});

test('Legal move dots are enlarged and Game Review omits Stockfish mentions until board move breakdown', () => {
  const root = process.cwd();
  const css = fs.readFileSync(path.join(root, 'public/css/styles.css'), 'utf8');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');
  const srvCode = fs.readFileSync(path.join(root, 'server.js'), 'utf8');

  // Legal move dots & capture rings enlarged
  assert.match(css, /\.mv::after\{[^}]*width:35%;height:35%/);
  assert.match(css, /\.cp::after\{[^}]*border:5\.5px solid/);
  assert.match(css, /\.pre-mv::after\{[^}]*width:31%;height:31%/);

  // No Stockfish mention in pre-board review modal or move-by-move review commentary
  assert.equal(html.includes('Preparing Stockfish 19 analysis'), false);
  const revCoachFn = appCode.slice(
    appCode.indexOf('function showReviewCoachBubble('),
    appCode.indexOf('function updateQuotaLabel(')
  );
  assert.equal(/coachSourceStockfish/i.test(revCoachFn), false);
  assert.match(revCoachFn, /"رأي المدرب"\s*:\s*"Coach Review"/);

  const reviewMoveBlock = appCode.slice(
    appCode.indexOf('function buildReviewMoveCoachMessage('),
    appCode.indexOf('function buildLocalStockfishCoachReply(')
  ).replace(/buildLocalStockfishCoachReply/g, '');
  assert.equal(/Stockfish/i.test(reviewMoveBlock), false);

  const gameReviewArBlock = appCode.slice(
    appCode.indexOf('if (kind === "game_review") {'),
    appCode.indexOf('if (kind === "plan") {')
  );
  assert.equal(/Stockfish/i.test(gameReviewArBlock), false);

  const runAnalysisBlock = appCode.slice(
    appCode.indexOf('async function runAnalysis('),
    appCode.indexOf('function buildEvalGraphSvg(')
  );
  assert.equal(/Stockfish 19|عبر Stockfish|محرك Stockfish|with Stockfish/i.test(runAnalysisBlock), false);

  assert.match(srvCode, /WITHOUT mentioning "Stockfish" or "engine"/);
  assert.match(srvCode, /Do NOT mention "Stockfish", "engine", or numeric eval scores/);
});

test('Coaches surpass bots in strength & tactical depth, bots react contextually without repetition, and UI polish fixes are applied', () => {
  const root = process.cwd();
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'public/css/styles.css'), 'utf8');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const swCode = fs.readFileSync(path.join(root, 'public/sw.js'), 'utf8');

  // 1. Every coach has an opening book mapped to DATA.botOpeningMove & startCoachGame calibrates coaches stronger (+180 Elo boost)
  const g = new Chess();
  for (const c of DATA.COACHES) {
    assert.ok(c.opening && typeof c.opening === 'string', `Coach ${c.id} missing opening repertoire key`);
    const openMove = DATA.botOpeningMove({ opening: c.opening }, { history: () => g.history(), moves: () => g.moves(), turn: () => g.turn() });
    assert.ok(openMove && openMove.length >= 2, `Coach ${c.id} opening key "${c.opening}" produced no legal opening move`);
  }
  assert.match(appCode, /uciElo:\s*Math\.min\(3190,\s*elo\s*\+\s*180\)/);
  assert.match(appCode, /function formatPieceAtSq\(/);
  assert.match(appCode, /function detectGamePhase\(/);
  assert.match(appCode, /function findTacticalForks\(/);
  assert.match(appCode, /function hasBackRankWeakness\(/);
  assert.match(appCode, /async function evaluateHumanMoveLive\(/);

  // 2. Bots react contextually to human blunders and endgames, and avoid repeating the same line consecutively
  const gothamBot = DATA.BOTS.find((b: any) => /gotham/i.test(b.n));
  assert.ok(gothamBot);
  const blunder1 = BOT_CHAT.getBotMoveDialogue({
    bot: gothamBot,
    eventType: 'move',
    move: { san: 'Qh5', from: 'd1', to: 'h5', piece: 'q', flags: 'n' },
    ply: 14,
    lang: 'en',
    humanCpLoss: 260
  });
  assert.equal(blunder1.category, 'humanBlunder');

  const blunder2 = BOT_CHAT.getBotMoveDialogue({
    bot: gothamBot,
    eventType: 'move',
    move: { san: 'Qh5', from: 'd1', to: 'h5', piece: 'q', flags: 'n' },
    ply: 14,
    lang: 'en',
    humanCpLoss: 260
  });
  assert.equal(blunder2.category, 'humanBlunder');
  assert.notEqual(blunder1.text, blunder2.text);

  const endgameDlg = BOT_CHAT.getBotMoveDialogue({
    bot: gothamBot,
    eventType: 'move',
    move: { san: 'Kf2', from: 'e1', to: 'f2', piece: 'k', flags: 'n' },
    ply: 32,
    lang: 'ar',
    isEndgame: true
  });
  assert.equal(endgameDlg.category, 'endgame');
  assert.ok(endgameDlg.text.length >= 10);

  // 3. UI polish: desktop hides .card::before drag bar, coach-speech does not line-clamp mid-sentence, RTL arrows flip, cache v56
  assert.match(css, /@media\(min-width:600px\)\{\.card::before\{display:none\}\}/);
  assert.match(css, /\[dir="rtl"\] \.hero-play-arrow,\[dir="rtl"\] \.phr-arrow\{display:inline-block;transform:scaleX\(-1\)\}/);
  assert.doesNotMatch(css, /\.coach-speech p\{[^}]*-webkit-line-clamp/);
  assert.match(html, /styles\.css\?v=93/);
  assert.match(swCode, /chessium-v93/);
});

test('Coach stays out of live bot matches until Review and Game Review omits redundant coach-name and accuracy text', () => {
  const root = process.cwd();
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');
  const srvCode = fs.readFileSync(path.join(root, 'server.js'), 'utf8');

  // 1. Coach bubble guards against live bot matches until reviewMode is entered
  assert.match(appCode, /function showCoachBubble\([^)]*\)\s*\{\s*if\s*\(!reviewMode && isVsBotMode\(\)\)\s*return;/);
  const evalLiveBlock = appCode.slice(
    appCode.indexOf('async function evaluateHumanMoveLive('),
    appCode.indexOf('async function sendCoachChat(')
  );
  assert.equal(/if \(mode === "train"\)/.test(evalLiveBlock), false);

  // 2. Game Review local commentary (AR & EN) omits coach-name verdict intros, Opening header, and accuracy percentages
  const arGameReview = appCode.slice(
    appCode.indexOf('if (kind === "game_review") {'),
    appCode.indexOf('if (kind === "explain") {')
  );
  assert.equal(/GothamChess|رأي هيكارو|رأي ماغنوس|دقة الأبيض|مقابل \$\{oppAcc\}%/.test(arGameReview), false);

  const enStart = appCode.indexOf('if (kind === "game_review") {', appCode.indexOf('if (kind === "opening_advice") {'));
  const enGameReview = appCode.slice(enStart, appCode.indexOf('if (kind === "explain") {', enStart));
  assert.equal(/GothamChess verdict|accuracy vs|Opening: \$\{opGame\}/.test(enGameReview), false);

  // 3. Server Gemini prompt instructs not to repeat coach name, opening header, or accuracy percentages
  assert.match(srvCode, /Do NOT introduce yourself or mention your own name[\s\S]*do NOT cite accuracy percentages/);
});

test('Game & Openings boards lock viewport scroll, prevent touch-panning, fit smaller proportions, and use modal windows', () => {
  const root = process.cwd();
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'public/css/styles.css'), 'utf8');
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');

  // 1. Viewport lock & touch-scroll lock on boards
  assert.match(css, /html\.viewport-lock,body\.ingame,body\.inlab\{\s*height:100dvh;max-height:100dvh;overflow:hidden!important/);
  assert.match(css, /\.lab-board-wrap\{[^}]*calc\(100dvh - 258px\)[^}]*touch-action:none/);
  assert.match(appCode, /\$\("boardwrap"\)\.addEventListener\("touchmove",\s*e\s*=>\s*\{\s*e\.preventDefault\(\);\s*\},\s*\{\s*passive:\s*false\s*\}\)/);
  assert.match(appCode, /document\.documentElement\.classList\.toggle\("viewport-lock",\s*inGame \|\| inLab\)/);

  // 2. Modal windows replace vertical scroll lists in Openings Explorer & Free Analysis
  assert.match(html, /id="labCatalogOv"[\s\S]*id="labGroupTabs"[\s\S]*id="labCatalogTabs"/);
  assert.match(html, /id="labStepsOv"[\s\S]*id="labNote"[\s\S]*id="labSteps"/);
  assert.match(html, /id="analysisLinesOv"[\s\S]*id="analysisPvList"/);
  assert.match(appCode, /function openLabCatalogModal\(\)/);
  assert.match(appCode, /function openLabStepsModal\(\)/);
  assert.match(appCode, /function openAnalysisLinesModal\(\)/);
});

test('Chess960 removed, animated splash & auth persistence fixed, snug moves & larger bottom dock, 42 lessons, 2000+ puzzles & smarter Coach detectors', () => {
  const root = process.cwd();
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'public/css/styles.css'), 'utf8');
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');
  const fbCode = fs.readFileSync(path.join(root, 'public/js/firebase-client.js'), 'utf8');

  // 1. Chess960 & Board Editor cleanly removed from HTML, JS & PRO exports
  assert.equal(PRO.generateChess960Fen, undefined);
  assert.equal(PRO.validateCustomPositionFen, undefined);
  assert.equal(html.includes('boardEditorOv'), false);
  assert.equal(html.includes('btnHubEditor960'), false);
  assert.equal(html.includes('btnOpenBoardEditor'), false);
  assert.equal(html.includes('preset-chips-row'), false);
  assert.equal(appCode.includes('function openBoardEditor('), false);

  // 2. Animated splash screen & persistent auth fix
  assert.match(html, /splash-logo-img/);
  assert.match(html, /splash-tagline/);
  assert.match(html, /Master Every Move/);
  assert.match(fbCode, /browserLocalPersistence/);
  assert.match(fbCode, /authStateReady/);
  assert.match(appCode, /AUTH_HINT_KEY\s*=\s*"chx_auth_uid"/);
  assert.match(appCode, /function dismissBootSplash\(/);

  // 3. Snug moves ribbon (no margin-bottom:auto pushing moves away from board) & enlarged bottom button dock
  assert.doesNotMatch(css, /body\.ingame\.vs-bot \.board-backdrop\{margin-bottom:auto\}/);
  assert.match(css, /body\.ingame \.tool-dock-btn\{\s*height:clamp\(50px,6\.2dvh,56px\)/);

  // 4. Clean Training & Archive home tools & Pro Studio utilities preserved
  for (const id of ['btnHomeEndgame', 'btnHomeCoord', 'btnHomeSaved', 'analysisWdlBar', 'labArrows', 'labCatalogSearch', 'btnAutoNextPuz', 'histFilterSeg']) {
    assert.ok(html.includes(`id="${id}"`), `Missing HTML id="${id}"`);
  }
  for (const fn of ['function downloadPGN(', 'function toggleAutoNextPuzzle(', 'function clearAllPremoves(', 'function analyzeLabPosition(', 'function setHistFilter(', 'function deleteSavedGame(']) {
    assert.ok(appCode.includes(fn), `Missing JS ${fn}`);
  }

  // 5. Smarter Coach tactical/positional detectors exist
  for (const fn of ['function findPassedPawns(', 'function hasBishopPair(', 'function findOpenFiles(', 'function findPinnedPieces(', 'function countUndevelopedMinors(']) {
    assert.ok(appCode.includes(fn), `Missing Coach detector ${fn}`);
  }

  // 6. WDL estimator stays accurate & puzzle bank exceeds 2,000 verified puzzles
  for (const cp of [-900, -450, 0, 150, 500, 1200]) {
    const wdl = PRO.estimateWdlFromCp(cp);
    assert.equal(wdl.w + wdl.d + wdl.l, 100);
  }
  assert.ok(DATA.validPuzzles().length >= 2000, `Expected >= 2000 verified puzzles, got ${DATA.validPuzzles().length}`);
});

test('Puzzle mode hides target bar, interleaves puzzle families for diversity, persists resume progress, uses 2-row strip & Cairo RTL font', () => {
  const root = process.cwd();
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'public/css/styles.css'), 'utf8');
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');

  // 1. Redundant Puzzle Target / captured-pieces bar hidden in puzzle mode
  assert.match(css, /body\.puzzle-mode #ptop,body\.puzzle-mode #pbot\{display:none!important\}/);

  // 2. Interleaved puzzles: zero consecutive duplicate families across the first hundreds of puzzles in All & each category
  const all = DATA.validPuzzles();
  const fam = (t: string) => String(t || '').replace(/\s*#\d+\s*$/g, '').trim().toLowerCase();
  const maxRunOf = (arr: any[]) => {
    let maxR = 1, cur = 1;
    for (let i = 1; i < arr.length; i++) {
      if (fam(arr[i].t) === fam(arr[i - 1].t)) {
        cur++;
        if (cur > maxR) maxR = cur;
      } else cur = 1;
    }
    return maxR;
  };
  assert.ok(maxRunOf(all.slice(0, 600)) <= 2, 'Expected All first 600 puzzles to alternate families');
  assert.ok(maxRunOf(all.filter((p: any) => p.cat === 'fork').slice(0, 300)) <= 2, 'Expected Fork first 300 puzzles to alternate families');
  assert.ok(maxRunOf(all.filter((p: any) => p.cat === 'mate').slice(0, 500)) <= 2, 'Expected Mate first 500 puzzles to alternate families');
  assert.ok(maxRunOf(all.filter((p: any) => p.cat === 'endgame').slice(0, 250)) <= 2, 'Expected Endgame first 250 puzzles to alternate families');

  // 3. Persistent puzzle progress & resume helpers
  assert.match(appCode, /PUZ_PROG_KEY\s*=\s*"chx_puz_prog"/);
  assert.match(appCode, /function getResumePuzzleIndex\(/);
  assert.match(appCode, /function recordPuzzleCursor\(/);
  assert.match(appCode, /function markPuzzleSolvedKey\(/);
  assert.match(appCode, /function cleanPuzzleTitle\(/);
  assert.match(appCode, /loadPuzzle\(getResumePuzzleIndex\(puzCat\), false\)/);
  assert.match(appCode, /lessonsDone.*slice\(0,\s*128\)/);

  // 4. Clean 2-row non-clipping puzzle strip & Cairo font priority for RTL
  assert.ok(html.includes('id="puzProgMeta"'));
  assert.ok(html.includes('class="puz-cats-wrap"'));
  assert.match(css, /\[dir="rtl"\][\s\S]*font-family:"Cairo"/);
  assert.match(css, /\.puzzle-strip\{[^}]*flex-direction:column/);
});

test('Review removes revBar clutter, Coach mode hides duplicate opponent bar, and Coach bubble sits comfortably lower', () => {
  const root = process.cwd();
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'public/css/styles.css'), 'utf8');
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');

  // 1. Redundant revBar removed from DOM & hidden in CSS
  assert.equal(html.includes('id="revBar"'), false);
  assert.match(css, /\.rev-bar,body\.review-mode #revBar\{display:none!important\}/);

  // 2. Duplicate opponent bar hidden in Coach mode & body class kept in sync
  assert.match(css, /body\.coach-mode #ptop,body\.coach-mode #pbot\{display:none!important\}/);
  assert.match(appCode, /classList\.toggle\("coach-mode", mode === "coach"\)/);
  assert.match(appCode, /classList\.toggle\("coach-mode", inGameNow && mode === "coach"\)/);

  // 3. Coach bubble & avatar lowered for airy top breathing room
  assert.match(css, /body\.ingame \.game-main-col>\.coach-bubble\.on\{[^}]*margin:4px 8px 6px/);

  // 4. Full Report & Exit Review remain accessible via Options & bottom dock during reviewMode
  assert.match(appCode, /if \(reviewMode && reviewCache\)/);
  assert.match(appCode, /if \(reviewMode\) \{ exitBoardReview\(\); return; \}/);
});

test('Coaches omit numeric eval figures from commentary and matte Midnight Navy & Royal Blue design system is active', () => {
  const root = process.cwd();
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');
  const serverCode = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'public/css/styles.css'), 'utf8');

  // 1. Slice buildReviewMoveCoachMessage and buildLocalStockfishCoachReply
  const revStart = appCode.indexOf('function buildReviewMoveCoachMessage(');
  const replyStart = appCode.indexOf('function buildLocalStockfishCoachReply(');
  const reqStart = appCode.indexOf('function stripCoachEvalNumbers(');
  assert.ok(revStart > 0 && replyStart > revStart && reqStart > replyStart);

  const revFn = appCode.slice(revStart, replyStart);
  const replyFn = appCode.slice(replyStart, reqStart);

  assert.equal(revFn.includes('evalShiftStr'), false);
  assert.equal(revFn.includes('${loss}'), false);
  assert.equal(revFn.includes('(${ev})'), false);

  assert.equal(replyFn.includes('(${ev})'), false);
  assert.equal(replyFn.includes('Eval ${ev}'), false);
  assert.equal(replyFn.includes('${lossPawns}'), false);

  // 2. Defensive sanitizer wired on Gemini replies + prompt rule in server.js
  assert.match(appCode, /reply: stripCoachEvalNumbers\(data\.reply\)/);
  assert.match(serverCode, /NEVER print numeric evaluation scores/);

  // 3. Matte Midnight Navy & Royal Blue tokens (no ambient orbs, no glassmorphism on UI cards/bnav) + seamless Bots sticky header
  assert.match(css, /--bg:#090b10;/);
  assert.match(css, /--body-bg:#090b10;/);
  assert.match(css, /--pri:#2563eb;/);
  assert.match(css, /\.ambient-glow\{\s*display:none!important\s*\}/);
  assert.match(css, /--glass-blur:none;/);
  assert.doesNotMatch(css, /\.glass\{[^}]*backdrop-filter:/);
  assert.doesNotMatch(css, /\.bnav\{[^}]*backdrop-filter:/);
  assert.match(css, /\.bots-sticky-head\{[\s\S]*margin:0 -16px 12px;/);
  assert.match(css, /\.bots-topbar\{[\s\S]*background:transparent/);
});

test('SEO metadata, Schema.org @graph, robots.txt, sitemap.xml, and SSR canonical injection are configured', () => {
  const root = process.cwd();
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const serverCode = fs.readFileSync(path.join(root, 'server.js'), 'utf8');

  assert.match(html, /<meta name="theme-color" content="#090b10"/);
  assert.match(html, /"@type": "WebSite"/);
  assert.match(html, /"@type": "Organization"/);
  assert.match(html, /"@type": "WebApplication"/);
  assert.match(html, /"alternateName": \["شيسيوم", "Chessium Online"\]/);
  assert.match(html, /hreflang="ar"/);
  assert.match(html, /__CHESSIUM_ORIGIN__/);

  assert.match(serverCode, /function resolvePublicOrigin\(req\)/);
  assert.match(serverCode, /X-Robots-Tag', 'index, follow'/);
  assert.match(serverCode, /GOOGLE_SITE_VERIFICATION/);
  assert.match(serverCode, /xmlns:xhtml="http:\/\/www\.w3\.org\/1999\/xhtml"/);
});

test('GitHub Pages compatibility: relative asset paths, Firebase fallback, build script, and Actions workflow', () => {
  const root = process.cwd();
  const fbCode = fs.readFileSync(path.join(root, 'public/js/firebase-client.js'), 'utf8');
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');
  const swCode = fs.readFileSync(path.join(root, 'public/sw.js'), 'utf8');
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'public/manifest.webmanifest'), 'utf8'));
  const workflow = fs.readFileSync(path.join(root, '.github/workflows/pages.yml'), 'utf8');
  const builder = fs.readFileSync(path.join(root, 'scripts/build-pages.mjs'), 'utf8');

  assert.ok(fbCode.includes('./firebase-applet-config.json'));
  assert.ok(fbCode.includes('auth/unauthorized-domain'));
  assert.ok(appCode.includes('new Worker("./stockfish-19-lite-single.js")'));
  assert.ok(appCode.includes('navigator.serviceWorker.register("./sw.js"'));
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.ok(swCode.includes("'./index.html'"));
  assert.ok(swCode.includes("Promise.allSettled"));
  assert.ok(workflow.includes('node scripts/build-pages.mjs'));
  assert.ok(workflow.includes('actions/deploy-pages@v4'));
  assert.ok(builder.includes('firebase-applet-config.json'));
  assert.ok(builder.includes('.nojekyll'));
});

test('Drag magnification, UI clutter cleanup, deeper bot/coach intelligence, and real Game Review v2', () => {
  const root = process.cwd();
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'public/css/styles.css'), 'utf8');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

  // 1. Enlarged dragged piece with touch lift above thumb, origin shadow, and safe abort cleanup
  assert.ok(appCode.includes('scale: isTouch ? 1.72 : 1.48'));
  assert.ok(appCode.includes('liftY: isTouch ? sqSize * 0.52 : 0'));
  assert.ok(appCode.includes('drag-origin'));
  assert.ok(appCode.includes('function abortActiveDrag()'));
  assert.match(css, /\.drag-ghost\{[^}]*z-index:120/);
  assert.match(css, /\.pc\.drag-origin\{opacity:\.24!important\}/);

  // 2. UI clutter cleanup
  assert.ok(html.includes('id="lblHubBulletTag"></span>'));
  assert.ok(html.includes('id="endBannerPill"></span>'));

  // 3. Smarter bot & coach analysis helpers
  assert.ok(appCode.includes('kingAttackCount,'));
  assert.ok(appCode.includes('kingAttackCount: 0,'));
  assert.ok(appCode.includes('let coachApiUnavailable'));
  assert.ok(appCode.includes('coachApiUnavailable = true;'));

  // 4. Upgraded Game Review: phase accuracy, estimated rating, opening line, filters, threat PV, red dashed threat arrow
  assert.ok(appCode.includes('const phaseAcc ='));
  assert.ok(appCode.includes('perfW: estRating(accW)'));
  assert.ok(appCode.includes('function setReviewFilter(f)'));
  assert.ok(appCode.includes('threatLineSan'));
  assert.ok(appCode.includes('if (it && it.oppThreatUci'));
  assert.ok(html.includes('id="revPhaseGrid"'));
  assert.ok(html.includes('id="revFilterSeg"'));
});

test('Removed Play Hub color bar & under-coach Academy/Puzzles bar, cleaned puzzles, and 24 new Tactics/Middlegame/Endgame lessons', () => {
  const root = process.cwd();
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'public/css/styles.css'), 'utf8');
  const dataCode = fs.readFileSync(path.join(root, 'public/js/data.js'), 'utf8');

  // 1. Removed red-circled Your Color bar in Play Hub
  assert.equal(html.includes('id="onlineSide"'), false);
  assert.equal(html.includes('class="hub-side-row"'), false);

  // 2. Hidden #ptop / #pbot bars under the coach in lesson-mode and puzzle-mode
  assert.ok(css.includes('body.lesson-mode #ptop,body.lesson-mode #pbot{display:none!important}'));
  assert.ok(css.includes('body.puzzle-mode #ptop,body.puzzle-mode #pbot{display:none!important}'));

  // 3. No stale Wait debug strings in data.js puzzle definitions
  assert.equal(/desc:\s*"Wait/.test(dataCode), false);
  assert.equal(dataCode.includes('Give check on the 8th rank? Or slide sideways'), false);

  // 4. Expanded Academy with Middlegame tab and verified counts
  assert.ok(html.includes('data-cat="middlegame"'));
  assert.ok(PRO.LESSONS.filter((x: any) => x.category === 'middlegame').length >= 10);
  assert.ok(PRO.LESSONS.filter((x: any) => x.category === 'tactics').length >= 17);
  assert.ok(PRO.LESSONS.filter((x: any) => x.category === 'endgame').length >= 10);

  // 5. All mate puzzles actually end in checkmate and every puzzle executes legally
  const puzzles = DATA.validPuzzles();
  for (const p of puzzles) {
    const c = new Chess(p.fen);
    for (const s of p.sol) {
      const m = c.move(s);
      assert.ok(m, `Illegal puzzle move ${s} in ${p.t}`);
    }
    if (p.cat === 'mate') {
      assert.ok(c.isCheckmate(), `Mate puzzle "${p.t}" does not end in checkmate`);
    }
  }
});

test('Lightweight low-end phone mode, cached puzzle validation, rAF drag throttling, and de-crowded Puzzles layout', () => {
  const root = process.cwd();
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'public/css/styles.css'), 'utf8');
  const dataCode = fs.readFileSync(path.join(root, 'public/js/data.js'), 'utf8');
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');

  // 1. Automatic perf-lite detection for low-memory / low-core phones & reduced motion
  assert.ok(html.includes('perf-lite'));
  assert.ok(html.includes('navigator.deviceMemory'));
  assert.ok(css.includes('html.perf-lite'));
  assert.ok(css.includes('backdrop-filter:none!important'));

  // 2. Startup puzzle validation cached so weak phones don't re-parse 2,200+ FENs twice
  assert.ok(dataCode.includes('_cachedValidPuzzles'));
  assert.ok(dataCode.includes('_ok:'));

  // 3. Touch/pointer dragging throttled with requestAnimationFrame
  assert.ok(appCode.includes('dragRaf'));
  assert.ok(appCode.includes('requestAnimationFrame'));

  // 4. Mobile GPU optimizations & de-crowded Puzzles spacing with all buttons preserved
  assert.ok(css.includes('background-attachment:scroll'));
  assert.ok(css.includes('contain:layout style paint'));
  assert.ok(css.includes('calc(100dvh - 286px)'));
  assert.ok(css.includes('calc(100dvh - 246px)'));
  assert.ok(html.includes('id="puzzleStrip"'));
  assert.ok(html.includes('id="btnAutoNextPuz"'));
  assert.ok(html.includes('id="btnRetryPuz"'));
  assert.ok(html.includes('id="btnSolPuz"'));
  assert.ok(html.includes('id="btnNextPuz"'));
});

test('Cancel premove button removed (tap board clears premoves) and all 66 lessons are live, legal, and hint-accurate', () => {
  const root = process.cwd();
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'public/css/styles.css'), 'utf8');
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');

  // 1. Cancel Premove button removed from DOM & CSS; tapping empty board / border clears premoves
  assert.equal(html.includes('id="premoveClearChip"'), false);
  assert.equal(css.includes('.pre-clear-chip'), false);
  assert.ok(appCode.includes('if (ended || (mode !== "lesson" && game.game_over())) return;'));
  assert.ok(appCode.includes('clearAllPremoves();'));

  // 2. Every single lesson step across all 67 lessons is playable (not draw/insufficient material), legal, and has legal demoTargets
  assert.equal(PRO.LESSONS.length, 67);
  for (const [i, les] of PRO.LESSONS.entries()) {
    for (const [si, st] of les.steps.entries()) {
      const c = new Chess(st.fen);
      assert.equal(c.isGameOver(), false, `Lesson ${i + 1} (${les.id}) step ${si + 1} is already game over`);
      assert.equal(c.isInsufficientMaterial(), false, `Lesson ${i + 1} (${les.id}) step ${si + 1} has insufficient material`);
      const mv = c.move(st.expected);
      assert.ok(mv, `Lesson ${i + 1} (${les.id}) step ${si + 1} illegal expected move ${st.expected}`);
      if (st.demoSq) assert.equal(st.demoSq, mv.from, `Lesson ${les.id} step ${si + 1} demoSq mismatch`);
      if (Array.isArray(st.demoTargets)) {
        const legal = new Chess(st.fen).moves({ square: (st.demoSq || mv.from) as any, verbose: true }).map((x: any) => x.to);
        assert.ok(st.demoTargets.includes(mv.to), `Lesson ${les.id} step ${si + 1} missing target ${mv.to}`);
        for (const t of st.demoTargets) {
          assert.ok(legal.includes(t), `Lesson ${les.id} step ${si + 1} illegal demoTarget ${t}`);
        }
      }
      if (st.reply) {
        const r = c.move(st.reply);
        assert.ok(r, `Lesson ${les.id} step ${si + 1} illegal reply ${st.reply}`);
      }
    }
  }
});

test('All 67 lessons flow continuously with zero teleporting pieces, plus Academy streak/highlights, Opening Drill, Daily Trio, Rush themes, stats & 8 new badges', () => {
  const root = process.cwd();
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'public/css/styles.css'), 'utf8');
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');

  // 1. Strict step-to-step board continuity across all 67 lessons (no pieces appearing/disappearing/teleporting)
  assert.equal(PRO.LESSONS.length, 67);
  for (const les of PRO.LESSONS) {
    for (let si = 0; si < les.steps.length - 1; si++) {
      const cur = les.steps[si];
      const next = les.steps[si + 1];
      const c = new Chess(cur.fen);
      const mv = c.move(cur.expected);
      assert.ok(mv, `Lesson ${les.id} step ${si + 1} illegal expected move ${cur.expected}`);
      if (cur.reply) {
        const rep = c.move(cur.reply);
        assert.ok(rep, `Lesson ${les.id} step ${si + 1} illegal reply ${cur.reply}`);
      }
      assert.equal(
        c.fen().split(' ')[0],
        next.fen.split(' ')[0],
        `Discontinuous board in lesson ${les.id} from step ${si + 1} to ${si + 2}`
      );
    }
  }

  // 2. Dedicated Queenside Castling lesson exists
  assert.ok(PRO.LESSONS.some((l: any) => l.id === 'basics_castling_long'));

  // 3. 8 new earnable badges + academy_grad updated for 67 lessons
  const badgeIds = (DATA.BADGES_DEF || []).map((b: any) => b.id);
  for (const id of [
    'lesson_streak_3',
    'lesson_streak_7',
    'opening_driller',
    'opening_master',
    'daily_trio_1',
    'daily_trio_7',
    'rush_combo_10',
    'endgame_finisher'
  ]) {
    assert.ok(badgeIds.includes(id), `Missing badge definition: ${id}`);
  }
  const gradBadge = (DATA.BADGES_DEF || []).find((b: any) => b.id === 'academy_grad');
  assert.ok(gradBadge, 'Missing academy_grad badge');
  assert.ok(JSON.stringify(gradBadge).includes('67'), 'academy_grad should reference 67 lessons');

  // 4. Academy path/streak, teaching highlights, Opening Drill, Daily Trio, Rush themes & missed review, 7-day activity stats
  for (const id of ['academyPathBar', 'btnLabDrill', 'labDrillBanner', 'btnLabDrillHint', 'btnLabDrillExit', 'dailyTrioBar', 'rushThemeSeg', 'rushMissedWrap']) {
    assert.ok(html.includes(`id="${id}"`), `Missing HTML id="${id}"`);
  }
  for (const cls of ['.sq.lesson-src', '.sq.lesson-goal', '.sq.lesson-threat', '.academy-path-bar', '.lab-drill-banner', '.daily-trio-bar', '.rush-missed-wrap', '.prof-activity-wrap', '.prof-mastery-grid']) {
    assert.ok(css.includes(cls), `Missing CSS selector ${cls}`);
  }
  for (const fn of ['function renderAcademyPathBar(', 'function toggleLabDrill(', 'function handleLabSquareTap(', 'function showLabDrillHint(', 'function getDailyTrioIndices(', 'function renderDailyTrioBar(', 'function getLast7ActivityDays(', 'function recordActivity(']) {
    assert.ok(appCode.includes(fn), `Missing JS ${fn}`);
  }
});

test('Fixed board sizing stops bubble-toggle jumps, Coach breaks the 4th wall after every game, and tapping anywhere clears hint arrows', () => {
  const root = process.cwd();
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'public/css/styles.css'), 'utf8');
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');

  // 1. Desktop & mobile board dimensions stay locked across coach/bot bubble toggles
  assert.match(css, /body\.ingame\.vs-bot\.has-bot-bubble \.stage \.board-backdrop[\s\S]*width:min\(100%,clamp\(440px,calc\(100dvh - 305px\),620px\)\)/);
  assert.match(css, /body\.ingame\.puzzle-mode \.board-backdrop,\s*body\.ingame\.puzzle-mode\.has-coach-bubble \.board-backdrop\{[\s\S]*calc\(100dvh - 286px\)/);
  assert.match(css, /body\.ingame\.vs-bot\.has-bot-bubble \.board-backdrop,[\s\S]*body\.ingame\.has-coach-bubble \.board-backdrop,[\s\S]*calc\(100dvh - 246px\)/);
  assert.match(css, /body\.ingame\{[^}]*touch-action:manipulation/);

  // 2. Conversational 4th-wall-breaking Coach card in #endBanner for all completed game modes
  assert.ok(html.includes('id="endCoachNote"'));
  assert.ok(html.includes('id="endCoachText"'));
  assert.ok(css.includes('.end-coach-note{'));
  assert.ok(appCode.includes('function buildCoachEndContext('));
  assert.ok(appCode.includes('Start Review to see what actually happened'));
  assert.ok(appCode.includes('افتح المراجعة الآن لنشوف سوا شو صار'));
  assert.ok(appCode.includes('showEndBanner(R, endSubText, endCoachMsg);'));
  assert.ok(appCode.includes('coachAvatarHtml(c)'));
  assert.equal(appCode.includes('D.coachAvatar('), false);

  // 3. Hint arrows clear immediately on board tap, opponent piece tap, or tapping anywhere outside hint controls
  assert.ok(appCode.includes('function dismissTransientHints('));
  assert.ok(appCode.includes('if (e.button === 0) dismissTransientHints(false);'));
  assert.ok(appCode.includes('document.addEventListener("pointerdown", e => {'));
  assert.ok(appCode.includes('if (labDrillHint) labDrillHint = false;'));

  // 4. Coach shows "Rewinding..." when undoing or stepping backward during review
  assert.ok(appCode.includes('function showCoachRewindingBubble('));
  assert.ok(appCode.includes('showCoachBubble("Rewinding...",'));
});

test('18-step craft overhaul removes glassmorphism clutter, unifies matte palette & monoline icons, audits copy to 67 lessons, and preserves blurred end-review overlay', () => {
  const root = process.cwd();
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'public/css/styles.css'), 'utf8');
  const swCode = fs.readFileSync(path.join(root, 'public/sw.js'), 'utf8');

  // 1. Matte Midnight Navy & Royal Blue design tokens + subtle gold chess accent + reduced-motion + balanced headings
  assert.match(css, /--pri:#2563eb;/);
  assert.match(css, /--brand-accent:#3b82f6;/);
  assert.match(css, /--gold:#dbb366;/);
  assert.match(css, /--glass-blur:none;/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)/);
  assert.match(css, /text-wrap:balance/);
  assert.doesNotMatch(css, /linear-gradient\(180deg,#234a9e 0%,#142963 100%\)/);

  // 2. End-game Review overlay keeps its intentional blurred chessboard backdrop
  assert.match(css, /\.end-banner\{[\s\S]*backdrop-filter:blur\([69]px\)/);

  // 3. Monoline 1.75px home icons (zero filled orange puzzle blob), accurate 67 lessons copy, image decoding & priority hints
  assert.equal(html.includes('#f97316'), false);
  assert.equal(html.includes('42 interactive lessons'), false);
  assert.equal(html.includes('66 lessons with your coach'), false);
  assert.match(html, /67 lessons/);
  assert.match(html, /decoding="async"/);
  assert.match(html, /fetchpriority="high"/);

  // 4. Home renders Daily Quests & Opening Spotlight mini board, with unified Royal Blue tool icons
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');
  assert.match(appCode, /function home\(\)\s*\{[\s\S]*?renderHomeQuests\(\);[\s\S]*?renderHomeSpotlight\((?:true)?\);/);
  assert.doesNotMatch(css, /\.hq-ico\.hq-ico-endgame\{background:rgba\(16,185,129/);

  // 5. Asset & service worker cache bumped to v92
  assert.match(html, /styles\.css\?v=93/);
  assert.match(html, /app\.js\?v=93/);
  assert.match(swCode, /chessium-v93/);
});

test('Practice Line starts from move 1 with Coach guiding the exact line, finishes at line end, and disables/dims Resign', () => {
  const root = process.cwd();
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'public/css/styles.css'), 'utf8');
  const i18nCode = fs.readFileSync(path.join(root, 'public/js/i18n.js'), 'utf8');
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');

  assert.match(html, /Practice Line with Coach/);
  assert.match(i18nCode, /practiceLineBtn:\s*"Practice Line with Coach"/);
  assert.match(i18nCode, /practiceLineBtn:\s*"تدرّب على الخط مع المدرب"/);

  const fnStart = appCode.indexOf('function practiceLab()');
  const fnEnd = appCode.indexOf('/* ---------- Daily Puzzles', fnStart);
  assert.ok(fnStart > 0 && fnEnd > fnStart);
  const practiceBlock = appCode.slice(fnStart, fnEnd);

  assert.match(practiceBlock, /mode\s*=\s*"coach"/);
  assert.match(practiceBlock, /const c = getCoach\(\)/);
  assert.match(practiceBlock, /startPly:\s*0/);
  assert.match(practiceBlock, /maxPlies:\s*lineMoves\.length/);
  assert.doesNotMatch(practiceBlock, /for\s*\(let i = 0; i < upto;/);
  assert.match(practiceBlock, /hideBotBubble\(\);/);
  assert.match(practiceBlock, /showCoachBubble\(introMsg/);
  assert.match(practiceBlock, /if \(human === "b"\) playLinePracticeCoachReply\(\);/);

  assert.ok(appCode.includes('function playLinePracticeCoachReply('));
  assert.ok(appCode.includes('function checkLinePracticeBoundary('));
  assert.ok(appCode.includes('if (activeLinePractice && !ended && !reviewMode) {'));
  assert.ok(appCode.includes('secBtn.disabled = true;'));
  assert.ok(appCode.includes('if (activeLinePractice && !ended && !reviewMode) return;'));
  assert.match(css, /\.tool-dock-btn:disabled\{[^}]*opacity:\.32[^}]*pointer-events:none/);
  assert.ok(appCode.includes('DRILL COMPLETE'));
  assert.ok(appCode.includes('اكتمل التدريب'));
});

test('Piece skins include expanded verified SVG sets organized into Classic, 3D, and Art categories', () => {
  const root = process.cwd();
  const dataCode = fs.readFileSync(path.join(root, 'public/js/data.js'), 'utf8');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'public/css/styles.css'), 'utf8');
  const i18nCode = fs.readFileSync(path.join(root, 'public/js/i18n.js'), 'utf8');
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');

  const win: Record<string, any> = {};
  new Function('window', dataCode)(win);
  const D = win.CHESSIUM_DATA;

  assert.ok(D && D.SKIN_CATEGORIES && Array.isArray(D.SVG_SETS) && typeof D.pieceSetUrl === 'function');
  assert.deepEqual(Object.keys(D.SKIN_CATEGORIES), ['classic', '3d', 'art']);
  assert.equal(D.SKIN_CATEGORIES.classic.length, 32);
  assert.equal(D.SKIN_CATEGORIES['3d'].length, 18);
  assert.equal(D.SKIN_CATEGORIES.art.length, 22);
  assert.equal(D.SETS.length, 72);
  assert.equal(new Set(D.SETS).size, 72);
  assert.equal(D.LOCAL_PNG_SETS.length, 26);
  assert.equal(D.SVG_SETS.length, 46);

  for (const removed of ['letter', 'shapes', 'totoy', 'atopdown', 'minimal-warmth', 'alfonso', 'merida_new', 'livius', '3d_staunton', 'meridian_shaded', 'chessmonk', 'game_room']) {
    assert.ok(!D.SETS.includes(removed), `Excluded set ${removed} must not be present`);
  }
  for (const s of D.SETS) {
    assert.ok(D.SKIN_NAMES[s], `Missing SKIN_NAMES entry for ${s}`);
    assert.ok(s.length <= 24, `Set name ${s} exceeds Firestore limit`);
  }

  assert.match(html, /id="psCats"/);
  assert.match(css, /\.ps-cats\{/);
  assert.match(css, /\.ps-sec-hd\{/);
  assert.match(css, /\.ps-grid\{/);
  assert.match(i18nCode, /pieceCatClassic:\s*"Classic"/);
  assert.match(i18nCode, /pieceCatClassic:\s*"كلاسيك"/);
  assert.match(i18nCode, /pieceCatArt:\s*"فني"/);
  assert.match(appCode, /let pieceCatFilter = "all";/);
  assert.match(appCode, /D\.pieceSetUrl\(s, "w", "n"\)/);
  assert.match(appCode, /class="ps-sec" data-sec="\$\{sec\.id\}"/);
});

test('Piece slide animations run in Puzzles, Undo, Opening Explorer, Lessons, and Practice Line', () => {
  const root = process.cwd();
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');

  // 1. Puzzles animate player move, opponent reply, and wrong-move snap-back
  const puzStart = appCode.indexOf('function handlePuzzleMove(');
  const puzEnd = appCode.indexOf('/* ---------- Real Stockfish Game Review', puzStart);
  assert.ok(puzStart > 0 && puzEnd > puzStart);
  const puzBlock = appCode.slice(puzStart, puzEnd);
  assert.match(puzBlock, /queueAnimFromMove\(m\);/);
  assert.match(puzBlock, /queueAnimFromMove\(r\);/);
  assert.equal((puzBlock.match(/queueAnimFromMove\(m, true\);/g) || []).length, 2);

  // 2. Undo animates rewound piece back
  const undoStart = appCode.indexOf('function undo()');
  const undoEnd = appCode.indexOf('function flip()', undoStart);
  assert.ok(undoStart > 0 && undoEnd > undoStart);
  const undoBlock = appCode.slice(undoStart, undoEnd);
  assert.match(undoBlock, /if \(u2 \|\| u1\) queueAnimFromMove\(u2 \|\| u1, true\);/);

  // 3. Academy Lesson wrong move snaps back with animation
  const lesStart = appCode.indexOf('function handleLessonMove(');
  const lesEnd = appCode.indexOf('function openAcademyModal', lesStart);
  const lesBlock = lesEnd > lesStart ? appCode.slice(lesStart, lesEnd) : appCode.slice(lesStart, lesStart + 2500);
  assert.match(lesBlock, /game\.load\(snap\);\s*queueAnimFromMove\(m, true\);/);

  // 4. Opening Explorer & Drill animate stepping and player/opponent moves
  assert.ok(appCode.includes('function animateLabMove(mv, reverse = false)'));
  const stepStart = appCode.indexOf('function stepLab(');
  const stepEnd = appCode.indexOf('function flipLabBoard(', stepStart);
  assert.ok(stepStart > 0 && stepEnd > stepStart);
  assert.match(appCode.slice(stepStart, stepEnd), /animateLabMove\(stepMv, rev\);/);
  assert.match(appCode, /animateLabMove\(replyMv, false\);/);
  assert.match(appCode, /animateLabMove\(mv, true\);/);
});

test('Dark-only mode enforced, live-match settings locked, Account menu list and live Theme preview board configured', () => {
  const root = process.cwd();
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'public/css/styles.css'), 'utf8');
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');
  const i18nCode = fs.readFileSync(path.join(root, 'public/js/i18n.js'), 'utf8');
  const swCode = fs.readFileSync(path.join(root, 'public/sw.js'), 'utf8');

  // 1. Dark mode only — no toggle button, no light-mode CSS, S.dark locked true
  assert.equal(html.includes('id="themeBtn"'), false);
  assert.equal(css.includes('data-theme="light"'), false);
  assert.equal(appCode.includes('$("themeBtn")'), false);
  assert.match(appCode, /document\.documentElement\.setAttribute\("data-theme",\s*"dark"\)/);
  assert.equal(appCode.includes('Dark Mode (Chess Charcoal)'), false);
  assert.equal(appCode.includes('الوضع الداكن (فحمي كلاسيكي)'), false);

  // 2. Settings, Profile, Theme & Coach locked during active live matches
  assert.match(css, /body\.ingame #acctBtn,body\.ingame #installBtn,body\.ingame #settingsBtn\{display:none!important\}/);
  assert.match(appCode, /function isActiveLiveMatch\(\)/);
  assert.match(appCode, /function openSet\(section = "menu"\)\s*\{\s*if \(isActiveLiveMatch\(\)\)/);
  assert.match(appCode, /function openProfileModal\(\)\s*\{\s*if \(isActiveLiveMatch\(\)\)/);
  assert.match(appCode, /function closeSetAndOpenAwards\(\)/);
  assert.match(i18nCode, /inGameSetBlocked:/);

  // 3. Account list rows & live Theme Customizer with top 8x8 preview board and tabs
  assert.match(html, /id="setMenuPane"/);
  assert.match(html, /class="set-row-list"/);
  assert.match(html, /id="setThemePane"/);
  assert.match(html, /id="themePreviewBackdrop"/);
  assert.match(html, /id="themePreviewBoard"/);
  assert.match(html, /id="themeTabs"/);
  assert.match(html, /data-ttab="board"/);
  assert.match(html, /data-ttab="pieces"/);
  assert.match(html, /data-ttab="bg"/);
  assert.match(html, /data-ttab="sounds"/);
  assert.match(html, /data-ttab="more"/);
  assert.match(html, /id="themeActiveBar"/);
  assert.equal(html.includes('ps-svg-tag'), false);
  assert.equal(appCode.includes('ps-svg-tag'), false);
  assert.match(appCode, /function renderThemePreviewBoard\(\)/);
  assert.match(appCode, /function renderThemeActiveBar\(\)/);
  assert.match(appCode, /class="board-swatch/);

  // 4. Full-screen standalone Settings & Theme page + fixed local SVG overrides
  assert.match(css, /#set\.theme-mode \.card\.set-card\{/);
  assert.match(css, /height:100dvh;max-height:100dvh/);
  assert.ok(fs.existsSync(path.join(root, 'public/piece/magnetic_bp.svg')));
  assert.ok(fs.existsSync(path.join(root, 'public/piece/chessboart_bn.svg')));
  const dataCode = fs.readFileSync(path.join(root, 'public/js/data.js'), 'utf8');
  assert.match(dataCode, /magnetic_bp\.svg/);
  assert.match(dataCode, /chessboart_bn\.svg/);

  // 5. All script & style tags + SW bumped consistently to v92
  assert.match(html, /styles\.css\?v=93/);
  assert.match(html, /i18n\.js\?v=93/);
  assert.match(html, /data\.js\?v=93/);
  assert.match(html, /app\.js\?v=93/);
  assert.match(swCode, /chessium-v93/);
  assert.match(html, /1798264066193_fad6c9c9\.jpg/);
  assert.match(swCode, /1798264066193_fad6c9c9\.jpg/);
  assert.ok(fs.existsSync(path.join(root, 'public/assets/aistudio/1798264066193_fad6c9c9.jpg')));
  assert.match(css, /\.top\{[\s\S]*?position:fixed;top:0;left:0;right:0/);
  assert.match(css, /\.logo\.logo-wordmark,\.brand-wordmark\{[\s\S]*?height:42px/);

  // 6. Dynamic Island removed, centered Chessium wordmark kept in-game, spacious edge-to-edge layout & full-screen Play Coach setup
  assert.equal(html.includes('id="dynamicIslandWrap"'), false);
  assert.equal(html.includes('id="dynamicIsland"'), false);
  assert.equal(css.includes('body.ingame .logo{display:none}'), false);
  assert.match(html, /id="coachSetupBoard"/);
  assert.match(html, /id="coachLevelTrigger"/);
  assert.match(html, /id="coachLevelList"/);
  assert.match(appCode, /function renderCoachSetupBoard\(\)/);
  assert.match(appCode, /function toggleCoachLevelMenu\(\)/);
  assert.match(css, /#coachNg\.coach-setup-ov\{/);
});

test('Textured Real Boards, edge-to-edge preview board, and Black piece transform rotation order work cleanly', () => {
  const root = process.cwd();
  const dataCode = fs.readFileSync(path.join(root, 'public/js/data.js'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'public/css/styles.css'), 'utf8');
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');
  const i18nCode = fs.readFileSync(path.join(root, 'public/js/i18n.js'), 'utf8');

  const win: Record<string, any> = {};
  new Function('window', dataCode)(win);
  const D = win.CHESSIUM_DATA;

  // 1. 26 board themes including 10 textured Real Boards at indices 16..25
  assert.equal(D.THEMES.length, 26);
  const realBoard = D.THEMES[16];
  assert.equal(realBoard[0], 'Real Board');
  assert.equal(realBoard[3]?.seam, true);
  assert.match(realBoard[3]?.lBg || '', /linear-gradient/);
  assert.match(realBoard[3]?.dBg || '', /linear-gradient/);
  assert.match(i18nCode, /boardGrpReal:\s*"REAL BOARDS"/);
  assert.match(i18nCode, /boardGrpReal:\s*"رقاع حقيقية ومزينة"/);

  // 2. CSS applies textured backgrounds, fold seam, and full-width mobile preview board
  assert.match(css, /\.theme-preview-sq\.l\{background:var\(--sqL-bg,var\(--sqL\)\)\}/);
  assert.match(css, /\.theme-preview-sq\.d\{background:var\(--sqD-bg,var\(--sqD\)\)\}/);
  assert.match(css, /\[data-board-seam="1"\]::after/);
  assert.match(css, /\.theme-preview-board\{\s*position:relative;width:100%;max-width:100vw/);
  assert.match(appCode, /r\.setProperty\("--sqL-bg"/);
  assert.match(appCode, /r\.setProperty\("--sqD-bg"/);
  assert.match(appCode, /data-board-seam/);
  assert.match(appCode, /tr\("boardGrpReal"\)/);

  // 3. No CSS individual `rotate: 180deg` on inverted ghosts (which mirrors translate3d off-screen);
  // rotate(180deg) must be appended AFTER translate3d() in JS transform strings.
  assert.doesNotMatch(css, /rotate\s*:\s*180deg/);
  assert.match(appCode, /const slRot = slInv \? " rotate\(180deg\)" : "";/);
  assert.match(appCode, /scale\(\$\{scale\}\)\$\{invB \? " rotate\(180deg\)" : ""\}/);
  assert.match(appCode, /scale\(\$\{drag\.scale\}\)\$\{rot\}/);
});

test('Restored glass bottom dock bars, separated centered moves ribbon, and larger bot & coach portraits (v89)', () => {
  const root = process.cwd();
  const css = fs.readFileSync(path.join(root, 'public/css/styles.css'), 'utf8');

  // 1. Moves ribbon separated from board near bottom dock with centered moves
  assert.match(css, /body\.ingame \.moves-ribbon\{[\s\S]*?height:44px[\s\S]*?margin:auto 8px 8px/);
  assert.match(css, /body\.ingame \.bar-moves\{justify-content:safe center/);
  assert.doesNotMatch(css, /body\.ingame #pbot\{margin-bottom:auto\}/);

  // 2. Tactile glass card bottom dock restored on mobile
  assert.match(css, /body\.ingame \.tool\.tool-4col\{[\s\S]*?border-radius:18px 18px 0 0[\s\S]*?background-color:var\(--glass-tint\)/);
  assert.match(css, /body\.ingame \.tool-dock-btn\{[\s\S]*?height:clamp\(50px,6\.2dvh,56px\)[\s\S]*?border-radius:13px/);

  // 3. Enlarged bot & coach portraits in-game, setup, hero, picker, and home carousel
  assert.match(css, /body\.ingame \.game-main-col>\.coach-bubble\.on \.av\{\s*width:clamp\(54px,7\.2dvh,64px\);height:clamp\(54px,7\.2dvh,64px\)/);
  assert.match(css, /body\.ingame \.av\{width:clamp\(44px,5\.6dvh,52px\);height:clamp\(44px,5\.6dvh,52px\)/);
  assert.match(css, /\.coach-setup-av\{\s*width:76px;height:76px/);
  assert.match(css, /\.bots-hero-av\{\s*width:92px;height:92px/);
  assert.match(css, /\.coach-pick-av\{\s*width:96px;height:96px/);
  assert.match(css, /\.hb2 \.av\{width:58px;height:58px/);
});

test('Standalone Play page, rotating Opening/Gambit spotlight, direct-to-board Game Review with missed tactics, enlarged end banner, and Firebase coachId allowlist (v90)', () => {
  const root = process.cwd();
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'public/css/styles.css'), 'utf8');
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');
  const fbCode = fs.readFileSync(path.join(root, 'public/js/firebase-client.js'), 'utf8');
  const swCode = fs.readFileSync(path.join(root, 'public/sw.js'), 'utf8');

  // 1. Standalone full-screen Play page (#playHubOv.play-hub-page-ov, no modal .play-hub-card)
  assert.match(html, /class="ov play-hub-page-ov" id="playHubOv"/);
  assert.equal(html.includes('play-hub-card'), false);
  assert.match(html, /class="hub-page-body"/);
  assert.equal(html.includes('id="hubTcTrigger"'), false);
  assert.match(html, /id="hubTcDrawer"/);
  assert.match(html, /id="hubCoachAv"/);
  assert.match(html, /id="hubMoreToggle"/);
  assert.match(css, /#playHubOv\.play-hub-page-ov\{/);
  assert.match(css, /\.hub-tc-sections\.hub-tc-drawer\{/);
  assert.match(appCode, /function toggleHubTcDrawer\(/);
  assert.match(appCode, /function selectHubTc\(/);
  assert.match(appCode, /function syncHubTcTriggerUI\(/);
  assert.match(appCode, /function syncHubCoachAvatar\(/);

  // 2. Rotating Opening & Gambit Spotlight on every Home visit + non-clipped ECO label
  assert.match(appCode, /function getSpotlightOpening\(rotate = false\)/);
  assert.match(appCode, /chx_last_spot_id/);
  assert.match(appCode, /chx_last_spot_gambit/);
  assert.match(appCode, /function home\(\)\s*\{[\s\S]*?renderHomeSpotlight\(true\);/);
  assert.match(css, /\.spot-eco\{[^}]*white-space:nowrap;flex:none\}/);

  // 3. Chess.com-style enlarged End Banner with Coach white speech bubble, 3-col move counts, and bot/coach Rematch
  assert.match(html, /id="endBanner"/);
  assert.match(html, /class="end-coach-bubble"/);
  assert.match(html, /id="endMoveCounts"/);
  assert.match(html, /id="endRevBtnBig"/);
  assert.match(html, /id="endNewMatchBtn"/);
  assert.match(html, /id="endBannerRematchBtn"/);
  assert.match(css, /\.end-coach-bubble\{/);
  assert.match(css, /\.end-move-counts\{/);
  assert.match(appCode, /function computeEndMoveCounts\(/);
  assert.match(appCode, /function updateEndBannerMoveCounts\(/);
  assert.match(appCode, /function handleEndRematch\(/);
  assert.match(appCode, /hideEndBanner\(\);\s*newGame\(\);/);

  // 4. Direct-to-board Game Review (skips #revOv modal) + missed tactical detection (mate, fork, hanging, pin)
  const openAnalysisStart = appCode.indexOf('function openAnalysis()');
  const openAnalysisEnd = appCode.indexOf('async function runAnalysis(', openAnalysisStart);
  assert.ok(openAnalysisStart > 0 && openAnalysisEnd > openAnalysisStart);
  const openAnalysisBlock = appCode.slice(openAnalysisStart, openAnalysisEnd);
  assert.equal(openAnalysisBlock.includes('$("revOv").classList.add("open")'), false);
  assert.match(openAnalysisBlock, /enterBoardReview\(pickReviewStartPly\(reviewCache\)\)/);
  assert.match(appCode, /function detectMissedTactic\(/);
  assert.match(appCode, /type:\s*"mate"/);
  assert.match(appCode, /type:\s*"fork"/);
  assert.match(appCode, /type:\s*"hanging"/);
  assert.match(appCode, /type:\s*"pin"/);

  // 5. Firebase coachId allowlist includes alexandra & andrea, SW bumped to v92
  assert.match(fbCode, /"nadia",\s*"viktor",\s*"mei",\s*"atlas",\s*"gotham",\s*"magnus",\s*"alexandra",\s*"andrea"/);
  assert.match(swCode, /chessium-v93/);
});

test('Decluttered Home, Play Hub, End Banner, and Modals eliminate dense multi-line subtitle clutter (v91)', () => {
  const root = process.cwd();
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'public/css/styles.css'), 'utf8');
  const swCode = fs.readFileSync(path.join(root, 'public/sw.js'), 'utf8');

  for (const removedId of [
    'lblHeroPlaySub', 'lblPlayBotsSub', 'lblRowDailySub', 'lblPuzzleRushSub',
    'lblRowLeagueSub', 'spotDesc', 'lblRowEndgameSub', 'lblRowCoordSub',
    'lblRowHistorySub', 'endRevBigSub', 'lblHubTrainSub', 'lblRushModalSub', 'lblLocal2pModalSub'
  ]) {
    assert.equal(html.includes(`id="${removedId}"`), false, `${removedId} should be removed to keep UI airy`);
  }

  assert.match(html, /<b id="lblRowAcademy">Chess Academy<\/b><small id="lblRowAcademySub">67 lessons<\/small>/);
  assert.match(css, /\.hq-tile\{[^}]*min-height:62px/);
  assert.match(swCode, /chessium-v93/);
});

test('Standalone Game Review screen, Chess.com circular classification badges, badge-before-SAN ribbon, and bottom Next dock (v92)', () => {
  const root = process.cwd();
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'public/css/styles.css'), 'utf8');
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');
  const i18nCode = fs.readFileSync(path.join(root, 'public/js/i18n.js'), 'utf8');
  const swCode = fs.readFileSync(path.join(root, 'public/sw.js'), 'utf8');

  // 1. Standalone Game Review DOM controls (top title, summary trigger, coach verdict badge, bottom Next dock)
  assert.match(html, /id="gameBackBtn"[^>]*onclick="handleGameTopBack\(\)"/);
  assert.match(html, /id="revTopTitle"[^>]*>Game Review</);
  assert.match(html, /id="revReportTopBtn"[^>]*onclick="openReviewReportModal\(\)"/);
  assert.match(html, /id="cbRevBadge"/);
  assert.match(html, /id="reviewDock"/);
  assert.match(html, /id="revDockExplainBtn"/);
  assert.match(html, /id="revDockBestBtn"[^>]*onclick="toggleReviewBestPreview\(\)"/);
  assert.match(html, /id="revDockReportBtn"[^>]*onclick="openReviewReportModal\(\)"/);
  assert.match(html, /id="revDockNextBtn"[^>]*onclick="reviewNextStep\(\)"/);

  // 2. Solid circular classification badges in Chess.com palette + standalone review mode layout rules
  assert.match(css, /\.badge\{[^}]*border-radius:50%/);
  assert.match(css, /\.b-book\{background:#a88865;color:#fff\}/);
  assert.match(css, /\.b-bril\{background:#1baca6;color:#fff\}/);
  assert.match(css, /\.b-great\{background:#5c8bb0;color:#fff\}/);
  assert.match(css, /\.b-best\{background:#81b64c;color:#fff\}/);
  assert.match(css, /\.b-tricky\{background:#7b61ff;color:#fff\}/);
  assert.match(css, /\.b-inac\{background:#e5b83b;color:#fff\}/);
  assert.match(css, /\.b-mist\{background:#e6912c;color:#fff\}/);
  assert.match(css, /\.b-miss\{background:#ff7769;color:#fff\}/);
  assert.match(css, /\.b-blun\{background:#ca3431;color:#fff\}/);
  assert.match(css, /body\.review-mode \.review-dock\{display:grid\}/);

  // 3. Badge BEFORE SAN in movesList, numeric eval chip, why-explanations, and Next/Best/Back handlers
  assert.match(appCode, /class="bm-chip\$\{cur === w \? " cur" : ""\}" data-p="\$\{w\}">\$\{bw\}<span>\$\{esc\(h\[i\]\)\}<\/span>/);
  assert.match(appCode, /\$\{bb\}<span>\$\{esc\(h\[i \+ 1\]\)\}<\/span>/);
  assert.match(appCode, /function buildReviewVerdictTitle\(/);
  assert.match(appCode, /function formatReviewEvalChip\(/);
  assert.match(appCode, /function reviewNextStep\(/);
  assert.match(appCode, /function toggleReviewBestPreview\(/);
  assert.match(appCode, /function openReviewReportModal\(/);
  assert.match(appCode, /function handleGameTopBack\(/);

  // 4. Localized review labels in EN/AR & v92 cache bump
  assert.match(i18nCode, /revTopTitle:\s*"Game Review"/);
  assert.match(i18nCode, /revNextLbl:\s*"Next"/);
  assert.match(i18nCode, /revTopTitle:\s*"مراجعة المباراة"/);
  assert.match(i18nCode, /revNextLbl:\s*"التالي"/);
  assert.match(swCode, /chessium-v93/);
});

test('Witty Alien animated puppet triggers chest (Alien Gambit audio) exclusively on Alien Gambit Nxf7 or wins and writes Alien Gambit text (v93)', () => {
  const root = process.cwd();
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');
  const cssCode = fs.readFileSync(path.join(root, 'public/css/styles.css'), 'utf8');
  const swCode = fs.readFileSync(path.join(root, 'public/sw.js'), 'utf8');
  const assetHtml = fs.readFileSync(path.join(root, 'public/assets/aistudio/chessium-coach-v8_d44d38e8.html'), 'utf8');
  const gothamHtml = fs.readFileSync(path.join(root, 'public/assets/aistudio/chessium-coach-glasses-v6-restored_e65ac5b2.html'), 'utf8');

  // 1. All 11 puppet expression states exist in resolveAlienPuppetReaction
  assert.deepEqual([...BOT_CHAT.ALIEN_PUPPET_STATES], ['', 'rise', 'wg', 'chest', 'think', 'happy', 'rip', 'brill', 'shock hands', 'hands', 'shut']);

  // 2. Match start -> rise; Thinking -> think
  assert.equal(BOT_CHAT.resolveAlienPuppetReaction({ event: 'start' }).state, 'rise');
  assert.equal(BOT_CHAT.resolveAlienPuppetReaction({ event: 'thinking' }).state, 'think');

  // 3. Alien Gambit helper recognizes Caro-Kann Alien Gambit & Fried Liver Nxf7 lines, rejects unrelated moves
  const caroAlienHist = ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Nf6', 'Ng5', 'h6', 'Nxf7'];
  const friedLiverHist = ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Ng5', 'd5', 'exd5', 'Nxd5', 'Nxf7'];
  assert.equal(BOT_CHAT.isAlienGambitLineMove({ san: 'Nxf7' }, caroAlienHist, caroAlienHist.length), true);
  assert.equal(BOT_CHAT.isAlienGambitLineMove({ san: 'Nxf7+' }, friedLiverHist, friedLiverHist.length), true);
  assert.equal(BOT_CHAT.isAlienGambitLineMove({ san: 'Nxf7' }, ['e4', 'e5', 'Nf3', 'Nc6', 'Nxf7'], 5), false);
  assert.equal(BOT_CHAT.isAlienGambitLineMove({ san: 'Ng5' }, ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Nf6', 'Ng5'], 9), false);
  assert.equal(BOT_CHAT.isAlienGambitLineMove({ san: 'Ne6+' }, ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Bf5', 'Ng5', 'h6', 'Ne6'], 11), false);

  // 4. Alien Gambit Nxf7 (by bot OR by human White) triggers chest with >= 4200ms holdMs for the Alien Gambit voice clip
  const botChest = BOT_CHAT.resolveAlienPuppetReaction({ event: 'botMove', move: { san: 'Nxf7' }, historySans: caroAlienHist, ply: 11 });
  assert.equal(botChest.state, 'chest');
  assert.ok(botChest.holdMs >= 4200);
  const humanChest = BOT_CHAT.resolveAlienPuppetReaction({ event: 'humanMove', move: { san: 'Nxf7' }, historySans: caroAlienHist, ply: 11 });
  assert.equal(humanChest.state, 'chest');
  assert.ok(humanChest.holdMs >= 4200);

  // 5. Dialogue explicitly says "Alien Gambit" in EN & AR for Nxf7, Ng5 setup, and Witty Alien win
  const alienBot = { n: 'Witty Alien', opening: 'alien', r: 1650 };
  for (const l of ['en', 'ar']) {
    const sacDlg = BOT_CHAT.getBotMoveDialogue({ bot: alienBot, eventType: 'move', move: { san: 'Nxf7', from: 'g5', to: 'f7', captured: 'p' }, ply: 11, lang: l });
    assert.match(sacDlg.text, /Alien Gambit/i, `Nxf7 ${l} bubble should mention Alien Gambit`);
    const ng5Dlg = BOT_CHAT.getBotMoveDialogue({ bot: alienBot, eventType: 'move', move: { san: 'Ng5', from: 'e4', to: 'g5' }, ply: 9, lang: l });
    assert.match(ng5Dlg.text, /Alien Gambit/i, `Ng5 ${l} bubble should mention Alien Gambit`);
    const winDlg = BOT_CHAT.getBotMoveDialogue({ bot: alienBot, eventType: 'win', ply: 24, lang: l });
    assert.match(winDlg.text, /Alien Gambit/i, `win ${l} bubble should mention Alien Gambit`);
  }

  // 6. Unrelated moves must NEVER trigger chest (so Alien Gambit voice never plays out of context)
  assert.equal(BOT_CHAT.resolveAlienPuppetReaction({ event: 'botMove', move: { san: 'Ne6+' }, ply: 11 }).state, 'rip');
  assert.equal(BOT_CHAT.resolveAlienPuppetReaction({ event: 'botMove', move: { san: 'Ng5' }, ply: 9 }).state, 'wg');
  assert.equal(BOT_CHAT.resolveAlienPuppetReaction({ event: 'botMove', move: { san: 'Ne5' }, ply: 13 }).state, 'wg');
  assert.equal(BOT_CHAT.resolveAlienPuppetReaction({ event: 'botMove', move: { san: 'Qh5+' }, ply: 16, isCheck: true }).state, 'happy');
  assert.equal(BOT_CHAT.resolveAlienPuppetReaction({ event: 'botMove', move: { san: 'Qxd4', captured: 'q' }, ply: 20 }).state, 'happy');
  assert.equal(BOT_CHAT.resolveAlienPuppetReaction({ event: 'botMove', move: { san: 'd4' }, ply: 3 }).state, 'wg');
  assert.equal(BOT_CHAT.resolveAlienPuppetReaction({ event: 'botMove', move: { san: 'Kf1' }, ply: 18, cpBot: -280 }).state, 'hands');

  // 7. Human move & eval reactions: major capture / check / brilliant -> shock hands; blunder -> happy; crushing -> shut; 1...c6 -> wg; Kxf7 -> hands
  assert.equal(BOT_CHAT.resolveAlienPuppetReaction({ event: 'humanMove', move: { san: 'Qxd1+', captured: 'q' }, ply: 16, isCheck: true }).state, 'shock hands');
  assert.equal(BOT_CHAT.resolveAlienPuppetReaction({ event: 'humanMove', move: { san: 'Kxf7' }, ply: 12 }).state, 'hands');
  assert.equal(BOT_CHAT.resolveAlienPuppetReaction({ event: 'humanMove', move: { san: 'c6' }, ply: 2 }).state, 'wg');
  assert.equal(BOT_CHAT.resolveAlienPuppetReaction({ event: 'humanEval', humanClsCode: 'blun', humanCpLoss: 340, ply: 18 }).state, 'happy');
  assert.equal(BOT_CHAT.resolveAlienPuppetReaction({ event: 'humanEval', humanClsCode: 'bril', humanCpLoss: 0, ply: 22 }).state, 'shock hands');
  assert.equal(BOT_CHAT.resolveAlienPuppetReaction({ event: 'humanEval', humanClsCode: 'good', humanCpLoss: 20, cpBot: -420, ply: 26 }).state, 'shut');

  // 8. Match end & checkmate reactions: any Witty Alien win or bot checkmate -> rip; checkmated -> shock hands; loss -> shut; draw -> hands
  assert.equal(BOT_CHAT.resolveAlienPuppetReaction({ event: 'end', result: 'win', isCheckmate: true }).state, 'rip');
  assert.equal(BOT_CHAT.resolveAlienPuppetReaction({ event: 'end', result: 'win', isCheckmate: false }).state, 'rip');
  assert.equal(BOT_CHAT.resolveAlienPuppetReaction({ event: 'botMove', move: { san: 'Qh5#' }, isCheckmate: true, ply: 21 }).state, 'rip');
  assert.equal(BOT_CHAT.resolveAlienPuppetReaction({ event: 'end', result: 'loss', isCheckmate: true }).state, 'shock hands');
  assert.equal(BOT_CHAT.resolveAlienPuppetReaction({ event: 'end', result: 'loss', isCheckmate: false }).state, 'shut');
  assert.equal(BOT_CHAT.resolveAlienPuppetReaction({ event: 'end', result: 'draw' }).state, 'hands');

  // 9. Tap cycle excludes chest & idle resets cleanly
  const tapStates = Array.from({ length: 7 }, (_, i) => BOT_CHAT.resolveAlienPuppetReaction({ event: 'tap', tapIndex: i }).state);
  assert.deepEqual(tapStates, ['wg', 'happy', 'rip', 'think', 'shock hands', 'hands', 'shut']);
  assert.equal(tapStates.includes('chest'), false);
  assert.equal(BOT_CHAT.resolveAlienPuppetReaction({ event: 'idle' }).state, '');

  // 9b. Brilliant bot move triggers brill animation with spinning !! eyes & au3 audio
  const botBrillMove = BOT_CHAT.resolveAlienPuppetReaction({ event: 'botMove', move: { san: 'Bxh7+' }, ply: 17, isBrilliant: true, isCheck: true });
  assert.equal(botBrillMove.state, 'brill');
  assert.ok(botBrillMove.holdMs >= 2600);
  const botBrillEval = BOT_CHAT.resolveAlienPuppetReaction({ event: 'botEval', move: { san: 'Rxe6' }, ply: 23, botClsCode: 'bril' });
  assert.equal(botBrillEval.state, 'brill');
  assert.ok(botBrillEval.holdMs >= 2600);
  assert.equal(BOT_CHAT.resolveAlienPuppetReaction({ event: 'botEval', move: { san: 'Nf3' }, ply: 5, botClsCode: 'good' }), null);

  // 10. App & Asset embed wiring + 3-track audio unlock/mute + delayed end banner + human Alien Gambit bubble + SW precache
  assert.match(appCode, /ALIEN_PUPPET_ASSET\s*=\s*"\.\/assets\/aistudio\/chessium-coach-v8_d44d38e8\.html"/);
  assert.match(appCode, /function mountAlienPuppetStage\(/);
  assert.match(appCode, /function triggerAlienReaction\(/);
  assert.match(appCode, /function unlockAlienIframeAudio\(/);
  assert.match(appCode, /\["au",\s*"au2",\s*"au3"\]/);
  assert.match(appCode, /ALIEN_WIN_BANNER_DELAY_MS\s*=\s*3600/);
  assert.match(appCode, /&&\s*!endBannerDelayTimer\)\s*\$\("endBanner"\)\?\.classList\.add\("on"\)/);
  assert.match(appCode, /S\.snd === false/);
  assert.match(appCode, /isAlienGambitLineMove\?\.\(m,\s*histSans,\s*histSans\.length\)/);
  assert.match(cssCode, /\.av\.av-alien\{/);
  assert.match(cssCode, /body\.ingame\.vs-alien #ptop/);
  assert.match(assetHtml, /id="au2"/);
  assert.match(assetHtml, /id="au3"/);
  assert.match(assetHtml, /allAu=\[au,au2,au3\]/);
  assert.match(assetHtml, /vel=S\.map\(a=>a\.map\(\(\)=>0\)\)/);
  assert.match(assetHtml, /p\.get\('embed'\)==='1'/);
  assert.match(assetHtml, /d\.type==='alien-react'/);
  assert.match(assetHtml, /html\.embed,/);
  assert.match(swCode, /\.\/assets\/aistudio\/chessium-coach-v8_d44d38e8\.html/);

  // 11. GothamChess (Levy Rozman) animated puppet wired as BOTH Bot and Coach
  assert.match(appCode, /GOTHAM_PUPPET_ASSET\s*=\s*"\.\/assets\/aistudio\/chessium-coach-glasses-v6-restored_e65ac5b2\.html"/);
  assert.match(appCode, /function mountGothamPuppetStage\(/);
  assert.match(appCode, /function triggerGothamReaction\(/);
  assert.match(appCode, /function hydrateGothamCoachSlot\(/);
  assert.match(appCode, /function triggerGothamCoachReaction\(/);
  assert.match(appCode, /function syncGothamPuppetAudio\(/);
  assert.match(appCode, /function isRookSacrificeMove\(/);
  assert.match(cssCode, /\.av\.av-gotham\{/);
  assert.match(cssCode, /body\.ingame\.vs-gotham #ptop/);
  assert.match(gothamHtml, /id="au"/);
  assert.doesNotMatch(gothamHtml, /<button/i);
  assert.match(gothamHtml, /p\.get\('embed'\)==='1'/);
  assert.match(gothamHtml, /d\.type==='gotham-react'/);
  assert.match(gothamHtml, /d\.type==='gotham-audio'/);
  assert.match(gothamHtml, /html\.embed,/);
  assert.match(swCode, /\.\/assets\/aistudio\/chessium-coach-glasses-v6-restored_e65ac5b2\.html/);
  assert.match(swCode, /chessium-v93/);

  // 12. Fast instant-load caching, prefetch, poster fallback, and optimized WebP asset sizes
  const srvCode = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
  const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.match(srvCode, /assets\[\\\\\/\]aistudio\[\\\\\/\][\s\S]{0,120}immutable/i);
  assert.match(swCode, /isPuppetAsset\s*=/);
  assert.match(swCode, /!isPuppetAsset/);
  assert.match(indexHtml, /rel="prefetch"[^>]*chessium-coach-v8_d44d38e8\.html/);
  assert.match(indexHtml, /rel="prefetch"[^>]*chessium-coach-glasses-v6-restored_e65ac5b2\.html/);
  assert.match(appCode, /function warmPuppetAssets\(/);
  assert.match(cssCode, /\.puppet-poster\{/);
  assert.ok(assetHtml.length < 220000, `Alien v8 HTML should stay compact (<220KB), got ${assetHtml.length}`);
  assert.ok(gothamHtml.length < 150000, `Gotham HTML should stay compact (<150KB), got ${gothamHtml.length}`);

  // 13. GothamChess voiced "talk" emote triggers EXCLUSIVELY on rook sacrifices
  const gStart = appCode.indexOf('function resolveGothamPuppetReaction(');
  const gEnd = appCode.indexOf('const gothamPuppetCtrl =');
  const resolveGotham = new Function(`${appCode.slice(gStart, gEnd)}; return resolveGothamPuppetReaction;`)();
  assert.equal(resolveGotham({ event: 'botMove', move: { piece: 'r', san: 'Rxe6' }, isBrilliant: true, isRookSac: true }).state, 'talk');
  assert.equal(resolveGotham({ event: 'botEval', move: { piece: 'r', san: 'Rd8+' }, botClsCode: 'bril', isRookSac: true }).state, 'talk');
  assert.equal(resolveGotham({ event: 'reviewMove', move: { san: 'Rxc6' }, clsCode: 'bril', isRookSac: true }).state, 'talk');
  assert.equal(resolveGotham({ event: 'humanMove', move: { piece: 'r', san: 'Rxe6' }, isRookSac: true }).state, 'talk');
  assert.equal(resolveGotham({ event: 'humanEval', move: { piece: 'r', san: 'Rd8+' }, humanClsCode: 'bril', isRookSac: true }).state, 'talk');
  assert.notEqual(resolveGotham({ event: 'humanMove', move: { piece: 'r', san: 'Re1' } }).state, 'talk');
  assert.notEqual(resolveGotham({ event: 'start' }).state, 'talk');
  assert.notEqual(resolveGotham({ event: 'end', result: 'win' }).state, 'talk');
  assert.notEqual(resolveGotham({ event: 'coachTalk' }).state, 'talk');
  assert.notEqual(resolveGotham({ event: 'botMove', move: { piece: 'r', san: 'Re1' } }).state, 'talk');
  assert.notEqual(resolveGotham({ event: 'botMove', move: { piece: 'n', san: 'Nxf7' }, isBrilliant: true }).state, 'talk');
  assert.notEqual(resolveGotham({ event: 'reviewMove', move: { san: 'Nf3' }, clsCode: 'good' }).state, 'talk');
  for (let i = 0; i < 6; i++) {
    assert.notEqual(resolveGotham({ event: 'tap', tapIndex: i }).state, 'talk');
  }

  // 14. isRookSacrificeMove detects both player and Gotham rook sacrifices without failing on equal trades or non-rook moves
  const rsStart = appCode.indexOf('function isRookSacrificeMove(');
  const rsEnd = appCode.indexOf('function resolveGothamPuppetReaction(');
  const isRookSac = new Function('Chess', 'D', `${appCode.slice(rsStart, rsEnd)}; return isRookSacrificeMove;`)(Chess, { VAL: { p: 1, n: 3, b: 3, r: 5, q: 9 } });
  const testMove = (fen, san) => {
    const ch = new Chess(fen);
    const mv = ch.move(san);
    assert.ok(mv, `expected legal move ${san} in ${fen}`);
    return isRookSac(fen, mv);
  };
  assert.equal(testMove('6k1/5ppp/8/8/8/8/5PPP/5RK1 w - - 0 1', 'Re1'), false);
  assert.equal(testMove('3r2k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 'Rxd8+'), false);
  assert.equal(testMove('6k1/5p1p/8/8/8/8/6PP/5RK1 w - - 0 1', 'Rxf7'), true);
  assert.equal(testMove('6k1/8/8/8/8/8/6PP/5RK1 w - - 0 1', 'Rf8+'), true);
  assert.equal(testMove('r5k1/5ppp/4n3/8/8/8/5PPP/4R1K1 w - - 0 1', 'Rxe6'), true);
  assert.equal(testMove('3r2k1/5ppp/8/8/8/8/5PPP/3R2K1 b - - 0 1', 'Rxd1+'), false);
  assert.equal(testMove('4r1k1/5ppp/8/8/8/8/3R1PPP/3R2K1 w - - 0 1', 'Rd8'), false);
  assert.equal(testMove('6k1/5ppp/8/8/8/8/4rPPP/4R1K1 b - - 0 1', 'Rxe1+'), false);
  assert.equal(testMove('5rk1/6pp/8/8/8/8/5PPP/6K1 b - - 0 1', 'Rxf2'), true);
  assert.equal(testMove('6k1/5ppp/4n3/8/8/8/5PPP/6K1 b - - 0 1', 'Nd4'), false);
});

test('Review starts at move 1, revDockNextBtn supports fast-forward hold, real win-probability classifications trigger, and bots calibrate to true Elo', () => {
  const root = process.cwd();
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');

  // 1. pickReviewStartPly always starts at ply 1 when review items exist
  const startPlyBlock = appCode.slice(
    appCode.indexOf('function pickReviewStartPly('),
    appCode.indexOf('function buildReviewSummaryBubbleMsg(')
  );
  assert.match(startPlyBlock, /if\s*\(!rev\?\.items\?\.length\)\s*return 0;\s*return 1;/);

  // 2. revDockNextBtn is wired to bindHoldRepeatNext for long-press rapid advance + review badges always show
  assert.match(appCode, /function bindHoldRepeatNext\(/);
  assert.match(appCode, /bindHoldRepeatNext\(\s*\$\("revDockNextBtn"\)/);
  assert.match(appCode, /\(S\.liveBadges \|\| reviewMode\)/);

  // 3. Real Chess.com win-probability move classifications (bril, great, blunder, miss, mist, inac, book, best)
  assert.equal(PRO.evaluateReviewMove({ cpLoss: 0, beforeMoverCp: 20, afterMoverCp: 20, isBook: true }).code, 'book');
  assert.equal(PRO.evaluateReviewMove({ cpLoss: 0, beforeMoverCp: 40, afterMoverCp: 160, matchedBest: true, isSacrifice: true }).code, 'bril');
  assert.equal(PRO.evaluateReviewMove({ cpLoss: 0, beforeMoverCp: -90, afterMoverCp: 40, matchedBest: true, isGreat: true }).code, 'great');
  assert.equal(PRO.evaluateReviewMove({ cpLoss: 0, beforeMoverCp: 35, afterMoverCp: 35, matchedBest: true }).code, 'best');
  assert.equal(PRO.evaluateReviewMove({ cpLoss: 265, beforeMoverCp: 30, afterMoverCp: -235, matchedBest: false }).code, 'blun');
  assert.equal(PRO.evaluateReviewMove({ cpLoss: 8600, beforeMoverCp: 9998, afterMoverCp: 120, matchedBest: false }).code, 'blun');
  assert.equal(PRO.evaluateReviewMove({ cpLoss: 220, beforeMoverCp: 260, afterMoverCp: 40, matchedBest: false, isMiss: true }).code, 'miss');
  assert.equal(PRO.evaluateReviewMove({ cpLoss: 135, beforeMoverCp: 40, afterMoverCp: -95, matchedBest: false }).code, 'mist');
  assert.equal(PRO.evaluateReviewMove({ cpLoss: 65, beforeMoverCp: 30, afterMoverCp: -35, matchedBest: false }).code, 'inac');
  assert.equal(PRO.evaluateReviewMove({ cpLoss: 0, beforeMoverCp: 9999, afterMoverCp: 10000, isCheckmate: true, matchedBest: true, isGreat: true }).code, 'great');

  // 4. Genuine direct piece sacrifice (Greek Gift Bxh7+) and deflection sacrifice both detect as Brilliant
  const greekGift = new Chess('rnbq1rk1/ppp2ppp/4pn2/3p4/1b1P4/2NBPN2/PP3PPP/R1BQK2R w KQ - 0 7');
  const prevGreekFen = greekGift.fen();
  const Bxh7 = greekGift.move('Bxh7+');
  assert.ok(Bxh7);
  assert.equal(
    PRO.isPieceSacrificeMove({ prevFen: prevGreekFen, mv: Bxh7, moverBefore: 120, moverAfter: 145, cpLoss: 0, matched: true, ChessCtor: Chess, VAL: DATA.VAL }),
    true
  );

  // Deflection sacrifice: move Qa4 leaves Nd4 (or Bf4) cleanly en prise to win/deflect while keeping sound eval
  const defl = new Chess('4r1k1/5ppp/8/8/3b4/2N5/PP3PPP/2R1Q1K1 b - - 0 1');
  const prevDeflFen = defl.fen();
  const Re2 = defl.move('Rxe1+'); // leaves Bd4 en prise to Qxf3/etc.? No, test a clean non-check deflection: Qa5 leaving Nb4 hanging
  assert.ok(Re2);
  const hangPos = new Chess('6k1/5ppp/8/8/8/2p5/1N3PPP/3QK1R1 w - - 0 1'); // Pawn on c3 attacks Nb2; White ignores Nb2 and plays Qa4!
  const prevHangFen = hangPos.fen();
  const Qa4 = hangPos.move('Qa4');
  assert.ok(Qa4);
  assert.equal(
    PRO.isPieceSacrificeMove({ prevFen: prevHangFen, mv: Qa4, moverBefore: 150, moverAfter: 180, cpLoss: 0, matched: true, ChessCtor: Chess, VAL: DATA.VAL }),
    true
  );

  // 5. Calibrated real Elo profiles: 1500..2318 bots play full NNUE MultiPV with zero low-skill noise, tactical lock, and zero blunders >=1800
  const omar = DATA.BOTS.find((b: any) => b.e === 400);
  const alex = DATA.BOTS.find((b: any) => b.n === 'Alexandra Botez');
  const alien = DATA.BOTS.find((b: any) => b.n === 'Witty Alien');
  const magnus = DATA.BOTS.find((b: any) => b.n === 'Magnus Carlsen');
  assert.ok(omar && alex && alien && magnus);

  const pOmar = PRO.getCalibratedBotProfile(omar);
  const pAlex = PRO.getCalibratedBotProfile(alex);
  const pAlien = PRO.getCalibratedBotProfile(alien);
  const pMagnus = PRO.getCalibratedBotProfile(magnus);
  assert.equal(pOmar.mode, 'multipv');
  assert.ok(pOmar.blunder >= 0.2);
  assert.equal(pAlex.mode, 'multipv');
  assert.equal(pAlex.blunder, 0);
  assert.ok(pAlex.depth >= 9 && pAlex.maxDrop <= 18);
  assert.equal(pAlien.mode, 'multipv');
  assert.equal(pAlien.blunder, 0);
  assert.equal(pMagnus.mode, 'full');
  assert.equal(pMagnus.uciLimitStrength, false);

  // Alexandra (2044) & Witty Alien (2181) always pick tactical winner when #1 leads #2 by >= 35cp even with worst rng()
  const cands = [
    { move: 'd4e5', cp: 195 },
    { move: 'a2a3', cp: 140 },
    { move: 'h2h3', cp: -220 }
  ];
  assert.equal(PRO.pickCalibratedCandidate(cands, alex, () => 0.99), 'd4e5');
  assert.equal(PRO.pickCalibratedCandidate(cands, alien, () => 0.99), 'd4e5');
  // Even if #1 and #2 are within 20cp, Alexandra never picks a -220cp blunder
  const candsClose = [
    { move: 'g1f3', cp: 25 },
    { move: 'e2e4', cp: 18 },
    { move: 'g2g4', cp: -210 }
  ];
  for (const rVal of [0.01, 0.5, 0.99]) {
    const picked = PRO.pickCalibratedCandidate(candsClose, alex, () => rVal);
    assert.ok(picked === 'g1f3' || picked === 'e2e4');
  }
});

test('Auth checks once per state and isolates avatar, profile, and progress strictly per account UID', () => {
  // 1. Safe avatar validation (preset, local asset, Google photoURL, base64 up to 64k, rejects XSS/external)
  assert.equal(PRO.isSafeAvatarUrl('preset:king_gold'), true);
  assert.equal(PRO.isSafeAvatarUrl('/assets/aistudio/avatar.png'), true);
  assert.equal(PRO.isSafeAvatarUrl('https://lh3.googleusercontent.com/a/ACg8ocTest123=s96-c'), true);
  assert.equal(PRO.isSafeAvatarUrl('data:image/jpeg;base64,' + 'A'.repeat(25000)), true);
  assert.equal(PRO.isSafeAvatarUrl('data:image/jpeg;base64,' + 'A'.repeat(65000)), false);
  assert.equal(PRO.isSafeAvatarUrl('javascript:alert(1)'), false);
  assert.equal(PRO.isSafeAvatarUrl('https://evil.example.com/pic.png'), false);
  assert.equal(PRO.isSafeAvatarUrl('/assets/../etc/passwd.png'), false);
  assert.equal(PRO.isSafeAvatarUrl(''), false);

  // 2. Single-check auth transition resolver skips duplicate emissions for same (uid, verified)
  assert.deepEqual(
    { ...PRO.resolveAccountSwitchAction({ prevUid: 'u1', nextUid: 'u1', nextVerified: true, lastHandledKey: 'u1:1' }) },
    { action: 'skip', key: 'u1:1', switchedAccount: false }
  );
  assert.deepEqual(
    { ...PRO.resolveAccountSwitchAction({ prevUid: 'u1', nextUid: 'u1', nextVerified: true, lastHandledKey: 'u1:0' }) },
    { action: 'verifyChange', key: 'u1:1', switchedAccount: false }
  );
  assert.deepEqual(
    { ...PRO.resolveAccountSwitchAction({ prevUid: 'u1', nextUid: 'u2', nextVerified: true, lastHandledKey: 'u1:1' }) },
    { action: 'switch', key: 'u2:1', switchedAccount: true }
  );
  assert.deepEqual(
    { ...PRO.resolveAccountSwitchAction({ prevUid: 'u1', nextUid: null, nextVerified: false, lastHandledKey: 'u1:1' }) },
    { action: 'signout', key: 'guest:0', switchedAccount: true }
  );
  assert.deepEqual(
    { ...PRO.resolveAccountSwitchAction({ prevUid: null, nextUid: null, nextVerified: false, lastHandledKey: 'guest:0' }) },
    { action: 'skip', key: 'guest:0', switchedAccount: false }
  );

  // 3. Account A avatar/nick/bio/country/ratings NEVER leak into Account B
  const staleAccountA = {
    nick: 'OldAccountA',
    avatar: 'data:image/jpeg;base64,' + 'A'.repeat(120),
    bio: 'Old bio A',
    country: 'MA',
    elo: 1950,
    peakElo: 2010,
    puzElo: 1800,
    won: 12,
    badges: ['b1', 'b2'],
    leagueXp: 5000
  };
  const accountBCloud = {
    displayName: 'NewAccountB',
    avatar: 'preset:queen_neon',
    bio: 'Fresh B',
    country: 'EG',
    botElo: 920,
    peakElo: 940,
    puzElo: 860,
    wonBots: 1,
    badges: ['b_b'],
    leagueXp: 40
  };
  const mergedB = PRO.mergeCloudProfileForAccount({
    baseState: staleAccountA,
    cloudProfile: accountBCloud,
    user: { uid: 'uB', displayName: 'NewAccountB' },
    hasPendingLocalEdit: false
  });
  assert.equal(mergedB.avatar, 'preset:queen_neon');
  assert.equal(mergedB.nick, 'NewAccountB');
  assert.equal(mergedB.bio, 'Fresh B');
  assert.equal(mergedB.country, 'EG');
  assert.equal(mergedB.elo, 920);
  assert.equal(mergedB.won, 1);
  assert.equal(mergedB.leagueXp, 40);
  assert.deepEqual([...mergedB.badges], ['b_b']);

  // Cleared cloud avatar ("") stays cleared and does NOT inherit stale avatar
  const mergedCleared = PRO.mergeCloudProfileForAccount({
    baseState: staleAccountA,
    cloudProfile: { ...accountBCloud, avatar: '' },
    user: { uid: 'uB', displayName: 'NewAccountB', photoURL: 'https://lh3.googleusercontent.com/a/b=s96-c' },
    hasPendingLocalEdit: false
  });
  assert.equal(mergedCleared.avatar, '');

  // Brand-new account with null cloud profile uses only its own Google photoURL/displayName, zero Account A bleed
  const mergedBrandNew = PRO.mergeCloudProfileForAccount({
    baseState: staleAccountA,
    cloudProfile: null,
    user: { uid: 'uC', displayName: 'BrandNewC', photoURL: 'https://lh3.googleusercontent.com/a/c=s96-c' },
    hasPendingLocalEdit: false
  });
  assert.equal(mergedBrandNew.avatar, 'https://lh3.googleusercontent.com/a/c=s96-c');
  assert.equal(mergedBrandNew.nick, 'BrandNewC');
  assert.equal(mergedBrandNew.bio, '');
  assert.equal(mergedBrandNew.country, '');

  // Pending offline edit on the SAME account preserves user's newly uploaded avatar
  const ownNewAvatar = 'data:image/jpeg;base64,' + 'B'.repeat(120);
  const mergedPending = PRO.mergeCloudProfileForAccount({
    baseState: { ...accountBCloud, avatar: ownNewAvatar, nick: 'NewAccountB' },
    cloudProfile: accountBCloud,
    user: { uid: 'uB', displayName: 'NewAccountB' },
    hasPendingLocalEdit: true
  });
  assert.equal(mergedPending.avatar, ownNewAvatar);

  // 4. Static integration contracts across app.js, firebase-client.js, and server.js
  const root = process.cwd();
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');
  const fbCode = fs.readFileSync(path.join(root, 'public/js/firebase-client.js'), 'utf8');
  const srvCode = fs.readFileSync(path.join(root, 'server.js'), 'utf8');

  assert.match(appCode, /function acctStorageKey\(/);
  assert.match(appCode, /function switchActiveAccountContext\(/);
  assert.match(appCode, /lastAuthHandledKey/);
  assert.match(appCode, /authUpdateSeq/);
  assert.match(appCode, /authActionInFlight/);
  assert.match(appCode, /<img src="\$\{esc\(url\)\}" alt="Avatar" referrerpolicy="no-referrer"/);
  assert.match(appCode, /<img src="\$\{esc\(avUrl\)\}" alt="Me" referrerpolicy="no-referrer">/);
  assert.doesNotMatch(appCode, /if \(cloud\.avatar && !S\.avatar\)/);

  assert.match(fbCode, /if \(prevUid !== nextUid\)/);
  assert.match(fbCode, /lastEmittedAuthKey/);
  assert.match(fbCode, /function sanitizeAvatarField\(/);
  assert.match(fbCode, /lastVerifySentAt/);
  assert.match(fbCode, /auth\/cancelled-popup-request/);
  assert.match(fbCode, /auth\/too-many-requests/);
  assert.match(fbCode, /auth\/account-exists-with-different-credential/);

  assert.match(srvCode, /lh\[0-9a-z-\]\*\\\.googleusercontent\\\.com/);
  assert.match(srvCode, /base64,\[A-Za-z0-9\+\/=\]\{10,64000\}/);
});

test('pickSmartEndBadges dynamically showcases Brilliant, Tricky, highest-count categories, and key errors', () => {
  // 1. User's example: Brilliant + Tricky + Good 48 must prioritize all three
  const ex1 = [...PRO.pickSmartEndBadges({ bril: 1, tricky: 2, good: 48, best: 10, blun: 2 }, 3)];
  assert.deepEqual(ex1.map((x: any) => `${x.code}:${x.count}`), ['tricky:2', 'bril:1', 'good:48']);

  // 2. When Brilliant=0 and Tricky=0, never waste a slot on 0 — showcase highest count + key error + next best
  const ex2 = [...PRO.pickSmartEndBadges({ bril: 0, great: 1, best: 12, good: 8, blun: 3 }, 3)];
  assert.deepEqual(ex2.map((x: any) => `${x.code}:${x.count}`), ['best:12', 'good:8', 'blun:3']);

  // 3. When Tricky > 0 and no Brilliant, keep Tricky + highest-count positive + top error
  const ex3 = [...PRO.pickSmartEndBadges({ tricky: 1, good: 48, blun: 2, exc: 5 }, 3)];
  assert.deepEqual(ex3.map((x: any) => `${x.code}:${x.count}`), ['tricky:1', 'good:48', 'blun:2']);

  // 4. Clean game with only Best/Good/Book shows those exact 3 real categories
  const ex4 = [...PRO.pickSmartEndBadges({ best: 7, good: 11, book: 4 }, 3)];
  assert.deepEqual(ex4.map((x: any) => `${x.code}:${x.count}`), ['good:11', 'best:7', 'book:4']);

  // 5. All-zero game gracefully returns 3 clean default slots
  const ex5 = [...PRO.pickSmartEndBadges({}, 3)];
  assert.equal(ex5.length, 3);
  assert.ok(ex5.every((x: any) => x.count === 0));

  // 6. All 11 badge colors exist in styles.css
  const css = fs.readFileSync(path.join(process.cwd(), 'public/css/styles.css'), 'utf8');
  for (const code of ['book', 'bril', 'great', 'best', 'exc', 'good', 'tricky', 'inac', 'mist', 'miss', 'blun']) {
    assert.ok(css.includes(`.end-mc-ico.mc-${code}{`), `Missing CSS color for .end-mc-ico.mc-${code}`);
  }
});

test('Low-end phone performance optimizations preserve animations and eliminate GPU/layout bottlenecks', () => {
  // 1. Pure perf-lite detection helper
  assert.equal(PRO.shouldEnablePerfLite({ deviceMemory: 2, hardwareConcurrency: 8 }), true);
  assert.equal(PRO.shouldEnablePerfLite({ deviceMemory: 4, hardwareConcurrency: 8 }), true);
  assert.equal(PRO.shouldEnablePerfLite({ deviceMemory: 8, hardwareConcurrency: 4 }), true);
  assert.equal(PRO.shouldEnablePerfLite({ reducedMotion: true, deviceMemory: 16, hardwareConcurrency: 16 }), true);
  assert.equal(PRO.shouldEnablePerfLite({ isCoarsePointer: true, deviceMemory: 0, hardwareConcurrency: 6 }), true);
  assert.equal(PRO.shouldEnablePerfLite({ isCoarsePointer: true, deviceMemory: 8, hardwareConcurrency: 8 }), false);
  assert.equal(PRO.shouldEnablePerfLite({ isCoarsePointer: false, deviceMemory: 8, hardwareConcurrency: 8 }), false);

  const root = process.cwd();
  const css = fs.readFileSync(path.join(root, 'public/css/styles.css'), 'utf8');
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

  // 2. CSS eliminates stacked/idle drop-shadows and heavy mobile blur while preserving animations
  const pcLine = css.match(/^\.pc\{[^}]+\}/m)?.[0] || '';
  assert.ok(pcLine && !pcLine.includes('drop-shadow'), 'Idle .pc must not run drop-shadow filters');

  const dragGhostLine = css.match(/^\.drag-ghost\{[^}]+\}/m)?.[0] || '';
  assert.ok(dragGhostLine, 'Missing .drag-ghost rule');
  assert.equal((dragGhostLine.match(/drop-shadow/g) || []).length, 1, '.drag-ghost must not stack multiple drop-shadows');

  assert.match(css, /\.sq\{[^}]*contain:layout style paint/);
  assert.match(css, /@keyframes searchRing\{0%\{transform:scale/);
  assert.match(css, /@keyframes lowClkPulse\{50%\{background-color:[^}]*opacity:/);
  assert.match(css, /body\.dragging-piece \.clk\.low,[\s\S]*animation-play-state:paused/);
  assert.match(css, /body\.dragging-piece \.alien-puppet-frame,[\s\S]*pointer-events:none/);
  assert.match(css, /@media\(pointer:coarse\)\{\s*\.end-banner\{[^}]*backdrop-filter:none/);
  assert.match(css, /html\.perf-lite \.end-banner/);
  assert.match(css, /html\.perf-lite \.drag-ghost,[\s\S]*filter:none!important/);
  assert.match(css, /html\.perf-lite button\{transition:transform/);
  assert.match(css, /\.alien-puppet-stage\{[^}]*contain:layout style paint/);
  assert.match(css, /\.gotham-puppet-stage\{[^}]*contain:layout style paint/);

  // 3. JS keeps move animations active, caches arrows/clocks/squares, and guards global pointermove on touch devices
  assert.match(appCode, /let lastArrowsSig = "";/);
  assert.match(appCode, /function findSquarePieceEl\(/);
  assert.match(appCode, /let pendingLiveEvalUI = false;/);
  assert.match(appCode, /e\._lastTxt !== txt/);
  assert.match(appCode, /e\._lastLow !== low/);
  assert.match(appCode, /drag\.sqMap/);
  assert.match(appCode, /if \(window\.matchMedia\?\.\("\(hover: hover\) and \(pointer: fine\)"\)\.matches\)/);
  assert.match(appCode, /ghost\.decoding = "async"/);
  assert.match(appCode, /cg\.decoding = "async"/);
  assert.match(appCode, /function runPieceAnimation\(/);
  assert.match(html, /coarse && mem === 0 && \(cores === 0 \|\| cores <= 6\)/);
});

test('Move classification badges render SVG icons without raw letters, dedicated profile page exists, and gold styling is reduced', () => {
  const root = process.cwd();
  const css = fs.readFileSync(path.join(root, 'public/css/styles.css'), 'utf8');
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const i18n = fs.readFileSync(path.join(root, 'public/js/i18n.js'), 'utf8');

  // 1. Move classification icons: badgeGlyphHtml resolves real SVG icons and end banner uses badgeGlyphHtml
  assert.match(appCode, /function badgeGlyphHtml\(/);
  assert.match(appCode, /BADGE_SVGS\[code\]/);
  assert.match(appCode, /updateEndBannerMoveCounts\(\)[\s\S]*badgeGlyphHtml\(b\)/);
  assert.match(css, /\.end-mc-ico svg\s*\{[^}]*width:13px;/);

  // 2. Standalone Profile & Account Edit Page
  assert.match(html, /id="profEditOv"/);
  assert.match(html, /id="profAccountContent"/);
  assert.match(html, /onclick="openProfileEditPage\(\)"/);
  assert.match(appCode, /function openProfileEditPage\(focusSec\)/);
  assert.match(appCode, /function closeProfileEditPage\(\)/);
  assert.match(appCode, /function renderProfilePresets\(\)/);
  assert.match(appCode, /function renderProfileEditPage\(focusSec\)/);
  assert.match(css, /\.prof-page-ov/);
  assert.match(css, /\.prof-page-shell/);
  assert.match(i18n, /profEditPageTitle:/);
  assert.match(i18n, /profPhotoSec:/);

  // 3. Reduced gold across interactive elements
  assert.match(css, /\.go\.gold\{background:var\(--pri\);color:var\(--pri-ink\)\}/);
  assert.match(css, /\.ptabs button\.on\{color:#fff;border-bottom-color:var\(--pri\);background:var\(--s1\)\}/);
  assert.match(css, /\.dynamic-island:hover\{border-color:var\(--brand-accent\)\}/);
  assert.match(css, /#moves \.cur\{background:rgba\(37,99,235,\.22\);color:#93c5fd;font-weight:700\}/);
});

test('Lina animated puppet is clean, button-free, hero-idle locked, cached, and maps all emotes accurately', () => {
  const root = process.cwd();
  const appCode = fs.readFileSync(path.join(root, 'public/js/app.js'), 'utf8');
  const cssCode = fs.readFileSync(path.join(root, 'public/css/styles.css'), 'utf8');
  const swCode = fs.readFileSync(path.join(root, 'public/sw.js'), 'utf8');
  const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const linaHtml = fs.readFileSync(path.join(root, 'public/assets/aistudio/chessium-coach-girl-v4_bc50bb18.html'), 'utf8');

  assert.match(appCode, /LINA_PUPPET_ASSET\s*=\s*"\.\/assets\/aistudio\/chessium-coach-girl-v4_bc50bb18\.html"/);
  assert.match(appCode, /function mountLinaPuppetStage\(/);
  assert.match(appCode, /function triggerLinaReaction\(/);
  assert.match(appCode, /warmPuppetAssets[\s\S]{0,160}LINA_PUPPET_ASSET/);
  assert.match(cssCode, /\.av\.av-lina\{/);
  assert.match(cssCode, /\.bots-hero-av\.is-lina\{/);
  assert.match(cssCode, /body\.ingame\.vs-lina #ptop/);
  assert.match(swCode, /\.\/assets\/aistudio\/chessium-coach-girl-v4_bc50bb18\.html/);
  assert.match(swCode, /chessium-v93/);
  assert.match(indexHtml, /rel="prefetch"[^>]*chessium-coach-girl-v4_bc50bb18\.html/);

  assert.doesNotMatch(linaHtml, /<button/i);
  assert.match(linaHtml, /lina-ready/);
  assert.match(linaHtml, /lina-tapped/);
  assert.match(linaHtml, /d\.type!=='lina-react'/);
  assert.match(linaHtml, /IS_HERO=ROLE==='hero'/);
  assert.ok(linaHtml.length < 150000, `Lina HTML should stay compact (<150KB), got ${linaHtml.length}`);

  const lStart = appCode.indexOf('function resolveLinaPuppetReaction(');
  const lEnd = appCode.indexOf('const linaPuppetCtrl =');
  const resolveLina = new Function(`${appCode.slice(lStart, lEnd)}; return resolveLinaPuppetReaction;`)();
  assert.equal(resolveLina({ event: 'hero' }).state, 'idle');
  assert.equal(resolveLina({ event: 'idle' }).state, 'idle');
  assert.equal(resolveLina({ event: 'thinking' }).state, 'idle');
  assert.equal(resolveLina({ event: 'start' }).state, 'smile');
  assert.equal(resolveLina({ event: 'end', result: 'win' }).state, 'smile');
  assert.equal(resolveLina({ event: 'end', result: 'draw' }).state, 'smile');
  assert.equal(resolveLina({ event: 'end', result: 'loss' }).state, 'wow');
  assert.equal(resolveLina({ event: 'humanMove', isCheck: true }).state, 'wow');
  assert.equal(resolveLina({ event: 'humanMove', move: { captured: 'q' } }).state, 'wow');
  assert.equal(resolveLina({ event: 'humanMove', move: { captured: 'p' } }).state, 'idle');
  assert.equal(resolveLina({ event: 'humanEval', humanClsCode: 'bril' }).state, 'wow');
  assert.equal(resolveLina({ event: 'humanEval', cpBot: -260 }).state, 'wow');
  assert.equal(resolveLina({ event: 'humanEval', humanClsCode: 'blun' }).state, 'smile');
  assert.equal(resolveLina({ event: 'humanEval', cpBot: 300 }).state, 'smile');
  assert.equal(resolveLina({ event: 'botMove', isCheck: true }).state, 'smile');
  assert.equal(resolveLina({ event: 'botMove', cpBot: 260 }).state, 'smile');
  assert.equal(resolveLina({ event: 'botMove', cpBot: -300 }).state, 'wow');
  assert.equal(resolveLina({ event: 'botMove', cpBot: 0 }).state, 'idle');
  assert.deepEqual([0, 1, 2].map(i => resolveLina({ event: 'tap', tapIndex: i }).state), ['idle', 'smile', 'wow']);
});

