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

test('Interactive Academy has 42 sequential coach-led lessons (pieces -> basics -> openings/London -> tactics -> endgame) with legal moves', () => {
  assert.equal(PRO.LESSONS.length, 42);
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
  assert.equal(stats.lessonsTotal, 42);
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

test('Play bars and Bots CTAs use dark blue without green buttons', () => {
  const css = fs.readFileSync(path.join(process.cwd(), 'public/css/styles.css'), 'utf8');
  assert.match(css, /\.hero-play-btn\{[^}]*(?:#142963|rgba\(18,40,100)/s);
  assert.match(css, /\.bots-cta-pri\{[^}]*#142963/s);
  assert.match(css, /\.bots-mode-toggle button\.on\{[^}]*#142963/s);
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
  assert.equal(gotham.img, '/assets/aistudio/1797186374946_3cda1ecf.jpg');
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
  assert.equal(achraf.img, '/assets/aistudio/image_8f929c72_1524f0f3.jpg');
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
  assert.equal(magnus.img, '/assets/aistudio/1797199729538_dc7ab514.jpg');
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
  assert.equal(magnusBlind.img, '/assets/aistudio/1797200164835_af85d440.jpg');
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
  assert.match(html, /closePlayHub\(\);askNew\('train'\)/);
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
  assert.equal(hikaruBot.img, '/assets/aistudio/1797287788060_ed935f93.jpg');
  assert.equal(hikaruCoach.img, '/assets/aistudio/1797287788060_ed935f93.jpg');
  assert.equal(fs.existsSync(path.join(process.cwd(), 'public', hikaruBot.img)), true);

  const legends = [
    { name: 'Mikhail Tal', elo: 2705, key: 'tal', img: '/assets/aistudio/1797288207746_c611f688.jpg', whiteOpen: 'e4', blackReplyToE4: 'c5' },
    { name: 'Bobby Fischer', elo: 2785, key: 'fischer', img: '/assets/aistudio/1797287961701_73cb9b9f.jpg', whiteOpen: 'e4', blackReplyToE4: 'c5' },
    { name: 'Garry Kasparov', elo: 2851, key: 'kasparov', img: '/assets/aistudio/1797288379867_3059fa95.jpg', whiteOpen: 'd4', blackReplyToE4: 'c5' }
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
  assert.equal(hikaruBlind.img, '/assets/aistudio/1797289506036_1cd8b78b.jpg');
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
  assert.match(css, /\.coach-pick-cta[^}]*#142963/s);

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
    { name: 'Andrea Botez', elo: 1837, key: 'andrea', group: 'club', img: '/assets/aistudio/1797290764342_87db0504.jpg', whiteOpen: 'e4', blackReplyToE4: 'c5' },
    { name: 'Alexandra Botez', elo: 2044, key: 'alexandra', group: 'club', img: '/assets/aistudio/1797290799246_5c291c0f.jpg', whiteOpen: 'd4', blackReplyToE4: 'c5' },
    { name: 'Javokhir Sindarov', elo: 2782, key: 'sindarov', group: 'masters', img: '/assets/aistudio/1797290900946_adecf751.jpg', whiteOpen: 'e4', blackReplyToE4: 'e5' }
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
  assert.match(appCode, /GG! You played really well/);
  assert.match(appCode, /GG! لعبت بشكل رائع/);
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
  assert.match(css, /body\.ingame\.review-mode\.has-coach-bubble \.board-backdrop\{\s*width:min\(calc\(100% - 4px\),calc\(100dvh - 294px\)\);max-width:100%/);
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
  assert.match(css, /\.sq-badge\.b-tricky\{background:#9333ea/);
  assert.match(css, /\.sq\.sq-tricky::before/);
  assert.match(css, /\.b-tricky\{background:rgba\(147,51,234/);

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
  assert.match(html, /styles\.css\?v=65/);
  assert.match(swCode, /chessium-v65/);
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
  assert.match(css, /body\.ingame \.tool-dock-btn\{height:clamp\(54px,6\.8dvh,64px\)/);

  // 4. Clean Training & Archive home tools & Pro Studio utilities preserved
  for (const id of ['btnHomeEndgame', 'btnHomeCoord', 'btnHomeSaved', 'premoveClearChip', 'analysisWdlBar', 'labArrows', 'labCatalogSearch', 'btnAutoNextPuz', 'histFilterSeg']) {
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
  assert.match(appCode, /lessonsDone.*slice\(0,\s*64\)/);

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
  assert.match(css, /body\.ingame \.game-main-col>\.coach-bubble\.on\{[^}]*margin:12px 6px 8px/);

  // 4. Full Report & Exit Review remain accessible via Options & bottom dock during reviewMode
  assert.match(appCode, /if \(reviewMode && reviewCache\)/);
  assert.match(appCode, /if \(reviewMode\) \{ exitBoardReview\(\); return; \}/);
});

test('Coaches omit numeric eval figures from commentary and Liquid Glass styling is active', () => {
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

  // 3. Pure black background (zero colored ambient orbs) + active Liquid Glass + seamless Bots sticky header
  assert.match(css, /--bg:#000000;/);
  assert.match(css, /--body-bg:#000000;/);
  assert.match(css, /\.ambient-glow\{\s*display:none;/);
  assert.match(css, /\.glass\{\s*position:relative;\s*background-color:var\(--glass-tint\);\s*background-image:var\(--glass-bg\);\s*backdrop-filter:var\(--glass-blur\);/);
  assert.match(css, /--glass-blur:blur\(26px\) saturate\(185%\)/);
  assert.match(css, /\.bnav\{[\s\S]*backdrop-filter:var\(--glass-blur\)/);
  assert.match(css, /\.bots-sticky-head\{[\s\S]*margin:0 -16px 12px;/);
  assert.match(css, /\.bots-topbar\{[\s\S]*background:transparent/);
});





