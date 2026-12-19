/* Chessium Main Application Controller */
const D = window.CHESSIUM_DATA;
const A = window.CHESSIUM_AUDIO;
const I18N = window.CHESSIUM_I18N || { getLang: s => (s?.uiLang === "ar" ? "ar" : "en"), t: (_l, k, fb) => fb || k };
const L2P = window.CHESSIUM_LOCAL2P;
const PRO = window.CHESSIUM_PRO;
const BOT_CHAT = window.CHESSIUM_BOT_CHAT;
const game = new Chess();
const $ = id => document.getElementById(id);

const esc = s => String(s ?? "").replace(/[&<>"']/g, m => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
}[m]));

/* ---------- Persistent Local Settings & Offline Queue ---------- */
let S = {
  theme: 0, pc: "neo", snd: true, vol: 80, vibrate: false,
  hang: true, threatWarn: true, dark: true, premove: true, moveInput: "both",
  autoQueen: false, arrows: true, coords: true, coordMode: "inside",
  backdrop: 0, soundPack: "wood", confetti: true, uiLang: "en",
  legalDots: true, evalBar: true, liveBadges: true, confirmResign: true,
  coachId: "atlas", coachElo: 1200, coachLang: "auto", voiceAuto: false,
  elo: 800, peakElo: 800, puzElo: 800, won: 0, puzStreak: 0, lastDailyDate: "",
  winStreak: 0, bestWinStreak: 0, rushBest3: 0, rushBest5: 0, rushBestSurv: 0, coordBest: 0,
  leagueXp: 0, badges: [], dailyQuestState: "", ratingHistory: [800],
  nick: "Chessium Player", avatar: "", bio: "", country: "",
  bullet: 800, blitz: 800, rapid: 800,
  bulletGames: 0, blitzGames: 0, rapidGames: 0,
  onlineGames: 0, onlineWins: 0,
  lessonsDone: [], blindfoldElo: 2792,
  vibrateDefaultOff: true,
  pendingProfileSync: false
};
try { Object.assign(S, JSON.parse(localStorage.getItem("chx") || "{}")); } catch {}
if (!S.vibrateDefaultOff) {
  S.vibrate = false;
  S.vibrateDefaultOff = true;
  try { localStorage.setItem("chx", JSON.stringify(S)); } catch {}
}
if (typeof S.peakElo !== "number" || S.peakElo < S.elo) S.peakElo = S.elo;
if (typeof S.bulletGames !== "number") S.bulletGames = 0;
if (typeof S.blitzGames !== "number") S.blitzGames = 0;
if (typeof S.rapidGames !== "number") S.rapidGames = 0;
if (typeof S.onlineGames !== "number") S.onlineGames = 0;
if (typeof S.onlineWins !== "number") S.onlineWins = 0;
if (typeof S.winStreak !== "number") S.winStreak = 0;
if (typeof S.bestWinStreak !== "number") S.bestWinStreak = 0;
if (typeof S.rushBest3 !== "number") S.rushBest3 = 0;
if (typeof S.rushBest5 !== "number") S.rushBest5 = 0;
if (typeof S.rushBestSurv !== "number") S.rushBestSurv = 0;
if (typeof S.coordBest !== "number") S.coordBest = 0;
if (typeof S.leagueXp !== "number") S.leagueXp = 0;
if (!Array.isArray(S.badges)) S.badges = [];
S.badges = [...new Set(S.badges.filter(x => typeof x === "string"))].slice(0, 24);
if (!Array.isArray(S.lessonsDone)) S.lessonsDone = [];
S.lessonsDone = [...new Set(S.lessonsDone.filter(x => typeof x === "string"))].slice(0, 64);
if (typeof S.blindfoldElo !== "number" || !PRO?.BLINDFOLD_ELOS?.includes(S.blindfoldElo)) S.blindfoldElo = 2792;
if (typeof S.dailyQuestState !== "string") S.dailyQuestState = "";
if (!Array.isArray(S.ratingHistory) || !S.ratingHistory.length) S.ratingHistory = [S.elo || 800];
S.ratingHistory = S.ratingHistory.map(n => Math.max(100, Math.min(3500, Math.round(Number(n) || 800)))).slice(-30);
if (typeof S.avatar !== "string") S.avatar = "";
if (typeof S.bio !== "string") S.bio = "";
if (typeof S.country !== "string") S.country = "";
if (typeof S.dark !== "boolean") S.dark = true;
if (typeof S.premove !== "boolean") S.premove = true;
if (typeof S.threatWarn !== "boolean") S.threatWarn = true;
if (typeof S.confirmResign !== "boolean") S.confirmResign = true;
if (typeof S.autoQueen !== "boolean") S.autoQueen = false;
if (typeof S.coords !== "boolean") S.coords = true;
if (!["inside", "outside", "off"].includes(S.coordMode)) S.coordMode = S.coords ? "inside" : "off";
S.coords = S.coordMode === "inside";
if (!D.BACKDROPS[S.backdrop]) S.backdrop = 0;
if (!["wood", "glass", "tournament"].includes(S.soundPack)) S.soundPack = "wood";
if (typeof S.confetti !== "boolean") S.confetti = true;
if (S.uiLang !== "ar" && S.uiLang !== "en") S.uiLang = "en";
if (typeof S.legalDots !== "boolean") S.legalDots = true;
if (typeof S.evalBar !== "boolean") S.evalBar = true;
if (typeof S.liveBadges !== "boolean") S.liveBadges = true;
if (typeof S.arrows !== "boolean") S.arrows = true;
if (typeof S.vibrate !== "boolean") S.vibrate = false;
if (typeof S.voiceAuto !== "boolean") S.voiceAuto = false;
if (typeof S.autoNextPuz !== "boolean") S.autoNextPuz = false;
if (typeof S.vol !== "number") S.vol = 80;
if (!["both", "tap", "drag"].includes(S.moveInput)) S.moveInput = "both";
if (!D.COACHES.some(c => c.id === S.coachId)) S.coachId = "atlas";
if (!S.nick) S.nick = "Chessium Player";
if (!D.THEMES[S.theme]) S.theme = 0;
if (!D.SETS.includes(S.pc)) S.pc = "neo";

const CLIENT_ID = localStorage.getItem("chx_cid") || (() => {
  const id = "cid_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
  localStorage.setItem("chx_cid", id);
  return id;
})();

let localGames = [];
let syncQueue = [];
try { localGames = JSON.parse(localStorage.getItem("chx_games") || "[]"); } catch { localGames = []; }
try { syncQueue = JSON.parse(localStorage.getItem("chx_sync_queue") || "[]"); } catch { syncQueue = []; }

let profileSyncTimer = null;
function save(syncCloud = true) {
  try {
    if (syncCloud) S.pendingProfileSync = true;
    localStorage.setItem("chx", JSON.stringify(S));
  } catch {}
  if (syncCloud) scheduleCloudProfileSync();
  updateSyncUI();
}

function saveGamesStore() {
  try {
    localStorage.setItem("chx_games", JSON.stringify(localGames.slice(0, 40)));
    localStorage.setItem("chx_sync_queue", JSON.stringify(syncQueue.slice(0, 40)));
  } catch {}
  updateSyncUI();
}

function scheduleCloudProfileSync() {
  clearTimeout(profileSyncTimer);
  profileSyncTimer = setTimeout(() => { flushCloudSync(false); }, 1200);
}

A.configure(() => S);

const PUZZLES = D.validPuzzles();
const getCoach = () => D.COACHES.find(c => c.id === S.coachId) || D.COACHES[0];

/* ---------- Runtime State ---------- */
let bot = D.BOTS[3], human = "w", tc = D.TCS[0], flipped = false, selected = null, clock = { w: 0, b: 0 };
let selBot = 3, selSide = "w", selBotTc = 0, pending = "play", mode = "play", viewIdx = null;
let coachSide = "w";
let engine = null, ready = false, thinking = false, searchFen = "", searchTurn = "w", searchGid = 0, gid = 0, evalTxt = "+0.0", ended = null, done = false;
let multiSearch = null, hintPending = false, hintArrow = null, threatArrow = null, premoveQueue = [];
let userArrows = [], userHighlights = new Set();
let reviewCache = null, revActive = null, reviewMode = false;
let coachEval = null, preHumanEval = null, liveEvals = new Map(), liveEvalSeq = 0;
let pendingAnim = null, skipNextAnim = false;
let coachHistory = [];
let activePane = "moves";
let quotaInfo = null;
let local2pCfg = { whiteName: "Player 1", blackName: "Player 2", tcIdx: 0, autoFlip: true };
let local2pFlipTimer = 0, local2pDrawOffer = null;
let blindfoldMatch = false;
let customStartFen = null;
let activeLesson = null, lessonFilterCat = "all";
let lessonGuideSqs = [], lessonGuideArrows = [];
let botSpeechMuted = false, lastSearchBotCp = null;

const PUZ_PROG_KEY = "chx_puz_prog";
const PUZ_VALID_CATS = ["all", "mate", "fork", "pin", "gambit", "endgame"];
let puzProg = (() => {
  try {
    const raw = JSON.parse(localStorage.getItem(PUZ_PROG_KEY) || "{}");
    const cat = PUZ_VALID_CATS.includes(raw?.cat) ? raw.cat : "all";
    const idxByCat = (raw?.idxByCat && typeof raw.idxByCat === "object") ? raw.idxByCat : {};
    const solved = Array.isArray(raw?.solved) ? raw.solved.filter(x => typeof x === "string") : [];
    return { cat, idxByCat, solved: [...new Set(solved)].slice(-3000) };
  } catch {
    return { cat: "all", idxByCat: {}, solved: [] };
  }
})();
let puzCat = puzProg.cat || "all", puzIdx = 0, puzStep = 0, puzSolved = false, puzFailed = false, isDailyPuz = false;
let rushActive = false, rushMode = "3m", rushScore = 0, rushCombo = 0, rushLives = 3, rushEndsAt = 0, rushQueue = [], rushPtr = 0, rushTimer = 0;
let ws = null, wsReady = false, wsToken = localStorage.getItem("chx_tok") || "";
let onlineCat = "blitz", onlineTcIdx = 6, onlineSide = "r", onlineRoom = null;
let onlineLobby = { onlineCount: 0, queues: { bullet: 0, blitz: 0, rapid: 0 }, openRooms: [], leaderboard: { bullet: [], blitz: [], rapid: [] } };
let onlineQueued = false, onlineLastCount = 0, chatMuted = false, pendingQuickMatchTc = null;
let currentLab = "alien", labGroup = "all", labStep = 0, labFlipped = false;
let authMode = "signin";
let isOnline = typeof navigator !== "undefined" ? navigator.onLine : true;
let hubTcIdx = 4, hubMoreOpen = false;
let setView = "menu";
let threatAlertSq = null;
let lastCloudSyncErr = "";
let lastCoachSource = "stockfish";
let zenMode = false;
let lowTimeAlerted = { w: false, b: false };
let hubQueueStartAt = 0;
let hubQueueTimer = 0;
let onlineWaitStartAt = 0;
let onlineWaitTimer = 0;
let analysisLines = [];
let analysisDebounce = 0;
const ONBOARDED_UIDS_KEY = "chx_onboarded_uids";
let justSignedInAuthFlow = false;
let onboardingStep = 1;
let replayNextHoldBound = false;
let welcomeGuestDismissed = (() => {
  try { return sessionStorage.getItem("chx_guest_ok") === "1"; } catch { return false; }
})();
let welcomeAuthMode = "signin";
let legalActiveTab = "privacy";
let cloudLeaderboardRows = [];
const AUTH_HINT_KEY = "chx_auth_uid";
const bootStartAt = Date.now();
let authBootTimer = 0;
let splashDismissTimer = 0;
let botsReturnToGame = false;
let histFilter = "all";

function loadOnboardedUids() {
  try {
    const raw = JSON.parse(localStorage.getItem(ONBOARDED_UIDS_KEY) || "{}");
    return (raw && typeof raw === "object") ? raw : {};
  } catch { return {}; }
}

function markUidOnboarded(uid) {
  if (!uid) return;
  try {
    const map = loadOnboardedUids();
    map[String(uid)] = true;
    localStorage.setItem(ONBOARDED_UIDS_KEY, JSON.stringify(map));
  } catch {}
}

function isStrictBlindfoldLive() {
  return Boolean(blindfoldMatch && !ended && !game.game_over() && live() && !reviewMode && mode !== "puzzle" && mode !== "analyze" && mode !== "lesson");
}

function hideLessonHud() {
  activeLesson = null;
  lessonGuideSqs = [];
  lessonGuideArrows = [];
  document.body.classList.remove("lesson-mode");
  if ($("lessonHud")) $("lessonHud").style.display = "none";
}

const lang = () => I18N.getLang(S);
const tr = (k, fb) => I18N.t(lang(), k, fb);

function toast(msg, ms = 2400) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.add("on");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove("on"), ms);
}

/* ---------- Bilingual AR/EN Localization & Daily Quests / Leagues ---------- */
function applyLanguage() {
  const l = lang();
  const isAr = l === "ar";
  document.documentElement.lang = l;
  document.documentElement.dir = isAr ? "rtl" : "ltr";

  const mapText = {
    offlineBarText: tr("offlineBanner"),
    verifyBarText: tr("verifyBanner"),
    verifyResendBtn: tr("resend"),
    verifyCheckBtn: tr("checkVerified"),
    lblHomeBotElo: tr("botElo"),
    lblPlayBots: tr("playBots"),
    lblPlayBotsSub: tr("playBotsSub"),
    lblPlayOnline: tr("playOnline"),
    lblPlayCoach: tr("playCoach"),
    lblPuzzleRush: tr("puzzleRush"),
    lblPuzzleRushSub: tr("puzzleRushSub"),
    lblDailyQuests: tr("dailyQuests"),
    lblRatingsTitle: tr("ratingsTitle"),
    lblOpponentsTitle: tr("opponentsTitle"),
    lblModesTitle: tr("archiveToolsTitle"),
    lblRowRush: tr("puzzleRushRowTitle"),
    lblRowRushSub: tr("puzzleRushRowSub"),
    lblRowDaily: tr("dailyChallengeTitle"),
    lblRowDailySub: tr("dailyChallengeSub"),
    lblRowLeague: tr("leagueRowTitle"),
    lblRowLeagueSub: tr("leagueRowSub"),
    lblRowHistory: tr("savedGamesTitle"),
    lblRowHistorySub: tr("savedGamesSub"),
    lblRowEndgame: tr("endgameRowTitle"),
    lblRowEndgameSub: tr("endgameRowSub"),
    lblRowCoord: tr("coordRowTitle"),
    lblRowCoordSub: tr("coordRowSub"),
    lblEndgameModalTitle: tr("endgameModalTitle"),
    lblEndgameModalSub: tr("endgameModalSub"),
    lblCoordModalTitle: tr("coordModalTitle"),
    lblCoordModalSub: tr("coordModalSub"),
    lblCoordStartBtn: tr("coordStartBtn"),
    lblCoordFlipBtn: tr("coordFlipBtn"),
    lblBotsPageTitle: tr("botsScreenTitle"),
    lblBotsModePlay: tr("botsModePlay"),
    lblBotsModeTrain: tr("botsModeTrain"),
    lblBotsColor: tr("botsColorLbl"),
    lblBotsClock: tr("botsClockLbl"),
    lblBotsSideW: tr("sideWhite"),
    lblBotsSideB: tr("sideBlack"),
    lblBotsSideR: tr("sideRandom"),
    lblBotsBlindElo: tr("blindfoldEloLbl"),
    hubPlayBots: tr("hubPlayBots"),
    lblHubBots: tr("hubPlayBots"),
    lblHubBotsSub: tr("hubPlayBotsSub"),
    lblCoachPickerTitle: tr("chooseCoachTitle"),
    btnCoachPickerSave: tr("saveCoachBtn"),
    lblSetCoachChange: tr("changeCoachBtn"),
    lblPlayCoachModalTitle: tr("playCoach"),
    lblBtnOptions: tr("optionsBtn"),
    lblBtnUndo: tr("undo"),
    lblBtnHint: tr("hint"),
    revRetryBtn: tr("retryMistake"),
    revNextKeyBtn: tr("nextKeyMove"),
    revReportBtn: tr("fullReport"),
    revExitBtn: tr("exitReview"),
    lblRevModalTitle: tr("gameReviewTitle"),
    reanalyzeBtn: tr("reanalyzeBtn"),
    revInspectBtn: tr("revInspectBoardBtn"),
    revCloseBtn: tr("closeBtn"),
    lblChatModalTitle: tr("matchChatLbl"),
    lblRevWhiteAcc: tr("whiteAccuracy"),
    lblRevBlackAcc: tr("blackAccuracy"),
    endRevBigTitle: tr("gameReviewTitle"),
    endRevBigSub: tr("gameReviewSub"),
    endNewMatchBtn: tr("newMatch"),
    endHomeBtn: tr("homeBtn"),
    lblExplorerHeading: tr("explorerTitle"),
    lblPracticeLineBtn: tr("practiceLineBtn"),
    navHomeLbl: tr("navHome"),
    navPlayLbl: tr("navPlay"),
    navAnalyzeLbl: tr("navAnalyze"),
    navExpLbl: tr("navExplorer"),
    navPuzLbl: tr("navPuzzles"),
    lblHeroPlayTitle: tr("heroPlayTitle"),
    lblHeroPlaySub: tr("heroPlaySub"),
    lblPlayHubTitle: tr("playHubTitle"),
    lblHubStartText: tr("startGameCta"),
    lblHubMore: tr("friendMatchTitle"),
    lblHubTrain: tr("trainingModeTitle"),
    lblHubTrainSub: tr("hubTrainSub"),
    lblHubCoach: tr("playCoach"),
    lblHubCoachSub: tr("hubCoachSub"),
    lblTopLinesTitle: tr("topLinesTitle"),
    btnOpenLinesModal: lang() === "ar" ? "الخطوط" : "Lines",
    btnOpenFenModal: lang() === "ar" ? "FEN / PGN" : "FEN / PGN",
    btnPracticeHere: lang() === "ar" ? "العب" : "Play",
    btnResetAnalyze: tr("resetBoardBtn"),
    btnLabOpenCatalog: lang() === "ar" ? "الافتتاحيات ▾" : "Openings ▾",
    lblLabCatalogTitle: lang() === "ar" ? "الافتتاحيات (31)" : "Openings (31)",
    lblLabStepsModalTitle: lang() === "ar" ? "نقلات الافتتاحية" : "Opening Moves",
    btnRetryPuz: tr("puzzleRetryBtn"),
    btnSolPuz: tr("puzzleSolutionBtn"),
    btnHubCancelSearch: tr("cancelSearchBtn"),
    lblFriendMatchTitle: tr("friendMatchTitle"),
    btnCreateRoom: tr("createRoomBtn"),
    btnJoinCode: tr("joinCodeBtn"),
    btnCopyRoomCode: tr("copyCodeBtn"),
    btnCancelRoom: tr("cancelRoomBtn"),
    lblFenModalTitle: tr("loadFenPgn"),
    lblLoadFenBtn: tr("loadFenBtn"),
    lblRushModalTitle: tr("rushTitle"),
    lblRushModalSub: tr("rushSub"),
    lblRush3Btn: tr("rushMode3"),
    lblRush5Btn: tr("rushMode5"),
    lblRushSurvBtn: tr("rushModeSurv"),
    lblStartRushBtn: tr("startRush"),
    lblLeagueModalTitle: tr("leagueModalTitle"),
    lblSettingsTitle: setView === "theme" ? tr("setThemeCat") : setView === "games" ? tr("setGamesCat") : tr("settingsTitle"),
    lblSetCatStats: tr("statsTitle"),
    lblSetCatStatsSub: tr("statsSub"),
    lblSetCatTheme: tr("setThemeCat"),
    lblSetCatThemeSub: tr("setThemeCatSub"),
    lblSetCatGames: tr("setGamesCat"),
    lblSetCatGamesSub: tr("setGamesCatSub"),
    lblSetCatAccount: tr("setAcctCat"),
    lblSetBoardColor: tr("boardColor"),
    lblSetBackdrop: tr("boardBackdrop"),
    lblSetSkins: tr("pieceSkins"),
    lblSetDoneTop: tr("doneBtn"),
    lblGameOptTitle: tr("gameOptionsTitle"),
    lblGameOptClose: tr("closeBtn"),
    lblProfileModalTitle: tr("profileModalTitle"),
    lblProfResetBtn: isAr ? "إعادة ضبط" : "Reset",
    lblProfNameField: tr("displayNameLabel"),
    lblProfCountryField: tr("countryLabel"),
    lblProfBioField: tr("bioLabel"),
    lblProfStatsTitle: tr("careerStats"),
    lblProfCloudTitle: tr("cloudSyncTitle"),
    profSyncNowBtn: tr("syncNowBtn"),
    lblManageAcctBtn: tr("manageAccount"),
    lblProfCloseBtn: tr("closeBtn"),
    lblSaveProfBtn: tr("saveProfile"),
    lblRatingCurveTitle: tr("ratingCurveTitle"),
    lblProfBadgesTitle: tr("badgesShowcaseTitle"),
    lblSpotlightKicker: tr("spotlightKicker"),
    lblSpotlightAction: tr("spotlightAction"),
    lblHubLocal2p: tr("local2pTitle"),
    lblHubLocal2pSub: tr("local2pSub"),
    lblLocal2pModalTitle: tr("local2pModalTitle"),
    lblLocal2pModalSub: tr("local2pModalSub"),
    lblLocal2pTime: tr("local2pTimeLbl"),
    lblLocal2pStartBtn: tr("local2pStartBtn"),
    lblLocal2pCloseBtn: tr("closeBtn"),
    lblRowAcademy: tr("academyTitle"),
    lblRowAcademySub: tr("academySub"),
    lblAcademyModalTitle: tr("academyModalTitle"),
    lblAcademyModalSub: tr("academyModalSub"),
    lblHubAcademy: tr("hubAcademyTitle"),
    lblHubAcademySub: tr("hubAcademySub"),
    lblLessonCatAll: tr("lessonCatAll"),
    lblLessonCatPieces: tr("lessonCatPieces"),
    lblLessonCatOpening: tr("lessonCatOpening"),
    lblLessonCatTactics: tr("lessonCatTactics"),
    lblLessonCatEndgame: tr("lessonCatEndgame"),
    lessonHintBtn: tr("academyHintBtn"),
    lblNgBlindElo: tr("blindfoldEloLbl"),
    lblLocal2pAutoFlip: tr("local2pAutoFlipLbl"),
    lblLocal2pFlipOn: tr("local2pAutoFlipOn"),
    lblLocal2pFlipOff: tr("local2pAutoFlipOff"),
    lblProfAnalyticsTitle: tr("profAnalyticsTitle"),
    lblOnbStep1: tr("onbStep1Tag"),
    lblOnbStep2: tr("onbStep2Tag"),
    lblOnbCoachTitle: tr("onbCoachTitle"),
    lblOnbCoachSub: tr("onbCoachSub"),
    onbNextBtn: tr("onbContinueBtn"),
    lblOnbProfileTitle: tr("onbProfileTitle"),
    lblOnbProfileSub: tr("onbProfileSub"),
    lblOnbUploadBtn: tr("onbUploadPhoto"),
    lblOnbResetAvBtn: isAr ? "إعادة ضبط" : "Reset",
    lblOnbNameField: tr("displayNameLabel"),
    lblOnbCountryField: tr("countryLabel"),
    lblOnbBioField: tr("bioLabel"),
    lblOnbLangField: tr("langLabel"),
    onbFinishBtn: tr("onbFinishBtn"),
    lblHubAuthTitle: tr("onlineAuthBannerTitle"),
    lblHubAuthSub: tr("onlineAuthBannerSub"),
    btnHubSignIn: tr("signInToPlayBtn"),
    lblOnlineSide: tr("sideLbl"),
    lblSideRandom: tr("sideRandom"),
    lblSideWhite: tr("sideWhite"),
    lblSideBlack: tr("sideBlack"),
    lblWelcomeAuthWait: tr("welcomeAuthWait"),
    lblWelcomeHeadline: tr("welcomeHeadline"),
    lblWelcomeSub: tr("welcomeSub"),
    lblWelcomeFeat1: tr("welcomeFeat1"),
    lblWelcomeFeat2: tr("welcomeFeat2"),
    lblWelcomeFeat3: tr("welcomeFeat3"),
    lblWelcomeGoogleBtn: tr("welcomeGoogleBtn"),
    lblWelcomeAppleBtn: tr("welcomeAppleBtn"),
    lblWelcomeOrEmail: tr("welcomeOrEmail"),
    welcomeEmailToggleBtn: tr("welcomeEmailToggle"),
    lblWelcomeSignInTab: tr("welcomeSignInBtn"),
    lblWelcomeSignUpTab: tr("welcomeSignUpBtn"),
    welcomeForgotBtn: tr("welcomeForgotBtn"),
    welcomeGuestBtn: tr("welcomeGuestBtn"),
    btnWelcomePrivacy: tr("legalTabPrivacy"),
    btnWelcomeTerms: tr("legalTabTerms"),
    btnWelcomeFairPlay: tr("legalTabFairPlay"),
    lblSetLegalBtn: tr("legalBtnLabel"),
    lblAuthLegalBtn: tr("legalBtnLabel"),
    lblLegalTitle: tr("legalTitle"),
    lblLegalTabPrivacy: tr("legalTabPrivacy"),
    lblLegalTabTerms: tr("legalTabTerms"),
    lblLegalTabFairPlay: tr("legalTabFairPlay"),
    lblLegalCloseBtn: tr("closeBtn"),
    lblTrainingStudioTitle: tr("trainingStudioTitle"),
    premoveClearChip: "✕ " + tr("clearPremoveLbl"),
    btnAnalyzeThreat: tr("threat"),
    btnAutoNextPuz: tr("autoNextPuzLbl") + (S.autoNextPuz ? " ✓" : ""),
    btnLabAnalyze: tr("analyzeLineBtn"),
    btnFenCopyFen: tr("copyFenBtn"),
    btnFenCopyPgn: tr("copyPgnBtn"),
    btnFenDownloadPgn: tr("downloadPgnBtn"),
    lblHistModalTitle: tr("savedGamesTitle"),
    lblHistModalSub: tr("savedGamesSub"),
    lblHistAll: tr("histAll"),
    lblHistWins: tr("histWins"),
    lblHistLosses: tr("histLosses"),
    lblHistDraws: tr("histDraws"),
    lblHistCloseBtn: tr("closeBtn")
  };
  for (const [id, val] of Object.entries(mapText)) {
    const el = $(id);
    if (el && val) el.textContent = val;
  }
  const labSearchEl = $("labCatalogSearch");
  if (labSearchEl) labSearchEl.setAttribute("placeholder", tr("searchOpeningsPh"));
  syncCoachUI();
  renderSetMenuPreview();
  if ($("onboardingView")?.classList.contains("on") && onboardingStep === 1) renderOnboardingCoachGrid();
  if ($("coachPickerOv")?.classList.contains("open")) renderCoachPickerModal();
  if ($("coachNg")?.classList.contains("open")) renderActiveCoachPlayPreview();
  const spanMap = {
    lblCatBullet: tr("bullet"),
    lblCatBlitz: tr("blitz"),
    lblCatRapid: tr("rapid"),
    lblBotEloBox: tr("botElo"),
    lblPuzBox: tr("puzzles"),
    lblBotsBeatenBox: tr("botsBeaten")
  };
  for (const [id, val] of Object.entries(spanMap)) {
    const sp = document.querySelector(`#${id} span`);
    if (sp) sp.textContent = val;
  }
  const l2pWhiteLbl = document.querySelector("#lblLocal2pWhite span:last-child");
  if (l2pWhiteLbl) l2pWhiteLbl.textContent = tr("local2pWhiteLbl");
  const l2pBlackLbl = document.querySelector("#lblLocal2pBlack span:last-child");
  if (l2pBlackLbl) l2pBlackLbl.textContent = tr("local2pBlackLbl");
  const l2pDefs = L2P?.defaultNames(l) || { whiteName: "Player 1", blackName: "Player 2" };
  if ($("local2pWhiteInp")) $("local2pWhiteInp").placeholder = l2pDefs.whiteName;
  if ($("local2pBlackInp")) $("local2pBlackInp").placeholder = l2pDefs.blackName;
  if ($("btnLocal2pSwap")) {
    $("btnLocal2pSwap").title = tr("local2pSwapBtn");
    $("btnLocal2pSwap").setAttribute("aria-label", tr("local2pSwapBtn"));
  }
  syncProfileTopUI();
  updateSyncUI();
  updateHubLobbyMeta();
  updateDynamicIsland();
  syncCoachUI();
  if ($("local2pOv")?.classList.contains("open")) renderLocal2pTcGroups();
  if ($("lessonsOv")?.classList.contains("open")) renderLessonsList();
  if ($("botsPage")?.classList.contains("on")) renderBotsPage();
  if (mode === "lesson" && activeLesson) renderLessonHud();
  if ($("game")?.classList.contains("on")) { updateToolbar(); movesList(); }
  if ($("onbBackBtn")) $("onbBackBtn").setAttribute("aria-label", tr("onbBackBtn"));
  if ($("onboardingView")?.classList.contains("on")) {
    renderOnboardingCoachGrid();
    syncOnboardingLangSeg();
  }
  if ($("welcomeGateView")?.classList.contains("on")) syncWelcomeLangSeg();
  if ($("welcomeEmailSubmitBtn")) {
    $("welcomeEmailSubmitBtn").textContent = welcomeAuthMode === "signin" ? tr("welcomeSignInBtn") : tr("welcomeSignUpBtn");
  }
  if ($("legalOv")?.classList.contains("open")) renderLegalContent();
  if ($("set")?.classList.contains("open")) renderSettingsModal();
  if ($("profileOv")?.classList.contains("open")) renderProfileModal();
  requestAnimationFrame(() => positionBottomNavPill(null, true));
}

function toggleLanguage() {
  S.uiLang = lang() === "ar" ? "en" : "ar";
  save();
  applyLanguage();
  if ($("home").classList.contains("on")) home();
  if ($("game").classList.contains("on")) render();
  if ($("lab").classList.contains("on")) renderLabExplorer();
  if ($("leagueOv").classList.contains("open")) openLeagueModal();
  if ($("set").classList.contains("open")) openSet();
  toast(S.uiLang === "ar" ? "تم التبديل إلى العربية" : "Switched to English", 1800);
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function parseQuestState() {
  const today = todayKey();
  const quests = D.getDailyQuestsForDate(today);
  const parts = String(S.dailyQuestState || "").split("|");
  let prog = [0, 0, 0], claimed = [0, 0, 0];
  if (parts[0] === today && parts.length === 3) {
    prog = parts[1].split(",").map(n => Math.max(0, parseInt(n, 10) || 0)).slice(0, 3);
    claimed = parts[2].split(",").map(n => (n === "1" ? 1 : 0)).slice(0, 3);
    while (prog.length < 3) prog.push(0);
    while (claimed.length < 3) claimed.push(0);
  } else {
    S.dailyQuestState = `${today}|0,0,0|0,0,0`;
    save(false);
  }
  return { today, quests, prog, claimed };
}

function writeQuestState(st) {
  S.dailyQuestState = `${st.today}|${st.prog.join(",")}|${st.claimed.join(",")}`.slice(0, 48);
}

function recordQuestProgress(action, inc = 1) {
  const st = parseQuestState();
  let changed = false;
  st.quests.forEach((q, idx) => {
    if (q.action === action && st.prog[idx] < q.target) {
      st.prog[idx] = Math.min(q.target, st.prog[idx] + inc);
      changed = true;
    }
  });
  if (changed) {
    writeQuestState(st);
    save();
    renderHomeQuests();
  }
}

function claimQuest(slotIdx) {
  const st = parseQuestState();
  const q = st.quests[slotIdx];
  if (!q || st.prog[slotIdx] < q.target || st.claimed[slotIdx]) return;
  st.claimed[slotIdx] = 1;
  writeQuestState(st);
  S.leagueXp = Math.min(1000000, (S.leagueXp || 0) + q.xp);
  save();
  A.playSound("quest");
  toast(`+${q.xp} XP · ${lang() === "ar" ? q.nameAr : q.nameEn} ✓`);
  renderHomeQuests();
  if ($("home").classList.contains("on")) home();
  if ($("leagueOv").classList.contains("open")) openLeagueModal();
}

function runQuestAction(action) {
  if ($("leagueOv").classList.contains("open")) $("leagueOv").classList.remove("open");
  if (action === "play") askNew("play");
  else if (action === "puzzles") goPuzzles(false);
  else if (action === "rush") openRushModal();
  else if (action === "review") openHistoryModal();
  else if (action === "explorer") goLab();
}

function renderQuestsInto(el) {
  if (!el) return;
  const st = parseQuestState(), l = lang();
  el.innerHTML = st.quests.map((q, idx) => {
    const cur = Math.min(q.target, st.prog[idx] || 0);
    const pct = Math.round((cur / q.target) * 100);
    const doneQ = cur >= q.target;
    const claimedQ = st.claimed[idx] === 1;
    const qName = l === "ar" ? q.nameAr : q.nameEn;
    let btnHtml = `<button class="hd-btn" onclick="runQuestAction('${q.action}')">${l === "ar" ? "ابدأ" : "Go"}</button>`;
    if (claimedQ) btnHtml = `<span style="color:#4cc38a;font-weight:700">${tr("questClaimed")}</span>`;
    else if (doneQ) btnHtml = `<button class="hd-btn" style="color:#111;background:var(--gold);border-color:transparent" onclick="claimQuest(${idx})">${tr("questClaim")}</button>`;
    return `<div class="quest-item">
      <div class="quest-top"><span>${esc(qName)}</span><span class="quest-xp">+${q.xp} XP</span></div>
      <div class="quest-prog"><div style="width:${pct}%"></div></div>
      <div class="quest-foot"><span>${cur}/${q.target}</span>${btnHtml}</div>
    </div>`;
  }).join("");
}

function renderHomeQuests() {
  renderQuestsInto($("homeQuestsList"));
  renderQuestsInto($("leagueQuestsList"));
}

function unlockBadge(badgeId) {
  const def = D.BADGES_DEF.find(b => b.id === badgeId);
  if (!def || S.badges.includes(badgeId)) return false;
  if (S.badges.length >= 24) return false;
  S.badges.push(badgeId);
  S.leagueXp = Math.min(1000000, (S.leagueXp || 0) + def.xp);
  save();
  A.playSound("achievement");
  toast(`${lang() === "ar" ? "وسام جديد: " + def.nameAr : "Badge Unlocked: " + def.nameEn} (+${def.xp} XP)`, 3200);
  return true;
}

function recordRatingSnapshot(eloVal) {
  const val = Math.max(100, Math.min(3500, Math.round(Number(eloVal) || 800)));
  if (!Array.isArray(S.ratingHistory)) S.ratingHistory = [];
  if (S.ratingHistory[S.ratingHistory.length - 1] !== val || S.ratingHistory.length < 2) {
    S.ratingHistory.push(val);
    if (S.ratingHistory.length > 30) S.ratingHistory = S.ratingHistory.slice(-30);
  }
}

function openLeagueModal() {
  const l = lang();
  const xp = S.leagueXp || 0;
  const { current, next } = D.getLeagueForXp(xp);
  const leagueName = l === "ar" ? current.nameAr : current.nameEn;
  const nextInfo = next
    ? (l === "ar" ? `باقي ${next.minXp - xp} XP للوصول إلى ${next.nameAr}` : `${next.minXp - xp} XP to ${next.nameEn}`)
    : (l === "ar" ? "وصلت لأعلى دوري!" : "Top division reached!");
  $("leagueHeroBox").innerHTML = `
    <div class="league-crest">${current.icon}</div>
    <div style="flex:1;min-width:0">
      <b style="font-size:17px;display:block;color:${current.color}">${esc(leagueName)} ${tr("leagueLabel")}</b>
      <small style="color:var(--mut);font-size:12px;display:block;margin-top:2px">${xp} XP · ${esc(nextInfo)}</small>
    </div>`;
  renderHomeQuests();

  const rivals = [
    { name: "Tariq_MA", xp: Math.max(40, current.minXp + 185) },
    { name: "Yasmine99", xp: Math.max(25, current.minXp + 120) },
    { name: "KasparovFan", xp: Math.max(15, current.minXp + 65) },
    { name: (S.country ? S.country + " " : "") + (S.nick || "You"), xp, me: true },
    { name: "NourChess", xp: Math.max(10, Math.floor(xp * 0.72)) }
  ].sort((a, b) => b.xp - a.xp);
  $("leagueStandings").innerHTML = rivals.map((r, idx) => `
    <div class="league-row${r.me ? " me" : ""}">
      <span><b>#${idx + 1}</b> ${esc(r.name)}</span>
      <span style="color:var(--gold);font-weight:800">${r.xp} XP</span>
    </div>`).join("");

  $("leagueBadgesGrid").innerHTML = D.BADGES_DEF.map(b => {
    const has = S.badges.includes(b.id);
    const nm = l === "ar" ? b.nameAr : b.nameEn;
    const ds = l === "ar" ? b.descAr : b.descEn;
    return `<div class="badge-card${has ? " unlocked" : ""}">
      <div class="badge-ico">${b.icon}</div>
      <div><b>${esc(nm)}</b><small>${esc(ds)}</small></div>
    </div>`;
  }).join("");
  $("leagueOv").classList.add("open");
}

function launchConfetti() {
  if (!S.confetti) return;
  const layer = $("confettiLayer");
  if (!layer) return;
  const colors = ["#e2b66b", "#4cc38a", "#639bff", "#ff8a4c", "#f43f5e", "#ffffff"];
  const pieces = [];
  for (let i = 0; i < 42; i++) {
    const p = document.createElement("span");
    p.className = "confetti-piece";
    p.style.left = (Math.random() * 100).toFixed(1) + "vw";
    p.style.background = colors[i % colors.length];
    p.style.setProperty("--dx", Math.round((Math.random() - 0.5) * 160) + "px");
    p.style.setProperty("--rot", Math.round((Math.random() - 0.5) * 900) + "deg");
    p.style.setProperty("--dur", (1.4 + Math.random() * 0.9).toFixed(2) + "s");
    p.style.animationDelay = (Math.random() * 0.28).toFixed(2) + "s";
    layer.appendChild(p);
    pieces.push(p);
  }
  setTimeout(() => pieces.forEach(p => p.remove()), 2600);
}

/* ---------- Connectivity & Offline Sync ---------- */
function updateConnectivityUI() {
  isOnline = navigator.onLine;
  $("offlineBar").classList.toggle("on", !isOnline);
  if (!isOnline) {
    setWsPill("off", "Offline");
  } else if (!wsReady) {
    connectWS();
    flushCloudSync(true);
  }
  updateSyncUI();
}
window.addEventListener("online", () => {
  toast("عاد الاتصال بالإنترنت — جاري مزامنة بياناتك…");
  updateConnectivityUI();
});
window.addEventListener("offline", () => {
  toast("أنت الآن في وضع الأوفلاين — اللعب ضد البوتات والألغاز يعملان بشكل كامل");
  updateConnectivityUI();
});

function updateSyncUI() {
  const user = window.ChessiumAuth?.getUser?.();
  const l = lang();
  let txt = tr("localOnly");
  let isPending = true;
  let cloudDesc = l === "ar"
    ? "سجّل الدخول بحساب Google أو Apple أو البريد للمزامنة السحابية"
    : "Sign in with Google, Apple or Email to sync progress";

  if (user && !user.emailVerified) {
    txt = tr("verifyEmail");
    isPending = true;
    cloudDesc = `${user.email || user.displayName || ""} · ${tr("verifyEmail")}`;
  } else if (user) {
    if (lastCloudSyncErr && isOnline) {
      txt = l === "ar" ? "أعد المزامنة" : "Sync Retry";
      isPending = true;
    } else if (syncQueue.length > 0 || S.pendingProfileSync) {
      txt = isOnline
        ? (l === "ar"
          ? (syncQueue.length ? `مزامنة (${syncQueue.length})…` : "جاري المزامنة…")
          : (syncQueue.length ? `Syncing (${syncQueue.length})…` : "Syncing…"))
        : `Offline (${syncQueue.length})`;
      isPending = true;
    } else {
      txt = tr("synced");
      isPending = false;
    }
    cloudDesc = `${user.email || user.displayName || "Account"} · ${txt}`;
  }

  [$("syncBadge"), $("profSyncPill")].forEach(el => {
    if (!el) return;
    el.textContent = txt;
    el.className = isPending ? "sync-badge pending" : "sync-badge";
  });
  if ($("setCloudSummary")) $("setCloudSummary").textContent = cloudDesc;
  if ($("profSyncNowBtn")) {
    $("profSyncNowBtn").style.display = (user && user.emailVerified && isOnline && (syncQueue.length > 0 || S.pendingProfileSync || Boolean(lastCloudSyncErr)))
      ? "inline-flex"
      : "none";
  }
}

async function flushCloudSync(quiet = false) {
  const api = window.ChessiumAuth;
  const user = api?.getUser?.();
  if (!api || !user || !user.emailVerified || !navigator.onLine) {
    updateSyncUI();
    return;
  }
  try {
    if (S.pendingProfileSync || lastCloudSyncErr) {
      const ok = await api.saveCloudProfile(S);
      if (ok) {
        S.pendingProfileSync = false;
        lastCloudSyncErr = "";
        localStorage.setItem("chx", JSON.stringify(S));
        api.syncLeaderboardEntry?.(S).catch(() => {});
      }
    }
    if (syncQueue.length) {
      const { syncedIds, remaining } = await api.syncGamesQueue(syncQueue);
      if (syncedIds.length) {
        localGames = localGames.map(g => syncedIds.includes(g.id) ? { ...g, synced: true } : g);
        syncQueue = remaining;
        saveGamesStore();
        if (!quiet) toast(lang() === "ar" ? `تمت مزامنة ${syncedIds.length} مباراة مع حسابك` : `Synced ${syncedIds.length} game(s) to cloud`);
      }
    }
    if (!quiet && !lastCloudSyncErr && !S.pendingProfileSync) {
      toast(lang() === "ar" ? "تمت مزامنة حسابك بالكامل" : "Cloud profile synced");
    }
  } catch (e) {
    lastCloudSyncErr = String(e?.message || e || "sync_error");
    console.warn("Cloud sync error:", lastCloudSyncErr);
    if (!quiet) {
      toast(lang() === "ar" ? "تعذرت المزامنة حالياً — تم الحفظ محلياً" : "Sync deferred — progress saved locally");
    }
  }
  updateSyncUI();
}

async function refreshCloudLeaderboard() {
  const api = window.ChessiumAuth;
  if (!api?.loadCloudLeaderboard || !api?.getUser?.() || !navigator.onLine) return;
  try {
    const rows = await api.loadCloudLeaderboard();
    if (Array.isArray(rows)) {
      cloudLeaderboardRows = rows;
      if ($("playHubOv")?.classList.contains("open")) renderLeaderboard();
    }
  } catch {}
}

function recordCompletedGame(resObj) {
  if (mode === "puzzle" || !game.history().length) return;
  const opp = mode === "online"
    ? (onlineRoom?.players?.[human === "w" ? "b" : "w"]?.name || "Opponent")
    : mode === "local2p"
      ? `${local2pCfg.whiteName} vs ${local2pCfg.blackName}`
      : bot.n;
  const storedRes = mode === "local2p"
    ? (resObj.winnerColor === "w" ? "win" : resObj.winnerColor === "b" ? "loss" : "draw")
    : (resObj.score === 1 ? "win" : resObj.score === 0 ? "loss" : "draw");
  const entry = {
    id: "g_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
    mode: mode === "local2p" ? "play" : mode,
    displayMode: mode,
    opponent: String(opp).slice(0, 40),
    humanColor: mode === "local2p" ? "w" : human,
    result: storedRes,
    pgn: game.pgn() || game.history().join(" "),
    movesCount: game.history().length,
    tc: tc?.n || "Casual",
    createdAt: Date.now(),
    synced: false
  };
  localGames.unshift(entry);
  localGames = localGames.slice(0, 40);
  syncQueue.push(entry);
  saveGamesStore();
  flushCloudSync(true);
}

function resolvePlayerAvatarUrl(raw) {
  if (typeof raw !== "string") return "";
  const val = raw.trim();
  if (!val) return "";
  if (val.startsWith("preset:")) {
    return D.PRESET_AVATARS.find(a => a.id === val)?.uri || "";
  }
  if (/^\/assets\/[a-z0-9_./-]{1,120}\.(png|jpe?g|webp)$/i.test(val) && !val.includes("..")) return val;
  if (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]{10,20000}$/.test(val)) return val;
  return "";
}

function resolveProfileAvatarUrl() {
  return resolvePlayerAvatarUrl(S.avatar);
}

function getWsProfilePayload() {
  return {
    name: S.nick || "Chessium Player",
    country: S.country || "",
    avatar: S.avatar || ""
  };
}

function getMyOnlineCatElo(cat) {
  if (cat === "bullet") return { elo: S.bullet || 800, games: S.bulletGames || 0 };
  if (cat === "rapid") return { elo: S.rapid || 800, games: S.rapidGames || 0 };
  return { elo: S.blitz || 800, games: S.blitzGames || 0 };
}

function renderProfileAvatarHtml(fallbackLetter, extraStyle = "") {
  const url = resolveProfileAvatarUrl();
  if (url) return `<img src="${url}" alt="Avatar"${extraStyle ? ` style="${extraStyle}"` : ""}>`;
  return esc((fallbackLetter || S.nick || "C")[0].toUpperCase());
}

function syncProfileTopUI() {
  const user = window.ChessiumAuth?.getUser?.();
  const label = (S.nick && S.nick !== "Chessium Player")
    ? S.nick
    : (user?.displayName || user?.email?.split("@")[0] || (user ? "Account" : "Profile"));
  $("acctLabel").textContent = (S.country ? S.country + " " : "") + label;
  const avUrl = resolveProfileAvatarUrl();
  if (avUrl) {
    $("acctAv").innerHTML = `<img src="${avUrl}" alt="Me">`;
  } else if (user) {
    $("acctAv").innerHTML = `<span class="dot"></span>`;
  } else {
    $("acctAv").textContent = (label[0] || "C").toUpperCase();
  }
}

/* ---------- Firebase Authentication UI & Sync ---------- */
function getAuthHint() {
  try { return Boolean(localStorage.getItem(AUTH_HINT_KEY)); } catch { return false; }
}

function dismissBootSplash(immediate = false) {
  if (!document.body.classList.contains("auth-booting")) return;
  const splash = $("authBootSplash");
  if (immediate || !splash) {
    clearTimeout(splashDismissTimer);
    document.body.classList.remove("auth-booting");
    splash?.classList.remove("splash-leaving");
    return;
  }
  const minShowMs = 1350;
  const elapsed = Date.now() - bootStartAt;
  const waitMs = Math.max(0, minShowMs - elapsed);
  clearTimeout(splashDismissTimer);
  splashDismissTimer = setTimeout(() => {
    splash.classList.add("splash-leaving");
    setTimeout(() => {
      document.body.classList.remove("auth-booting");
      splash.classList.remove("splash-leaving");
    }, 420);
  }, waitMs);
}

async function onAuthStateUpdated(user) {
  clearTimeout(authBootTimer);
  const btn = $("acctBtn");
  const verifyBar = $("verifyBar");
  let hydratedCloud = null;
  let shouldOnboard = false;
  if (user) {
    try { localStorage.setItem(AUTH_HINT_KEY, user.uid); } catch {}
    btn.classList.add("signed");
    if (user.displayName && S.nick === "Chessium Player") {
      S.nick = user.displayName.slice(0, 20);
    }
    verifyBar.classList.toggle("on", !user.emailVerified);
    if (user.emailVerified && navigator.onLine) {
      try {
        const cloud = await window.ChessiumAuth.loadCloudProfile();
        hydratedCloud = cloud || null;
        if (cloud) {
          S.elo = Math.max(S.elo || 800, cloud.botElo || 800);
          S.peakElo = Math.max(S.peakElo || S.elo, cloud.peakElo || 800);
          S.puzElo = Math.max(S.puzElo || 800, cloud.puzElo || 800);
          ["bullet", "blitz", "rapid"].forEach(cat => {
            const cg = Number(cloud[cat + "Games"]) || 0;
            const lg = Number(S[cat + "Games"]) || 0;
            if (typeof cloud[cat] === "number" && cg >= lg) {
              S[cat] = cloud[cat];
              S[cat + "Games"] = cg;
            }
          });
          S.won = Math.max(S.won || 0, cloud.wonBots || 0);
          S.puzStreak = Math.max(S.puzStreak || 0, cloud.puzStreak || 0);
          S.bestWinStreak = Math.max(S.bestWinStreak || 0, cloud.bestWinStreak || 0);
          S.rushBest3 = Math.max(S.rushBest3 || 0, cloud.rushBest3 || 0);
          S.rushBest5 = Math.max(S.rushBest5 || 0, cloud.rushBest5 || 0);
          S.rushBestSurv = Math.max(S.rushBestSurv || 0, cloud.rushBestSurv || 0);
          S.leagueXp = Math.max(S.leagueXp || 0, cloud.leagueXp || 0);
          if (Array.isArray(cloud.badges) && cloud.badges.length) {
            S.badges = [...new Set([...S.badges, ...cloud.badges.filter(x => typeof x === "string")])].slice(0, 24);
          }
          if (Array.isArray(cloud.ratingHistory) && cloud.ratingHistory.length > (S.ratingHistory?.length || 0)) {
            S.ratingHistory = cloud.ratingHistory.slice(-30);
          }
          if (cloud.lastDailyDate && (!S.lastDailyDate || cloud.lastDailyDate > S.lastDailyDate)) {
            S.lastDailyDate = cloud.lastDailyDate;
          }
          if (cloud.displayName && S.nick === "Chessium Player") S.nick = cloud.displayName;
          if (cloud.avatar && !S.avatar) S.avatar = cloud.avatar;
          if (cloud.bio && !S.bio) S.bio = cloud.bio;
          if (cloud.country && !S.country) S.country = cloud.country;
          if (cloud.uiLang === "ar" || cloud.uiLang === "en") S.uiLang = cloud.uiLang;
          if (typeof cloud.backdrop === "number" && D.BACKDROPS[cloud.backdrop]) S.backdrop = cloud.backdrop;
          if (["inside", "outside", "off"].includes(cloud.coordMode)) { S.coordMode = cloud.coordMode; S.coords = cloud.coordMode === "inside"; }
          if (["wood", "glass", "tournament"].includes(cloud.soundPack)) S.soundPack = cloud.soundPack;
          if (typeof cloud.confetti === "boolean") S.confetti = cloud.confetti;
          if (typeof cloud.threatWarn === "boolean") S.threatWarn = cloud.threatWarn;
          localStorage.setItem("chx", JSON.stringify(S));
          applyTheme();
          applyLanguage();
        } else {
          S.pendingProfileSync = true;
        }
        await flushCloudSync(true);
        refreshCloudLeaderboard();
        const cloudGames = await window.ChessiumAuth.loadCloudGames();
        if (cloudGames?.length) {
          const seen = new Set(localGames.map(g => g.id));
          for (const cg of cloudGames) {
            if (!seen.has(cg.id)) localGames.push({ ...cg, createdAt: cg.createdAt?.toMillis?.() || Date.now(), synced: true });
          }
          localGames.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
          localGames = localGames.slice(0, 40);
          saveGamesStore();
        }
      } catch (e) {
        console.warn("Profile hydration failed:", e?.message || e);
      }
    }
    shouldOnboard = Boolean(
      PRO?.shouldTriggerOnboarding?.({
        user,
        cloudProfile: hydratedCloud,
        onboardedUids: loadOnboardedUids(),
        justLoggedIn: justSignedInAuthFlow
      })
    );
    justSignedInAuthFlow = false;
  } else {
    justSignedInAuthFlow = false;
    btn.classList.remove("signed");
    verifyBar.classList.remove("on");
    if ($("onboardingView")?.classList.contains("on") && new URLSearchParams(location.search).get("onboarding") !== "1") {
      home();
    }
  }
  syncProfileTopUI();
  updateHubLobbyMeta();

  const isAuthReady = Boolean(window.ChessiumAuth?.isReady?.());
  const isOnboardingUrl = new URLSearchParams(location.search).get("onboarding") === "1";
  const hasOfflineSavedSession = !navigator.onLine && getAuthHint();
  const showWelcome = !hasOfflineSavedSession && Boolean(
    PRO?.shouldShowWelcomeGate?.({
      user,
      authReady: isAuthReady,
      guestDismissed: welcomeGuestDismissed,
      isOnboarding: Boolean($("onboardingView")?.classList.contains("on")),
      searchParams: location.search
    })
  );

  if (shouldOnboard) {
    openOnboardingFlow(1);
  } else if (showWelcome && !$("game")?.classList.contains("on") && !$("lab")?.classList.contains("on") && !$("botsPage")?.classList.contains("on")) {
    openWelcomeGate();
  } else if (!isOnboardingUrl && ($("welcomeGateView")?.classList.contains("on") || !document.querySelector(".view.on"))) {
    home();
  } else if ($("home").classList.contains("on")) {
    home();
  }
  dismissBootSplash(false);
  if ($("profileOv")?.classList.contains("open")) renderProfileModal();
  if (wsReady) sendWSHello();
  refreshCoachQuota();
  renderAuthModal();
  updateSyncUI();
}

function syncWelcomeLangSeg() {
  if (!$("welcomeLangSeg")) return;
  seg("welcomeLangSeg", lang(), v => {
    S.uiLang = v;
    save(false);
    applyLanguage();
  });
}

function openWelcomeGate() {
  if ($("welcomeErr")) $("welcomeErr").style.display = "none";
  syncWelcomeLangSeg();
  show("welcomeGateView");
}

function continueAsGuestFromWelcome() {
  welcomeGuestDismissed = true;
  try { sessionStorage.setItem("chx_guest_ok", "1"); } catch {}
  home();
}

function showWelcomeError(msg) {
  const el = $("welcomeErr");
  if (!el) return;
  el.textContent = msg;
  el.style.display = "block";
}

function toggleWelcomeEmailForm() {
  const box = $("welcomeEmailForm");
  if (!box) return;
  const open = box.style.display !== "block";
  box.style.display = open ? "block" : "none";
  if (open) setWelcomeAuthMode(welcomeAuthMode);
}

function setWelcomeAuthMode(m) {
  welcomeAuthMode = m === "signup" ? "signup" : "signin";
  [...($("welcomeModeSeg")?.children || [])].forEach(b => b.classList.toggle("on", b.dataset.v === welcomeAuthMode));
  if ($("welcomeNameInp")) $("welcomeNameInp").style.display = welcomeAuthMode === "signup" ? "block" : "none";
  if ($("welcomeForgotBtn")) $("welcomeForgotBtn").style.display = welcomeAuthMode === "signin" ? "inline-block" : "none";
  if ($("welcomeEmailSubmitBtn")) {
    $("welcomeEmailSubmitBtn").textContent = welcomeAuthMode === "signin" ? tr("welcomeSignInBtn") : tr("welcomeSignUpBtn");
  }
}

async function handleWelcomeGoogleLogin() {
  if ($("welcomeErr")) $("welcomeErr").style.display = "none";
  justSignedInAuthFlow = true;
  try {
    await window.ChessiumAuth.signInWithGoogle();
    toast(lang() === "ar" ? "تم تسجيل الدخول عبر Google ✓" : "Signed in with Google ✓");
  } catch (e) {
    justSignedInAuthFlow = false;
    showWelcomeError(e.message);
  }
}

async function handleWelcomeAppleLogin() {
  if ($("welcomeErr")) $("welcomeErr").style.display = "none";
  justSignedInAuthFlow = true;
  try {
    await window.ChessiumAuth.signInWithApple();
    toast(lang() === "ar" ? "تم تسجيل الدخول عبر Apple ✓" : "Signed in with Apple ✓");
  } catch (e) {
    justSignedInAuthFlow = false;
    showWelcomeError(e.message);
  }
}

async function handleWelcomeEmailAuth() {
  if ($("welcomeErr")) $("welcomeErr").style.display = "none";
  const email = ($("welcomeEmailInp")?.value || "").trim();
  const pass = $("welcomePassInp")?.value || "";
  const name = ($("welcomeNameInp")?.value || "").trim();
  if (!email || !pass) {
    showWelcomeError(lang() === "ar" ? "أدخل البريد الإلكتروني وكلمة المرور." : "Enter your email address and password.");
    return;
  }
  justSignedInAuthFlow = true;
  try {
    if (welcomeAuthMode === "signin") {
      await window.ChessiumAuth.signInWithEmail(email, pass);
      toast(lang() === "ar" ? "تم تسجيل الدخول ✓" : "Signed in ✓");
    } else {
      await window.ChessiumAuth.registerWithEmail(email, pass, name || email.split("@")[0]);
      toast(lang() === "ar" ? "تم إنشاء الحساب! تم إرسال رابط التفعيل إلى بريدك." : "Account created! Verification link sent to your email.");
    }
  } catch (e) {
    justSignedInAuthFlow = false;
    showWelcomeError(e.message);
  }
}

async function handleWelcomeResetPassword() {
  if ($("welcomeErr")) $("welcomeErr").style.display = "none";
  const email = ($("welcomeEmailInp")?.value || "").trim();
  if (!email) {
    showWelcomeError(lang() === "ar" ? "اكتب بريدك الإلكتروني أولاً لإرسال رابط الاستعادة." : "Enter your email first to receive a reset link.");
    return;
  }
  try {
    await window.ChessiumAuth.resetPassword(email);
    toast(lang() === "ar" ? "تم إرسال رابط إعادة تعيين كلمة المرور ✓" : "Password reset link sent ✓");
  } catch (e) {
    showWelcomeError(e.message);
  }
}

function openLegalModal(tab = "privacy") {
  setLegalTab(tab);
  $("legalOv")?.classList.add("open");
}

function setLegalTab(tab = "privacy") {
  legalActiveTab = ["privacy", "terms", "fairplay"].includes(tab) ? tab : "privacy";
  [...($("legalTabsSeg")?.children || [])].forEach(b => b.classList.toggle("on", b.dataset.v === legalActiveTab));
  renderLegalContent();
}

function renderLegalContent() {
  const box = $("legalContent");
  if (!box) return;
  const isAr = lang() === "ar";
  const sections = {
    privacy: isAr ? [
      ["١. البيانات التي نحفظها", "عند تسجيل الدخول، نحفظ ملفك الشخصي (الاسم المعروض، الدولة، الصورة، التصنيفات، وسجل مبارياتك) عبر Firebase Auth و Cloud Firestore لمزامنة تقدمك بين الويب وتطبيق PWA."],
      ["٢. التخزين المحلي والعمل أوفلاين", "تُحفظ تفضيلات اللوحة والأصوات ومبارياتك الأوفلاين محلياً في جهازك عبر التخزين المحلي (localStorage) و Service Worker لتعمل بدون إنترنت."],
      ["٣. لوحة المتصدرين العامة", "يُعرض فقط اسمك المعروض وتصنيفك ورمز الدولة وعدد المباريات في لوحة المتصدرين. لا يتم نشر بريدك الإلكتروني أو بياناتك الخاصة لأي لاعب آخر."],
      ["٤. الدردشة والإبلاغ", "يمكنك كتم الدردشة أو الإبلاغ عن أي رسالة مسيئة داخل المباراة مباشرة لتتم مراجعتها وحماية اللاعبين."]
    ] : [
      ["1. Account & Progress Data", "When you sign in, Chessium stores your player profile (display name, country, avatar, Elo ratings, and saved games) in Firebase Authentication and Cloud Firestore so your progress stays synced across web and PWA."],
      ["2. Local Storage & Offline Mode", "Board themes, sound preferences, puzzles, and Stockfish games are cached locally on your device so you can play offline seamlessly."],
      ["3. Public Leaderboard Privacy", "Only your display name, rating, optional country code, and game counts appear on public leaderboards. Your email address and private records are never shared publicly."],
      ["4. Safety & Moderation", "You can mute match chat anytime or report inappropriate behavior directly from an active match."]
    ],
    terms: isAr ? [
      ["١. حسابات اللاعبين والأونلاين", "يجب تسجيل الدخول بحساب فعّال للمشاركة في مباريات الأونلاين المصنفة، غرف الأصدقاء، ولوحة المتصدرين. اللعب ضد البوتات والألغاز متاح دائماً بدون تسجيل."],
      ["٢. السلوك داخل المباريات", "يُمنع استخدام الألفاظ المسيئة أو مضايقة الخصوم أو استغلال البلاغات الكيدية أو محاولة تعطيل غرف اللعب."],
      ["٣. توفر الخدمة والمحتوى", "يتم التحقق من جميع النقلات والوقت واحتساب التصنيف على الخادم لضمان العدالة بين اللاعبين."]
    ] : [
      ["1. Accounts & Online Access", "A signed-in account is required for ranked online matches, friend invite rooms, and public leaderboards. Offline Stockfish bots, puzzles, and openings remain accessible anytime."],
      ["2. Acceptable Conduct", "Harassment, hate speech, spam in match chat, or attempts to disrupt live rooms may result in moderation or restricted matchmaking."],
      ["3. Authoritative Match Rules", "Server matchmaking validates legal chess moves, active clocks, and rating updates consistently for all players."]
    ],
    fairplay: isAr ? [
      ["١. حظر المساعدة الخارجية في الأونلاين", "يُمنع استخدام محركات الشطرنج أو أي مساعدة خارجية أثناء مباريات الأونلاين المباشرة. التلميحات والمدرب مخصصان للتدريب والمراجعة فقط."],
      ["٢. حماية التصنيف (Anti-Farming)", "يقوم الخادم بتحديد عدد المباريات المصنفة المتكررة بين نفس اللاعبين يومياً ويحتفظ بنسخة موثوقة من التصنيف لمنع التلاعب."],
      ["٣. اللعب النظيف في البداية", "يبدأ احتساب الوقت والمكافأة في الشطرنج المباشر بعد إكمال الطرفين للنقلة الأولى لضمان عدالة البداية."]
    ] : [
      ["1. No External Assistance in Online Play", "Using chess engines, external solvers, or real-time move assistance during live online matches is strictly prohibited. Coach hints are reserved for offline training and post-game review."],
      ["2. Rating Integrity", "Chessium caps repeated same-opponent rated farming per day and enforces authoritative server move validation and Elo updates."],
      ["3. Fair Clock & Match Start", "Clocks and increments activate cleanly once both players complete Move 1, ensuring fair starts across all connections."]
    ]
  };
  box.innerHTML = (sections[legalActiveTab] || sections.privacy).map(([title, body]) => `
    <div class="legal-section">
      <h4>${esc(title)}</h4>
      <p>${esc(body)}</p>
    </div>`).join("");
}

function syncOnboardingLangSeg() {
  if (!$("onbLangSeg")) return;
  seg("onbLangSeg", lang(), v => {
    S.uiLang = v;
    save(false);
    applyLanguage();
  });
}

let coachPickerTarget = null;
let coachPickerDraftId = null;
let coachPickerMuted = false;

function getCoachQuote(c, isAr = lang() === "ar") {
  if (!c) return "";
  return isAr ? (c.quoteAr || c.greet || "") : (c.quoteEn || c.greet || "");
}

function renderCoachPickerWidget(mountEl, selectedId, onSelect) {
  if (!mountEl) return;
  const isAr = lang() === "ar";
  const sel = D.COACHES.find(c => c.id === selectedId) || D.COACHES[0];
  const quote = getCoachQuote(sel, isAr);
  mountEl.innerHTML = `
    <div class="coach-pick-widget">
      <div class="coach-pick-hero">
        <div class="coach-pick-av"><img src="${sel.img}" alt="${esc(sel.n)}"></div>
        <div class="coach-pick-bubble">
          <p dir="${detectBidiDir(quote)}">${esc(quote)}</p>
          <small>${esc(sel.n)} · ${esc(sel.role)}</small>
        </div>
      </div>
      <div class="coach-pick-grid">
        ${D.COACHES.map(c => {
          const active = c.id === sel.id;
          const shortName = isAr ? (c.shortAr || c.short || c.n) : (c.short || c.n.split(" ")[0]);
          return `
            <button type="button" class="coach-pick-tile ${active ? "on" : ""}" data-coach-id="${c.id}" aria-pressed="${active}">
              <span class="coach-pick-frame"><img src="${c.img}" alt="${esc(c.n)}"></span>
              <span class="coach-pick-name">${esc(shortName)}</span>
            </button>`;
        }).join("")}
      </div>
    </div>`;
  mountEl.onclick = e => {
    const btn = e.target.closest("[data-coach-id]");
    if (!btn) return;
    if (!coachPickerMuted) A.playSound("move");
    onSelect(btn.dataset.coachId);
  };
}

function renderOnboardingCoachGrid() {
  const mount = $("onbCoachPickerMount");
  const legacyGrid = $("onbCoachGrid");
  if (mount) {
    renderCoachPickerWidget(mount, S.coachId, id => {
      S.coachId = id;
      save(false);
      syncCoachUI();
      renderOnboardingCoachGrid();
    });
  }
  if (legacyGrid) legacyGrid.innerHTML = "";
}

function renderCoachPickerModal() {
  const mount = $("coachPickerMount");
  if (!mount) return;
  const activeId = coachPickerDraftId || getCoach().id;
  renderCoachPickerWidget(mount, activeId, id => {
    coachPickerDraftId = id;
    renderCoachPickerModal();
  });
  if ($("lblCoachPickerTitle")) $("lblCoachPickerTitle").textContent = tr("chooseCoachTitle");
  if ($("btnCoachPickerSave")) $("btnCoachPickerSave").textContent = tr("saveCoachBtn");
  $("coachPickerSoundBtn")?.classList.toggle("muted", coachPickerMuted);
}

function openCoachPicker(source = "settings") {
  coachPickerTarget = source;
  coachPickerDraftId = getCoach().id;
  renderCoachPickerModal();
  $("coachPickerOv")?.classList.add("open");
}

function closeCoachPicker() {
  $("coachPickerOv")?.classList.remove("open");
}

function toggleCoachPickerVoice() {
  coachPickerMuted = !coachPickerMuted;
  $("coachPickerSoundBtn")?.classList.toggle("muted", coachPickerMuted);
  if (!coachPickerMuted) A.playSound("move");
}

function confirmCoachPicker() {
  const nextId = coachPickerDraftId || getCoach().id;
  const c = D.COACHES.find(x => x.id === nextId) || D.COACHES[0];
  S.coachId = c.id;
  save();
  syncCoachUI();
  renderSetMenuPreview();
  if ($("setGamesPane")?.classList.contains("on")) renderGamesSettings();
  if (mode === "lesson" && activeLesson) showLessonCoachBubble();
  else if (mode === "puzzle" && !rushActive) showPuzzleCoachBubble(puzSolved ? "solved" : (puzFailed ? "wrong" : "start"));
  if (reviewCache && $("revOv")?.classList.contains("open")) askAtlasReview();
  if (reviewMode && reviewCache) showReviewMoveCoachBubble();
  closeCoachPicker();
  toast(lang() === "ar" ? `تم اختيار المدرب: ${c.n}` : `Coach selected: ${c.n}`);
}

function syncOnboardingProfileFields() {
  const user = window.ChessiumAuth?.getUser?.();
  const countrySel = $("onbCountryInp");
  if (countrySel && !countrySel.options.length && $("profCountryInp")) {
    countrySel.innerHTML = $("profCountryInp").innerHTML;
  }
  const fallbackName = (S.nick && S.nick !== "Chessium Player")
    ? S.nick
    : (user?.displayName || user?.email?.split("@")[0] || "Chessium Player");
  if ($("onbAvPreview")) $("onbAvPreview").innerHTML = renderProfileAvatarHtml(fallbackName);
  if ($("onbNameInp")) $("onbNameInp").value = (S.nick && S.nick !== "Chessium Player") ? S.nick : (user?.displayName || "");
  if ($("onbCountryInp")) $("onbCountryInp").value = S.country || "";
  if ($("onbBioInp")) $("onbBioInp").value = S.bio || "";
  syncOnboardingLangSeg();
}

function goOnboardingStep(step = 1) {
  onboardingStep = step === 2 ? 2 : 1;
  $("onbStep1")?.classList.toggle("on", onboardingStep === 1);
  $("onbStep2")?.classList.toggle("on", onboardingStep === 2);
  if (onboardingStep === 1) renderOnboardingCoachGrid();
  else syncOnboardingProfileFields();
  window.scrollTo(0, 0);
}

function openOnboardingFlow(step = 1) {
  $("authOv")?.classList.remove("open");
  $("profileOv")?.classList.remove("open");
  $("playHubOv")?.classList.remove("open");
  if (!D.COACHES.some(c => c.id === S.coachId)) S.coachId = D.COACHES[0].id;
  show("onboardingView");
  goOnboardingStep(step);
}

function clearOnboardingAvatar() {
  S.avatar = "";
  save(false);
  syncProfileTopUI();
  if ($("onbAvPreview")) $("onbAvPreview").innerHTML = renderProfileAvatarHtml($("onbNameInp")?.value || S.nick);
}

function handleOnboardingAvatarUpload(inp) {
  const file = inp?.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      let sz = 160;
      const canvas = document.createElement("canvas");
      const minSide = Math.min(img.width, img.height);
      const sx = (img.width - minSide) / 2;
      const sy = (img.height - minSide) / 2;
      let dataUrl = "";
      for (const q of [0.76, 0.62, 0.48]) {
        canvas.width = sz;
        canvas.height = sz;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, sz, sz);
        dataUrl = canvas.toDataURL("image/jpeg", q);
        if (dataUrl.length <= 58000) break;
        sz = 120;
      }
      S.avatar = dataUrl.slice(0, 62000);
      save(false);
      syncProfileTopUI();
      if ($("onbAvPreview")) $("onbAvPreview").innerHTML = renderProfileAvatarHtml($("onbNameInp")?.value || S.nick);
      toast(lang() === "ar" ? "تم تحديث الصورة الشخصية ✓" : "Profile photo updated ✓");
    };
    img.src = String(reader.result || "");
  };
  reader.readAsDataURL(file);
  inp.value = "";
}

function finishOnboardingFlow() {
  const user = window.ChessiumAuth?.getUser?.();
  const nm = ($("onbNameInp")?.value || "").trim().slice(0, 32)
    || (user?.displayName || "").slice(0, 32)
    || "Chessium Player";
  S.nick = nm;
  S.country = $("onbCountryInp")?.value || "";
  S.bio = ($("onbBioInp")?.value || "").trim().slice(0, 80);
  if (user?.uid) markUidOnboarded(user.uid);
  save(true);
  document.body.classList.remove("onboarding");
  syncCoachUI();
  syncProfileTopUI();
  if (wsReady) sendWSHello();
  home();
  toast(lang() === "ar" ? "أهلاً بك في Chessium!" : "Welcome to Chessium!");
}

function openProfileModal() {
  renderProfileModal();
  $("profileOv").classList.add("open");
}

function renderRatingChartSvg() {
  const el = $("profRatingChart");
  if (!el) return;
  const raw = Array.isArray(S.ratingHistory) && S.ratingHistory.length ? S.ratingHistory : [S.elo || 800];
  const pts = raw.length === 1 ? [raw[0], raw[0]] : raw;
  const minR = Math.min(...pts) - 25;
  const maxR = Math.max(...pts) + 25;
  const span = Math.max(40, maxR - minR);
  const w = 360, h = 88, padX = 10, padY = 12;
  const coords = pts.map((v, i) => {
    const x = Math.round(padX + (i / Math.max(1, pts.length - 1)) * (w - padX * 2));
    const y = Math.round(h - padY - ((v - minR) / span) * (h - padY * 2));
    return [x, y];
  });
  const poly = coords.map(c => c.join(",")).join(" ");
  const lastC = coords[coords.length - 1];
  el.innerHTML = `
    <defs><linearGradient id="pgArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#e2b66b" stop-opacity="0.34"/><stop offset="100%" stop-color="#e2b66b" stop-opacity="0.02"/></linearGradient></defs>
    <polygon points="${padX},${h - padY} ${poly} ${w - padX},${h - padY}" fill="url(#pgArea)"/>
    <polyline points="${poly}" fill="none" stroke="var(--gold)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="${lastC[0]}" cy="${lastC[1]}" r="4.2" fill="#4cc38a" stroke="#fff" stroke-width="1.5"/>
    <text x="10" y="14" fill="var(--mut)" font-size="10" font-family="JetBrains Mono,monospace">${Math.max(...pts)}</text>
    <text x="10" y="83" fill="var(--mut)" font-size="10" font-family="JetBrains Mono,monospace">${Math.min(...pts)}</text>`;
}

function renderProfileModal() {
  const user = window.ChessiumAuth?.getUser?.();
  const l = lang();
  const displayName = (S.nick && S.nick !== "Chessium Player") ? S.nick : (user?.displayName || "Chessium Player");
  const { current } = D.getLeagueForXp(S.leagueXp || 0);
  const leagueTxt = `${l === "ar" ? current.nameAr : current.nameEn} ${tr("leagueLabel")}`;
  if ($("profHeroName")) $("profHeroName").textContent = (S.country ? `[${S.country}] ` : "") + displayName;
  if ($("profHeroBio")) {
    $("profHeroBio").textContent = S.bio
      ? `${S.bio} · ${leagueTxt}`
      : `${leagueTxt} · ${S.leagueXp || 0} ${tr("xpLabel")} · Elo ${S.elo}`;
  }
  $("profAvPreview").innerHTML = renderProfileAvatarHtml(displayName);
  $("profNameInp").value = S.nick || "";
  $("profCountryInp").value = S.country || "";
  $("profBioInp").value = S.bio || "";
  const totalG = localGames.length;
  const winsG = localGames.filter(g => g.result === "win").length;
  const drawsG = localGames.filter(g => g.result === "draw").length;
  const lossesG = Math.max(0, totalG - winsG - drawsG);
  const winRate = totalG ? Math.round((winsG / totalG) * 100) : 0;

  renderRatingChartSvg();
  const wdlEl = $("profWdlBar");
  if (wdlEl) {
    const wp = totalG ? Math.round((winsG / totalG) * 100) : 34;
    const dp = totalG ? Math.round((drawsG / totalG) * 100) : 32;
    const lp = Math.max(0, 100 - wp - dp);
    wdlEl.innerHTML = `
      <div class="wdl-track"><div class="wdl-w" style="width:${wp}%"></div><div class="wdl-d" style="width:${dp}%"></div><div class="wdl-l" style="width:${lp}%"></div></div>
      <div class="wdl-lbl">
        <span style="color:#4cc38a">${l === "ar" ? "فوز" : "Wins"}: ${winsG}</span>
        <span style="color:var(--gold)">${l === "ar" ? "تعادل" : "Draws"}: ${drawsG}</span>
        <span style="color:#ff7b7f">${l === "ar" ? "خسارة" : "Losses"}: ${lossesG}</span>
      </div>`;
  }

  $("profStats").innerHTML = [
    ["Bullet", formatCatRating(S.bullet, S.bulletGames)],
    ["Blitz", formatCatRating(S.blitz, S.blitzGames)],
    ["Rapid", formatCatRating(S.rapid, S.rapidGames)],
    ["Bot Elo", S.elo],
    ["Win Rate", `${winRate}% (${totalG}g)`],
    ["Rush Best (3m)", S.rushBest3 || 0]
  ].map(([k, v]) => `<div class="prof-stat"><small>${k}</small><b>${v}</b></div>`).join("");

  const anBox = $("profAnalyticsBox");
  if (anBox && PRO?.computeProfileAnalytics) {
    const rep = PRO.computeProfileAnalytics(localGames, S.lessonsDone, D.detectOpening);
    const opsHtml = rep.topOpenings.length
      ? rep.topOpenings.map(op => `<button type="button" class="prof-op-row" data-op="${esc(op.name)}"><b>${esc(op.name)}</b><span>${op.played}g · ${op.winRate}%</span></button>`).join("")
      : `<div class="note" style="margin:2px 0">${esc(tr("profNoOpenings"))}</div>`;
    anBox.innerHTML = `
      <div class="prof-split-grid">
        <div class="prof-split-card">
          <small>${esc(tr("profWhiteStats"))}</small>
          <b>${rep.white.winRate}%</b>
          <span>${rep.white.wins}W · ${rep.white.draws}D · ${rep.white.losses}L (${rep.white.played})</span>
        </div>
        <div class="prof-split-card">
          <small>${esc(tr("profBlackStats"))}</small>
          <b>${rep.black.winRate}%</b>
          <span>${rep.black.wins}W · ${rep.black.draws}D · ${rep.black.losses}L (${rep.black.played})</span>
        </div>
      </div>
      <div class="prof-modes-strip">
        <b>${esc(tr("profModesLbl"))}:</b>
        <span>Play ${rep.byMode.play} · Train ${rep.byMode.train} · Coach ${rep.byMode.coach} · Online ${rep.byMode.online} · 2P ${rep.byMode.local2p} · Academy ${rep.lessonsDone}/${rep.lessonsTotal}</span>
      </div>
      <small style="font-size:11px;font-weight:800;color:var(--mut)">${esc(tr("profTopOpeningsLbl"))}</small>
      <div class="prof-openings-list">${opsHtml}</div>`;
    anBox.onclick = e => {
      const btn = e.target.closest(".prof-op-row");
      if (!btn) return;
      const opName = String(btn.dataset.op || "").toLowerCase();
      const match = (D.OPENING_EXPLORER || []).find(o => {
        const en = o.nameEn.toLowerCase();
        return opName === en || opName.includes(en.split(" (")[0].split(":")[0]) || en.includes(opName.split(":")[0]);
      });
      if (match) {
        currentLab = match.id;
        labStep = 0;
      }
      $("profileOv")?.classList.remove("open");
      goLab();
    };
  }

  const bRow = $("profBadgesRow");
  if (bRow) {
    const unlocked = D.BADGES_DEF.filter(b => S.badges.includes(b.id));
    bRow.innerHTML = unlocked.length
      ? unlocked.map(b => `<span class="prof-badge-item">${b.icon} ${esc(l === "ar" ? b.nameAr : b.nameEn)}</span>`).join("")
      : `<div class="note" style="margin:0">${l === "ar" ? "فُز بمباريات أو أكمل Puzzle Rush لفتح الأوسمة!" : "Win games or complete Puzzle Rush to unlock badges!"}</div>`;
  }

  $("profCloudStatus").textContent = user
    ? `${user.email || user.displayName || "Account"} ${user.emailVerified ? "· " + tr("synced") : "· " + tr("verifyEmail")}`
    : (l === "ar" ? "وضع الضيف · اضغط إدارة الحساب للتسجيل والمزامنة" : "Guest Mode · Tap Manage Account to sign in with Google / Apple / Email");
  updateSyncUI();
}

function pickPresetAvatar(id) {
  S.avatar = id;
  save();
  renderProfileModal();
  syncProfileTopUI();
  if ($("set")?.classList.contains("open")) renderSetMenuPreview();
  if ($("home").classList.contains("on")) home();
  if ($("game").classList.contains("on")) players();
}

function clearProfileAvatar() {
  S.avatar = "";
  save();
  renderProfileModal();
  syncProfileTopUI();
  if ($("set")?.classList.contains("open")) renderSetMenuPreview();
  if ($("home").classList.contains("on")) home();
  if ($("game").classList.contains("on")) players();
}

function handleAvatarUpload(inp) {
  const file = inp?.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      let sz = 160;
      const canvas = document.createElement("canvas");
      const minSide = Math.min(img.width, img.height);
      const sx = (img.width - minSide) / 2;
      const sy = (img.height - minSide) / 2;
      let dataUrl = "";
      for (const q of [0.76, 0.62, 0.48]) {
        canvas.width = sz;
        canvas.height = sz;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, sz, sz);
        dataUrl = canvas.toDataURL("image/jpeg", q);
        if (dataUrl.length <= 58000) break;
        sz = 120;
      }
      S.avatar = dataUrl.slice(0, 62000);
      save();
      renderProfileModal();
      syncProfileTopUI();
      if ($("set")?.classList.contains("open")) renderSetMenuPreview();
      if ($("home").classList.contains("on")) home();
      if ($("game").classList.contains("on")) players();
      toast(lang() === "ar" ? "تم تحديث الصورة الشخصية ✓" : "Profile photo updated ✓");
    };
    img.src = String(reader.result || "");
  };
  reader.readAsDataURL(file);
  inp.value = "";
}

function saveProfileForm() {
  const nm = ($("profNameInp").value || "").trim().slice(0, 32) || "Chessium Player";
  S.nick = nm;
  S.country = $("profCountryInp").value || "";
  S.bio = ($("profBioInp").value || "").trim().slice(0, 80);
  save();
  syncProfileTopUI();
  if ($("home").classList.contains("on")) home();
  if ($("game").classList.contains("on")) players();
  if (wsReady) sendWSHello();
  $("profileOv").classList.remove("open");
  toast("تم حفظ الملف الشخصي ✓");
}

function openAuthModal() {
  renderAuthModal();
  $("authErr").style.display = "none";
  $("authOv").classList.add("open");
}

function renderAuthModal() {
  const user = window.ChessiumAuth?.getUser?.();
  $("authSignedOut").style.display = user ? "none" : "block";
  $("authSignedIn").style.display = user ? "block" : "none";
  if (user) {
    $("authUserName").textContent = user.displayName || S.nick || "Player";
    $("authUserEmail").textContent = (user.email || "Apple/Social account") + (user.emailVerified ? " · Verified ✓" : " · Unverified");
    $("authVerifyBox").style.display = user.emailVerified ? "none" : "block";
  } else {
    $("authSubmitBtn").textContent = authMode === "signin" ? "Sign in with Email" : "Create Account";
    $("authNameInp").style.display = authMode === "signup" ? "block" : "none";
    $("authResetBtn").style.display = authMode === "signin" ? "inline-block" : "none";
  }
}

function setAuthMode(m) {
  authMode = m;
  [...$("authModeSeg").children].forEach(b => b.classList.toggle("on", b.dataset.v === m));
  renderAuthModal();
}

function showAuthError(msg) {
  const el = $("authErr");
  el.textContent = msg;
  el.style.display = "block";
}

async function handleGoogleLogin() {
  $("authErr").style.display = "none";
  justSignedInAuthFlow = true;
  try {
    await window.ChessiumAuth.signInWithGoogle();
    $("authOv").classList.remove("open");
    toast("تم تسجيل الدخول عبر Google ✓");
  } catch (e) {
    justSignedInAuthFlow = false;
    showAuthError(e.message);
  }
}

async function handleAppleLogin() {
  $("authErr").style.display = "none";
  justSignedInAuthFlow = true;
  try {
    await window.ChessiumAuth.signInWithApple();
    $("authOv").classList.remove("open");
    toast("تم تسجيل الدخول عبر Apple ✓");
  } catch (e) {
    justSignedInAuthFlow = false;
    showAuthError(e.message);
  }
}

async function handleEmailAuth() {
  $("authErr").style.display = "none";
  const email = ($("authEmailInp").value || "").trim();
  const pass = $("authPassInp").value || "";
  const name = ($("authNameInp").value || "").trim();
  if (!email || !pass) { showAuthError("أدخل البريد الإلكتروني وكلمة المرور."); return; }
  justSignedInAuthFlow = true;
  try {
    if (authMode === "signin") {
      await window.ChessiumAuth.signInWithEmail(email, pass);
      toast("تم تسجيل الدخول ✓");
    } else {
      await window.ChessiumAuth.registerWithEmail(email, pass, name || email.split("@")[0]);
      toast("تم إنشاء الحساب! تم إرسال رابط التفعيل إلى بريدك.");
    }
    $("authOv").classList.remove("open");
  } catch (e) {
    justSignedInAuthFlow = false;
    showAuthError(e.message);
  }
}

async function handleResetPassword() {
  $("authErr").style.display = "none";
  const email = ($("authEmailInp").value || "").trim();
  if (!email) { showAuthError("اكتب بريدك الإلكتروني أولاً لإرسال رابط استعادة كلمة المرور."); return; }
  try {
    await window.ChessiumAuth.resetPassword(email);
    toast("تم إرسال رابط إعادة تعيين كلمة المرور لبريدك ✓");
  } catch (e) { showAuthError(e.message); }
}

async function handleResendVerification() {
  try {
    await window.ChessiumAuth.resendVerification();
    toast("تم إرسال رسالة التفعيل مجدداً ✓");
  } catch (e) { toast(e.message || "Error"); }
}

async function handleCheckVerified() {
  const u = await window.ChessiumAuth.refreshUser();
  if (u?.emailVerified) toast("تم تأكيد البريد وتفعيل المزامنة ✓");
  else toast("لم يتم تأكيد البريد بعد — افحص صندوق الوارد.");
}

async function handleSignOut() {
  welcomeGuestDismissed = false;
  try { sessionStorage.removeItem("chx_guest_ok"); } catch {}
  try { localStorage.removeItem(AUTH_HINT_KEY); } catch {}
  await window.ChessiumAuth.signOutUser();
  $("authOv").classList.remove("open");
  toast(lang() === "ar" ? "تم تسجيل الخروج" : "Signed out");
}

/* ---------- Saved Games History Modal ---------- */
function setHistFilter(f) {
  histFilter = ["all", "win", "loss", "draw"].includes(f) ? f : "all";
  openHistoryModal();
}

function deleteSavedGame(idx) {
  if (idx < 0 || idx >= localGames.length) return;
  localGames.splice(idx, 1);
  saveGamesStore();
  openHistoryModal();
  toast(lang() === "ar" ? "تم حذف المباراة" : "Game deleted", 1600);
}

function openHistoryModal() {
  const box = $("histList");
  const isAr = lang() === "ar";
  document.querySelectorAll("#histFilterSeg button").forEach(b => {
    b.classList.toggle("on", b.dataset.f === histFilter);
  });
  const rows = localGames
    .map((g, i) => ({ g, i }))
    .filter(({ g }) => histFilter === "all" || (g.result || "").toLowerCase() === histFilter);
  if (!localGames.length) {
    box.innerHTML = `<div class="note">${isAr ? "لا توجد مباريات محفوظة بعد. أنهِ مباراة ضد البوت أو المدرب أو أونلاين لحفظها!" : "No saved games yet. Finish a game vs bots, Coach, or online to save it offline &amp; cloud!"}</div>`;
  } else if (!rows.length) {
    box.innerHTML = `<div class="note">${isAr ? "لا توجد مباريات مطابقة لهذا الفلتر." : "No saved games match this filter."}</div>`;
  } else {
    box.innerHTML = rows.map(({ g, i }) => `
      <div class="hist-item">
        <div>
          <b>${g.displayMode === "local2p" ? esc(g.opponent) : "vs " + esc(g.opponent)} · ${esc((g.result || "*").toUpperCase())}</b>
          <small>${esc(g.displayMode || g.mode)} · ${esc(g.tc)} · ${g.movesCount} ${isAr ? "نقلة" : "plies"} · ${g.synced ? (isAr ? "مزامنة سحابية" : "Cloud Synced") : (isAr ? "محلي" : "Local")}</small>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
          <button class="hd-btn" onclick="loadSavedGame(${i}, true)">${isAr ? "مراجعة" : "Review"}</button>
          <button class="hd-btn" onclick="loadSavedGame(${i}, false)">${isAr ? "فتح" : "Load"}</button>
          <button type="button" class="hist-del-btn" onclick="deleteSavedGame(${i})" aria-label="${isAr ? "حذف" : "Delete"}">✕</button>
        </div>
      </div>
    `).join("");
  }
  $("histOv").classList.add("open");
}

function loadSavedGame(idx, autoReview = false) {
  const g = localGames[idx];
  if (!g) return;
  stopPuzzleRushState();
  hideLessonHud();
  blindfoldMatch = false;
  customStartFen = null;
  $("histOv").classList.remove("open");
  gid++; clearCoachEval(); if (thinking && engine) engine.postMessage("stop");
  thinking = false; multiSearch = null; hintPending = false; hintArrow = null; threatArrow = null; premoveQueue = []; reviewCache = null; reviewMode = false; liveEvals.clear();
  game.reset();
  try {
    if (!game.load_pgn(g.pgn)) {
      g.pgn.split(/\s+/).forEach(tok => { if (tok && !/^\d+\./.test(tok) && !["1-0","0-1","1/2-1/2","*"].includes(tok)) game.move(tok); });
    } else {
      const fenHdr = g.pgn.match(/\[FEN\s+"([^"]+)"\]/i);
      if (fenHdr && fenHdr[1]) customStartFen = fenHdr[1];
    }
  } catch {}
  const matchedBot = D.BOTS.find(b => b.n === g.opponent);
  mode = (g.displayMode === "local2p" || g.mode === "local2p") ? "local2p" : (g.mode === "coach" ? "coach" : "train");
  bot = matchedBot || D.BOTS[Math.min(7, D.BOTS.length - 1)];
  tc = D.TCS.find(x => x.n === g.tc) || D.TCS[0];
  human = g.humanColor || "w"; flipped = human === "b";
  ended = null; done = true; viewIdx = null;
  $("mode").textContent = (lang() === "ar" ? "محفوظة · ضد " : "Saved · vs ") + g.opponent;
  hideEndBanner();
  setPanelTab("moves");
  show("game");
  render();
  if (autoReview) openAnalysis();
  else toast(lang() === "ar" ? "تم تحميل المباراة — اضغط مراجعة ليقيّمها المدرب!" : "Game loaded — tap Review for your Coach's verdict!");
}

/* ---------- Theme & Backdrops ---------- */
function applyTheme() {
  const t = D.THEMES[S.theme] || D.THEMES[0], r = document.documentElement.style;
  r.setProperty("--sqL", t[1]); r.setProperty("--sqD", t[2]);
  document.documentElement.setAttribute("data-theme", S.dark ? "dark" : "light");
  $("metaTheme").setAttribute("content", S.dark ? "#302e2b" : "#f1f0ec");
  $("evbar").classList.toggle("off", !S.evalBar);
  const bd = D.BACKDROPS[S.backdrop] || D.BACKDROPS[0];
  if ($("boardBackdrop")) {
    $("boardBackdrop").style.background = bd.bg;
    $("boardBackdrop").style.borderColor = bd.border;
  }
  if ($("boardCoordShell")) {
    $("boardCoordShell").classList.toggle("coord-out", S.coordMode === "outside");
  }
  $("themeBtn").innerHTML = S.dark
    ? '<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>'
    : '<svg class="ico" viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  preloadPieceSet(S.pc);
}
function toggleTheme() { S.dark = !S.dark; save(); applyTheme(); if ($("set")?.classList.contains("open")) renderSettingsModal(); }

/* ---------- Play Hub & Finger-Scrubbable Liquid Glass Dock ---------- */
function getCurrentViewId() {
  const onView = document.querySelector(".view.on");
  return onView ? onView.id : "home";
}

function positionBottomNavPill(targetBtn = null, immediate = false, customLeftPx = null) {
  const nav = $("bottomNav");
  const pillEl = $("bnavPill");
  if (!nav || !pillEl) return;
  const btn = targetBtn || nav.querySelector("button.on") || nav.querySelector("button[data-nav]");
  if (!btn) return;
  const navRect = nav.getBoundingClientRect();
  const btnRect = btn.getBoundingClientRect();
  if (!navRect.width || !btnRect.width) return;

  const targetLeft = customLeftPx !== null ? customLeftPx : (btnRect.left - navRect.left);
  if (immediate) {
    const prevTrans = pillEl.style.transition;
    pillEl.style.transition = "none";
    pillEl.style.width = btnRect.width + "px";
    pillEl.style.transform = `translate3d(${targetLeft}px, 0, 0)`;
    pillEl.style.opacity = "1";
    void pillEl.offsetWidth;
    pillEl.style.transition = prevTrans;
  } else {
    pillEl.style.width = btnRect.width + "px";
    pillEl.style.transform = `translate3d(${targetLeft}px, 0, 0)`;
    pillEl.style.opacity = "1";
  }
}

function syncBottomNav(viewId) {
  const nav = $("bottomNav");
  if (!nav) return;
  const vId = viewId || getCurrentViewId();
  let activeKey = vId;
  if ($("playHubOv")?.classList.contains("open")) activeKey = "playHub";
  else if (vId === "game") activeKey = mode === "puzzle" ? "puzzles" : (mode === "analyze" ? "analyze" : "playHub");
  else if (vId === "botsPage") activeKey = "playHub";
  let activeBtn = null;
  [...nav.querySelectorAll("button[data-nav]")].forEach(btn => {
    const isMatch = btn.dataset.nav === activeKey;
    btn.classList.toggle("on", isMatch);
    if (isMatch) activeBtn = btn;
  });
  requestAnimationFrame(() => positionBottomNavPill(activeBtn));
}

function toggleHubMore() {
  hubMoreOpen = !hubMoreOpen;
  $("hubMorePanel")?.classList.toggle("open", hubMoreOpen);
  $("hubMoreToggle")?.setAttribute("aria-expanded", String(hubMoreOpen));
}

function isUserSignedIn() {
  const user = window.ChessiumAuth?.getUser?.() || null;
  return Boolean(PRO?.canPlayOnline ? PRO.canPlayOnline(user).allowed : (user && user.uid));
}

function requireOnlineAuth(openAuth = true) {
  if (isUserSignedIn()) return true;
  onlineQueued = false;
  pendingQuickMatchTc = null;
  setHubSearchUI(false);
  toast(tr("onlineAuthRequired"), 3000);
  if (openAuth) {
    $("playHubOv")?.classList.remove("open");
    syncBottomNav(getCurrentViewId());
    openAuthModal();
    showAuthError(tr("onlineAuthRequired"));
  }
  return false;
}

function updateHubLobbyMeta() {
  const l = lang();
  const q = onlineLobby.queues || { bullet: 0, blitz: 0, rapid: 0 };
  const onlineN = onlineLobby.onlineCount || (wsReady ? 1 : 0);
  if ($("hubAuthGate")) {
    $("hubAuthGate").style.display = isUserSignedIn() ? "none" : "flex";
  }
  if ($("hubLiveMeta")) {
    $("hubLiveMeta").textContent = `${onlineN} online · Bullet ${formatCatRating(S.bullet, S.bulletGames)} · Blitz ${formatCatRating(S.blitz, S.blitzGames)} · Rapid ${formatCatRating(S.rapid, S.rapidGames)}`;
  }
  const waitLbl = l === "ar" ? "في الانتظار" : "waiting";
  const readyLbl = l === "ar" ? "أونلاين مباشر" : "Instant Online";
  if ($("lblHubBulletTag")) $("lblHubBulletTag").textContent = q.bullet ? `${q.bullet} ${waitLbl}` : readyLbl;
  if ($("lblHubBlitzTag")) $("lblHubBlitzTag").textContent = q.blitz ? `${q.blitz} ${waitLbl}` : readyLbl;
  if ($("lblHubRapidTag")) $("lblHubRapidTag").textContent = q.rapid ? `${q.rapid} ${waitLbl}` : readyLbl;
  document.querySelectorAll(".hub-tc-time-btn[data-tc]").forEach(btn => {
    btn.classList.toggle("searching", Boolean(onlineQueued && +btn.dataset.tc === onlineTcIdx));
  });
}

function setHubSearchUI(active, catLabel = "", tcLabel = "") {
  const box = $("hubMatchBox");
  const startBtn = $("hubStartBtn");
  if (box) box.style.display = active ? "block" : "none";
  if (startBtn) startBtn.disabled = active;
  if (active) {
    if ($("hubQueueTxt")) $("hubQueueTxt").textContent = `${tr("searchingLabel")} ${String(catLabel).toUpperCase()} (${tcLabel})…`;
    if (!hubQueueStartAt) hubQueueStartAt = Date.now();
    if ($("hubQueueTimer")) $("hubQueueTimer").textContent = fmt(Date.now() - hubQueueStartAt);
    if (!hubQueueTimer) {
      hubQueueTimer = setInterval(() => {
        if (!onlineQueued && pendingQuickMatchTc === null) {
          clearInterval(hubQueueTimer); hubQueueTimer = 0; return;
        }
        if ($("hubQueueTimer")) $("hubQueueTimer").textContent = fmt(Date.now() - hubQueueStartAt);
      }, 500);
    }
  } else {
    hubQueueStartAt = 0;
    if (hubQueueTimer) { clearInterval(hubQueueTimer); hubQueueTimer = 0; }
  }
  updateHubLobbyMeta();
}

function startHubOnlineTc(idx) {
  if (!requireOnlineAuth(true)) return;
  const chosenTc = D.TCS[idx] || D.TCS[4];
  hubTcIdx = idx;
  onlineCat = chosenTc.cat || "blitz";
  onlineTcIdx = idx;
  if (!navigator.onLine) {
    toast(lang() === "ar" ? "اللعب الأونلاين يتطلب اتصالاً بالإنترنت" : "Online play requires an internet connection", 3000);
    return;
  }
  quickMatch();
}

function startQuickHubGame() {
  startHubOnlineTc(hubTcIdx || 4);
}

function openPlayHub() {
  hubMoreOpen = false;
  $("hubMorePanel")?.classList.remove("open");
  $("hubMoreToggle")?.setAttribute("aria-expanded", "false");
  if ($("onlineErr")) $("onlineErr").style.display = "none";
  if ($("onlineSide")) seg("onlineSide", onlineSide, v => onlineSide = v);
  updateHubLobbyMeta();
  renderOpenRooms();
  renderLeaderboard();
  $("playHubOv")?.classList.add("open");
  refreshCloudLeaderboard();
  if (wsReady) ws.send(JSON.stringify({ type: "lobby:list" }));
  else connectWS();
  syncBottomNav(getCurrentViewId());
}

function closePlayHub() {
  if (onlineQueued || pendingQuickMatchTc !== null) cancelQuick();
  $("playHubOv")?.classList.remove("open");
  syncBottomNav(getCurrentViewId());
}

function activateBottomNavBtn(btn) {
  if (!btn) return;
  const key = btn.dataset.nav;
  if (key !== "playHub") $("playHubOv")?.classList.remove("open");
  if (key === "home") home();
  else if (key === "playHub") openPlayHub();
  else if (key === "analyze") openFreeAnalysis();
  else if (key === "lab") goLab();
  else if (key === "puzzles") goPuzzles(false);
}

let dockScrubInitialized = false;
function initBottomNavScrubber() {
  const nav = $("bottomNav");
  if (!nav || dockScrubInitialized) return;
  dockScrubInitialized = true;

  const buttons = () => [...nav.querySelectorAll("button[data-nav]")];
  const findBtnAtX = (clientX) => {
    const list = buttons();
    let closest = list[0] || null;
    let bestDist = Infinity;
    for (const b of list) {
      const r = b.getBoundingClientRect();
      if (clientX >= r.left && clientX <= r.right) return b;
      const dist = Math.abs(clientX - (r.left + r.width / 2));
      if (dist < bestDist) { bestDist = dist; closest = b; }
    }
    return closest;
  };

  let activePtr = null;
  let startX = 0;
  let lastHovered = null;
  let suppressClickUntil = 0;

  const clearHoverState = () => {
    nav.classList.remove("scrubbing");
    buttons().forEach(b => b.classList.remove("scrub-hover"));
  };

  const updateScrubVisual = (clientX) => {
    const list = buttons();
    if (!list.length) return null;
    const navRect = nav.getBoundingClientRect();
    const hovered = findBtnAtX(clientX);
    if (!hovered) return null;

    if (hovered !== lastHovered) {
      if (lastHovered && S.vibrate && navigator.vibrate) {
        try { navigator.vibrate(6); } catch {}
      }
      lastHovered = hovered;
    }

    list.forEach(b => b.classList.toggle("scrub-hover", b === hovered));

    const firstRect = list[0].getBoundingClientRect();
    const lastRect = list[list.length - 1].getBoundingClientRect();
    const minLeft = Math.min(firstRect.left, lastRect.left) - navRect.left;
    const maxLeft = Math.max(firstRect.left, lastRect.left) - navRect.left;
    const hovRect = hovered.getBoundingClientRect();
    const btnSnapLeft = hovRect.left - navRect.left;
    const fingerLeft = Math.max(minLeft, Math.min(maxLeft, clientX - navRect.left - hovRect.width / 2));
    const blendedLeft = fingerLeft * 0.72 + btnSnapLeft * 0.28;
    positionBottomNavPill(hovered, false, blendedLeft);
    return hovered;
  };

  nav.addEventListener("pointerdown", e => {
    if (e.button && e.button !== 0) return;
    activePtr = e.pointerId;
    startX = e.clientX;
    lastHovered = findBtnAtX(e.clientX);
    nav.classList.add("scrubbing");
    try { nav.setPointerCapture(e.pointerId); } catch {}
    updateScrubVisual(e.clientX);
  });

  nav.addEventListener("pointermove", e => {
    if (activePtr !== e.pointerId) return;
    updateScrubVisual(e.clientX);
  });

  const finishScrub = (e, shouldActivate) => {
    if (activePtr !== e.pointerId) return;
    const movedDist = Math.abs(e.clientX - startX);
    const chosen = findBtnAtX(e.clientX) || lastHovered;
    activePtr = null;
    lastHovered = null;
    clearHoverState();
    try { if (nav.hasPointerCapture(e.pointerId)) nav.releasePointerCapture(e.pointerId); } catch {}
    if (shouldActivate && chosen) {
      suppressClickUntil = performance.now() + 420;
      if (movedDist > 4 || e.pointerType !== "mouse") {
        activateBottomNavBtn(chosen);
      } else {
        activateBottomNavBtn(chosen);
      }
    } else {
      syncBottomNav(getCurrentViewId());
    }
  };

  nav.addEventListener("pointerup", e => finishScrub(e, true));
  nav.addEventListener("pointercancel", e => finishScrub(e, false));
  nav.addEventListener("click", e => {
    if (performance.now() < suppressClickUntil) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    const btn = e.target.closest("button[data-nav]");
    if (btn) {
      e.preventDefault();
      activateBottomNavBtn(btn);
    }
  }, true);

  window.addEventListener("resize", () => positionBottomNavPill(null, true), { passive: true });
}

function getSpotlightOpening() {
  const list = D.OPENING_EXPLORER || [];
  if (!list.length) return null;
  const d = todayKey();
  let h = 0;
  for (let i = 0; i < d.length; i++) h = (h * 31 + d.charCodeAt(i)) >>> 0;
  return list[h % list.length];
}

function renderHomeSpotlight() {
  const op = getSpotlightOpening();
  const boardEl = $("spotMiniBoard");
  if (!op || !boardEl) return;
  const l = lang();
  const titleEl = $("spotTitle");
  const descEl = $("spotDesc");
  const ecoEl = $("spotEco");
  if (titleEl) titleEl.textContent = l === "ar" ? op.nameAr : op.nameEn;
  if (descEl) descEl.textContent = l === "ar" ? op.noteAr : op.noteEn;
  if (ecoEl) ecoEl.textContent = `${op.eco} · ${op.side === "w" ? (l === "ar" ? "الأبيض" : "White") : (l === "ar" ? "الأسود" : "Black")}`;
  const c = new Chess();
  const previewPlies = Math.min(op.moves.length, 11);
  let lastMv = null;
  for (let i = 0; i < previewPlies; i++) {
    lastMv = c.move(op.moves[i]);
  }
  const flipMini = op.side === "b";
  const F = flipMini ? "hgfedcba" : "abcdefgh", R = flipMini ? "12345678" : "87654321";
  boardEl.innerHTML = "";
  const frag = document.createDocumentFragment();
  for (let ri = 0; ri < 8; ri++) {
    for (let fi = 0; fi < 8; fi++) {
      const sq = F[fi] + R[ri];
      const cell = document.createElement("div");
      const isDark = ("abcdefgh".indexOf(F[fi]) + +R[ri]) % 2 === 1;
      cell.className = "sq " + (isDark ? "d" : "l") + (lastMv && (lastMv.from === sq || lastMv.to === sq) ? " last" : "");
      const p = c.get(sq);
      if (p) cell.appendChild(pieceEl(p));
      frag.appendChild(cell);
    }
  }
  boardEl.appendChild(frag);
}

function openSpotlightOpening() {
  const op = getSpotlightOpening();
  if (op) {
    currentLab = op.id;
    labStep = Math.min(op.moves.length, 6);
    labFlipped = op.side === "b";
  }
  goLab();
}

function toggleIslandSound() {
  S.snd = !S.snd;
  save();
  if (S.snd) A.playSound("move");
  updateDynamicIsland();
  if ($("set")?.classList.contains("open")) renderSettingsModal();
}

function closeDynamicIsland() {
  $("dynamicIsland")?.classList.remove("open");
}

function updateDynamicIsland() {
  const tEl = $("diTitle"), sEl = $("diSub"), eEl = $("diEval"), pEl = $("diPulse");
  if (!tEl || !sEl || !eEl || !pEl) return;
  const l = lang();
  const inGame = document.body.classList.contains("ingame");

  if (!inGame) {
    const { current } = D.getLeagueForXp(S.leagueXp || 0);
    tEl.textContent = "Chessium";
    sEl.textContent = `${l === "ar" ? current.nameAr : current.nameEn} · ${tr("streakLabel")} ${S.winStreak || 0}`;
    eEl.textContent = `${S.elo || 800}`;
    pEl.className = "di-pulse" + (isOnline ? "" : " off");
    return;
  }

  if (rushActive) {
    tEl.textContent = `Rush · ${rushScore}`;
    sEl.textContent = `Combo x${Math.max(1, rushCombo)} · ${rushLives}/3`;
    eEl.textContent = $("rushTimerVal")?.textContent || "3:00";
    pEl.className = "di-pulse";
  } else if (mode === "lesson") {
    const les = activeLesson?.lesson;
    tEl.textContent = l === "ar" ? (les?.titleAr || "الأكاديمية") : (les?.titleEn || "Academy");
    sEl.textContent = `${(activeLesson?.stepIdx || 0) + 1}/${les?.steps?.length || 1}`;
    eEl.textContent = activeLesson?.solved ? "✓" : "EDU";
    pEl.className = "di-pulse";
  } else if (mode === "puzzle") {
    const p = PUZZLES[puzIdx];
    tEl.textContent = isDailyPuz ? (l === "ar" ? "لغز اليوم" : "Daily Puzzle") : (l === "ar" ? "تكتيك" : "Puzzle");
    sEl.textContent = p ? cleanPuzzleTitle(p.t) : "";
    eEl.textContent = p ? `${p.elo}` : "800";
    pEl.className = "di-pulse";
  } else if (mode === "analyze") {
    const hv = game.history();
    const opName = D.detectOpening(hv);
    tEl.textContent = tr("analyzeTitle");
    sEl.textContent = (opName && opName !== "Starting Position") ? opName : (game.turn() === "w" ? "White to move" : "Black to move");
    eEl.textContent = evalTxt || "+0.0";
    pEl.className = "di-pulse" + (!ready ? " off" : "");
  } else if (mode === "local2p") {
    const hv = game.history();
    const opName = D.detectOpening(hv);
    const hideAssist = L2P.shouldHideLiveAssist(mode, ended, game.game_over());
    const turnName = game.turn() === "w" ? local2pCfg.whiteName : local2pCfg.blackName;
    const overRes = result();
    tEl.textContent = reviewMode ? (l === "ar" ? "مراجعة" : "Review") : ((opName && opName !== "Starting Position") ? opName : tr("local2pModeHeader"));
    sEl.textContent = overRes
      ? overRes.t
      : (game.in_check() ? tr("check") : `${turnName} · ${game.turn() === "w" ? tr("local2pTurnWhite") : tr("local2pTurnBlack")}`);
    eEl.textContent = hideAssist ? `#${Math.floor(hv.length / 2) + 1}` : (evalTxt || "+0.0");
    pEl.className = "di-pulse";
  } else if (isOnlineWaiting()) {
    const waitMs = onlineWaitStartAt ? (Date.now() - onlineWaitStartAt) : 0;
    tEl.textContent = onlineRoom?.code ? tr("waitingOpponent") : tr("searchingLabel");
    sEl.textContent = `${tc?.n || "3 min"} · ${human === "w" ? tr("sideWhite") : tr("sideBlack")}`;
    eEl.textContent = fmt(waitMs);
    pEl.className = "di-pulse think";
  } else {
    const hv = game.history();
    const opName = D.detectOpening(hv);
    const oppName = mode === "online" ? (onlineRoom?.players?.[human === "w" ? "b" : "w"]?.name || "Opponent") : bot.n;
    tEl.textContent = reviewMode ? (l === "ar" ? "مراجعة" : "Review") : (blindfoldMatch ? `${oppName} · Blindfold` : (opName && opName !== "Starting Position" ? opName : oppName));
    sEl.textContent = thinking ? `${bot.n} ${tr("thinking")}` : (game.in_check() ? tr("check") : (game.turn() === human ? tr("yourMove") : (mode === "online" ? (l === "ar" ? "دور الخصم" : "Opponent's turn") : `${oppName}`)));
    eEl.textContent = isStrictBlindfoldLive() ? `#${Math.floor(hv.length / 2) + 1}` : (evalTxt || "+0.0");
    pEl.className = "di-pulse" + (thinking ? " think" : (!ready && mode !== "online" ? " off" : ""));
  }
}

function show(id) {
  document.body.classList.remove("auth-booting");
  document.querySelectorAll(".view").forEach(v => v.classList.toggle("on", v.id === id));
  const inGame = id === "game";
  const inLab = id === "lab";
  document.body.classList.toggle("ingame", inGame);
  document.body.classList.toggle("inlab", inLab);
  document.body.classList.toggle("inbots", id === "botsPage");
  document.body.classList.toggle("onboarding", id === "onboardingView");
  document.body.classList.toggle("welcome-gate", id === "welcomeGateView");
  document.documentElement.classList.toggle("viewport-lock", inGame || inLab);
  if (!inGame) {
    document.body.classList.remove("has-coach-bubble");
    document.body.classList.remove("review-mode");
    document.body.classList.remove("lesson-mode");
    document.body.classList.remove("puzzle-mode");
    document.body.classList.remove("coach-mode");
    document.body.classList.remove("analyze-mode");
    document.body.classList.remove("vs-bot");
    document.body.classList.remove("hide-self-bar");
    document.body.classList.remove("has-bot-bubble");
  } else {
    document.body.classList.toggle("has-coach-bubble", Boolean($("coachBubble")?.classList.contains("on")));
    document.body.classList.toggle("review-mode", Boolean(reviewMode));
    document.body.classList.toggle("lesson-mode", mode === "lesson");
    document.body.classList.toggle("puzzle-mode", mode === "puzzle");
    document.body.classList.toggle("coach-mode", mode === "coach");
    document.body.classList.toggle("analyze-mode", mode === "analyze");
    document.body.classList.toggle("vs-bot", isVsBotMode());
    document.body.classList.toggle("hide-self-bar", isHideSelfBarMode());
    document.body.classList.toggle("has-bot-bubble", isVsBotMode() && Boolean($("botBubble")?.classList.contains("on")));
  }
  if (id === "botsPage") renderBotsPage();
  syncBottomNav(id);
  updateDynamicIsland();
  window.scrollTo(0, 0);
}
function home() {
  show("home");
  syncProfileTopUI();
  if ($("homeBots")) $("homeBots").innerHTML = D.BOTS.map((b, i) => `<button class="hb2" onclick="pickBot(${i})">${D.avatar(b, i)}<small>${esc(b.n)}</small><em>${b.e}</em></button>`).join("");
  updateSyncUI();
  updateDynamicIsland();
}
function getBotCrownCount(botObj, idx) {
  const winsFromHist = (S.hist || []).filter(g => g && g.mode !== "online" && g.mode !== "local2p" && g.res === "W" && (g.bot === botObj.n || (botObj.opening === "alien" && /alien/i.test(g.bot || "")) || (botObj.opening === "hikaru" && !botObj.blindfold && /chikaru|hikaru nakamura/i.test(g.bot || "")))).length;
  if (winsFromHist >= 3) return 3;
  if (winsFromHist >= 1) return Math.min(3, winsFromHist + 1);
  if (idx < (S.won || 0)) return 2;
  return 0;
}
function canContinueBotGame() {
  return Boolean(bot && (mode === "play" || mode === "train") && !ended && !game.game_over() && game.history().length > 0);
}
function botCrownSvg() {
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18h18v2H3v-2zm0-2l2-9 5 4 2-6 2 6 5-4 2 9H3z" fill="#f5b82e" stroke="#6b4400" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
}
function renderBotsHero() {
  const b = D.BOTS[selBot] || D.BOTS[0];
  const l = lang();
  const isLocked = pending === "play" && selBot > (S.won || 0);
  if ($("botsHeroAv")) $("botsHeroAv").innerHTML = D.avatar(b, selBot);
  const quote = BOT_CHAT?.getBotPickerIntro ? BOT_CHAT.getBotPickerIntro(b, l) : (b.t || "");
  if ($("botsHeroQuote")) {
    $("botsHeroQuote").dir = detectBidiDir(quote);
    $("botsHeroQuote").textContent = quote;
  }
  if ($("botsHeroName")) $("botsHeroName").textContent = b.n;
  const eloVal = b.customElo ? (S.blindfoldElo || b.e) : b.e;
  if ($("botsHeroElo")) $("botsHeroElo").textContent = String(eloVal);
  if ($("botsHeroFlag")) $("botsHeroFlag").textContent = b.flag || "";
  if ($("botsHeroSub")) $("botsHeroSub").textContent = b.t || "";

  const noteEl = $("botsHeroNote");
  if (noteEl) {
    if (isLocked) {
      noteEl.style.display = "block";
      noteEl.textContent = tr("botsLockedNote");
    } else if (b?.opening === "alien") {
      noteEl.style.display = "block";
      noteEl.textContent = tr("alienBotHint");
    } else if (b?.blindfold) {
      noteEl.style.display = "block";
      noteEl.textContent = `${tr("blindfoldAlwaysTag")} · ${S.blindfoldElo || 2792} Elo`;
    } else {
      noteEl.style.display = "none";
    }
  }
  if ($("botsBlindEloWrap")) $("botsBlindEloWrap").style.display = b?.customElo ? "block" : "none";
  syncBotsActionButtons();
}
function syncBotsActionButtons() {
  const secBtn = $("botsSecBtn");
  const priBtn = $("botsPriBtn");
  if (!secBtn || !priBtn) return;
  const isLocked = pending === "play" && selBot > (S.won || 0);
  const hasPaused = canContinueBotGame();
  if (isLocked) {
    secBtn.textContent = tr("botsModeTrain");
    priBtn.textContent = tr("botsSwitchTrain");
  } else if (hasPaused) {
    secBtn.textContent = tr("botsNewSetupBtn");
    priBtn.textContent = tr("botsContinueBtn");
  } else {
    secBtn.textContent = pending === "train" ? tr("botsModePlay") : tr("botsModeTrain");
    priBtn.textContent = tr("botsStartBtn");
  }
}
function renderBotsPage() {
  if (!$("botsPage")) return;
  const won = S.won || 0;
  if (selBot < 0 || selBot >= D.BOTS.length) selBot = Math.min(won, D.BOTS.length - 1);
  if (D.BOTS[selBot]?.opening === "alien") selSide = "b";

  if ($("botsModeSeg")) {
    seg("botsModeSeg", pending, v => {
      pending = v === "train" ? "train" : "play";
      renderBotsPage();
    });
  }
  if ($("botsSideSeg")) seg("botsSideSeg", selSide, v => selSide = v);
  if ($("botsTcSeg")) {
    $("botsTcSeg").innerHTML = D.BOT_TCS.map((t, i) => `<button type="button" data-v="${i}">${esc(t.id === "none" ? tr("local2pUntimedCat") : t.n)}</button>`).join("");
    seg("botsTcSeg", selBotTc, v => selBotTc = +v);
  }
  if ($("botsBlindEloSeg") && PRO?.BLINDFOLD_ELOS) {
    $("botsBlindEloSeg").innerHTML = PRO.BLINDFOLD_ELOS.map(e => `<button type="button" data-v="${e}">${e}</button>`).join("");
    seg("botsBlindEloSeg", S.blindfoldElo || 2792, v => {
      S.blindfoldElo = +v;
      save(false);
      renderBotsHero();
      const tileElo = $("botsGridSections")?.querySelector(`.bots-tile[data-i="${selBot}"] .bots-tile-elo`);
      if (tileElo && D.BOTS[selBot]?.customElo) tileElo.textContent = String(S.blindfoldElo);
    });
  }

  const sections = [
    { key: "starter", title: tr("botsGroupStarter") },
    { key: "club", title: tr("botsGroupClub") },
    { key: "masters", title: tr("botsGroupMasters") }
  ];
  const gridHost = $("botsGridSections");
  if (gridHost) {
    gridHost.innerHTML = sections.map(sec => {
      const items = D.BOTS.map((b, idx) => ({ b, idx })).filter(x => (x.b.group || "masters") === sec.key);
      if (!items.length) return "";
      return `<section class="bots-section">
        <div class="bots-section-head">
          <h2>${esc(sec.title)}</h2>
          <span class="bots-section-count">${items.length}</span>
        </div>
        <div class="bots-portrait-grid">
          ${items.map(({ b, idx }) => {
            const lock = pending === "play" && idx > won;
            const crowns = getBotCrownCount(b, idx);
            const eloLbl = b.customElo ? (S.blindfoldElo || b.e) : b.e;
            const crownHtml = crowns > 0
              ? `<span class="bots-tile-crowns" aria-label="${crowns} crowns">${botCrownSvg().repeat(crowns)}</span>`
              : (lock ? `<span class="bots-tile-lock" aria-hidden="true">${D.ICONS.lock}</span>` : "");
            return `<button type="button" class="bots-tile${idx === selBot ? " on" : ""}${lock ? " locked" : ""}" data-i="${idx}" aria-pressed="${idx === selBot}">
              <span class="bots-tile-frame">
                ${D.avatar(b, idx)}
                <span class="bots-tile-elo">${eloLbl}</span>
                ${crownHtml}
              </span>
              <span class="bots-tile-name">${esc(b.n)}</span>
            </button>`;
          }).join("")}
        </div>
      </section>`;
    }).join("");

    gridHost.onclick = e => {
      const tile = e.target.closest(".bots-tile[data-i]");
      if (!tile) return;
      selBot = +tile.dataset.i;
      if (D.BOTS[selBot]?.opening === "alien") {
        selSide = "b";
        if ($("botsSideSeg")) seg("botsSideSeg", selSide, v => selSide = v);
      }
      gridHost.querySelectorAll(".bots-tile").forEach(el => {
        const active = el === tile;
        el.classList.toggle("on", active);
        el.setAttribute("aria-pressed", String(active));
      });
      renderBotsHero();
    };
  }
  renderBotsHero();
}
function openBotsPage(modeChoice = pending || "play", fromGame = false) {
  botsReturnToGame = Boolean(fromGame && canContinueBotGame());
  pending = modeChoice === "train" ? "train" : "play";
  $("ng")?.classList.remove("open");
  show("botsPage");
}
function closeBotsPage() {
  if (botsReturnToGame && canContinueBotGame()) {
    botsReturnToGame = false;
    show("game");
    render();
    return;
  }
  botsReturnToGame = false;
  home();
}
function continueCurrentBotGame() {
  if (!canContinueBotGame()) {
    startGame();
    return;
  }
  botsReturnToGame = false;
  show("game");
  render();
}
function onBotsSecondaryAction() {
  const isLocked = pending === "play" && selBot > (S.won || 0);
  if (isLocked) {
    pending = "train";
    renderBotsPage();
    return;
  }
  if (canContinueBotGame()) {
    startGame();
    return;
  }
  pending = pending === "train" ? "play" : "train";
  renderBotsPage();
}
function onBotsPrimaryAction() {
  const isLocked = pending === "play" && selBot > (S.won || 0);
  if (isLocked) {
    pending = "train";
    startGame();
    return;
  }
  if (canContinueBotGame()) {
    continueCurrentBotGame();
    return;
  }
  startGame();
}
function showBots() {
  const won = S.won || 0;
  if (selBot > won && pending === "play") selBot = Math.min(won, D.BOTS.length - 1);
  openBotsPage("play", false);
}
function pickBot(i) {
  selBot = i;
  if (D.BOTS[i]?.opening === "alien") selSide = "b";
  openBotsPage(i > (S.won || 0) ? "train" : "play", false);
}

function setLabGroup(g) {
  labGroup = g || "all";
  const full = D.OPENING_EXPLORER || [];
  const filtered = full.filter(o => {
    if (labGroup === "gambit") return Boolean(o.gambit);
    if (labGroup === "e4" || labGroup === "d4" || labGroup === "flank") return o.group === labGroup;
    return true;
  });
  if (filtered.length && !filtered.some(x => x.id === currentLab)) {
    currentLab = filtered[0].id;
    labStep = 0;
    labFlipped = filtered[0].side === "b";
  }
  renderLabExplorer();
}

function renderLabExplorer() {
  const fullList = D.OPENING_EXPLORER || [];
  const list = fullList.filter(o => {
    if (labGroup === "gambit") return Boolean(o.gambit);
    if (labGroup === "e4" || labGroup === "d4" || labGroup === "flank") return o.group === labGroup;
    return true;
  });
  const activeList = list.length ? list : fullList;
  const op = activeList.find(x => x.id === currentLab) || activeList[0];
  if (!op) return;
  currentLab = op.id;
  const l = lang();
  const groupEl = $("labGroupTabs");
  if (groupEl) {
    const groups = [
      ["all", tr("labFilterAll")],
      ["e4", tr("labFilterE4")],
      ["d4", tr("labFilterD4")],
      ["gambit", tr("labFilterGambit")],
      ["flank", tr("labFilterFlank")]
    ];
    groupEl.innerHTML = groups.map(([gId, lbl]) => `<button type="button" class="exp-filter-btn${labGroup === gId ? " on" : ""}" onclick="setLabGroup('${gId}')">${esc(lbl)}</button>`).join("");
  }
  const tabsEl = $("labCatalogTabs");
  if (tabsEl) {
    const query = ($("labCatalogSearch")?.value || "").trim().toLowerCase();
    const searched = query
      ? activeList.filter(o =>
          String(o.nameEn || "").toLowerCase().includes(query) ||
          String(o.nameAr || "").toLowerCase().includes(query) ||
          String(o.eco || "").toLowerCase().includes(query)
        )
      : activeList;
    if (!searched.length) {
      tabsEl.innerHTML = `<div class="note" style="margin:8px 0">${l === "ar" ? "لا توجد افتتاحيات مطابقة للبحث." : "No openings match your search."}</div>`;
    } else {
      tabsEl.innerHTML = searched.map(o => `<button class="exp-tab${o.id === op.id ? " on" : ""}" data-id="${o.id}"><span>${esc(l === "ar" ? o.nameAr : o.nameEn)}</span><small style="opacity:.78">${esc(o.eco)}</small></button>`).join("");
    }
    tabsEl.onclick = e => {
      const b = e.target.closest(".exp-tab");
      if (!b) return;
      currentLab = b.dataset.id;
      const picked = activeList.find(x => x.id === currentLab) || activeList[0];
      labStep = 0;
      labFlipped = picked.side === "b";
      $("labCatalogOv")?.classList.remove("open");
      renderLabExplorer();
    };
  }
  labStep = Math.max(0, Math.min(op.moves.length, labStep));
  const c = new Chess();
  let lastMv = null;
  for (let i = 0; i < labStep; i++) {
    lastMv = c.move(op.moves[i]);
  }
  $("labOpTitle").textContent = l === "ar" ? op.nameAr : op.nameEn;
  $("labOpMeta").textContent = `${op.eco} · ${op.side === "w" ? (l === "ar" ? "للأبيض" : "For White") : (l === "ar" ? "للأسود" : "For Black")} · ${l === "ar" ? "اضغط لتغيير الافتتاح" : "Tap to switch"}`;
  $("labNote").textContent = l === "ar" ? op.noteAr : op.noteEn;
  $("labStepLabel").textContent = (l === "ar" ? "النقلة " : "Move ") + `${labStep}/${op.moves.length}`;
  if ($("btnLabMovesModal")) {
    $("btnLabMovesModal").textContent = l === "ar" ? `النقلات (${op.moves.length})` : `Moves (${op.moves.length})`;
  }
  const notes = l === "ar" ? op.notesAr : op.notesEn;
  $("labStepExplain").textContent = labStep === 0
    ? (l === "ar" ? "اضغط Next أو افتح نافذة النقلات لاستعراض الخطة خطوة بخطوة." : "Tap Next or open Moves to walk through the plan step by step.")
    : `${Math.ceil(labStep / 2)}${labStep % 2 === 1 ? "." : "..."} ${op.moves[labStep - 1]} — ${notes[labStep - 1] || ""}`;

  const boardEl = $("labBoard");
  if (boardEl) {
    const F = labFlipped ? "hgfedcba" : "abcdefgh", R = labFlipped ? "12345678" : "87654321";
    boardEl.innerHTML = "";
    const frag = document.createDocumentFragment();
    for (let ri = 0; ri < 8; ri++) {
      for (let fi = 0; fi < 8; fi++) {
        const sq = F[fi] + R[ri];
        const cell = document.createElement("div");
        const isDark = ("abcdefgh".indexOf(F[fi]) + +R[ri]) % 2 === 1;
        cell.className = "sq " + (isDark ? "d" : "l") + (lastMv && (lastMv.from === sq || lastMv.to === sq) ? " last" : "");
        const p = c.get(sq);
        if (p) cell.appendChild(pieceEl(p));
        frag.appendChild(cell);
      }
    }
    boardEl.appendChild(frag);
  }

  const labSvg = $("labArrows");
  if (labSvg) {
    labSvg.querySelectorAll("line").forEach(n => n.remove());
    const labCoords = (sq) => {
      const fi = "abcdefgh".indexOf(sq[0]), ri = 8 - parseInt(sq[1], 10);
      const x = labFlipped ? (7 - fi) : fi, y = labFlipped ? (7 - ri) : ri;
      return [x * 100 + 50, y * 100 + 50];
    };
    const drawLabArrow = (from, to, color, marker) => {
      const [x1, y1] = labCoords(from), [x2, y2] = labCoords(to);
      const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
      const tx = x2 - (dx / len) * 16, ty = y2 - (dy / len) * 16;
      const ln = document.createElementNS("http://www.w3.org/2000/svg", "line");
      ln.setAttribute("x1", x1); ln.setAttribute("y1", y1); ln.setAttribute("x2", tx); ln.setAttribute("y2", ty);
      ln.setAttribute("stroke", color); ln.setAttribute("stroke-width", "14"); ln.setAttribute("stroke-linecap", "round");
      ln.setAttribute("marker-end", `url(#${marker})`);
      labSvg.appendChild(ln);
    };
    let nextMv = null;
    if (labStep < op.moves.length) {
      try { nextMv = new Chess(c.fen()).move(op.moves[labStep]); } catch {}
    }
    if (nextMv) drawLabArrow(nextMv.from, nextMv.to, "rgba(76,195,138,.88)", "lab-arr-g");
    else if (lastMv) drawLabArrow(lastMv.from, lastMv.to, "rgba(99,155,255,.86)", "lab-arr-b");
  }

  $("labSteps").innerHTML = op.moves.map((mv, i) => {
    const ply = i + 1;
    const mNum = Math.floor(i / 2) + 1;
    const prefix = i % 2 === 0 ? `${mNum}.` : `${mNum}...`;
    return `<button class="lab-step${labStep === ply ? " on" : ""}" onclick="stepLab(${ply});$('labStepsOv')?.classList.remove('open')"><b>${prefix} ${esc(mv)}</b>${esc(notes[i] || "")}</button>`;
  }).join("");
}

function openLabCatalogModal() {
  renderLabExplorer();
  $("labCatalogOv")?.classList.add("open");
}
function openLabStepsModal() {
  renderLabExplorer();
  $("labStepsOv")?.classList.add("open");
}

function goLab() {
  const op = (D.OPENING_EXPLORER || []).find(x => x.id === currentLab) || D.OPENING_EXPLORER[0];
  labFlipped = op ? op.side === "b" : false;
  renderLabExplorer();
  show("lab");
}
function stepLab(n) {
  const op = (D.OPENING_EXPLORER || []).find(x => x.id === currentLab) || D.OPENING_EXPLORER[0];
  if (!op) return;
  labStep = Math.max(0, Math.min(op.moves.length, n));
  A.playSound("move");
  renderLabExplorer();
}
function flipLabBoard() {
  labFlipped = !labFlipped;
  renderLabExplorer();
}

function analyzeLabPosition() {
  const op = (D.OPENING_EXPLORER || []).find(x => x.id === currentLab) || D.OPENING_EXPLORER[0];
  if (!op) return;
  const c = new Chess();
  const upto = Math.max(0, Math.min(op.moves.length, labStep));
  for (let i = 0; i < upto; i++) c.move(op.moves[i]);
  openFreeAnalysis(c.pgn() || c.fen());
}

function stopAllEngineWork() {
  clearTimeout(local2pFlipTimer); local2pFlipTimer = 0;
  const wasBusy = thinking || Boolean(revActive) || Boolean(coachEval) || hintPending;
  clearCoachEval();
  if (revActive) {
    const resolvePrev = revActive.resolvePos;
    revActive = null;
    if (resolvePrev) resolvePrev({ best: null, score: null });
  }
  if (wasBusy && engine) {
    try { engine.postMessage("stop"); } catch {}
  }
  thinking = false;
  multiSearch = null;
  hintPending = false;
}

function setZenMode(flag) {
  zenMode = Boolean(flag);
  document.body.classList.toggle("zen-mode", zenMode);
  $("diZenBtn")?.classList.toggle("on", zenMode);
}
function toggleZenMode() {
  setZenMode(!zenMode);
  toast(zenMode ? tr("zenModeLbl") + ": ON" : tr("zenModeLbl") + ": OFF", 1600);
}

function exitGame() {
  stopPuzzleRushState();
  stopOnlineWaitTimer();
  hideLessonHud();
  hideCoachBubble();
  hideBotBubble();
  premoveQueue = [];
  blindfoldMatch = false;
  customStartFen = null;
  setZenMode(false);
  clearTimeout(analysisDebounce);
  clearTimeout(local2pFlipTimer); local2pFlipTimer = 0; local2pDrawOffer = null;
  analysisLines = [];
  if ($("analysisToolsBar")) $("analysisToolsBar").style.display = "none";
  closeDynamicIsland();
  gid++;
  stopAllEngineWork();
  reviewMode = false; cancelActiveAnimations();
  if (onlineQueued || pendingQuickMatchTc !== null) {
    cancelQuick();
  }
  if (mode === "online" && onlineRoom) {
    if (wsReady) ws.send(JSON.stringify({ type: "room:leave", code: onlineRoom.code }));
    onlineRoom = null;
  }
  home();
}

/* ---------- Stockfish Engine ---------- */
function fail(msg) {
  engine = null; ready = false;
  if (mode !== "online") pill("off", "Engine offline");
  const el = $("err"); el.style.display = "block"; el.textContent = "Engine error: " + msg;
}
function pill(c, t) { $("eng").className = "pill " + c; $("eng").lastChild.textContent = t; }

function pickCalibratedMove(candsMap, b) {
  const list = [...candsMap.values()].filter(x => x.move).sort((a, c) => c.cp - a.cp);
  if (!list.length) return null;
  if (list.length === 1) return list[0].move;
  const bestCp = list[0].cp;
  if (bestCp >= 9900) {
    const spot = b.e <= 450 ? 0.55 : b.e <= 850 ? 0.82 : 0.95;
    if (Math.random() < spot) return list[0].move;
  }
  if (Math.random() < b.blunder) {
    const weak = list.filter(x => (bestCp - x.cp) >= 70 && (bestCp - x.cp) <= 650);
    if (weak.length) return weak[Math.floor(Math.random() * weak.length)].move;
    const alt = list.slice(1);
    return alt[Math.floor(Math.random() * alt.length)].move;
  }
  const pool = list.filter(x => (bestCp - x.cp) <= b.maxDrop);
  if (!pool.length) return list[0].move;
  const weights = pool.map(x => Math.exp(-(bestCp - x.cp) / b.temp));
  const sum = weights.reduce((a, c) => a + c, 0);
  let r = Math.random() * sum;
  for (let i = 0; i < pool.length; i++) { r -= weights[i]; if (r <= 0) return pool[i].move; }
  return pool[0].move;
}

function onEngine(l) {
  if (l === "uciok") { engine.postMessage("isready"); return; }
  if (l === "readyok" && !ready) {
    ready = true;
    if (mode !== "online" && mode !== "puzzle" && mode !== "lesson" && !L2P.shouldHideLiveAssist(mode, ended, game.game_over())) {
      pill("on", "Stockfish 19");
      if (mode === "analyze") refreshAnalysisMultiPV();
      else engineMove();
    }
    return;
  }

  if (revActive) {
    if (l.startsWith("info")) {
      const m = l.match(/score (cp|mate) (-?\d+)/);
      if (m) revActive.curScore = { type: m[1], val: +m[2] };
      const mpv = l.match(/multipv (\d+)/);
      const pv = l.match(/ pv ([a-h][1-8][a-h][1-8][qrbn]?[^\r\n]*)/);
      if (m && revActive.multi) {
        const pvIdx = mpv ? +mpv[1] : 1;
        revActive.multi.set(pvIdx, {
          score: { type: m[1], val: +m[2] },
          uciMoves: pv ? pv[1].trim().split(/\s+/).slice(0, 4) : []
        });
      }
    } else if (l.startsWith("bestmove")) {
      const bm = l.split(" ")[1] || null; const fn = revActive.resolvePos; revActive.resolvePos = null;
      const pv1 = revActive.multi?.get(1);
      const pv2 = revActive.multi?.get(2);
      if (fn) {
        fn({
          best: bm === "(none)" ? null : bm,
          score: pv1?.score || revActive.curScore,
          secondScore: pv2?.score || null,
          pvUci: pv1?.uciMoves || []
        });
      }
    }
    return;
  }

  if (coachEval) {
    if (l.startsWith("info")) {
      const m = l.match(/score (cp|mate) (-?\d+)/);
      if (m) coachEval.curScore = { type: m[1], val: +m[2] };
      if (coachEval.multi) {
        const mpv = l.match(/multipv (\d+)/);
        const pv = l.match(/ pv ([a-h][1-8][a-h][1-8][qrbn]?[^\r\n]*)/);
        if (mpv && m && pv) {
          coachEval.multi.set(+mpv[1], {
            score: { type: m[1], val: +m[2] },
            uciMoves: pv[1].trim().split(/\s+/).slice(0, 4)
          });
        }
      }
    } else if (l.startsWith("bestmove")) {
      const ce = coachEval; const bm = l.split(" ")[1] || null; coachEval = null;
      if (ce.resolve) ce.resolve({ best: bm === "(none)" ? null : bm, score: ce.curScore || null, multi: ce.multi });
    }
    return;
  }

  if (hintPending) {
    if (l.startsWith("bestmove")) {
      hintPending = false;
      const m = l.split(" ")[1];
      if (m && m !== "(none)") {
        hintArrow = { from: m.slice(0, 2), to: m.slice(2, 4) };
        const tmp = new Chess(game.fen());
        const mv = tmp.move({ from: hintArrow.from, to: hintArrow.to, promotion: m[4] });
        const san = mv ? mv.san : m;
        toast((lang() === "ar" ? (isVsBotMode() ? "أفضل نقلة: " : "نصيحة المدرب: ") : (isVsBotMode() ? "Best move: " : "Coach suggests: ")) + san, 2600);
        if (mode === "coach") {
          const hintExplain = buildLocalStockfishCoachReply({
            kind: "explain",
            bestMove: san,
            lastMove: san,
            chessObj: tmp,
            evalText: evalTxt
          });
          showCoachBubble(hintExplain, defaultBubbleActions(), "stockfish", null, false);
        }
        render();
      }
    }
    return;
  }

  if (multiSearch) {
    if (l.startsWith("info")) {
      const mpv = l.match(/multipv (\d+)/), sc = l.match(/score (cp|mate) (-?\d+)/), pv = l.match(/ pv ([a-h][1-8][a-h][1-8][qrbn]?)/);
      if (mpv && sc && pv) {
        const idx = +mpv[1], cp = sc[1] === "mate" ? (sc[2] > 0 ? 10000 - Math.abs(+sc[2]) : -10000 + Math.abs(+sc[2])) : (+sc[2]);
        multiSearch.cands.set(idx, { move: pv[1], cp });
      }
    } else if (l.startsWith("bestmove")) {
      const ms = multiSearch; multiSearch = null; thinking = false;
      const fallback = l.split(" ")[1];
      engine.postMessage("setoption name MultiPV value 1");
      let prevBotInfo = null;
      if (ms.gid === gid && game.fen() === ms.fen && !ended) {
        const chosen = pickCalibratedMove(ms.cands, ms.bot) || fallback;
        if (chosen && chosen !== "(none)") {
          const mv = game.move({ from: chosen.slice(0, 2), to: chosen.slice(2, 4), promotion: chosen[4] });
          if (mv) {
            const bestEntry = ms.cands.get(1);
            const bestCp = bestEntry?.cp ?? 0;
            setEval("cp", bestCp, ms.turn);
            queueAnimFromMove(mv);
            after(mv);
            if (isVsBotMode() && !game.game_over()) showBotSpeech("move", mv, bestCp);
            prevBotInfo = {
              ply: game.history().length,
              mv,
              turn: ms.turn,
              prevFen: ms.fen,
              best: bestEntry?.move || chosen,
              beforeCpWhite: evalToWhiteCp({ type: "cp", val: bestCp }, ms.turn)
            };
          }
        }
      }
      render(); runPremove(); prepareLiveEval(prevBotInfo); engineMove();
    }
    return;
  }

  if (mode === "online" || mode === "puzzle") return;
  if (l.startsWith("info") && thinking) {
    const m = l.match(/score (cp|mate) (-?\d+)/);
    if (m) {
      setEval(m[1], +m[2]);
      lastSearchBotCp = m[1] === "mate" ? (+m[2] > 0 ? 10000 : -10000) : (+m[2]);
    }
  }
  else if (l.startsWith("bestmove")) {
    const m = l.split(" ")[1]; thinking = false;
    const scoreSnap = lastSearchBotCp;
    lastSearchBotCp = null;
    if (m && m !== "(none)" && searchGid === gid && game.fen() === searchFen && !ended) {
      const mv = game.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
      if (mv) {
        queueAnimFromMove(mv);
        after(mv);
        if (isVsBotMode() && !game.game_over()) showBotSpeech("move", mv, scoreSnap);
      }
    }
    render(); runPremove(); prepareLiveEval(); engineMove();
  }
}

function setEval(type, v, turn = searchTurn) {
  let cp = type === "mate" ? (v > 0 ? 10000 : -10000) : v;
  if (turn === "b") cp = -cp;
  $("evfill").style.height = (100 / (1 + Math.exp(-cp / 300))) + "%";
  evalTxt = type === "mate" ? (cp > 0 ? "" : "-") + "M" + Math.abs(v) : (cp > 0 ? "+" : "") + (cp / 100).toFixed(1);
}

function engineMove() {
  if (mode === "online" || mode === "puzzle" || mode === "lesson" || mode === "analyze" || mode === "local2p" || revActive || hintPending || coachEval) return;
  if (!ready || thinking || ended || game.game_over() || game.turn() === human) return;
  const my = gid;
  const bk = bot.opening === "alien"
    ? D.alienBookMove(game)
    : (D.botOpeningMove ? D.botOpeningMove(bot, game) : null);
  if (bk) {
    thinking = true; render();
    const bookDelay = /hikaru/i.test(bot.n || "") ? 240 + Math.random() * 180 : 340 + Math.random() * 260;
    setTimeout(() => {
      thinking = false;
      if (my === gid && !ended && !game.game_over() && game.turn() !== human && mode !== "online" && mode !== "local2p") {
        const m = game.move(bk);
        if (m) {
          queueAnimFromMove(m);
          after(m);
          if (isVsBotMode() && !game.game_over()) showBotSpeech("move", m);
        }
      }
      render(); runPremove(); prepareLiveEval(); engineMove();
    }, bookDelay);
    return;
  }

  thinking = true;
  lastSearchBotCp = null;
  searchFen = game.fen(); searchTurn = game.turn(); searchGid = my;
  if (bot.tier === "multipv") {
    multiSearch = { gid: my, fen: searchFen, turn: searchTurn, bot, cands: new Map() };
    engine.postMessage("setoption name UCI_LimitStrength value false");
    engine.postMessage("setoption name Skill Level value 20");
    engine.postMessage("setoption name MultiPV value " + bot.multipv);
    engine.postMessage("position fen " + searchFen);
    engine.postMessage("go depth " + bot.depth);
    render();
    return;
  }

  const rem = tc.m ? clock[searchTurn] : 1e9;
  const ms = Math.round(Math.max(200, Math.min(bot.ms || 800, rem / 16)));
  engine.postMessage("setoption name MultiPV value 1");
  if (bot.tier === "uci_elo") {
    const targetElo = Math.max(1320, Math.min(3190, Number(bot.uciElo || bot.elo || 1500)));
    engine.postMessage("setoption name Skill Level value 20");
    engine.postMessage("setoption name UCI_LimitStrength value true");
    engine.postMessage("setoption name UCI_Elo value " + targetElo);
  } else {
    engine.postMessage("setoption name UCI_LimitStrength value false");
    engine.postMessage("setoption name Skill Level value 20");
  }
  engine.postMessage("position fen " + searchFen);
  engine.postMessage("go movetime " + ms);
  render();
}

function after(m) {
  A.soundForMove(m, game.in_check());
  viewIdx = null; reviewCache = null; reviewMode = false; hintArrow = null; threatArrow = null; threatAlertSq = null;
  userArrows = []; userHighlights.clear();
  const plyBeforeMove = Math.max(0, game.history().length - 1);
  const addInc = PRO?.shouldApplyMoveIncrement
    ? PRO.shouldApplyMoveIncrement({ tcMinutes: tc.m, tcIncrement: tc.i, plyCountBeforeMove: plyBeforeMove, mode })
    : Boolean(tc.m && mode !== "online" && mode !== "puzzle" && plyBeforeMove >= 2);
  if (addInc && mode !== "online") clock[m.color] += tc.i * 1000;
}

function askHint() {
  if (mode === "online") { toast("Coach hints disabled in Online rated games"); return; }
  if (mode === "lesson") { showLessonHint(); return; }
  if (L2P.shouldHideLiveAssist(mode, ended, game.game_over())) { toast(tr("local2pHintLocked")); return; }
  if (isStrictBlindfoldLive()) { toast(tr("blindfoldStrictNote")); return; }
  if (mode === "puzzle") {
    const p = PUZZLES[puzIdx];
    if (p && p.sol[puzStep]) {
      const tmp = new Chess(game.fen()); const mv = tmp.move(p.sol[puzStep]);
      if (mv) {
        hintArrow = { from: mv.from, to: mv.to };
        if (!rushActive) showPuzzleCoachBubble("hint", mv);
        toast(`${getCoach().n}: ${mv.san}`, 2200);
        render();
      }
    }
    return;
  }
  const canHintTurn = mode === "analyze" || mode === "local2p" || game.turn() === human;
  if (!ready || thinking || ended || game.game_over() || !canHintTurn || revActive || coachEval) return;
  hintPending = true;
  engine.postMessage("setoption name MultiPV value 1");
  engine.postMessage("setoption name UCI_LimitStrength value false");
  engine.postMessage("setoption name Skill Level value 20");
  engine.postMessage("position fen " + game.fen());
  engine.postMessage("go movetime 420");
}

async function askThreat() {
  if (mode === "online") { toast("Threat preview disabled in Online matches"); return; }
  if (mode === "lesson") return;
  if (L2P.shouldHideLiveAssist(mode, ended, game.game_over())) { toast(tr("local2pHintLocked")); return; }
  if (isStrictBlindfoldLive()) { toast(tr("blindfoldStrictNote")); return; }
  if (mode === "puzzle") { toast("Threat preview not available in Puzzles"); return; }
  if (!ready || thinking || ended || game.game_over() || revActive || coachEval || hintPending) return;
  if (game.in_check()) { toast("⚠ You are currently in check!"); return; }
  const opp = game.turn() === "w" ? "b" : "w";
  const parts = game.fen().split(" ");
  parts[1] = opp; parts[3] = "-";
  const threatFen = parts.join(" ");
  const chk = new Chess();
  if (!chk.load(threatFen)) { toast("No immediate opponent threat found"); return; }
  toast("Checking opponent's threat…", 1200);
  const res = await quickEngineEval(threatFen, 170);
  if (!res || !res.best || res.best === "(none)") { toast("No immediate opponent threat found"); return; }
  const mv = chk.move({ from: res.best.slice(0, 2), to: res.best.slice(2, 4), promotion: res.best[4] });
  threatArrow = { from: res.best.slice(0, 2), to: res.best.slice(2, 4) };
  toast("⚠ Threat: " + (mv ? mv.san : res.best));
  renderArrows();
}

/* ---------- AI & Voice Coach System & Move Classification ---------- */
const BADGE_SVGS = {
  book: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 6.2C10.1 4.9 7.6 4.5 5 5c-1.1.2-2 .9-2 2v10.8c0 .8.7 1.4 1.5 1.3 2.6-.4 5.1 0 7.1 1.2V6.2zm2 14.1c2-1.2 4.5-1.6 7.1-1.2.8.1 1.5-.5 1.5-1.3V7c0-1.1-.9-1.8-2-2-2.6-.5-5.1-.1-6.6 1.2v14.1z"/></svg>',
  best: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.4l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.3l-5.9 3.1 1.2-6.5L2.5 9.3l6.6-.9z"/></svg>',
  exc: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M2 21h4V9H2v12zm20-11c0-1.1-.9-2-2-2h-6.3l1-4.6v-.3c0-.4-.2-.8-.4-1.1L13.2 1 6.6 7.6C6.2 8 6 8.5 6 9v10c0 1.1.9 2 2 2h9c.8 0 1.5-.5 1.8-1.2l3-7c.1-.3.2-.5.2-.8v-2z"/></svg>',
  good: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>',
  tricky: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5.2 4.2h3.5l-.6 9.8H5.8L5.2 4.2zM7 16.3a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8zm5.3-8.1c0-2.6 2-4.3 4.7-4.3 2.6 0 4.4 1.5 4.4 3.8 0 1.6-.8 2.6-2.3 3.6-1 .7-1.3 1.1-1.3 2.1v.6h-2.9v-.8c0-1.7.6-2.7 2-3.6 1-.7 1.4-1.1 1.4-1.9 0-.9-.7-1.4-1.6-1.4-1 0-1.6.6-1.7 1.9h-2.7zm4.1 8.1a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8z"/></svg>',
  miss: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
};

function badgeGlyphHtml(cls) {
  return BADGE_SVGS[cls.code] || esc(cls.sym);
}

function clearCoachEval() {
  if (!coachEval) return;
  const ce = coachEval;
  coachEval = null;
  if (ce.timer) clearTimeout(ce.timer);
  if (ce.resolve) ce.resolve({ best: null, score: null });
}

async function quickEngineEval(fen, ms = 110) {
  if (!engine || !ready) return { best: null, score: null };
  if (coachEval && coachEval.promise) { try { await coachEval.promise; } catch {} }
  if (!engine || !ready || thinking || revActive || hintPending) return { best: null, score: null };
  let cur = null, resolveFn, settled = false, timer = null;
  let p = null;
  const finish = (res) => {
    if (settled) return;
    settled = true;
    if (timer) clearTimeout(timer);
    if (coachEval && coachEval.promise === p) coachEval = null;
    resolveFn(res);
  };
  p = new Promise(resolve => { resolveFn = resolve; });
  timer = setTimeout(() => finish({ best: null, score: cur }), Math.max(480, ms + 420));
  coachEval = {
    promise: p,
    timer,
    get curScore() { return cur; },
    set curScore(v) { cur = v; },
    resolve: (res) => finish({ best: res.best, score: cur })
  };
  engine.postMessage("setoption name MultiPV value 1");
  engine.postMessage("setoption name UCI_LimitStrength value false");
  engine.postMessage("setoption name Skill Level value 20");
  engine.postMessage("position fen " + fen);
  engine.postMessage("go movetime " + ms);
  return p;
}

async function quickEngineMultiPV(fen, ms = 160, pvCount = 3) {
  if (!engine || !ready) return [];
  if (coachEval && coachEval.promise) { try { await coachEval.promise; } catch {} }
  if (!engine || !ready || thinking || revActive || hintPending) return [];
  let cur = null, resolveFn, settled = false, timer = null;
  const multiMap = new Map();
  let p = null;
  const finish = (res) => {
    if (settled) return;
    settled = true;
    if (timer) clearTimeout(timer);
    if (coachEval && coachEval.promise === p) coachEval = null;
    try { engine.postMessage("setoption name MultiPV value 1"); } catch {}
    resolveFn(res);
  };
  p = new Promise(resolve => { resolveFn = resolve; });
  timer = setTimeout(() => finish({ best: null, score: cur, multi: multiMap }), Math.max(620, ms + 450));
  coachEval = {
    promise: p,
    timer,
    multi: multiMap,
    get curScore() { return cur; },
    set curScore(v) { cur = v; },
    resolve: (res) => finish(res)
  };
  engine.postMessage("setoption name MultiPV value " + pvCount);
  engine.postMessage("setoption name UCI_LimitStrength value false");
  engine.postMessage("setoption name Skill Level value 20");
  engine.postMessage("position fen " + fen);
  engine.postMessage("go movetime " + ms);
  const res = await p;
  const turn = (fen.split(" ")[1] === "b") ? "b" : "w";
  const out = [];
  for (let i = 1; i <= pvCount; i++) {
    const row = multiMap.get(i);
    if (!row || !row.uciMoves?.length) continue;
    try {
      const tmp = new Chess(fen);
      const sanMoves = [];
      for (const u of row.uciMoves) {
        const mv = tmp.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
        if (!mv) break;
        sanMoves.push(mv.san);
      }
      if (!sanMoves.length) continue;
      const cpW = evalToWhiteCp(row.score, turn);
      out.push({
        rank: i,
        uci: row.uciMoves[0],
        from: row.uciMoves[0].slice(0, 2),
        to: row.uciMoves[0].slice(2, 4),
        san: sanMoves[0],
        lineStr: sanMoves.join(" "),
        eval: formatWhiteScore(row.score, turn, cpW),
        cpWhite: cpW
      });
    } catch {}
  }
  return out;
}

const PIECE_LABELS_AR = { p: "البيدق", n: "الحصان", b: "الفيل", r: "القلعة", q: "الوزير", k: "الملك" };
const PIECE_LABELS_EN = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };

function formatPieceAtSq(pieceType, sq, isAr = false) {
  const t = String(pieceType || "p").toLowerCase();
  if (!sq) return isAr ? (PIECE_LABELS_AR[t] || "القطعة") : (PIECE_LABELS_EN[t] || "piece");
  return isAr ? `${PIECE_LABELS_AR[t] || "القطعة"} على ${sq}` : `${PIECE_LABELS_EN[t] || "piece"} on ${sq}`;
}

function formatHungTarget(raw, useAr = false) {
  if (!raw) return "";
  if (typeof raw === "object") return useAr ? (raw.ar || raw.en || "") : (raw.en || raw.ar || "");
  const m = String(raw).match(/^([PNBRQK])@([a-h][1-8])$/i);
  if (m) return formatPieceAtSq(m[1], m[2], useAr);
  return String(raw);
}

function findUndefendedPieces(chessObj, defenderColor, opts = {}) {
  const useAr = typeof opts === "boolean" ? opts : Boolean(opts?.useAr ?? (lang() === "ar"));
  const structured = Boolean(typeof opts === "object" && opts?.structured);
  const out = [];
  const seen = new Set();
  try {
    const attacker = defenderColor === "w" ? "b" : "w";
    const parts = chessObj.fen().split(" ");
    parts[1] = attacker;
    parts[3] = "-";
    const c = new Chess(parts.join(" "));
    c.moves({ verbose: true })
      .filter(m => m.captured && m.color === attacker && m.captured !== "k")
      .forEach(m => {
        const targetSq = m.to;
        const t = new Chess(c.fen());
        t.move(m);
        if (!t.moves({ verbose: true }).some(x => x.to === targetSq) && !seen.has(targetSq)) {
          seen.add(targetSq);
          const p = chessObj.get(targetSq);
          if (p) {
            out.push(structured
              ? { type: p.type, sq: targetSq, en: formatPieceAtSq(p.type, targetSq, false), ar: formatPieceAtSq(p.type, targetSq, true) }
              : formatPieceAtSq(p.type, targetSq, useAr));
          } else {
            out.push(structured ? { type: "p", sq: targetSq, en: targetSq, ar: targetSq } : targetSq);
          }
        }
      });
  } catch {}
  return out.slice(0, 4);
}

function detectGamePhase(chessObj) {
  let queens = 0, nonKingMat = 0;
  const board = chessObj.board();
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const p = board[r][f];
      if (!p || p.type === "k") continue;
      if (p.type === "q") queens++;
      nonKingMat += D.VAL[p.type] || 0;
    }
  }
  const ply = chessObj.history().length;
  if (queens === 0 || nonKingMat <= 24) return "endgame";
  if (ply < 14 && nonKingMat >= 54) return "opening";
  return "middlegame";
}

function findTacticalForks(chessObj, attackerColor) {
  const forks = [];
  try {
    const parts = chessObj.fen().split(" ");
    parts[1] = attackerColor;
    parts[3] = "-";
    const probe = new Chess(parts.join(" "));
    const moves = probe.moves({ verbose: true }).slice(0, 42);
    const enemy = attackerColor === "w" ? "b" : "w";
    for (const mv of moves) {
      if (mv.piece === "k") continue;
      const sim = new Chess(probe.fen());
      const played = sim.move(mv);
      if (!played) continue;
      const pAfter = sim.fen().split(" ");
      pAfter[1] = attackerColor;
      pAfter[3] = "-";
      const threatProbe = new Chess(pAfter.join(" "));
      const targets = threatProbe.moves({ verbose: true })
        .filter(x => x.from === mv.to && x.captured && (D.VAL[x.captured] || 0) >= 3);
      const uniqueTargets = new Set(targets.map(x => x.to));
      if (played.san.includes("+") && uniqueTargets.size >= 1) {
        forks.push(played.san);
      } else if (uniqueTargets.size >= 2) {
        forks.push(played.san);
      }
      if (forks.length >= 2) break;
    }
  } catch {}
  return forks;
}

function hasBackRankWeakness(chessObj, kingColor) {
  try {
    const backRank = kingColor === "w" ? "1" : "8";
    const frontRank = kingColor === "w" ? "2" : "7";
    const opp = kingColor === "w" ? "b" : "w";
    const board = chessObj.board();
    let kingSq = null, oppHasHeavy = false;
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const p = board[r][f];
        if (!p) continue;
        if (p.color === kingColor && p.type === "k") kingSq = "abcdefgh"[f] + (8 - r);
        if (p.color === opp && (p.type === "r" || p.type === "q")) oppHasHeavy = true;
      }
    }
    if (!kingSq || !oppHasHeavy || kingSq[1] !== backRank) return false;
    const fIdx = "abcdefgh".indexOf(kingSq[0]);
    const filesToCheck = [fIdx - 1, fIdx, fIdx + 1].filter(x => x >= 0 && x <= 7);
    const blockedCount = filesToCheck.filter(fi => {
      const sq = "abcdefgh"[fi] + frontRank;
      const pc = chessObj.get(sq);
      return pc && pc.color === kingColor && pc.type === "p";
    }).length;
    return blockedCount >= filesToCheck.length;
  } catch {
    return false;
  }
}

function findPassedPawns(chessObj, color) {
  const passed = [];
  try {
    const opp = color === "w" ? "b" : "w";
    const files = "abcdefgh";
    const board = chessObj.board();
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const p = board[r][f];
        if (!p || p.color !== color || p.type !== "p") continue;
        let blockedByOppPawn = false;
        const step = color === "w" ? -1 : 1;
        for (let rr = r + step; rr >= 0 && rr < 8; rr += step) {
          for (let df = -1; df <= 1; df++) {
            const ff = f + df;
            if (ff < 0 || ff > 7) continue;
            const ep = board[rr][ff];
            if (ep && ep.color === opp && ep.type === "p") {
              blockedByOppPawn = true;
              break;
            }
          }
          if (blockedByOppPawn) break;
        }
        if (!blockedByOppPawn) passed.push(files[f] + (8 - r));
      }
    }
  } catch {}
  return passed.slice(0, 3);
}

function hasBishopPair(chessObj, color) {
  try {
    let light = false, dark = false;
    const board = chessObj.board();
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const p = board[r][f];
        if (p && p.color === color && p.type === "b") {
          if ((r + f) % 2 === 0) light = true;
          else dark = true;
        }
      }
    }
    return light && dark;
  } catch { return false; }
}

function findOpenFiles(chessObj) {
  const open = [];
  try {
    const files = "abcdefgh";
    const board = chessObj.board();
    for (let f = 0; f < 8; f++) {
      let hasPawn = false;
      for (let r = 0; r < 8; r++) {
        if (board[r][f]?.type === "p") { hasPawn = true; break; }
      }
      if (!hasPawn) open.push(files[f]);
    }
  } catch {}
  return open.slice(0, 3);
}

function findPinnedPieces(chessObj, color) {
  const pins = [];
  try {
    const opp = color === "w" ? "b" : "w";
    const files = "abcdefgh";
    const board = chessObj.board();
    let kingR = -1, kingF = -1;
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        if (board[r][f]?.color === color && board[r][f]?.type === "k") {
          kingR = r; kingF = f;
        }
      }
    }
    if (kingR < 0) return pins;
    const dirs = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
    for (const [dr, df] of dirs) {
      let r = kingR + dr, f = kingF + df;
      let shielded = null;
      const isDiag = dr !== 0 && df !== 0;
      while (r >= 0 && r < 8 && f >= 0 && f < 8) {
        const p = board[r][f];
        if (p) {
          if (!shielded) {
            if (p.color !== color) break;
            shielded = { sq: files[f] + (8 - r), type: p.type };
          } else {
            if (p.color === opp && (p.type === "q" || (isDiag ? p.type === "b" : p.type === "r"))) {
              pins.push(shielded.sq);
            }
            break;
          }
        }
        r += dr; f += df;
      }
    }
  } catch {}
  return pins.slice(0, 3);
}

function countUndevelopedMinors(chessObj, color) {
  try {
    const homeRank = color === "w" ? "1" : "8";
    const startSqs = ["b", "c", "f", "g"].map(f => f + homeRank);
    let count = 0;
    for (const sq of startSqs) {
      const p = chessObj.get(sq);
      if (p && p.color === color && (p.type === "n" || p.type === "b")) count++;
    }
    return count;
  } catch { return 0; }
}

function buildTacticalBrief(chessObj = game, perspective = human) {
  try {
    const opp = perspective === "w" ? "b" : "w";
    const legal = chessObj.moves({ verbose: true });
    const checks = legal.filter(m => m.san.includes("+") || m.san.includes("#")).map(m => m.san).slice(0, 3);
    const captures = legal
      .filter(m => m.captured)
      .sort((a, b) => (D.VAL[b.captured] || 0) - (D.VAL[a.captured] || 0))
      .map(m => `${m.san} (${PIECE_LABELS_EN[m.captured] || m.captured})`)
      .slice(0, 3);

    const pawnBreaks = legal
      .filter(m => m.piece === "p" && ["c4","d4","e4","f4","c5","d5","e5","f5"].includes(m.to) && !m.captured)
      .map(m => m.san)
      .slice(0, 3);

    let matW = 0, matB = 0;
    let centerMy = 0, centerOpp = 0;
    const centerSqs = new Set(["d4", "e4", "d5", "e5"]);
    const board = chessObj.board();
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const p = board[r][f];
        if (!p || p.type === "k") continue;
        if (p.color === "w") matW += (D.VAL[p.type] || 0);
        else matB += (D.VAL[p.type] || 0);
        const sq = "abcdefgh"[f] + (8 - r);
        if (centerSqs.has(sq)) {
          if (p.color === perspective) centerMy++;
          else centerOpp++;
        }
      }
    }
    const matDiff = matW - matB;
    const myMatDiff = perspective === "w" ? matDiff : -matDiff;
    const phase = detectGamePhase(chessObj);
    const opName = D.detectOpening(chessObj.history());
    const inCheck = chessObj.in_check();
    const hangRaw = findUndefendedPieces(chessObj, perspective, { structured: true });
    const oppHangRaw = findUndefendedPieces(chessObj, opp, { structured: true });
    const hangTargetsEn = hangRaw.map(x => x.en);
    const hangTargetsAr = hangRaw.map(x => x.ar);
    const oppHangTargetsEn = oppHangRaw.map(x => x.en);
    const oppHangTargetsAr = oppHangRaw.map(x => x.ar);
    const forks = findTacticalForks(chessObj, perspective);
    const backRankRisk = hasBackRankWeakness(chessObj, perspective);
    const oppBackRankRisk = hasBackRankWeakness(chessObj, opp);
    const passedPawns = findPassedPawns(chessObj, perspective);
    const oppPassedPawns = findPassedPawns(chessObj, opp);
    const bishopPair = hasBishopPair(chessObj, perspective) && !hasBishopPair(chessObj, opp);
    const openFiles = findOpenFiles(chessObj);
    const pinnedMy = findPinnedPieces(chessObj, perspective);
    const pinnedOpp = findPinnedPieces(chessObj, opp);
    const undevelMy = countUndevelopedMinors(chessObj, perspective);

    const fenCastle = (chessObj.fen().split(" ")[2] || "-");
    const hasCastleRights = perspective === "w" ? /[KQ]/.test(fenCastle) : /[kq]/.test(fenCastle);
    const homeKingSq = perspective === "w" ? "e1" : "e8";
    const kingPiece = chessObj.get(homeKingSq);
    const needsCastle = Boolean(hasCastleRights && kingPiece?.type === "k" && kingPiece?.color === perspective && chessObj.history().length >= 8);

    const partsEn = [`Phase: ${phase}`];
    if (opName && opName !== "Starting Position") partsEn.push(`Opening: ${opName}`);
    if (inCheck) partsEn.push("King is IN CHECK");
    if (pinnedMy.length) partsEn.push(`Your pinned pieces: ${pinnedMy.join(", ")}`);
    if (pinnedOpp.length) partsEn.push(`Enemy pinned pieces to exploit: ${pinnedOpp.join(", ")}`);
    if (hangTargetsEn.length) partsEn.push(`Your undefended pieces: ${hangTargetsEn.join(", ")}`);
    if (oppHangTargetsEn.length) partsEn.push(`Enemy undefended targets: ${oppHangTargetsEn.join(", ")}`);
    if (forks.length) partsEn.push(`Potential fork/double-attack ideas: ${forks.join(", ")}`);
    if (passedPawns.length) partsEn.push(`Your passed pawns: ${passedPawns.join(", ")}`);
    if (oppPassedPawns.length) partsEn.push(`Enemy passed pawns to blockade: ${oppPassedPawns.join(", ")}`);
    if (bishopPair) partsEn.push("You hold the bishop pair");
    if (openFiles.length) partsEn.push(`Open files for rooks: ${openFiles.join(", ")}`);
    if (phase === "opening" && undevelMy >= 2) partsEn.push(`${undevelMy} minor pieces still undeveloped`);
    if (backRankRisk) partsEn.push("Back-rank luft needed for your king");
    if (oppBackRankRisk) partsEn.push("Opponent back-rank is vulnerable");
    if (needsCastle) partsEn.push("King still uncastled in the center");
    if (checks.length) partsEn.push(`Available checks: ${checks.join(", ")}`);
    if (captures.length) partsEn.push(`Forcing captures: ${captures.join(", ")}`);
    if (pawnBreaks.length) partsEn.push(`Thematic pawn breaks: ${pawnBreaks.join(", ")}`);
    if (centerMy !== centerOpp) partsEn.push(`Center occupation (${perspective.toUpperCase()} vs opp): ${centerMy}-${centerOpp}`);
    if (myMatDiff !== 0) partsEn.push(`Material balance for you: ${myMatDiff > 0 ? "+" : ""}${myMatDiff}`);

    return {
      phase,
      openingName: opName,
      inCheck,
      checks,
      captures,
      forks,
      pawnBreaks,
      backRankRisk,
      oppBackRankRisk,
      passedPawns,
      oppPassedPawns,
      bishopPair,
      openFiles,
      pinnedMy,
      pinnedOpp,
      undevelMy,
      hangTargets: hangTargetsEn,
      hangTargetsAr,
      oppHangTargets: oppHangTargetsEn,
      oppHangTargetsAr,
      needsCastle,
      centerEdge: centerMy - centerOpp,
      myMatDiff,
      summaryEn: partsEn.join(" | ") || "Balanced position; develop minor pieces, fight for the center, and keep your king safe."
    };
  } catch {
    return { phase: "middlegame", openingName: "", inCheck: false, checks: [], captures: [], forks: [], pawnBreaks: [], backRankRisk: false, oppBackRankRisk: false, passedPawns: [], oppPassedPawns: [], bishopPair: false, openFiles: [], pinnedMy: [], pinnedOpp: [], undevelMy: 0, hangTargets: [], hangTargetsAr: [], oppHangTargets: [], oppHangTargetsAr: [], needsCastle: false, centerEdge: 0, myMatDiff: 0, summaryEn: "" };
  }
}

function isPieceSacrifice(prevFen, mv, moverBefore, moverAfter, cpLoss, matched) {
  const capVal = mv.captured ? (D.VAL[mv.captured] || 0) : 0;
  const pcVal = D.VAL[mv.piece] || 0;
  if (mv.piece === "p") return false;
  if (moverBefore > 450 || moverAfter < 40 || cpLoss > 25) return false;
  if (!matched && cpLoss > 15) return false;
  try {
    const after = new Chess(prevFen);
    const played = after.move({ from: mv.from, to: mv.to, promotion: mv.promotion });
    if (!played) return false;
    const oppCaps = after.moves({ verbose: true }).filter(x => x.to === mv.to && x.captured);
    if (!oppCaps.length) return false;
    oppCaps.sort((a, b) => (D.VAL[a.piece] || 9) - (D.VAL[b.piece] || 9));
    const cheapest = oppCaps[0];
    const netRisk = pcVal - capVal;
    if (netRisk < 2 && (D.VAL[cheapest.piece] || 9) >= pcVal) return false;
    after.move(cheapest);
    const recaps = after.moves({ verbose: true }).filter(x => x.to === mv.to && x.captured);
    const maxRecap = recaps.reduce((mx, r) => Math.max(mx, D.VAL[r.captured] || 0), 0);
    const isForcingKingSac = mv.san.includes("+") && cheapest.piece === "k";
    return isForcingKingSac || (netRisk >= 2 && maxRecap < netRisk);
  } catch {
    return false;
  }
}

function computeLiveMoveEntry(mv, ply, prevFen, prevBest, beforeCpWhite, afterScore, afterTurn, historySans = []) {
  const afterCp = game.in_checkmate()
    ? (mv.color === "w" ? 10000 : -10000)
    : evalToWhiteCp(afterScore, afterTurn);
  const moverBefore = mv.color === "w" ? beforeCpWhite : -beforeCpWhite;
  const moverAfter = mv.color === "w" ? afterCp : -afterCp;
  const playedUci = mv.from + mv.to + (mv.promotion || "");
  const matched = Boolean(prevBest && prevBest === playedUci);
  const cpLoss = matched ? 0 : Math.max(0, Math.round(moverBefore - moverAfter));

  let bestSan = prevBest || "";
  if (prevBest && prevFen) {
    try {
      const tmp = new Chess(prevFen);
      const bm = tmp.move({ from: prevBest.slice(0, 2), to: prevBest.slice(2, 4), promotion: prevBest[4] });
      if (bm) bestSan = bm.san;
    } catch {}
  }

  const isBook = D.isBookLine(historySans) && cpLoss <= 35;
  const isSac = !isBook && isPieceSacrifice(prevFen, mv, moverBefore, moverAfter, cpLoss, matched);
  const isGreat = !isBook && matched && cpLoss <= 8 && !isSac && (
    mv.san.includes("#") ||
    (moverBefore <= -80 && moverAfter >= -20) ||
    (moverBefore >= -40 && moverBefore <= 120 && moverAfter >= 220)
  );
  const isMiss = !isBook && !matched && !mv.san.includes("#") && moverBefore >= 200 && moverAfter <= 85 && cpLoss >= 140;
  const oppElo = (mode === "play" || mode === "train") ? (bot?.e || S.elo || 1200) : (S.elo || 1200);
  const isTricky = !isBook && !isSac && !isGreat && !isMiss && PRO?.isTrickyMove
    ? PRO.isTrickyMove({ prevFen, mv, moverBefore, moverAfter, cpLoss, matched, isBook, isSacrifice: isSac, isMiss, oppElo, ChessCtor: Chess })
    : false;
  const cls = classifyMove(cpLoss, matched, isSac, isGreat, isBook, isMiss, isTricky);

  return {
    ply,
    moveNum: Math.floor((ply - 1) / 2) + 1,
    color: mv.color,
    san: mv.san,
    to: mv.to,
    evalAfter: afterCp,
    evalStr: formatWhiteScore(afterScore, afterTurn, afterCp),
    cpLoss,
    bestMove: prevBest,
    bestSan,
    cls
  };
}

function checkLiveThreats(snapFen, myGid) {
  if (!S.threatWarn || mode === "online" || mode === "puzzle" || mode === "analyze" || mode === "local2p" || !ready || ended || game.game_over() || game.in_check()) {
    threatAlertSq = null;
    return;
  }
  const opp = human === "w" ? "b" : "w";
  const parts = snapFen.split(" ");
  parts[1] = opp; parts[3] = "-";
  const threatFen = parts.join(" ");
  const chk = new Chess();
  if (!chk.load(threatFen)) return;
  quickEngineEval(threatFen, 70).then(tRes => {
    if (gid !== myGid || game.fen() !== snapFen || ended) return;
    if (!tRes?.best || tRes.best === "(none)") {
      if (threatAlertSq) { threatAlertSq = null; render(); }
      return;
    }
    const tMv = chk.move({ from: tRes.best.slice(0, 2), to: tRes.best.slice(2, 4), promotion: tRes.best[4] });
    const isMateThreat = tRes.score?.type === "mate" && tRes.score.val > 0 && tRes.score.val <= 2;
    const capVal = tMv?.captured ? (D.VAL[tMv.captured] || 0) : 0;
    const attackerVal = tMv?.piece ? (D.VAL[tMv.piece] || 9) : 9;
    const isBigWin = capVal >= 3 && (capVal >= attackerVal || tRes.score?.type === "mate" || (tRes.score?.type === "cp" && tRes.score.val >= 220));
    if (tMv && (isMateThreat || isBigWin)) {
      threatAlertSq = tMv.to;
      if (isMateThreat) {
        toast(lang() === "ar" ? "⚠ انتبه: تهديد كش مات في النقلة القادمة!" : "⚠ Alert: opponent threatens checkmate!", 2600);
      }
      render();
    } else if (threatAlertSq) {
      threatAlertSq = null;
      render();
    }
  });
}

function prepareLiveEval(prevBotInfo = null) {
  if ((mode !== "coach" && mode !== "train" && mode !== "play") || !ready || ended || game.turn() !== human) return;
  const snapFen = game.fen(), snapTurn = game.turn(), myGid = gid, histSans = game.history();
  if (!S.liveBadges && mode !== "coach") {
    if (S.threatWarn) checkLiveThreats(snapFen, myGid);
    return;
  }
  quickEngineEval(snapFen, 95).then(res => {
    if (gid !== myGid || game.fen() !== snapFen) return;
    preHumanEval = { fen: snapFen, turn: snapTurn, best: res.best, cp: evalToWhiteCp(res.score, snapTurn) };
    if (res.score) setEval(res.score.type || "cp", res.score.val || 0, snapTurn);
    if (prevBotInfo && S.liveBadges && game.history().length === prevBotInfo.ply) {
      const entry = computeLiveMoveEntry(
        prevBotInfo.mv, prevBotInfo.ply, prevBotInfo.prevFen,
        prevBotInfo.best, prevBotInfo.beforeCpWhite, res.score, snapTurn, histSans
      );
      liveEvals.set(prevBotInfo.ply, entry);
      updateLiveEvalUI();
    }
    if (S.threatWarn) checkLiveThreats(snapFen, myGid);
  });
}
function prepareCoachPreEval(prevBotInfo = null) { prepareLiveEval(prevBotInfo); }

function coachAvatarHtml(c) {
  return `<span class="av av-img"><img src="${c.img}" alt="${esc(c.n)}"></span>`;
}
function syncCoachUI(coachOverride = null) {
  const c = coachOverride
    ? (D.COACHES.find(x => x.id === coachOverride) || D.COACHES[0])
    : getCoach();
  if ($("cbAv")) $("cbAv").innerHTML = coachAvatarHtml(c);
  if ($("cbName")) $("cbName").textContent = c.n;
  if ($("revCbAv")) $("revCbAv").innerHTML = coachAvatarHtml(c);
  if ($("revCbName")) $("revCbName").textContent = c.n;
  const activeSel = getCoach();
  if ($("lblHubCoachSub")) {
    $("lblHubCoachSub").textContent = lang() === "ar"
      ? `${activeSel.n} · مدربك المختار من الإعدادات`
      : `${activeSel.n} · Active Coach (Settings)`;
  }
  if ($("lblRowAcademySub")) {
    const cnt = PRO?.LESSONS?.length || 23;
    $("lblRowAcademySub").textContent = lang() === "ar"
      ? `${cnt} درساً مع المدرب ${activeSel.n}: حركة القطع، نظام لندن، الافتتاحيات والتكتيك`
      : `${cnt} lessons with Coach ${activeSel.n}: pieces, London System, openings & tactics`;
  }
  if ($("lblAcademyModalSub")) {
    $("lblAcademyModalSub").textContent = lang() === "ar"
      ? `تعلّم مع المدرب ${activeSel.n} حركة القطع للمبتدئين، نظام لندن، الافتتاحيات الشهيرة والتكتيك والنهايات.`
      : `Learn every piece's movement with Coach ${activeSel.n}, then master the London System, openings, tactics & endgames.`;
  }
  if ($("cbSource")) {
    const isAr = lang() === "ar";
    if (reviewMode && reviewCache) {
      const curPly = live() ? reviewCache.items.length : (viewIdx || 0);
      const it = curPly > 0 ? reviewCache.items[curPly - 1] : null;
      const isGem = lastCoachSource === "gemini";
      $("cbSource").textContent = it
        ? `${it.moveNum}${it.color === "w" ? "." : "…"} ${it.cls.label}`
        : (isGem ? tr("coachSourceGemini") : (isAr ? "مراجعة المباراة" : "Game Review"));
      $("cbSource").classList.toggle("sf", !isGem);
    } else if (mode === "lesson" && activeLesson) {
      const les = activeLesson.lesson;
      $("cbSource").textContent = activeLesson.solved
        ? (isAr ? "مكتمل ✓" : "DONE ✓")
        : `${isAr ? "الدرس" : "Step"} ${activeLesson.stepIdx + 1}/${les.steps.length}`;
      $("cbSource").classList.add("sf");
    } else if (mode === "puzzle" && PUZZLES[puzIdx]) {
      const p = PUZZLES[puzIdx];
      const catNamesEn = { mate: "Checkmate", fork: "Fork", pin: "Pin & Skewer", gambit: "Gambit", endgame: "Endgame" };
      const catNamesAr = { mate: "كش مات", fork: "شوكة", pin: "ربط وسيخ", gambit: "جامبيت", endgame: "نهايات" };
      const catTxt = (isAr ? catNamesAr[p.cat] : catNamesEn[p.cat]) || (isAr ? "تكتيك" : "Tactic");
      $("cbSource").textContent = puzSolved
        ? (isAr ? "تم الحل ✓" : "Solved ✓")
        : catTxt;
      $("cbSource").classList.toggle("sf", !puzSolved);
    } else {
      const isGem = lastCoachSource === "gemini";
      $("cbSource").textContent = isGem ? tr("coachSourceGemini") : tr("coachSourceStockfish");
      $("cbSource").classList.toggle("sf", !isGem);
    }
  }
}
function detectBidiDir(txt) {
  return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(String(txt || "")) ? "rtl" : "ltr";
}
function renderCoachChatLog() {
  const box = $("coachChatLog");
  if (!box) return;
  box.innerHTML = coachHistory.map(m => `<div class="cmsg ${m.role === "user" ? "me" : esc(m.role)}" dir="${detectBidiDir(m.text)}">${esc(m.text)}</div>`).join("");
  box.scrollTop = box.scrollHeight;
}
function setCoachBubbleThinking(isThinking) {
  const b = $("coachBubble");
  if (!b) return;
  b.classList.toggle("is-thinking", Boolean(isThinking));
  if (isThinking && $("cbSource")) {
    $("cbSource").textContent = tr("coachThinking");
    $("cbSource").classList.remove("sf");
  }
}
function showCoachBubble(text, actions = [], source = "stockfish", coachOverride = null, thinkingNow = false) {
  if (!reviewMode && isVsBotMode()) return;
  lastCoachSource = source === "gemini" ? "gemini" : "stockfish";
  syncCoachUI(coachOverride);
  if ($("cbText")) {
    $("cbText").dir = detectBidiDir(text);
    $("cbText").textContent = text;
  }
  const actBox = $("cbActions");
  if (actBox) {
    actBox.innerHTML = actions.map((a, i) => `<button type="button" data-i="${i}">${esc(a.label)}</button>`).join("");
    actBox.onclick = e => {
      const b = e.target.closest("button"); if (!b) return;
      actions[+b.dataset.i]?.fn?.();
    };
  }
  $("coachBubble")?.classList.add("on");
  setCoachBubbleThinking(thinkingNow);
  document.body.classList.toggle("has-coach-bubble", document.body.classList.contains("ingame"));
  if (mode === "lesson" && $("lessonHud")) $("lessonHud").style.display = "none";
}
function hideCoachBubble() {
  $("coachBubble")?.classList.remove("on");
  $("coachBubble")?.classList.remove("is-thinking");
  document.body.classList.remove("has-coach-bubble");
  if (mode === "lesson" && activeLesson && $("lessonHud")) {
    $("lessonHud").style.display = "block";
  }
}
function isVsBotMode() {
  return mode === "play" || mode === "train";
}
function isHideSelfBarMode() {
  return BOT_CHAT ? BOT_CHAT.shouldHidePlayerSelfBar(mode) : (mode !== "online");
}
function showBotSpeech(eventType = "move", move = null, cpBot = null) {
  if (!isVsBotMode() || reviewMode || botSpeechMuted || !bot || !BOT_CHAT) return;
  const bubble = $("botBubble");
  const txtEl = $("botBubbleText");
  if (!bubble || !txtEl) return;
  const hv = game.history();
  const ply = hv.length;
  const lastHumanEntry = liveEvals.get(Math.max(0, ply - 1)) || liveEvals.get(ply);
  const humanCpLoss = (lastHumanEntry && lastHumanEntry.color === human) ? (lastHumanEntry.cpLoss || 0) : 0;
  const isEndgame = detectGamePhase(game) === "endgame";
  const openingName = ply <= 10 ? D.detectOpening(hv) : "";
  const res = BOT_CHAT.getBotMoveDialogue({
    bot,
    eventType,
    move,
    ply,
    lang: lang(),
    cpBot,
    humanCpLoss,
    isEndgame,
    openingName
  });
  txtEl.dir = detectBidiDir(res.text);
  txtEl.textContent = res.text;
  bubble.classList.remove("on");
  void bubble.offsetWidth;
  bubble.classList.add("on");
  document.body.classList.toggle("has-bot-bubble", document.body.classList.contains("ingame") && isVsBotMode());
}
function hideBotBubble() {
  $("botBubble")?.classList.remove("on");
  document.body.classList.remove("has-bot-bubble");
}
function replayBotSpeechForCurrentState() {
  if (!isVsBotMode() || botSpeechMuted) return;
  const res = result();
  if (res) {
    showBotSpeech(res.score === 1 ? "loss" : res.score === 0 ? "win" : "draw");
    return;
  }
  const hv = game.history({ verbose: true });
  const lastBotMove = [...hv].reverse().find(m => m.color !== human);
  if (lastBotMove) showBotSpeech("move", lastBotMove);
  else showBotSpeech("start");
}
function toggleBotSpeechMuted() {
  botSpeechMuted = !botSpeechMuted;
  if (botSpeechMuted) hideBotBubble();
  else replayBotSpeechForCurrentState();
}
function showReviewCoachBubble(text, source = "stockfish") {
  const c = getCoach();
  if ($("revCbAv")) $("revCbAv").innerHTML = coachAvatarHtml(c);
  if ($("revCbName")) $("revCbName").textContent = c.n;
  if ($("revCbSource")) {
    const isAr = S.coachLang === "ar" || (S.coachLang === "auto" && lang() === "ar");
    $("revCbSource").textContent = isAr ? "رأي المدرب" : "Coach Review";
    $("revCbSource").classList.toggle("sf", source !== "gemini");
  }
  if ($("revCbText")) {
    $("revCbText").dir = detectBidiDir(text);
    $("revCbText").textContent = text;
  }
  $("revCoachBubble")?.classList.add("on");
}

function updateQuotaLabel(q) {
  if (q) quotaInfo = q;
}

async function refreshCoachQuota() {
  if (!navigator.onLine) return;
  try {
    const tok = await window.ChessiumAuth?.getIdToken?.();
    const headers = { "x-client-id": CLIENT_ID };
    if (tok) headers.Authorization = "Bearer " + tok;
    const res = await fetch("/api/coach/quota", { headers });
    if (res.ok) updateQuotaLabel(await res.json());
  } catch {}
}

function getCoachStyleTag(c, useAr) {
  const id = c?.id || "atlas";
  if (useAr) {
    if (id === "atlas") return "حسب حساباتي —";
    if (id === "gotham") return "من زاوية التكتيك —";
    if (id === "magnus") return "بتقييم عملي —";
    if (id === "alexandra") return "انتبه لترابط القطع —";
    if (id === "andrea") return "بأسلوب هجومي —";
    if (id === "viktor") return "بروح المبادرة —";
    if (id === "mei") return "بهدوء وانسجام —";
    return "خطوة بخطوة —";
  }
  if (id === "atlas") return "Looking at the lines —";
  if (id === "gotham") return "Tactical read —";
  if (id === "magnus") return "Practical take —";
  if (id === "alexandra") return "Piece safety check —";
  if (id === "andrea") return "Attacking angle —";
  if (id === "viktor") return "Initiative check —";
  if (id === "mei") return "Structural read —";
  return "Step by step —";
}

function buildReviewMoveCoachMessage(it, opts = {}) {
  const c = opts.coachOverride
    ? (D.COACHES.find(x => x.id === opts.coachOverride) || getCoach())
    : getCoach();
  const useAr = typeof opts.useAr === "boolean"
    ? opts.useAr
    : (S.coachLang === "ar" || (S.coachLang === "auto" && lang() === "ar"));
  if (!it) {
    return buildLocalStockfishCoachReply({ kind: "game_review", coachOverride: c.id });
  }
  const id = c.id;
  const code = it.cls?.code || "good";
  const san = it.san || "";
  const best = it.bestSan || san;
  const mvPrefix = `${it.moveNum}${it.color === "w" ? "." : "..."}${san}`;
  const isRookSac = /R/.test(san) && (/x/.test(san) || code === "bril");
  const isBad = code === "blun" || code === "mist" || code === "miss" || code === "inac";
  const isTop = code === "book" || code === "bril" || code === "great" || code === "best";
  const pvShort = it.pvLineSan ? it.pvLineSan.split(" ").slice(0, 3).join(" ") : best;
  const hungPieceStr = it.hungPieces?.length ? formatHungTarget(it.hungPieces[0], useAr) : "";
  const hungNoteEn = hungPieceStr ? ` Leaves the ${hungPieceStr} undefended.` : "";
  const hungNoteAr = hungPieceStr ? ` وتترك ${hungPieceStr} بلا حماية.` : "";
  const threatNoteEn = it.oppThreatSan && isBad ? ` Opponent can punish with ${it.oppThreatSan}.` : "";
  const threatNoteAr = it.oppThreatSan && isBad ? ` والخصم يعاقب بـ ${it.oppThreatSan}.` : "";
  const bestLineEn = pvShort && pvShort !== best ? `${best} (line: ${pvShort})` : best;
  const bestLineAr = pvShort && pvShort !== best ? `${best} (التكملة: ${pvShort})` : best;

  if (useAr) {
    if (isBad) {
      const verdictAr = code === "blun" ? "خطأ فادح (??)" : code === "miss" ? "فرصة ضائعة (✕)" : code === "mist" ? "خطأ واضح (?)" : "نقلة غير دقيقة (?!)";
      if (id === "atlas") {
        return `حسابياً، ${mvPrefix} تُعد ${verdictAr}. النقلة الأفضل هنا كانت ${bestLineAr}.${threatNoteAr}${hungNoteAr}`;
      }
      if (id === "gotham") {
        return `انتبه للتكتيك هنا! ${mvPrefix} ${verdictAr}.${threatNoteAr}${hungNoteAr} النقلة السليمة كانت ${bestLineAr}!`;
      }
      if (id === "magnus") {
        return `${mvPrefix} ليست دقيقة — ${verdictAr}. كنتُ لألعب ${bestLineAr} للإبقاء على السيطرة دون ترك ${it.oppThreatSan || "فرص مضادة"}.`;
      }
      if (id === "alexandra") {
        return `تحذير تكتيكي: ${mvPrefix} ${verdictAr}.${hungNoteAr} الأفضل كان ${bestLineAr}${threatNoteAr}`;
      }
      if (id === "andrea") {
        return `تراجعت الأفضلية هنا: ${mvPrefix} ${verdictAr}!${threatNoteAr} الضربة الأفضل كانت ${bestLineAr}!`;
      }
      if (id === "viktor") {
        return `${mvPrefix} أفقدتنا الزخم (${verdictAr}).${threatNoteAr} المبادرة الصحيحة كانت ${bestLineAr}!`;
      }
      if (id === "mei") {
        return `تريّث هنا: ${mvPrefix} ${verdictAr}.${hungNoteAr} النقلة الأدق هنا هي ${bestLineAr}.`;
      }
      return `${mvPrefix} ${verdictAr}. أفضل نقلة كانت ${bestLineAr}.${threatNoteAr}`;
    }

    if (isTop) {
      const topReasonAr = code === "bril"
        ? "تضحية عبقرية تحسم الموقف"
        : (code === "great" ? "النقلة الوحيدة الفائزة في الموقف" : (code === "book" ? "نقلة نظرية من الافتتاحية" : "أدق نقلة في هذا الموقف"));
      if (id === "atlas") {
        return `حساب دقيق: ${mvPrefix} (${it.cls.label}) — ${topReasonAr}.${pvShort && pvShort !== san ? ` التكملة القوية: ${pvShort}.` : ""}`;
      }
      if (id === "gotham") {
        const sacTag = isRookSac ? "تضحية بالقلعة! " : "";
        return `${sacTag}${mvPrefix} (${it.cls.label}) — ${topReasonAr}!`;
      }
      if (id === "magnus") {
        return `دقة عالية: ${mvPrefix} هي ${it.cls.label} — ${topReasonAr}.`;
      }
      if (id === "alexandra") {
        return `اختيار متماسك: ${mvPrefix} (${it.cls.label}) — ${topReasonAr} بدون أي ثغرة.`;
      }
      if (id === "andrea") {
        return `ضغط ممتاز! ${mvPrefix} (${it.cls.label}) — ${topReasonAr}!`;
      }
      if (id === "viktor") {
        return `ضربة موفقة! ${mvPrefix} (${it.cls.label}) — ${topReasonAr} مع ضغط قوي!`;
      }
      if (id === "mei") {
        return `اختيار أنيق: ${mvPrefix} (${it.cls.label}) — ${topReasonAr}.`;
      }
      return `أحسنت! ${mvPrefix} (${it.cls.label}) — ${topReasonAr}.`;
    }

    if (code === "tricky") {
      const bestNote = best && best !== san ? ` وكان الرد الأهدأ والأدق ${bestLineAr}` : "";
      if (id === "atlas") return `نقلة ماكرة (!?): ${mvPrefix} — تضع الخصم أمام مشكلة تكتيكية صعبة في اللعب العملي.${bestNote}`;
      if (id === "gotham") return `فخ تكتيكي ذكي (!?): ${mvPrefix}! تجبر الخصم على إيجاد رد وحيد دقيق؛${bestNote || " ضغط عملي ممتاز!"}`;
      if (id === "magnus") return `نقلة مخادعة (!?): ${mvPrefix} — تطرح أسئلة صعبة على الخصم رغم وجود دفاع دقيق.${bestNote}`;
      if (id === "alexandra") return `نقلة خطيرة ومربكة (!?): ${mvPrefix} — تربك حسابات الخصم بالتهديدات المباشرة.${bestNote}`;
      if (id === "andrea") return `ضغط خادع (!?): ${mvPrefix} — تهديد هجومي صعب الصدّ عملياً!${bestNote}`;
      if (id === "viktor") return `مبادرة ماكرة (!?): ${mvPrefix} — تربك دفاع الخصم تحت الضغط.${bestNote}`;
      if (id === "mei") return `نقلة متقلّبة ذكية (!?): ${mvPrefix} — تُصعّب المهمة الدفاعية أمام الخصم.${bestNote}`;
      return `نقلة ماكرة (!?): ${mvPrefix} — تخلق تهديدات عملية صعبة للخصم.${bestNote}`;
    }

    const bestNote = best && best !== san ? `، لكن النقلة الأفضل كانت ${bestLineAr}` : "";
    if (id === "atlas") return `نقلة ${mvPrefix} جيدة${bestNote} — تحافظ على استقرار الموقف.${hungNoteAr}`;
    if (id === "gotham") return `نقلة ${mvPrefix} متماسكة وتبقي الخطر بعيداً${bestNote}.${hungNoteAr}`;
    if (id === "magnus") return `نقلة ${mvPrefix} عملية وتُبقي التوازن${bestNote}.`;
    if (id === "alexandra") return `نقلة ${mvPrefix} سليمة${bestNote}.${hungNoteAr}`;
    if (id === "andrea") return `نقلة ${mvPrefix} لطيفة وتُبقي اللعب نشطاً${bestNote}.`;
    return `نقلة ${mvPrefix} جيدة ومنطقية${bestNote}.`;
  }

  if (isBad) {
    const verdict = code === "blun" ? "a blunder (??)" : code === "miss" ? "a missed win (✕)" : code === "mist" ? "a mistake (?)" : "an inaccuracy (?!)";
    if (id === "atlas") {
      return `By the calculation, ${mvPrefix} is ${verdict}. The stronger move was ${bestLineEn}.${threatNoteEn}${hungNoteEn}`;
    }
    if (id === "gotham") {
      return `Tactical slip! ${mvPrefix} is ${verdict}.${threatNoteEn}${hungNoteEn} Play ${bestLineEn} to hold the position together!`;
    }
    if (id === "magnus") {
      return `${mvPrefix} slips — ${verdict}. I'd play ${bestLineEn} here to keep the squeeze cleanly without allowing ${it.oppThreatSan || "counterplay"}.`;
    }
    if (id === "alexandra") {
      return `Careful here: ${mvPrefix} is ${verdict}.${hungNoteEn} Best was ${bestLineEn}.${threatNoteEn}`;
    }
    if (id === "andrea") {
      return `Tough miss: ${mvPrefix} is ${verdict}.${threatNoteEn} The sharper continuation was ${bestLineEn}!`;
    }
    if (id === "viktor") {
      return `${mvPrefix} drops the initiative — ${verdict}.${threatNoteEn} Strike cleanly with ${bestLineEn}!`;
    }
    if (id === "mei") {
      return `${mvPrefix} hurts your harmony — ${verdict}.${hungNoteEn} The cleaner move was ${bestLineEn}.`;
    }
    return `${mvPrefix} is ${verdict}. Best was ${bestLineEn}.${threatNoteEn}`;
  }

  if (isTop) {
    const whyEn = code === "bril"
      ? "a true tactical sacrifice that keeps the advantage"
      : (code === "great" ? "the only critical move preserving the edge" : (code === "book" ? "sound opening theory" : "the sharpest #1 move in the position"));
    if (id === "atlas") {
      return `Clean calculation: ${mvPrefix} is ${it.cls.label} — ${whyEn}.${pvShort && pvShort !== san ? ` Follow-up: ${pvShort}.` : ""}`;
    }
    if (id === "gotham") {
      const sacTag = isRookSac ? "Rook sacrifice! " : "";
      return `${sacTag}${mvPrefix} is ${it.cls.label} — ${whyEn}.`;
    }
    if (id === "magnus") {
      return `Clinical accuracy: ${mvPrefix} is ${it.cls.label} — ${whyEn}.`;
    }
    if (id === "alexandra") {
      return `Very clean! ${mvPrefix} is ${it.cls.label} — ${whyEn}, zero loose pieces.`;
    }
    if (id === "andrea") {
      return `Great punch! ${mvPrefix} is ${it.cls.label} — ${whyEn}.`;
    }
    if (id === "viktor") {
      return `Relentless energy: ${mvPrefix} is ${it.cls.label} — ${whyEn}.`;
    }
    if (id === "mei") {
      return `Graceful precision: ${mvPrefix} is ${it.cls.label} — ${whyEn}.`;
    }
    return `Strong move! ${mvPrefix} is ${it.cls.label} — ${whyEn}.`;
  }

  if (code === "tricky") {
    const bestTip = best && best !== san ? ` The cleaner response was ${bestLineEn}.` : "";
    if (id === "atlas") return `Tricky move (!?): ${mvPrefix} — poses a real practical problem that forces the opponent to find exact defense.${bestTip}`;
    if (id === "gotham") return `So tricky (!?): ${mvPrefix} — creates practical chaos and makes your opponent sweat to refute it!${bestTip}`;
    if (id === "magnus") return `Tricky choice (!?): ${mvPrefix} — objectively imperfect, yet very difficult to meet cleanly over the board.${bestTip}`;
    if (id === "alexandra") return `Tricky tension (!?): ${mvPrefix} — forces sharp calculation from your opponent.${bestTip}`;
    if (id === "andrea") return `Spicy tricky move (!?): ${mvPrefix} — puts immediate tactical heat on the opponent!${bestTip}`;
    if (id === "viktor") return `Deceptive strike (!?): ${mvPrefix} — complicates the board with practical threats.${bestTip}`;
    if (id === "mei") return `Subtly tricky (!?): ${mvPrefix} — tests your opponent's defensive precision.${bestTip}`;
    return `Tricky move (!?): ${mvPrefix} — creates sharp practical problems for the opponent.${bestTip}`;
  }

  const bestTip = best && best !== san ? ` The best move here was ${bestLineEn}.` : "";
  if (id === "atlas") return `${mvPrefix} is solid — keeps the position playable.${bestTip}${hungNoteEn}`;
  if (id === "gotham") return `${mvPrefix} stays solid.${bestTip}${hungNoteEn}`;
  if (id === "magnus") return `${mvPrefix} is steady.${bestTip}`;
  if (id === "alexandra") return `${mvPrefix} holds solidly.${bestTip}${hungNoteEn}`;
  if (id === "andrea") return `${mvPrefix} keeps things active.${bestTip}`;
  return `${mvPrefix} is a solid move.${bestTip}`;
}

function buildLocalStockfishCoachReply({ kind = "chat", message = "", bestMove = "", lastMove = "", cpLoss = 0, reviewSummary = "", topLines = [], brief = null, evalText = evalTxt, chessObj = game, coachOverride = null }) {
  const c = coachOverride ? (D.COACHES.find(x => x.id === coachOverride) || getCoach()) : getCoach();
  const isHikaru = c.id === "atlas";
  const isGotham = c.id === "gotham";
  const isMagnus = c.id === "magnus";
  const isAlexandra = c.id === "alexandra";
  const isAndrea = c.id === "andrea";
  const useAr = S.coachLang === "ar" || (S.coachLang === "auto" && (lang() === "ar" || /[\u0600-\u06FF]/.test(message || "")));
  const styleTag = getCoachStyleTag(c, useAr);
  const bestLine = topLines[0];
  const altLine = topLines[1];
  const tBrief = brief || buildTacticalBrief(chessObj, human);
  const op = tBrief.openingName && tBrief.openingName !== "Starting Position" ? tBrief.openingName : "";
  const isMateEval = /[-+]?M\d+/i.test(evalText || bestLine?.eval || "") || cpLoss >= 2000;
  const myHangsAr = tBrief.hangTargetsAr || tBrief.hangTargets || [];
  const oppHangsAr = tBrief.oppHangTargetsAr || tBrief.oppHangTargets || [];
  const myHangsEn = tBrief.hangTargets || [];
  const oppHangsEn = tBrief.oppHangTargets || [];
  const phaseAr = tBrief.phase === "endgame" ? "النهاية" : (tBrief.phase === "opening" ? "الافتتاح" : "وسط اللعب");
  const phaseEn = tBrief.phase === "endgame" ? "the endgame" : (tBrief.phase === "opening" ? "the opening" : "the middlegame");
  const forkCueAr = tBrief.forks?.length ? `انتبه لفرصة شوكة أو هجوم مزدوج عبر ${tBrief.forks[0]}.` : "";
  const forkCueEn = tBrief.forks?.length ? `Look for a double-attack motif starting with ${tBrief.forks[0]}.` : "";
  const pinCueAr = tBrief.pinnedOpp?.length
    ? `لدى الخصم قطعة مثبتة على ${tBrief.pinnedOpp[0]} — زد الضغط عليها.`
    : (tBrief.pinnedMy?.length ? `انتبه لأن قطعتك على ${tBrief.pinnedMy[0]} مثبتة على الملك.` : "");
  const pinCueEn = tBrief.pinnedOpp?.length
    ? `Pile pressure onto the pinned piece on ${tBrief.pinnedOpp[0]}.`
    : (tBrief.pinnedMy?.length ? `Watch out — your piece on ${tBrief.pinnedMy[0]} is pinned to the king.` : "");
  const passedCueAr = tBrief.passedPawns?.length
    ? `لديك بيدق سالك قوي على ${tBrief.passedPawns[0]}؛ ادعمه ودفعه بحذر.`
    : (tBrief.oppPassedPawns?.length ? `احصر البيدق السالك للخصم على ${tBrief.oppPassedPawns[0]} فوراً.` : "");
  const passedCueEn = tBrief.passedPawns?.length
    ? `Push and support your passed pawn on ${tBrief.passedPawns[0]}.`
    : (tBrief.oppPassedPawns?.length ? `Blockade the opponent's passed pawn on ${tBrief.oppPassedPawns[0]}.` : "");
  const fileCueAr = tBrief.openFiles?.length ? `سيطر بقلعتك على العمود المفتوح ${tBrief.openFiles[0]}.` : "";
  const fileCueEn = tBrief.openFiles?.length ? `Contest the open ${tBrief.openFiles[0]}-file with a rook.` : "";
  const bishopCueAr = tBrief.bishopPair ? "ميزة ثنائي الفيلة معك — افتح الموقف لصالحك." : "";
  const bishopCueEn = tBrief.bishopPair ? "You hold the bishop pair — keep the position open." : "";
  const breakCueAr = tBrief.pawnBreaks?.length ? `فكّر في كسر الوسط بـ ${tBrief.pawnBreaks[0]}.` : "";
  const breakCueEn = tBrief.pawnBreaks?.length ? `Prepare the pawn break ${tBrief.pawnBreaks[0]} to challenge key squares.` : "";
  const smartCueAr = forkCueAr || pinCueAr || passedCueAr || bishopCueAr || fileCueAr || breakCueAr;
  const smartCueEn = forkCueEn || pinCueEn || passedCueEn || bishopCueEn || fileCueEn || breakCueEn;

  if (kind === "review_move" && reviewCache) {
    const curPly = live() ? reviewCache.items.length : (viewIdx || 0);
    const it = curPly > 0 ? reviewCache.items[curPly - 1] : null;
    if (it) return buildReviewMoveCoachMessage(it, { useAr, coachOverride: c.id });
  }

  if (useAr) {
    if (kind === "puzzle_guide") {
      const p = PUZZLES[puzIdx];
      return buildPuzzleCoachMessage(p, puzSolved ? "solved" : (puzFailed ? "wrong" : "deep"));
    }
    if (kind === "lesson_guide") {
      const st = activeLesson?.lesson?.steps?.[activeLesson?.stepIdx || 0];
      return st?.promptAr || "";
    }
    if (kind === "auto_mistake") {
      const issue = myHangsAr.length
        ? `تركت ${myHangsAr[0]} بلا حماية — راقب المربعات المكشوفة قبل اختيار النقلة.`
        : (tBrief.backRankRisk ? "ملكك مهدد في الصف الخلفي دون متنفس (luft) — أمّن مهرباً أولاً."
          : (tBrief.needsCastle ? "ملكك ما زال في الوسط بدون تبييت؛ الأولوية لإخراجه من خطوط الهجوم."
            : (oppHangsAr.length ? `كانت هناك فرصة مضادة ضد ${oppHangsAr[0]}؛ افحص التكتيكات الإجبارية أولاً.`
              : "توقّف ثانية قبل النقل وافحص: الكشات، الأكل، والتهديدات المباشرة.")));
      const shiftTxt = isMateEval
        ? "تمنح الخصم أفضلية حاسمة أو كش مات إجبارياً"
        : "تمنح الخصم تفوّقاً واضحاً";
      const leadAr = isHikaru
        ? `تحليل سريع: ${lastMove ? `${lastMove} ` : ""}${shiftTxt}.`
        : isGotham
          ? `خطر تكتيكي! ${lastMove ? `${lastMove} ` : ""}${shiftTxt}.`
          : isMagnus
            ? `تقييم الموقف: ${lastMove ? `${lastMove} ` : ""}${shiftTxt} ويُضعف التنسيق.`
            : isAlexandra
              ? `احذر على قطعك: ${lastMove ? `${lastMove} ` : ""}${shiftTxt}.`
              : `${styleTag} ${lastMove ? `${lastMove} ` : ""}${shiftTxt}.`;
      return `${leadAr} ${issue}`;
    }
    if (kind === "auto_great") {
      const styleCue = isHikaru
        ? "حساب حاد ومبادرة عالية"
        : (isGotham ? "نقلة تكتيكية نارية تصنع فرقاً!" : (isMagnus ? "دقة عملية ممتازة تضغط على أضعف نقاط الخصم" : (isAlexandra ? "تحكّم نظيف بالقطع بلا أي ثغرة" : (isAndrea ? "اندفاع هجومي ذكي!" : "نقلة مدروسة ترفع فاعلية قطعك"))));
      const nextGoal = forkCueAr || (oppHangsAr.length ? `استمر في استهداف ${oppHangsAr[0]} غير المحمي.` : (tBrief.oppBackRankRisk ? "الصف الخلفي للخصم مكشوف — راقب تكتيكات العمود الثامن." : (tBrief.phase === "endgame" ? "قرّب ملكك إلى الوسط واحسم النهاية." : "اربط قلاعك وسيطر على الأعمدة المفتوحة.")));
      return `${lastMove || "نقلة قوية"}: ${styleCue}. ${nextGoal}`;
    }
    if (kind === "auto_good") {
      const cue = tBrief.inCheck ? "عالج الكش فوراً بنقلة تحمي الملك وتبقي القطع مترابطة."
        : (myHangsAr.length ? `تأكد من حماية ${myHangsAr[0]} قبل متابعة الهجوم.`
          : (tBrief.backRankRisk ? "فكّر في فتح متنفس آمن للملك ضد تهديدات الصف الخلفي."
            : (tBrief.needsCastle ? "خطوتك القادمة المثالية هي التبييت لتأمين الملك وإدخال القلعة."
              : (forkCueAr || (op ? `في ${op}، واصل بسط السيطرة على الوسط وتنسيق القطع.` : (breakCueAr || `في مرحلة ${phaseAr}، حسّن أضعف قطعة لديك واضغط على الوسط.`))))));
      return `${styleTag} ${lastMove ? `${lastMove}: ` : ""}نقلة متماسكة. ${cue}`;
    }
    if (kind === "threat") {
      if (tBrief.inCheck) return `${styleTag} ملكك في وضع كش حالياً! أزل الكش فوراً بحماية المربع الأضعف أو تبديل القطعة المهاجمة.`;
      if (myHangsAr.length) return `${styleTag} أولوية الدفاع: لديك ${myHangsAr.join("، ")} بلا حماية. أمّنها أو انقلها لمربع محمي فوراً.`;
      if (oppHangsAr.length) return `${styleTag} فرصة تكتيكية: الخصم ترك ${oppHangsAr.join("، ")} بلا حماية! ${forkCueAr || (tBrief.checks.length ? `افحص الكش بـ ${tBrief.checks[0]}.` : "ابحث عن نقلة تكتيكية تستغل هذا الضعف.")}`;
      if (tBrief.backRankRisk) return `${styleTag} تنبيه الصف الخلفي: ملكك محصور خلف البيادق — افتح له منفذاً أو احمِ الصف الأخير.`;
      return `${styleTag} الموقف متماسك حالياً. ${forkCueAr || (tBrief.checks.length ? `افحص الكشات المتاحة (${tBrief.checks.join("، ")}) والخطوط المفتوحة.` : "راقب كسر البيادق وتحركات أحصنة الخصم.")}`;
    }
    if (kind === "opening_advice") {
      const targetStr = tBrief.needsCastle ? "الأولوية لتبييت الملك سريعاً ثم ربط القلاع." : (breakCueAr || "أكمل انتشار الفيلة والأحصنة واضغط على مربعات الوسط e4/d4/e5/d5.");
      return `${op ? `الافتتاحية (${op}) · ` : ""}مرحلة ${phaseAr}. ${targetStr}`;
    }
    if (kind === "game_review") {
      const rev = reviewCache;
      if (rev) {
        const errs = (rev.counts?.blun || 0) + (rev.counts?.miss || 0) + (rev.counts?.mist || 0);
        const brils = (rev.counts?.bril || 0) + (rev.counts?.great || 0);
        const myAcc = mode === "local2p" ? rev.accW : (human === "w" ? rev.accW : rev.accB);
        const starMove = rev.items.find(x => x.cls.code === "bril") || rev.items.find(x => x.cls.code === "great");
        const worstMove = [...rev.items].sort((a, b) => (b.cpLoss || 0) - (a.cpLoss || 0))[0];
        const starTag = starMove ? `أجمل نقلة كانت ${starMove.moveNum}${starMove.color === "w" ? "." : "..."}${starMove.san} (${starMove.cls.label}). ` : "";
        const worstTag = worstMove && worstMove.cpLoss >= 120
          ? `أهم نقطة تحوّل كانت عند ${worstMove.moveNum}${worstMove.color === "w" ? "." : "..."}${worstMove.san}. `
          : "";
        if (mode === "local2p") {
          const summaryBit = `${errs ? `شهدت ${errs} أخطاء حاسمة. ` : "مباراة نظيفة ومتقاربة. "}${brils ? `وبرزت ${brils} نقلات مميزة. ` : ""}`;
          return `${starTag || worstTag ? `${starTag}${worstTag}` : summaryBit}ادخل الرقعة لأستعرض معك كل نقلة وأفضل النقلات!`;
        }
        const leadTone = (!starTag && !worstTag)
          ? (myAcc >= 85
              ? "أداء منضبط وحاسم طوال المباراة. "
              : (errs ? "شهدت المباراة بضع لحظات تكتيكية غيّرت مجراها. " : "مواجهة متوازنة بأفكار تكتيكية جيدة. "))
          : "";
        return `${leadTone}${starTag}${worstTag}ادخل الرقعة لأخبرك برأيي في كل نقلة وأفضل النقلات الممكنة!`;
      }
      return reviewSummary || "ادخل الرقعة لأستعرض معك كل نقلة وأفضل النقلات الممكنة!";
    }
    if (kind === "explain") {
      const targetTxt = lastMove || bestLine?.san || "النقلة المقترحة";
      const ideaReason = tBrief.checks.length
        ? `تفتح مجالاً للضغط على الملك (${tBrief.checks[0]}) وتقيّد حركة الخصم.`
        : (oppHangsAr.length ? `تستثمر ضعف ${oppHangsAr[0]} وتضغط على الدفاع.` : (forkCueAr || breakCueAr || `تحسّن تمركز القطع وتثبت الأفضلية في ${phaseAr}.`));
      return `${styleTag} نقلة ${targetTxt}: ${ideaReason}`;
    }
    if (kind === "plan") {
      const planLine = bestLine?.lineStr ? `التكملة الأدق: ${bestLine.lineStr.split(" ").slice(0, 3).join(" ")}` : "";
      const tacticalCue = smartCueAr || (oppHangsAr.length
        ? `اضغط مباشرة على ${oppHangsAr[0]} غير المحمي`
        : (tBrief.needsCastle ? "أمّن ملكك بالتبييت أولاً ثم ادخل القلاع" : (tBrief.phase === "endgame" ? "نشّط الملك نحو الوسط وادفع البيدق السالك" : "فعّل أقل قطعة نشاطاً وسيطر على العمود المفتوح")));
      return `خطة ${phaseAr}: ${styleTag} ${tacticalCue}${planLine ? ` · ${planLine}` : ""}`;
    }
    const lineTip = bestLine?.san ? ` الخط الأقوى الآن يبدأ بـ ${bestLine.san}${altLine?.san ? ` (أو ${altLine.san})` : ""}.` : "";
    const focusAr = myHangsAr.length ? `احمِ ${myHangsAr[0]} أولاً.` : (smartCueAr || "حافظ على نشاط القطع وأمان الملك.");
    return `${styleTag} ${op ? `[${op}] · ` : ""}في ${phaseAr}.${lineTip} ${focusAr}`;
  }

  if (kind === "puzzle_guide") {
    const p = PUZZLES[puzIdx];
    return buildPuzzleCoachMessage(p, puzSolved ? "solved" : (puzFailed ? "wrong" : "deep"));
  }
  if (kind === "lesson_guide") {
    const st = activeLesson?.lesson?.steps?.[activeLesson?.stepIdx || 0];
    return st?.promptEn || "";
  }
  if (kind === "auto_mistake") {
    const issue = myHangsEn.length
      ? `The ${myHangsEn[0]} is left undefended — scan hanging targets before confirming.`
      : (tBrief.backRankRisk ? "Watch your back rank — create luft or guard the 1st/8th rank."
        : (tBrief.needsCastle ? "Your king is still in the center — prioritize castling early."
          : (oppHangsEn.length ? `You missed counterplay against the ${oppHangsEn[0]} — scan forcing checks & captures first.`
            : "Pause and check forcing checks, captures, and king safety before moving.")));
    const shiftTxt = isMateEval
      ? "allows a forced mate sequence"
      : "gives away a clear advantage";
    const leadEn = isHikaru
      ? `By calculation, ${lastMove || "that move"} ${shiftTxt}.`
      : isGotham
        ? `Danger check! ${lastMove || "That move"} ${shiftTxt}.`
        : isMagnus
          ? `${lastMove || "That move"} slips positional control (${shiftTxt}).`
          : isAlexandra
            ? `Piece safety alert: ${lastMove || "that move"} ${shiftTxt}.`
            : `${styleTag} ${lastMove || "That move"} ${shiftTxt}.`;
    return `${leadEn} ${issue}`;
  }
  if (kind === "auto_great") {
    const styleCue = isHikaru
      ? "accurate calculation that seizes the initiative"
      : (isGotham ? "sharp tactical precision!" : (isMagnus ? "clean squeeze that maximizes piece harmony" : (isAlexandra ? "rock-solid control with zero loose pieces" : (isAndrea ? "relentless attacking energy!" : "strong practical judgment"))));
    const nextGoal = forkCueEn || (oppHangsEn.length ? `Keep targeting the loose ${oppHangsEn[0]}.` : (tBrief.oppBackRankRisk ? "Their back rank is vulnerable — watch for tactical invasions." : (tBrief.phase === "endgame" ? "Centralize your king to convert the endgame." : "Coordinate your rooks onto open files.")));
    return `${lastMove || "Sharp move"}: ${styleCue}. ${nextGoal}`;
  }
  if (kind === "auto_good") {
    const cue = tBrief.inCheck ? "Resolve the check cleanly first!"
      : (myHangsEn.length ? `Verify protection on the ${myHangsEn[0]} next.`
        : (tBrief.backRankRisk ? "Consider giving your king safe luft against back-rank tactics."
          : (tBrief.needsCastle ? "Prioritize castling soon to connect your rooks."
            : (forkCueEn || (op ? `In the ${op}, keep contesting central squares.` : (breakCueEn || `In ${phaseEn}, improve your worst-placed piece.`))))));
    return `${styleTag} ${lastMove ? `${lastMove}: ` : ""}Solid move. ${cue}`;
  }
  if (kind === "threat") {
    if (tBrief.inCheck) return `${styleTag} Your king is in check! Resolve the check safely right away.`;
    if (myHangsEn.length) return `${styleTag} Priority defense: undefended ${myHangsEn.join(", ")}. Defend or retreat cleanly.`;
    if (oppHangsEn.length) return `${styleTag} Tactical window: opponent left ${oppHangsEn.join(", ")} undefended! ${forkCueEn || (tBrief.checks.length ? `Check forcing lines starting with ${tBrief.checks[0]}.` : "Calculate forcing captures first.")}`;
    if (tBrief.backRankRisk) return `${styleTag} Back-rank watch: your king has limited escape squares behind the pawns.`;
    return `${styleTag} Position is guarded. ${forkCueEn || (tBrief.checks.length ? `Scan forcing checks (${tBrief.checks.join(", ")}).` : "Watch central pawn breaks and king-side coordination.")}`;
  }
  if (kind === "opening_advice") {
    return `${op ? `${op} · ` : ""}${phaseEn}. ${tBrief.needsCastle ? "Castle to safety first, then connect your rooks." : (breakCueEn || "Finish minor-piece development and fight for central control.")}`;
  }
  if (kind === "game_review") {
    const rev = reviewCache;
    if (rev) {
      const errs = (rev.counts?.blun || 0) + (rev.counts?.miss || 0) + (rev.counts?.mist || 0);
      const brils = (rev.counts?.bril || 0) + (rev.counts?.great || 0);
      const starMove = rev.items.find(x => x.cls.code === "bril") || rev.items.find(x => x.cls.code === "great");
      const worstMove = [...rev.items].sort((a, b) => (b.cpLoss || 0) - (a.cpLoss || 0))[0];
      const starTag = starMove ? `Standout move: ${starMove.moveNum}${starMove.color === "w" ? "." : "..."}${starMove.san} (${starMove.cls.label}). ` : "";
      const worstTag = worstMove && worstMove.cpLoss >= 120
        ? `Biggest turning point was ${worstMove.moveNum}${worstMove.color === "w" ? "." : "..."}${worstMove.san}. `
        : "";
      if (mode === "local2p") {
        const summaryBit = `${errs ? `${errs} key swings decided the game. ` : "Clean battle with zero major blunders. "}${brils ? `${brils} standout moves shaped the board. ` : ""}`;
        return `${starTag || worstTag ? `${starTag}${worstTag}` : summaryBit}Open the board and I'll walk through every move and show the best options!`;
      }
      const myAcc = human === "w" ? rev.accW : rev.accB;
      const leadTone = (!starTag && !worstTag)
        ? (myAcc >= 85
            ? "Clean, controlled chess from start to finish. "
            : (errs ? "A few sharp turning points decided the battle. " : "A closely fought game with real tactical chances. "))
        : "";
      return `${leadTone}${starTag}${worstTag}Open the board and I'll break down every move and show you the best continuations!`;
    }
    return reviewSummary || "Open the board and I'll break down every move and show you the best continuations!";
  }
  if (kind === "explain") {
    const targetTxt = lastMove || bestLine?.san || "this move";
    const whyTxt = tBrief.checks.length
      ? `creates immediate king-safety pressure (${tBrief.checks[0]}) and limits counterplay.`
      : (oppHangsEn.length ? `targets the undefended ${oppHangsEn[0]} while gaining tempo.` : (forkCueEn || breakCueEn || `improves piece activity and strengthens control in ${phaseEn}.`));
    return `${styleTag} ${targetTxt} ${whyTxt}`;
  }
  if (kind === "plan") {
    const planLine = bestLine?.lineStr ? `Top idea: ${bestLine.lineStr.split(" ").slice(0, 3).join(" ")}` : "";
    const cue = smartCueEn || (oppHangsEn.length
      ? `Target the undefended ${oppHangsEn[0]}`
      : (tBrief.needsCastle ? "Castle to safety before pushing flank pawns" : (tBrief.phase === "endgame" ? "Activate your king toward the center and push passed pawns" : "Improve your worst piece and fight for open files")));
    const cueClean = String(cue || "").replace(/\.+$/, "");
    return `Plan for ${phaseEn}: ${styleTag} ${cueClean}${planLine ? ` · ${planLine}` : ""}.`;
  }
  const lineTip = bestLine?.san ? ` Top candidate: ${bestLine.san}${altLine?.san ? ` (or ${altLine.san})` : ""}.` : "";
  const focusEn = myHangsEn.length ? `Guard the ${myHangsEn[0]}.` : (smartCueEn || "Keep your pieces coordinated and king safe.");
  return `${styleTag} ${op ? `${op} · ` : ""}${phaseEn}.${lineTip} ${focusEn}`;
}

function stripCoachEvalNumbers(text) {
  if (!text || typeof text !== "string") return text;
  return text
    .replace(/\s*\(\s*(?:[-+]\d+(?:\.\d+)?|[-+]?M\d+)(?:\s*(?:→|->|to)\s*(?:[-+]\d+(?:\.\d+)?|[-+]?M\d+))?(?:[،,]\s*(?:[-~]?\d+(?:\.\d+)?\s*(?:pawns?(?:\s+lost)?|بيدق)|خسارة\s*\d+(?:\.\d+)?\s*بيدق))?\s*\)/gi, "")
    .replace(/\s*·\s*(?:[-+]\d+(?:\.\d+)?|[-+]?M\d+)(?:\s*(?:→|->)\s*(?:[-+]\d+(?:\.\d+)?|[-+]?M\d+))?/g, "")
    .replace(/\(\s*Eval\s+(?:[-+]\d+(?:\.\d+)?|[-+]?M\d+)\s*\)/gi, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([.,!?;:])/g, "$1")
    .trim();
}

async function requestCoachReply({ kind = "chat", message = "", bestMove = "", lastMove = "", cpLoss = 0, reviewSummary = "", snap = null, coachOverride = null }) {
  const targetFen = snap ? snap.fen : game.fen();
  const targetEval = snap ? snap.evalText : evalTxt;
  const chessRef = (() => { try { return new Chess(targetFen); } catch { return game; } })();
  const brief = buildTacticalBrief(chessRef, human);
  let topLines = [];
  if (ready && !thinking && !revActive && !hintPending) {
    topLines = await quickEngineMultiPV(targetFen, 145, 3);
  }
  const resolvedBest = bestMove || topLines[0]?.san || "";

  if (navigator.onLine) {
    try {
      const c = coachOverride ? (D.COACHES.find(x => x.id === coachOverride) || getCoach()) : getCoach();
      const hv = game.history();
      const tok = await window.ChessiumAuth?.getIdToken?.();
      const headers = { "Content-Type": "application/json", "x-client-id": CLIENT_ID };
      if (tok) headers.Authorization = "Bearer " + tok;
      const payload = {
        coachId: c.id,
        kind,
        message,
        fen: targetFen,
        pgn: snap ? snap.pgn : hv.join(" "),
        turn: snap ? snap.turn : game.turn(),
        humanColor: human,
        playerElo: Math.max(S.elo || 800, S.blitz || 800, S.rapid || 800),
        evalText: targetEval,
        bestMove: resolvedBest,
        lastMove,
        cpLoss,
        reviewSummary,
        tacticalBrief: brief.summaryEn,
        topLines: topLines.map(x => ({ san: x.san, uci: x.uci, eval: x.eval, line: x.lineStr })),
        lang: (S.coachLang && S.coachLang !== "auto") ? S.coachLang : lang(),
        history: coachHistory.filter(x => x.role !== "err").slice(-6)
      };
      const res = await fetch("/api/coach", { method: "POST", headers, body: JSON.stringify(payload) });
      const data = await res.json().catch(() => ({}));
      if (data.quota) updateQuotaLabel(data.quota);
      if (res.ok && data.reply) {
        return { reply: stripCoachEvalNumbers(data.reply), source: "gemini", topLines, bestMove: resolvedBest };
      }
    } catch {}
  }

  return {
    reply: buildLocalStockfishCoachReply({
      kind, message, bestMove: resolvedBest, lastMove, cpLoss, reviewSummary,
      topLines, brief, evalText: targetEval, chessObj: chessRef, coachOverride
    }),
    source: "stockfish",
    topLines,
    bestMove: resolvedBest
  };
}

async function callCoachAPI(opts) {
  const out = await requestCoachReply(opts);
  return out.reply;
}

function defaultBubbleActions(extra = []) {
  return [
    { label: tr("hint"), fn: () => askHint() },
    { label: tr("planChip"), fn: () => askCoachQuick("plan") },
    { label: tr("threatChip"), fn: () => askCoachQuick("threat") },
    ...extra
  ];
}

async function evaluateHumanMoveLive(mv, prevFen, prevSnap, onEvalDone) {
  const myGid = gid;
  const myEvalSeq = ++liveEvalSeq;
  const startedAt = performance.now();
  const histSans = game.history();
  const ply = histSans.length;
  const snapFen = game.fen(), snapPgn = histSans.join(" "), snapTurn = game.turn();

  let prevBest = prevSnap?.best || null;
  let prevCp = prevSnap?.cp ?? 0;
  if (!prevBest && ready && !thinking && !revActive) {
    const preRes = await quickEngineEval(prevFen, 75);
    if (gid !== myGid) { if (onEvalDone) onEvalDone(); return; }
    prevBest = preRes.best;
    prevCp = evalToWhiteCp(preRes.score, mv.color);
  }

  let afterRes = { best: null, score: null };
  if (game.in_checkmate()) {
    afterRes = { best: null, score: { type: "mate", val: 0 } };
  } else if (!game.game_over() && ready && !thinking && !revActive) {
    afterRes = await quickEngineEval(snapFen, 100);
  }
  if (gid !== myGid) { if (onEvalDone) onEvalDone(); return; }

  const entry = computeLiveMoveEntry(mv, ply, prevFen, prevBest, prevCp, afterRes.score, snapTurn, histSans);
  liveEvals.set(ply, entry);
  if (afterRes.score) setEval(afterRes.score.type || "cp", afterRes.score.val || 0, snapTurn);
  else if (game.in_checkmate()) setEval("mate", mv.color === "w" ? 1 : -1, "w");

  if (S.liveBadges) {
    if (entry.cls.code === "bril") A.playSound("brilliant");
    else if (entry.cls.code === "blun" || entry.cls.code === "miss") A.playSound("blunder");
    if (mode === "train" && (entry.cls.code === "blun" || entry.cls.code === "mist" || entry.cls.code === "miss") && entry.bestMove) {
      hintArrow = { from: entry.bestMove.slice(0, 2), to: entry.bestMove.slice(2, 4) };
      toast(`${entry.cls.label}: ${mv.san} · Best was ${entry.bestSan}`, 3000);
    } else if ((mode === "train" || mode === "play") && (entry.cls.code === "bril" || entry.cls.code === "great")) {
      toast(`${entry.cls.label}: ${mv.san}`, 2200);
    }
  }
  updateLiveEvalUI();

  const minPaceMs = (tc.m > 0 && tc.m <= 2) ? 340 : 640;
  const remainMs = Math.max(0, minPaceMs - (performance.now() - startedAt));
  if (onEvalDone) {
    if (remainMs > 20) {
      setTimeout(() => { if (gid === myGid) onEvalDone(); }, remainMs);
    } else {
      onEvalDone();
    }
  }

  if (mode !== "coach") return;
  if (gid !== myGid || myEvalSeq !== liveEvalSeq || ended || game.game_over()) return;
  const moveEvalTxt = entry.evalStr || evalTxt;
  const snap = { fen: snapFen, pgn: snapPgn, turn: snapTurn, evalText: moveEvalTxt };
  const cpLoss = entry.cpLoss;
  const bestSan = entry.bestSan;
  const isMistake = cpLoss >= 90 || entry.cls.code === "blun" || entry.cls.code === "mist" || entry.cls.code === "miss";
  const isGreat = entry.cls.code === "bril" || entry.cls.code === "great" || entry.cls.code === "best";
  const coachKind = isMistake ? "auto_mistake" : (isGreat ? "auto_great" : "auto_good");
  const retryAction = isMistake ? [{ label: tr("undo"), fn: () => { undo(); hideCoachBubble(); } }] : [];
  const acts = defaultBubbleActions(retryAction);

  const localImmediate = buildLocalStockfishCoachReply({
    kind: coachKind,
    lastMove: mv.san,
    bestMove: bestSan,
    cpLoss,
    evalText: moveEvalTxt,
    chessObj: game
  });
  showCoachBubble(localImmediate, acts, "stockfish", null, navigator.onLine);

  const out = await requestCoachReply({ kind: coachKind, lastMove: mv.san, bestMove: bestSan, cpLoss, snap });
  if (gid !== myGid || myEvalSeq !== liveEvalSeq || ended || game.game_over()) return;
  showCoachBubble(out.reply, acts, out.source, null, false);
  coachHistory.push({ role: "ai", text: out.reply });
  renderCoachChatLog();
}

async function sendCoachChat(customText = null, kindOverride = "chat") {
  if (isVsBotMode() && !reviewMode) return;
  if (L2P.shouldHideLiveAssist(mode, ended, game.game_over())) { toast(tr("local2pHintLocked")); return; }
  const inp = $("coachInp"), txt = (customText ?? inp?.value ?? "").trim();
  if (!txt) return;
  if (!customText && inp) inp.value = "";
  coachHistory.push({ role: "user", text: txt });
  renderCoachChatLog();
  if ($("coachSendBtn")) $("coachSendBtn").disabled = true;
  showCoachBubble(tr("coachThinking"), defaultBubbleActions(), "stockfish", null, true);
  try {
    const hv = game.history();
    const out = await requestCoachReply({ kind: kindOverride, message: txt, lastMove: hv[hv.length - 1] || "" });
    coachHistory.push({ role: "ai", text: out.reply });
    showCoachBubble(out.reply, defaultBubbleActions(), out.source, null, false);
  } finally {
    if ($("coachSendBtn")) $("coachSendBtn").disabled = false;
    renderCoachChatLog();
  }
}

async function askCoachQuick(kind) {
  if (isVsBotMode() && !reviewMode) return;
  if (L2P.shouldHideLiveAssist(mode, ended, game.game_over())) { toast(tr("local2pHintLocked")); return; }
  if ($("coachSendBtn")) $("coachSendBtn").disabled = true;
  showCoachBubble(buildLocalStockfishCoachReply({ kind, chessObj: game, evalText: evalTxt }), defaultBubbleActions(), "stockfish", null, navigator.onLine);
  try {
    const hv = game.history();
    const out = await requestCoachReply({ kind, lastMove: hv[hv.length - 1] || "" });
    if (kind === "threat" && out.topLines?.[0]?.from) {
      hintArrow = { from: out.topLines[0].from, to: out.topLines[0].to };
      render();
    }
    coachHistory.push({ role: "ai", text: out.reply });
    showCoachBubble(out.reply, defaultBubbleActions(), out.source, null, false);
  } finally {
    if ($("coachSendBtn")) $("coachSendBtn").disabled = false;
    renderCoachChatLog();
  }
}

async function askAtlasReview() {
  if (!reviewCache) {
    toast(lang() === "ar" ? "قم بتحليل المباراة أولاً" : "Run Game Review first!");
    return;
  }
  const key = reviewCache.key;
  const c = getCoach();
  const opGame = D.detectOpening(reviewCache.items.map(x => x.san));
  const starMove = reviewCache.items.find(x => x.cls.code === "bril") || reviewCache.items.find(x => x.cls.code === "great");
  const mistakes = reviewCache.items.filter(x => x.cls.code === "mist" || x.cls.code === "miss" || x.cls.code === "blun")
    .slice(0, 4)
    .map(x => `${x.moveNum}${x.color === "w" ? "." : "..."}${x.san} (${x.cls.label}, best: ${x.bestSan || "?"}, eval: ${x.beforeEvalStr || ""} -> ${x.evalStr})`)
    .join("; ");
  const myAcc = mode === "local2p" ? reviewCache.accW : (human === "w" ? reviewCache.accW : reviewCache.accB);
  const perfTone = myAcc >= 85 ? "strong & disciplined" : (myAcc >= 68 ? "balanced with tactical swings" : "sharp & instructive");
  const summary = `Game tone: ${perfTone}.${starMove ? ` Standout move: ${starMove.moveNum}${starMove.color === "w" ? "." : "..."}${starMove.san} (${starMove.cls.label}).` : ""} Key turning points: ${mistakes || "Clean game with minimal errors."}`;
  const instantVerdict = buildLocalStockfishCoachReply({
    kind: "game_review",
    reviewSummary: "",
    coachOverride: c.id
  });
  showReviewCoachBubble(instantVerdict, "stockfish");
  const out = await requestCoachReply({
    kind: "game_review",
    reviewSummary: summary,
    coachOverride: c.id
  });
  if (!reviewCache || reviewCache.key !== key) return;
  reviewCache.coachText = out.reply;
  reviewCache.coachSource = out.source;
  reviewCache.coachLang = lang();
  showReviewCoachBubble(out.reply, out.source);
  coachHistory.push({ role: "ai", text: out.reply });
  renderCoachChatLog();
}

function renderActiveCoachPlayPreview() {
  const c = getCoach();
  const isAr = lang() === "ar";
  if ($("lblPlayCoachModalNote")) {
    $("lblPlayCoachModalNote").textContent = isAr
      ? "ستلعب ضد مدربك المختار من الإعدادات مع توجيه تكتيكي واستراتيجي مباشر."
      : "Play against your active Coach from Settings with real-time tactical & strategic guidance.";
  }
  const box = $("activeCoachPlayCard");
  if (!box) return;
  const quote = getCoachQuote(c, isAr);
  box.innerHTML = `
    <div class="active-coach-play-av"><img src="${c.img}" alt="${esc(c.n)}"></div>
    <div class="active-coach-play-meta">
      <b>${esc(c.n)}</b>
      <small dir="${detectBidiDir(quote)}">${esc(quote)}</small>
      <span class="active-coach-play-badge">${esc(isAr ? "مدربك الحالي · الإعدادات" : "Active Coach · Settings")}</span>
    </div>`;
}
function openCoachPickerFromPlay() {
  renderActiveCoachPlayPreview();
  seg("coachEloSeg", S.coachElo || 1200, v => S.coachElo = +v);
  seg("coachSideSeg", coachSide, v => coachSide = v);
  $("coachNg").classList.add("open");
}
function openPlayCoach() { openCoachPickerFromPlay(); }
function getCoachMatchStartAdvice(c, side = "w", useAr = lang() === "ar") {
  const id = c?.id || "atlas";
  const isWhite = side !== "b";
  if (useAr) {
    const bank = {
      atlas: isWhite
        ? "نصيحة قبل النقلة الأولى: ابدأ بـ e4 أو d4 للسيطرة على الوسط، طوّر الأحصنة قبل الوزير، وبادر بالتبييت لحماية الملك!"
        : "نصيحتي لك بالأسود قبل البداية: راقب وسط الرقعة، طوّر قطعك الخفيفة بانسيابية، ولا تترك مربع f7 بلا حماية!",
      gotham: isWhite
        ? "نصيحة سريعة قبل البداية: سيطر على الوسط بنقلة قوية، انشر أحصنتك وأفيالك مبكراً، وأمّن ملكك بالتبييت!"
        : "نصيحة قبل النقلة الأولى بالأسود: قاتل على الوسط، تجنّب تحريك بيادق الأطراف بلا هدف، وبيّت سريعاً!",
      magnus: isWhite
        ? "نصيحة ماغنوس قبل النقلة: ركّز على انتشار مرن للقطع والسيطرة على الوسط دون مبالغة في دفع البيادق."
        : "نصيحة ماغنوس بالأسود: ثبّت هيكلك البيادقي أولاً، طوّر قطعك بتناسق، وانتظر اللحظة المناسبة للرد.",
      alexandra: isWhite
        ? "نصيحة قبل النقلة: طوّر قطعك الخفيفة أولاً، احمِ وزيرك في الافتتاح، وتأكّد أن كل قطعة محمية دائماً!"
        : "نصيحتي بالأسود: نافس على الوسط، اربط قطعك جيداً، وتحقّق من التكتيكات المبكرة قبل التبديل!",
      andrea: isWhite
        ? "نصيحة قبل البداية: ادفع نحو الوسط بثقة، انشر أحصنتك وأفيالك بسرعة، واضغط على المربعات الضعيفة!"
        : "نصيحة بالأسود: العب بنشاط منذ البداية، نافس على الوسط، وابحث عن اللعب المضاد الحاد!",
      viktor: isWhite
        ? "نصيحة قبل النقلة: خذ المبادرة من النقلة الأولى بالسيطرة على الوسط وتوجيه قطعك نحو جناح الملك!"
        : "نصيحة بالأسود: لا تلعب بسلبية — تحدَّ الوسط مبكراً وابحث عن الخطوط المفتوحة لهجوم مضاد!",
      mei: isWhite
        ? "نصيحة قبل البداية: ابنِ توازناً هادئاً في الوسط، انشر أفيالك وأحصنتك بتناغم، ثم بيّت قبل أي اشتباك."
        : "نصيحة بالأسود: حافظ على صلابة بيادقك، أكمل الانتشار بهدوء، وحسّن موضع كل قطعة خطوة بخطوة.",
      nadia: isWhite
        ? "نصيحة قبل النقلة: احتلّ الوسط بـ e4 أو d4، أخرج الحصانين والفيلين أولاً، ولا تنسَ التبييت المبكر!"
        : "نصيحة بالأسود: دافع عن الوسط بهدوء، طوّر قطعك الخفيفة قبل الهجوم، وتأكّد من أمان ملكك."
    };
    return bank[id] || bank.atlas;
  }
  const bank = {
    atlas: isWhite
      ? "Opening tip before Move 1: claim the center with e4 or d4, develop knights before your queen, and castle early!"
      : "Pre-move tip as Black: contest White's center cleanly, develop your minor pieces smoothly, and keep f7 well defended!",
    gotham: isWhite
      ? "Tip before your first move: control the center, develop knights toward f3/c3 and active bishops, then get castled fast!"
      : "Pre-move tip as Black: fight for central squares, skip pointless flank pawn moves, and keep your king safe!",
    magnus: isWhite
      ? "Before Move 1: prioritize flexible development and central control — build subtle pressure without overextending."
      : "With Black: solidify your pawn structure first, harmonize your pieces, and wait for the clean moment to equalize.",
    alexandra: isWhite
      ? "Pre-move advice: develop minor pieces with tempo, keep your queen safe early, and make sure zero pieces hang!"
      : "Tip as Black: match central space, keep your pieces defended, and always scan for early tactics before trading!",
    andrea: isWhite
      ? "Opening tip before Move 1: claim the center boldly, get your knights and bishops out fast, and keep attacking options open!"
      : "Pre-move tip as Black: stay active from move one, challenge the center immediately, and look for sharp counterplay!",
    viktor: isWhite
      ? "Before Move 1: seize the initiative early with strong central pawns and rapid piece development toward the king!"
      : "As Black: avoid passive moves — challenge the center cleanly and prepare open files for counterattack!",
    mei: isWhite
      ? "Opening advice: place pawns cleanly in the center, develop with quiet harmony, and castle before opening lines."
      : "Tip as Black: keep a sound pawn structure, finish development peacefully, and improve your worst piece early.",
    nadia: isWhite
      ? "Tip before Move 1: start with e4 or d4 to claim the center, bring out your knights and bishops, and castle early!"
      : "As Black: protect the center steadily, develop your minor pieces first, and castle to safety early."
  };
  return bank[id] || bank.atlas;
}

function getCoachMatchEndGreeting(c, score = 0.5, resultObj = null, useAr = lang() === "ar") {
  const id = c?.id || "atlas";
  const isMate = Boolean(resultObj && /checkmate|مات/i.test(String(resultObj.s || resultObj.t || "")));
  if (useAr) {
    if (score === 1) {
      const mateNote = isMate ? " بكش مات أنيق" : "";
      const winBank = {
        atlas: `GG! لعبت بشكل رائع${mateNote} — حساب دقيق وحسم تكتيكي ممتاز! هل نراجع المباراة؟`,
        gotham: `GG!! أداء قوي جداً${mateNote} — عاقبت كل فرصة ببراعة! لنفتح مراجعة المباراة!`,
        magnus: `GG، أحسنت اللعب${mateNote}! تعاملت مع اللحظات الحاسمة بهدوء واستحققت الفوز.`,
        alexandra: `GG! لعبت بذكاء رائع${mateNote} — تحكم ممتاز بالقطع وتكتيك نظيف حتى النهاية!`,
        andrea: `GG!! لعب ناري وممتاز${mateNote} — ضغط متواصل وفوز مستحق!`,
        viktor: `GG! مبادرة هجومية رائعة${mateNote} — سيطرت على الإيقاع من البداية للنهاية!`,
        mei: `GG! فوز متزن وأنيق${mateNote} — تناغم القطع عندك كان ممتازاً!`,
        nadia: `أحسنت!! GG، لعبت بشكل رائع${mateNote} وتطوّر مستواك واضح جداً!`
      };
      return winBank[id] || winBank.atlas;
    }
    if (score === 0.5) {
      const drawBank = {
        atlas: "GG! تعادل متوازن جداً — دافعت وحسبت بدقة! لنشاهد أبرز اللحظات في المراجعة.",
        gotham: "GG! مباراة متقاربة انتهت بتعادل عادل — تعالَ نرى أين كانت الفرص الحاسمة!",
        magnus: "GG! تعادل صلب ومنافسة متكافئة — التفاصيل الصغيرة في المراجعة ستفيدك كثيراً.",
        alexandra: "GG! تعادل قوي وحافظت على تماسك قطعك! لنراجع المباراة معاً.",
        andrea: "GG! قتال ممتع حتى النهاية وتعادل مستحق! جاهز لجولة ثانية؟",
        viktor: "GG! صراع تكتيكي متكافئ انتهى بالتعادل — لنفحص فرص الهجوم في المراجعة!",
        mei: "GG! تعادل هادئ ومتزن في النهاية — لنراجع دقة النقلات معاً.",
        nadia: "GG! مباراة متكافئة ولعبت بتركيز جيد حتى التعادل!"
      };
      return drawBank[id] || drawBank.atlas;
    }
    const lossBank = {
      atlas: "GG! لعبت مباراة جيدة رغم النتيجة — كان لديك أفكار قوية، لنراجع نقطة التحول في التحليل!",
      gotham: "GG! مباراة تعليمية ممتازة — قاتلت جيداً والآن المراجعة ستكشف لنا النقلات الحاسمة!",
      magnus: "GG! بذلت مجهوداً جيداً في عدة مراحل — فلنراجع الموقف لنرى أين مال التوازن.",
      alexandra: "GG! أحسنت المحاولة وكانت لديك نقلات جميلة — تعالَ نراجع اللحظة التي قلبت المباراة!",
      andrea: "GG! قتال شجاع وهجوم جميل! لنرَ في المراجعة كيف تحسم الفرص القادمة!",
      viktor: "GG! روح قتالية ممتازة — لنفحص اللحظات الحاسمة في المراجعة لتكون أقوى!",
      mei: "GG! لعبت بإيقاع جيد في معظم المباراة — المراجعة السريعة ستوضح أدق تحسين.",
      nadia: "GG! لا بأس، لعبت جيداً وتعلّمنا الكثير من هذه الجولة — لنفتح المراجعة معاً!"
    };
    return lossBank[id] || lossBank.atlas;
  }
  if (score === 1) {
    const mateNote = isMate ? " with a crisp checkmate" : "";
    const winBank = {
      atlas: `GG! You played really well${mateNote} — clean calculation and sharp finishing! Ready for Game Review?`,
      gotham: `GG!! What a game — you played super well${mateNote} and punished my slips! Let's check Game Review!`,
      magnus: `GG, well played${mateNote}! You handled the critical moments calmly and earned that win.`,
      alexandra: `GG! You played so well${mateNote} — zero loose pieces and super clean tactics all game!`,
      andrea: `GG!! You played great${mateNote} — fearless pressure and awesome energy! Ready for Review or a rematch?`,
      viktor: `GG! Relentless energy and great calculation${mateNote} — you kept the initiative all the way!`,
      mei: `GG! Graceful, well-earned victory${mateNote} — your piece harmony was spotless!`,
      nadia: `Congrats — GG! You played really well${mateNote}, your progress really showed today!`
    };
    return winBank[id] || winBank.atlas;
  }
  if (score === 0.5) {
    const drawBank = {
      atlas: "GG! Very solid game — you played well to hold the draw. Want to check the key moments in Game Review?",
      gotham: "GG! Hard-fought draw — you held your nerve nicely! Let's check Review together!",
      magnus: "GG, good fight! A clean, balanced draw — let's inspect the subtle edges in Game Review.",
      alexandra: "GG! Well played — clean defense and a well-earned draw! Let's review it together.",
      andrea: "GG! Super fun battle — great grit holding the draw! Down for a rematch or Review?",
      viktor: "GG! Sharp back-and-forth fight ending in a fair draw — let's check the tactical swings!",
      mei: "GG! Calm endgame focus to secure the draw — let's review the structure together.",
      nadia: "GG! Well fought all the way to a solid draw — let's look over the key moments!"
    };
    return drawBank[id] || drawBank.atlas;
  }
  const lossBank = {
    atlas: "GG! Good fight — you played well in several phases. Let's inspect the turning point in Game Review!",
    gotham: "GG! Tough battle with great ideas on the board — hit Game Review so we can spot the exact swing!",
    magnus: "GG! You put up strong resistance — let's check Game Review to see where the evaluation shifted.",
    alexandra: "GG! Solid effort — you had good tactical chances! Let's see how to sharpen the critical moment.",
    andrea: "GG! Fearless game — loved the attacking spirit! Check Game Review and let's go again!",
    viktor: "GG! Strong fighting spirit — let's review the key tactical moment so you convert next time!",
    mei: "GG! Nice positional ideas throughout — a quick Game Review will make the endgame even cleaner.",
    nadia: "GG! You played with good focus — let's review the key moves together and bounce right back!"
  };
  return lossBank[id] || lossBank.atlas;
}

function startCoachGame() {
  stopPuzzleRushState();
  hideLessonHud();
  blindfoldMatch = false;
  customStartFen = null;
  const c = getCoach();
  const elo = S.coachElo || 1200;
  save();
  const coachOpening = c.opening || (c.id === "atlas" ? "hikaru" : c.id === "nadia" ? "lina" : c.id);
  bot = {
    n: c.n, e: elo,
    opening: coachOpening,
    tier: elo < 1350 ? "multipv" : "uci_elo",
    depth: elo <= 800 ? 5 : 6,
    multipv: elo <= 800 ? 4 : 2,
    maxDrop: elo <= 800 ? 110 : 50,
    temp: elo <= 800 ? 68 : 28,
    blunder: elo <= 800 ? .03 : .005,
    elo,
    uciElo: Math.min(3190, elo + 180),
    ms: elo >= 1800 ? 1650 : (elo >= 1200 ? 1200 : 880),
    t: c.role,
    img: c.img
  };
  tc = D.TCS[0]; mode = "coach"; onlineRoom = null;
  human = coachSide === "r" ? (Math.random() < .5 ? "w" : "b") : coachSide;
  $("coachNg").classList.remove("open");
  $("mode").textContent = "Play Coach · " + c.n;
  const startTip = getCoachMatchStartAdvice(c, human);
  coachHistory = [{ role: "ai", text: startTip }];
  syncCoachUI(); renderCoachChatLog(); refreshCoachQuota();
  hideBotBubble();
  show("game"); newGame();
}

/* ---------- Panel Tabs (Safe Compatibility Stub) ---------- */
function setPanelTab(tab) {
  activePane = tab;
  if (!$("panelTabs")) return;
  [...$("panelTabs").children].forEach(b => b.classList.toggle("on", b.dataset.t === tab));
  if ($("paneMoves")) $("paneMoves").style.display = tab === "moves" ? "block" : "none";
  $("paneReview")?.classList.toggle("on", tab === "review");
  $("paneCoach")?.classList.toggle("on", tab === "coach");
  $("paneChat")?.classList.toggle("on", tab === "chat");
  if (tab === "coach") refreshCoachQuota();
}
if ($("panelTabs")) $("panelTabs").onclick = e => { const b = e.target.closest("button"); if (b) setPanelTab(b.dataset.t); };

/* ---------- Board Rendering & Interaction ---------- */
function live() { return viewIdx === null; }
function disp() {
  if (live()) return game;
  const c = customStartFen ? new Chess(customStartFen) : new Chess();
  game.history().slice(0, viewIdx).forEach(m => c.move(m));
  return c;
}
function alertOn() { return mode === "train" || mode === "coach" || (mode === "play" && S.hang); }
let lastHangKey = "", lastHangRes = [];
function hanging() {
  const key = game.fen() + "|" + human;
  if (key === lastHangKey) return lastHangRes;
  const opp = human === "w" ? "b" : "w";
  const parts = game.fen().split(" ");
  parts[1] = opp; parts[3] = "-";
  const c = new Chess(parts.join(" "));
  const out = [];
  c.moves({ verbose: true }).filter(m => m.captured && m.color === opp && m.captured !== "k").forEach(m => {
    const X = m.to, t = new Chess(c.fen()); t.move(m);
    if (!t.moves({ verbose: true }).some(x => x.to === X) && !out.includes(X)) out.push(X);
  });
  lastHangKey = key;
  lastHangRes = out;
  return out;
}

const _decodedPieceCache = new Set();
function preloadPieceSet(setName = S.pc) {
  const key = setName || "neo";
  if (_decodedPieceCache.has(key)) return;
  _decodedPieceCache.add(key);
  for (const c of ["w", "b"]) {
    for (const t of ["p", "n", "b", "r", "q", "k"]) {
      const im = new Image();
      im.decoding = "async";
      im.src = D.LOCAL_PNG_SETS.includes(key)
        ? "/piece/" + key + "/" + c + t + ".png"
        : D.CDN + key + "/" + c + t.toUpperCase() + ".svg";
      if (im.decode) im.decode().catch(() => {});
    }
  }
}

function pieceSrc(p) {
  if (D.LOCAL_PNG_SETS.includes(S.pc)) return "/piece/" + S.pc + "/" + p.color + p.type + ".png";
  return D.CDN + S.pc + "/" + p.color + p.type.toUpperCase() + ".svg";
}

function pieceEl(p) {
  const im = new Image(); im.className = "pc pc-" + p.color; im.draggable = false; im.alt = ""; im.decoding = "async";
  im.dataset.pcKey = `${p.color}${p.type}|${S.pc}`;
  im.src = pieceSrc(p);
  if (!D.LOCAL_PNG_SETS.includes(S.pc)) {
    im.onerror = () => {
      const s = document.createElement("span");
      s.className = p.color === "w" ? "wp" : "bp";
      s.dataset.pcKey = im.dataset.pcKey;
      s.textContent = D.G[p.type];
      im.replaceWith(s);
    };
  }
  return im;
}

function queueAnimFromMove(mv, reverse = false) {
  if (!mv) return;
  if (skipNextAnim) { skipNextAnim = false; return; }
  const slides = [{
    from: reverse ? mv.to : mv.from,
    to: reverse ? mv.from : mv.to,
    color: mv.color,
    type: mv.piece
  }];
  if (mv.flags && (mv.flags.includes("k") || mv.flags.includes("q"))) {
    const rank = mv.color === "w" ? "1" : "8";
    const rFrom = mv.flags.includes("k") ? ("h" + rank) : ("a" + rank);
    const rTo = mv.flags.includes("k") ? ("f" + rank) : ("d" + rank);
    slides.push({
      from: reverse ? rTo : rFrom,
      to: reverse ? rFrom : rTo,
      color: mv.color,
      type: "r"
    });
  }
  let captured = null;
  if (!reverse && mv.captured) {
    const capSq = (mv.flags && mv.flags.includes("e")) ? (mv.to[0] + mv.from[1]) : mv.to;
    captured = { sq: capSq, color: mv.color === "w" ? "b" : "w", type: mv.captured };
  }
  pendingAnim = { slides, captured };
}

function sqGridPos(sq) {
  const fi = "abcdefgh".indexOf(sq[0]), ri = 8 - parseInt(sq[1], 10);
  const col = flipped ? (7 - fi) : fi, row = flipped ? (7 - ri) : ri;
  return { col, row };
}

let activeAnimObjs = [];
let activeAnimTimer = 0;
let animTarget = null;
const hiddenAnimSqs = new Set();

function cancelActiveAnimations() {
  if (activeAnimTimer) { clearTimeout(activeAnimTimer); activeAnimTimer = 0; }
  animTarget = null;
  for (const a of activeAnimObjs) {
    try { a.cancel(); } catch {}
  }
  activeAnimObjs = [];
  const wrap = $("boardwrap");
  if (wrap) wrap.querySelectorAll(".anim-pc, .cap-ghost").forEach(n => n.remove());
  for (const sq of hiddenAnimSqs) {
    const pc = $("board")?.querySelector(`[data-sq="${sq}"] .pc`);
    const bd = $("board")?.querySelector(`[data-sq="${sq}"] .sq-badge`);
    if (pc) pc.style.opacity = "";
    if (bd) bd.style.opacity = "";
  }
  hiddenAnimSqs.clear();
}

function runPieceAnimation(anim) {
  const wrap = $("boardwrap");
  if (!wrap || !anim?.slides?.length) return;
  cancelActiveAnimations();
  if (isStrictBlindfoldLive() || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

  const invB = L2P.shouldInvertBlackPieces(mode, ended, game.game_over(), local2pCfg.autoFlip);
  const slides = anim.slides;
  const dur = 155;
  const ease = "cubic-bezier(0.22, 1, 0.36, 1)";
  animTarget = { sq: slides[0].to, until: Date.now() + dur + 25 };

  if (anim.captured) {
    const cPos = sqGridPos(anim.captured.sq);
    const cg = new Image();
    cg.className = "cap-ghost" + (invB && anim.captured.color === "b" ? " invert-b" : "");
    cg.draggable = false;
    cg.src = pieceSrc({ color: anim.captured.color, type: anim.captured.type });
    const cTr = `translate3d(${cPos.col * 100}%, ${cPos.row * 100}%, 0)`;
    cg.style.transform = `${cTr} scale(1.03)`;
    wrap.appendChild(cg);
    if (cg.animate) {
      const ca = cg.animate([
        { transform: `${cTr} scale(1.03)`, opacity: 0.92 },
        { transform: `${cTr} scale(0.72)`, opacity: 0 }
      ], { duration: 115, easing: "ease-out", fill: "forwards" });
      activeAnimObjs.push(ca);
      ca.onfinish = () => cg.remove();
    } else {
      cg.remove();
    }
  }

  let finished = false;
  const finishAll = () => {
    if (finished) return;
    finished = true;
    cancelActiveAnimations();
  };

  let started = 0;
  for (const sl of slides) {
    const targetSq = $("board").querySelector(`[data-sq="${sl.to}"]`);
    const targetPc = targetSq?.querySelector(".pc");
    const targetBadge = targetSq?.querySelector(".sq-badge");
    if (!targetPc) continue;
    const fromP = sqGridPos(sl.from), toP = sqGridPos(sl.to);
    if (fromP.col === toP.col && fromP.row === toP.row) continue;

    targetPc.style.opacity = "0";
    if (targetBadge) targetBadge.style.opacity = "0";
    hiddenAnimSqs.add(sl.to);

    const ghost = new Image();
    ghost.className = "anim-pc" + (invB && sl.color === "b" ? " invert-b" : "");
    ghost.draggable = false;
    ghost.src = pieceSrc({ color: sl.color, type: sl.type });
    const startT = `translate3d(${fromP.col * 100}%, ${fromP.row * 100}%, 0) scale(1.03)`;
    const endT = `translate3d(${toP.col * 100}%, ${toP.row * 100}%, 0) scale(1.03)`;
    ghost.style.transform = endT;
    wrap.appendChild(ghost);
    started++;

    if (ghost.animate) {
      const wa = ghost.animate([
        { transform: startT },
        { transform: endT }
      ], { duration: dur, easing: ease, fill: "forwards" });
      activeAnimObjs.push(wa);
      if (started === 1) wa.onfinish = finishAll;
    }
  }

  if (!started) { cancelActiveAnimations(); return; }
  activeAnimTimer = setTimeout(finishAll, dur + 35);
}

function sqToCoords(sq) {
  const fi = "abcdefgh".indexOf(sq[0]), ri = 8 - parseInt(sq[1], 10);
  const x = flipped ? (7 - fi) : fi, y = flipped ? (7 - ri) : ri;
  return [x * 100 + 50, y * 100 + 50];
}
function renderArrows() {
  const svg = $("arrows");
  svg.querySelectorAll("line, g.pre-num").forEach(n => n.remove());
  if (isStrictBlindfoldLive()) return;
  const draw = (from, to, color, marker, width = 16, dashed = false) => {
    const [x1, y1] = sqToCoords(from), [x2, y2] = sqToCoords(to);
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    const tx = x2 - (dx / len) * 16, ty = y2 - (dy / len) * 16;
    const ln = document.createElementNS("http://www.w3.org/2000/svg", "line");
    ln.setAttribute("x1", x1); ln.setAttribute("y1", y1); ln.setAttribute("x2", tx); ln.setAttribute("y2", ty);
    ln.setAttribute("stroke", color); ln.setAttribute("stroke-width", String(width)); ln.setAttribute("stroke-linecap", "round");
    if (dashed) ln.setAttribute("stroke-dasharray", "16 14");
    ln.setAttribute("marker-end", `url(#${marker})`);
    svg.appendChild(ln);
    return { x1, y1, x2, y2, tx, ty };
  };
  if (S.arrows) { for (const a of userArrows) draw(a.from, a.to, "rgba(255,170,45,.85)", "arr-o"); }
  if (mode === "lesson" && lessonGuideArrows.length) {
    for (const ga of lessonGuideArrows) draw(ga.from, ga.to, "rgba(99,155,255,.86)", "arr-b", 13);
  }
  if (live() && S.premove && premoveQueue.length) {
    premoveQueue.forEach((pm, idx) => {
      const coords = draw(pm.from, pm.to, "rgba(239,68,68,.72)", "arr-r", 11, true);
      if (premoveQueue.length > 1) {
        const bx = coords.x1 + (coords.x2 - coords.x1) * 0.56;
        const by = coords.y1 + (coords.y2 - coords.y1) * 0.56;
        const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
        g.setAttribute("class", "pre-num");
        const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        c.setAttribute("cx", bx); c.setAttribute("cy", by); c.setAttribute("r", "18");
        c.setAttribute("fill", "#ef4444"); c.setAttribute("stroke", "#ffffff"); c.setAttribute("stroke-width", "3");
        const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
        t.setAttribute("x", bx); t.setAttribute("y", by + 6);
        t.setAttribute("text-anchor", "middle"); t.setAttribute("fill", "#ffffff");
        t.setAttribute("font-size", "19"); t.setAttribute("font-weight", "800");
        t.setAttribute("font-family", "JetBrains Mono, monospace");
        t.textContent = String(idx + 1);
        g.appendChild(c); g.appendChild(t);
        svg.appendChild(g);
      }
    });
  }
  if (threatArrow) draw(threatArrow.from, threatArrow.to, "rgba(239,68,68,.94)", "arr-r");
  if (hintArrow) draw(hintArrow.from, hintArrow.to, mode === "coach" || mode === "lesson" ? "rgba(99,155,255,.92)" : "rgba(76,195,138,.92)", mode === "coach" || mode === "lesson" ? "arr-b" : "arr-g");
  if (!live() && reviewCache && viewIdx > 0) {
    const it = reviewCache.items[viewIdx - 1];
    if (it && it.bestMove && !["book", "best", "bril", "great"].includes(it.cls.code)) {
      draw(it.bestMove.slice(0, 2), it.bestMove.slice(2, 4), "rgba(76,195,138,.92)", "arr-g");
    }
  }
}
function clearAnns() { userArrows = []; userHighlights.clear(); hintArrow = null; threatArrow = null; lessonGuideSqs = []; lessonGuideArrows = []; renderArrows(); render(); }

const CROWN_SVG = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 18h18v2H3v-2zm0-2L5 7l4.5 4.5L12 5l2.5 6.5L19 7l2 9H3z"/></svg>`;

function formatCatRating(elo, cnt) {
  const r = elo || 800, g = cnt || 0;
  return g < 4 ? `${r}? (${g}/4)` : `${r}`;
}

function ensureBoardGrid() {
  const b = $("board");
  if (b.children.length === 64) return b;
  b.innerHTML = "";
  const frag = document.createDocumentFragment();
  for (let i = 0; i < 64; i++) frag.appendChild(document.createElement("div"));
  b.appendChild(frag);
  return b;
}

function syncSqChild(el, selector, key, createHtml) {
  const prev = el.querySelector(selector);
  if (!key) {
    if (prev) prev.remove();
    return;
  }
  if (prev && prev.dataset.bk === key) return;
  if (prev) prev.remove();
  el.insertAdjacentHTML("beforeend", createHtml());
  const added = el.querySelector(selector);
  if (added) added.dataset.bk = key;
}

function canMoveSide() {
  return mode === "analyze" || mode === "local2p" || game.turn() === human;
}

function isPremoveAllowedMode() {
  return Boolean(S.premove && (mode === "online" || mode === "play" || mode === "train" || mode === "coach"));
}

function getPremoveSquareSet() {
  const sqs = new Set();
  for (const pm of premoveQueue) {
    sqs.add(pm.from);
    sqs.add(pm.to);
  }
  return sqs;
}

function getSelectedPremoveTargets(selSq, fenStr, queue) {
  const targets = new Set();
  if (!selSq || !PRO?.canPiecePremove) return targets;
  const vPc = PRO.canPiecePremove(fenStr, queue, selSq, human);
  if (!vPc) return targets;
  const FILES = "abcdefgh";
  for (let r = 1; r <= 8; r++) {
    for (let f = 0; f < 8; f++) {
      const sq = FILES[f] + r;
      if (PRO.isPseudoPremovePattern(vPc, selSq, sq)) targets.add(sq);
    }
  }
  return targets;
}

function updateSelectionUI() {
  const b = $("board");
  if (!b || b.children.length !== 64) { render(); return; }
  const L = live();
  const strictBlind = isStrictBlindfoldLive();
  const legalMap = new Map();
  const preTargets = (selected && L && !canMoveSide() && isPremoveAllowedMode() && S.legalDots && !strictBlind)
    ? getSelectedPremoveTargets(selected, game.fen(), premoveQueue)
    : new Set();
  if (selected && L && canMoveSide() && S.legalDots && !strictBlind) {
    for (const m of game.moves({ square: selected, verbose: true })) {
      legalMap.set(m.to, Boolean(game.get(m.to)));
    }
  }
  const preSqs = (L && S.premove) ? getPremoveSquareSet() : new Set();
  for (let i = 0; i < 64; i++) {
    const el = b.children[i];
    const s = el.dataset.sq;
    el.classList.toggle("sel", L && selected === s);
    const cap = legalMap.get(s);
    el.classList.toggle("mv", cap === false);
    el.classList.toggle("cp", cap === true);
    el.classList.toggle("pre-mv", preTargets.has(s));
    el.classList.toggle("pre", preSqs.has(s));
  }
  renderArrows();
}

function updateLiveEvalUI() {
  const b = $("board");
  if (!b || b.children.length !== 64) { render(); return; }
  const L = live(), hv = game.history({ verbose: true }), n = hv.length;
  const curPly = L ? n : viewIdx;
  const last = curPly > 0 ? hv[curPly - 1] : null;
  const revItem = (reviewCache && curPly > 0) ? reviewCache.items[curPly - 1] : null;
  const showBadges = S.liveBadges && mode !== "puzzle" && (mode !== "online" || ended);
  const badgeInfo = revItem || (showBadges ? liveEvals.get(curPly) : null);
  const humanPrev = (L && showBadges && last && last.color !== human && curPly >= 2) ? hv[curPly - 2] : null;
  const humanPrevBadge = humanPrev ? (reviewCache?.items?.[curPly - 2] || liveEvals.get(curPly - 1)) : null;

  for (let i = 0; i < 64; i++) {
    const el = b.children[i];
    const s = el.dataset.sq;
    const sqBadge = (last && last.to === s && badgeInfo)
      ? badgeInfo
      : (humanPrev && humanPrevBadge && humanPrev.to === s && (!last || last.to !== s) ? humanPrevBadge : null);
    el.classList.remove("sq-book", "sq-bril", "sq-great", "sq-best", "sq-exc", "sq-good", "sq-tricky", "sq-inac", "sq-mist", "sq-miss", "sq-blun");
    if (sqBadge) el.classList.add("sq-" + sqBadge.cls.code);
    const bKey = sqBadge ? `${curPly}|${sqBadge.cls.code}` : "";
    syncSqChild(el, ".sq-badge", bKey, () => `<span class="sq-badge ${sqBadge.cls.cls}" title="${esc(sqBadge.cls.label)}">${badgeGlyphHtml(sqBadge.cls)}</span>`);
  }
  renderArrows(); info(); movesList();
}

function render() {
  document.body.classList.toggle("review-mode", Boolean(reviewMode));
  if (reviewMode) hideBotBubble();
  const anim = pendingAnim;
  pendingAnim = null;
  const b = ensureBoardGrid();
  const strictBlind = isStrictBlindfoldLive();
  const invertBlack = L2P.shouldInvertBlackPieces(mode, ended, game.game_over(), local2pCfg.autoFlip);
  b.classList.toggle("blindfold-strict", strictBlind);
  b.classList.toggle("l2p-invert-b", invertBlack);
  const L = live(), d = disp();
  const legalMap = new Map();
  const preTargets = (selected && L && !canMoveSide() && isPremoveAllowedMode() && S.legalDots && !strictBlind)
    ? getSelectedPremoveTargets(selected, game.fen(), premoveQueue)
    : new Set();
  if (selected && L && canMoveSide() && S.legalDots && !strictBlind) {
    for (const m of game.moves({ square: selected, verbose: true })) {
      legalMap.set(m.to, Boolean(d.get(m.to)));
    }
  }
  const showVirtualPremoves = Boolean(L && !ended && !game.game_over() && isPremoveAllowedMode() && premoveQueue.length && !strictBlind && PRO?.projectVirtualBoard);
  const vProj = showVirtualPremoves ? PRO.projectVirtualBoard(game.fen(), premoveQueue) : null;
  const preSqs = (L && S.premove) ? getPremoveSquareSet() : new Set();
  const guideSet = (mode === "lesson" && lessonGuideSqs.length) ? new Set(lessonGuideSqs) : new Set();
  const hv = game.history({ verbose: true }), n = hv.length;
  const curPly = L ? n : viewIdx;
  const last = curPly > 0 ? hv[curPly - 1] : null;
  const revItem = (reviewCache && curPly > 0) ? reviewCache.items[curPly - 1] : null;
  const hideAssist = L2P.shouldHideLiveAssist(mode, ended, game.game_over()) || strictBlind || mode === "lesson";
  const showBadges = !hideAssist && S.liveBadges && mode !== "puzzle" && (mode !== "online" || ended);
  const badgeInfo = revItem || (showBadges ? liveEvals.get(curPly) : null);
  const humanPrev = (L && showBadges && last && last.color !== human && curPly >= 2) ? hv[curPly - 2] : null;
  const humanPrevBadge = humanPrev ? (reviewCache?.items?.[curPly - 2] || liveEvals.get(curPly - 1)) : null;
  const overRes = (mode !== "puzzle" && (L || viewIdx === n)) ? result() : null;
  const showKingResult = Boolean(overRes && (overRes.winnerColor === "w" || overRes.winnerColor === "b" || overRes.score === 1 || overRes.score === 0));
  const winColor = showKingResult ? (overRes.winnerColor || (overRes.score === 1 ? human : (human === "w" ? "b" : "w"))) : null;
  const loseColor = showKingResult ? (winColor === "w" ? "b" : "w") : null;
  const isMated = showKingResult && d.in_checkmate();
  const F = flipped ? "hgfedcba" : "abcdefgh", R = flipped ? "12345678" : "87654321";
  const hang = (L && !ended && !game.game_over() && alertOn()) ? hanging() : [];
  const chkColor = d.in_check() ? d.turn() : null;
  const revBest = (!L && revItem && revItem.bestMove && !["book", "best", "bril", "great"].includes(revItem.cls.code)) ? revItem.bestMove : null;

  const hideOppPieces = PRO?.shouldHideOpponentPiecesInOnline
    ? PRO.shouldHideOpponentPiecesInOnline({ mode, onlineStatus: onlineRoom?.status || null })
    : (mode === "online" && (!onlineRoom || onlineRoom.status === "waiting"));

  let idx = 0;
  for (let ri = 0; ri < 8; ri++) {
    const r = R[ri];
    for (let fi = 0; fi < 8; fi++, idx++) {
      const f = F[fi], s = f + r, rawP = d.get(s), p = (hideOppPieces && rawP && rawP.color !== human) ? null : rawP, el = b.children[idx];
      el.dataset.sq = s;

      const sqBadge = (last && last.to === s && badgeInfo)
        ? badgeInfo
        : (humanPrev && humanPrevBadge && humanPrev.to === s && (!last || last.to !== s) ? humanPrevBadge : null);
      const isWinKing = showKingResult && p && p.type === "k" && p.color === winColor;
      const isLoseKing = showKingResult && p && p.type === "k" && p.color === loseColor;
      const cap = legalMap.get(s);

      let cn = "sq " + ((("abcdefgh".indexOf(f) + +r) % 2 === 1) ? "d" : "l");
      if (last && (last.from === s || last.to === s)) cn += " last";
      if (sqBadge) cn += " sq-" + sqBadge.cls.code;
      if (revBest && (revBest.slice(0, 2) === s || revBest.slice(2, 4) === s)) cn += " best";
      if (preSqs.has(s)) cn += " pre";
      if (preTargets.has(s)) cn += " pre-mv";
      if (guideSet.has(s)) cn += " lesson-guide";
      if (S.arrows && userHighlights.has(s)) cn += " hl";
      if (L && selected === s) cn += " sel";
      if (hang.includes(s)) cn += " hang";
      if (L && !ended && !game.game_over() && S.threatWarn && threatAlertSq === s) cn += " threat-target";
      if (p && p.type === "k" && p.color === chkColor) cn += " chk";
      if (isWinKing) cn += " sq-king-win";
      else if (isLoseKing) cn += " sq-king-lose";
      if (cap === true) cn += " cp";
      else if (cap === false) cn += " mv";
      if (el.className !== cn) el.className = cn;

      const curPc = el.querySelector(".pc:not(.premove-ghost-pc), .wp, .bp");
      const wantKey = p ? `${p.color}${p.type}|${S.pc}` : "";
      const ghostPc = vProj ? vProj.ghostPieces.get(s) : null;
      const isVacated = Boolean(vProj && p && (vProj.vacatedSquares.has(s) || ghostPc));
      if (!p) {
        if (curPc) curPc.remove();
      } else if (!curPc || curPc.dataset.pcKey !== wantKey) {
        const nextPc = pieceEl(p);
        if (isLoseKing && isMated) nextPc.classList.add("king-mated");
        if (isVacated) nextPc.classList.add("premove-vacated");
        if (hiddenAnimSqs.has(s)) nextPc.style.opacity = "0";
        if (curPc) curPc.replaceWith(nextPc);
        else el.prepend(nextPc);
      } else {
        if (!hiddenAnimSqs.has(s)) curPc.style.opacity = "";
        curPc.style.visibility = "";
        curPc.classList.toggle("king-mated", Boolean(isLoseKing && isMated));
        curPc.classList.toggle("premove-vacated", isVacated);
      }

      const gKey = ghostPc ? `${ghostPc.color}${ghostPc.type}|${S.pc}|${premoveQueue.length}` : "";
      syncSqChild(el, ".premove-ghost-pc", gKey, () => {
        const gEl = pieceEl(ghostPc);
        gEl.classList.add("premove-ghost-pc");
        return gEl.outerHTML;
      });

      const bKey = sqBadge ? `${curPly}|${sqBadge.cls.code}` : "";
      syncSqChild(el, ".sq-badge", bKey, () => `<span class="sq-badge ${sqBadge.cls.cls}" title="${esc(sqBadge.cls.label)}">${badgeGlyphHtml(sqBadge.cls)}</span>`);

      const kKey = isWinKing ? `w|${sqBadge ? 1 : 0}` : isLoseKing ? `l|${isMated ? 1 : 0}|${sqBadge ? 1 : 0}` : "";
      syncSqChild(el, ".king-badge", kKey, () => isWinKing
        ? `<span class="king-badge win${sqBadge ? " shift-left" : ""}" title="Winner">${CROWN_SVG}</span>`
        : `<span class="king-badge lose${sqBadge ? " shift-left" : ""}" title="${isMated ? "Checkmate" : "Defeated"}">${isMated ? "#" : "✕"}</span>`);

      syncSqChild(el, ".co.f", (S.coordMode === "inside" && ri === 7) ? f : "", () => `<span class="co f">${f}</span>`);
      syncSqChild(el, ".co.r", (S.coordMode === "inside" && fi === 0) ? r : "", () => `<span class="co r">${r}</span>`);
    }
  }
  if ($("boardCoordShell")) {
    $("boardCoordShell").classList.toggle("coord-out", S.coordMode === "outside");
    if (S.coordMode === "outside") {
      if ($("coordRanksOut")) $("coordRanksOut").innerHTML = R.split("").map(rk => `<span>${rk}</span>`).join("");
      if ($("coordFilesOut")) $("coordFilesOut").innerHTML = F.split("").map(fl => `<span>${fl}</span>`).join("");
    }
  }
  $("evbar").classList.toggle("flip", flipped);
  $("evbar").classList.toggle("off", !S.evalBar || mode === "puzzle" || mode === "lesson" || hideAssist);
  if (anim) runPieceAnimation(anim);
  renderArrows(); updateToolbar(); info(); players(); movesList(); updateDynamicIsland();
}

let drag = null, rDrag = null;
function sqAtPoint(x, y, cachedRect = null) {
  const r = cachedRect || $("board").getBoundingClientRect();
  if (!r || !r.width || x < r.left || x > r.right || y < r.top || y > r.bottom) return null;
  const col = Math.floor(((x - r.left) / r.width) * 8), row = Math.floor(((y - r.top) / r.height) * 8);
  if (col < 0 || col > 7 || row < 0 || row > 7) return null;
  return (flipped ? "hgfedcba"[col] : "abcdefgh"[col]) + (flipped ? "12345678"[row] : "87654321"[row]);
}
function setDragHover(sq) {
  if (!drag || drag.hoverSq === sq) return;
  if (drag.hoverEl) drag.hoverEl.classList.remove("drag-over");
  drag.hoverSq = sq || null;
  drag.hoverEl = sq ? $("board").querySelector(`[data-sq="${sq}"]`) : null;
  if (drag.hoverEl && sq !== drag.from) drag.hoverEl.classList.add("drag-over");
}
function createDragGhost(orig, sz, cx, cy) {
  const g = new Image();
  const invB = L2P.shouldInvertBlackPieces(mode, ended, game.game_over(), local2pCfg.autoFlip)
    && (orig.classList.contains("pc-b") || orig.classList.contains("bp"));
  g.className = "drag-ghost" + (invB ? " invert-b" : "");
  g.draggable = false;
  g.src = orig.src;
  g.style.width = sz + "px";
  g.style.height = sz + "px";
  const half = sz * 0.5;
  g.style.transform = `translate3d(${(cx - half).toFixed(1)}px, ${(cy - half).toFixed(1)}px, 0) scale(1.16)`;
  return g;
}
$("boardwrap").oncontextmenu = e => e.preventDefault();
$("boardwrap").addEventListener("touchmove", e => { e.preventDefault(); }, { passive: false });
$("labBoard")?.addEventListener("touchmove", e => { e.preventDefault(); }, { passive: false });
$("boardwrap").addEventListener("pointerdown", e => {
  const rect = $("board").getBoundingClientRect();
  const sq = sqAtPoint(e.clientX, e.clientY, rect); if (!sq) return;
  if (e.button === 2) {
    if (S.premove && premoveQueue.length) {
      premoveQueue = [];
      selected = null;
      render();
      toast(lang() === "ar" ? "تم مسح النقلات المسبقة" : "Premoves cleared", 1400);
      return;
    }
    if (S.arrows && !isStrictBlindfoldLive()) rDrag = sq;
    return;
  }
  if (e.button !== 0) return;
  if (!live()) { viewIdx = null; render(); return; }
  if (ended || game.game_over()) return;
  if (mode === "online" && (!onlineRoom || onlineRoom.status !== "playing")) return;
  if (mode === "local2p" && local2pFlipTimer) { clearTimeout(local2pFlipTimer); local2pFlipTimer = 0; }
  const isTurnNow = canMoveSide();
  let p = null;
  if (isTurnNow) {
    p = game.get(sq);
  } else if (isPremoveAllowedMode() && PRO?.canPiecePremove) {
    p = PRO.canPiecePremove(game.fen(), premoveQueue, sq, human);
  }
  const dragAllowedColor = (mode === "analyze" || mode === "local2p") ? game.turn() : human;
  if (p && p.color === dragAllowedColor && S.moveInput !== "tap") {
    drag = {
      from: sq, x: e.clientX, y: e.clientY, cx: e.clientX, cy: e.clientY,
      rect, sqSize: rect.width / 8, half: rect.width / 16,
      moved: false, ghost: null, orig: null, hoverSq: null, hoverEl: null
    };
    try { $("boardwrap").setPointerCapture(e.pointerId); } catch {}
  } else if (S.moveInput !== "drag") {
    click(sq);
  }
});
$("boardwrap").addEventListener("pointermove", e => {
  if (!drag || S.moveInput === "tap") return;
  const latest = e.getCoalescedEvents ? (e.getCoalescedEvents().slice(-1)[0] || e) : e;
  drag.cx = latest.clientX;
  drag.cy = latest.clientY;
  if (!drag.moved) {
    if (Math.hypot(drag.cx - drag.x, drag.cy - drag.y) < 3.5) return;
    drag.moved = true;
    document.body.classList.add("dragging-piece");
    selected = drag.from;
    updateSelectionUI();
    if (!isStrictBlindfoldLive()) {
      const orig = $("board").querySelector(`[data-sq="${drag.from}"] .premove-ghost-pc`)
        || $("board").querySelector(`[data-sq="${drag.from}"] .pc`);
      if (orig) {
        const g = createDragGhost(orig, drag.sqSize, drag.cx, drag.cy);
        document.body.appendChild(g);
        orig.style.opacity = "0";
        drag.ghost = g;
        drag.orig = orig;
      }
    }
  }
  if (drag.ghost) {
    drag.ghost.style.transform = `translate3d(${(drag.cx - drag.half).toFixed(1)}px, ${(drag.cy - drag.half).toFixed(1)}px, 0) scale(1.16)`;
    setDragHover(sqAtPoint(drag.cx, drag.cy, drag.rect));
  }
});
function endDragClean(d) {
  document.body.classList.remove("dragging-piece");
  if (!d) return;
  if (d.hoverEl) d.hoverEl.classList.remove("drag-over");
  if (d.ghost) d.ghost.remove();
  if (d.orig && d.orig.isConnected) d.orig.style.opacity = "";
}
$("boardwrap").addEventListener("pointercancel", () => {
  if (!drag) return;
  const d = drag; drag = null;
  endDragClean(d);
  selected = null;
  updateSelectionUI();
});
$("boardwrap").addEventListener("pointerup", e => {
  if (e.button === 2 && rDrag) {
    if (S.arrows) {
      const to = sqAtPoint(e.clientX, e.clientY);
      if (to) {
        if (to === rDrag) { if (userHighlights.has(to)) userHighlights.delete(to); else userHighlights.add(to); premoveQueue = []; }
        else { const idx = userArrows.findIndex(a => a.from === rDrag && a.to === to); if (idx >= 0) userArrows.splice(idx, 1); else userArrows.push({ from: rDrag, to }); }
        render();
      }
    }
    rDrag = null; return;
  }
  if (!drag) return;
  const d = drag; drag = null;
  endDragClean(d);
  const to = sqAtPoint(e.clientX, e.clientY, d.rect);
  if (!d.moved) {
    if (S.moveInput !== "drag") click(d.from);
    else { selected = null; updateSelectionUI(); }
    return;
  }
  if (to && to !== d.from) { skipNextAnim = true; attemptSquareTarget(d.from, to); }
  else { selected = null; updateSelectionUI(); }
});

function enqueuePremoveMove(from, to, promotion = "q") {
  if (!isPremoveAllowedMode() || !PRO?.validateAndEnqueuePremove) return false;
  const res = PRO.validateAndEnqueuePremove(game.fen(), premoveQueue, from, to, human, promotion);
  if (!res.ok) return false;
  premoveQueue = res.queue;
  selected = null;
  A.playSound("premove");
  render();
  const cnt = premoveQueue.length;
  toast(lang() === "ar"
    ? (cnt > 1 ? `تمت جدولة ${cnt} نقلات مسبقة` : "تم تجهيز النقلة المسبقة")
    : (cnt > 1 ? `${cnt} premoves queued` : "Premove set"), 1500);
  return true;
}

function attemptSquareTarget(from, to) {
  if (!canMoveSide()) {
    skipNextAnim = false;
    if (isPremoveAllowedMode() && PRO?.validateAndEnqueuePremove) {
      const probe = PRO.validateAndEnqueuePremove(game.fen(), premoveQueue, from, to, human, "q");
      if (probe.ok) {
        if (probe.isPromotion && !S.autoQueen) {
          return askPromo(from, to, promo => enqueuePremoveMove(from, to, promo));
        }
        return enqueuePremoveMove(from, to, "q");
      }
    }
    selected = null; updateSelectionUI();
    return;
  }
  const m = game.moves({ square: from, verbose: true }).find(x => x.to === to);
  if (m) {
    if (m.flags.includes("p")) {
      skipNextAnim = false;
      if (S.autoQueen) return play(from, to, "q");
      return askPromo(from, to);
    }
    return play(from, to);
  }
  skipNextAnim = false;
  selected = null; updateSelectionUI();
}

function runPremove() {
  if (!isPremoveAllowedMode() || !premoveQueue.length || ended || game.game_over() || game.turn() !== human) return;
  if (!PRO?.consumeNextPremove) return;
  const res = PRO.consumeNextPremove(game.moves({ verbose: true }), premoveQueue, S.autoQueen ? "q" : "q");
  premoveQueue = res.remaining;
  if (res.matched) {
    play(res.matched.from, res.matched.to, res.matched.promotion, true);
  } else {
    render();
  }
}

function click(s) {
  if (!live()) { viewIdx = null; render(); return; }
  if (ended || game.game_over()) return;
  if (mode === "online" && (!onlineRoom || onlineRoom.status !== "playing")) return;
  if (userArrows.length || userHighlights.size) { userArrows = []; userHighlights.clear(); renderArrows(); }
  if (!canMoveSide()) {
    if (isPremoveAllowedMode()) {
      if (selected && s !== selected) {
        const queued = attemptSquareTarget(selected, s);
        if (queued) return;
      }
      const p = PRO?.canPiecePremove ? PRO.canPiecePremove(game.fen(), premoveQueue, s, human) : game.get(s);
      if (p && p.color === human) {
        selected = selected === s ? null : s;
        updateSelectionUI();
        return;
      }
    }
    premoveQueue = [];
    selected = null;
    render();
    return;
  }
  if (selected) {
    const m = game.moves({ square: selected, verbose: true }).find(x => x.to === s);
    if (m) {
      if (m.flags.includes("p")) {
        if (S.autoQueen) return play(selected, s, "q");
        return askPromo(selected, s);
      }
      return play(selected, s);
    }
  }
  const p = game.get(s); selected = p && p.color === game.turn() ? s : null; updateSelectionUI();
}

function play(from, to, promotion, fromPremove = false) {
  if (mode === "puzzle") { handlePuzzleMove(from, to, promotion); return; }
  if (mode === "lesson") { handleLessonMove(from, to, promotion); return; }
  if (mode === "online") {
    const m = game.move({ from, to, promotion });
    selected = null;
    if (!fromPremove) premoveQueue = [];
    if (m) {
      queueAnimFromMove(m);
      A.soundForMove(m, game.in_check()); viewIdx = null; reviewCache = null; reviewMode = false; hintArrow = null; threatArrow = null; render();
      if (wsReady && onlineRoom) ws.send(JSON.stringify({ type: "game:move", code: onlineRoom.code, from, to, promotion }));
    } else render();
    return;
  }
  if (mode === "analyze") {
    const m = game.move({ from, to, promotion });
    selected = null; premoveQueue = [];
    if (!m) { skipNextAnim = false; render(); return; }
    queueAnimFromMove(m);
    after(m);
    render();
    refreshAnalysisMultiPV();
    return;
  }
  if (mode === "local2p") {
    const m = game.move({ from, to, promotion });
    selected = null; premoveQueue = [];
    if (!m) { skipNextAnim = false; render(); return; }
    clearTimeout(local2pFlipTimer); local2pFlipTimer = 0;
    local2pDrawOffer = null;
    queueAnimFromMove(m);
    after(m);
    render();
    if (!ended && !game.game_over() && local2pCfg.autoFlip) {
      const myGid = gid;
      const nextTurn = game.turn();
      const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
      local2pFlipTimer = setTimeout(() => {
        local2pFlipTimer = 0;
        if (myGid !== gid || mode !== "local2p" || ended || game.game_over()) return;
        flipped = L2P.shouldAutoFlipOnTurn(mode, ended, game.game_over(), nextTurn, flipped, local2pCfg.autoFlip);
        render();
      }, reduce ? 40 : 185);
    }
    return;
  }
  const prevFen = game.fen();
  const prevSnap = (preHumanEval && preHumanEval.fen === prevFen) ? preHumanEval : null;
  const m = game.move({ from, to, promotion });
  selected = null;
  if (!fromPremove) premoveQueue = [];
  if (!m) { skipNextAnim = false; render(); return; }
  queueAnimFromMove(m);
  after(m); render();
  if ((mode === "coach" || mode === "train" || mode === "play") && (S.liveBadges || mode === "coach") && ready) {
    evaluateHumanMoveLive(m, prevFen, prevSnap, () => engineMove());
  } else {
    setTimeout(() => engineMove(), 420);
  }
}

function askPromo(from, to, onPick = null) {
  const promoColor = (mode === "analyze" || mode === "local2p") ? game.turn() : human;
  const box = $("promo"); box.innerHTML = "";
  for (const t of ["q", "r", "b", "n"]) {
    const bt = document.createElement("button"); bt.appendChild(pieceEl({ color: promoColor, type: t }));
    bt.onclick = () => {
      $("promoOv").classList.remove("open");
      if (typeof onPick === "function") onPick(t);
      else play(from, to, t);
    };
    box.appendChild(bt);
  }
  $("promoOv").classList.add("open");
}

/* ---------- Panels & End State ---------- */
const fmt = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
function drawClocks() {
  document.querySelectorAll(".clk").forEach(e => {
    const ms = clock[e.dataset.c]; e.textContent = fmt(ms); e.classList.toggle("low", ms > 0 && ms <= 15000);
  });
}
function players() {
  const d = disp();
  const cnt = { w: {}, b: {} }; d.board().flat().filter(Boolean).forEach(p => cnt[p.color][p.type] = (cnt[p.color][p.type] || 0) + 1);
  const startBoard = customStartFen ? (() => {
    const bc = { w: {}, b: {} };
    try { new Chess(customStartFen).board().flat().filter(Boolean).forEach(p => bc[p.color][p.type] = (bc[p.color][p.type] || 0) + 1); } catch {}
    return bc;
  })() : null;
  const lost = c => Object.keys(D.START).flatMap(t => Array(Math.max(0, (startBoard ? (startBoard[c][t] || 0) : D.START[t]) - (cnt[c][t] || 0))).fill(t));
  const pts = c => Object.keys(D.VAL).reduce((a, t) => a + D.VAL[t] * (cnt[c][t] || 0), 0);
  const over = ended || game.game_over(), bi = Math.max(0, D.BOTS.findIndex(x => x.n === bot?.n));
  const myName = (S.nick && S.nick !== "Chessium Player") ? S.nick : "You";
  const myAvUrl = resolveProfileAvatarUrl();
  const myAvHtml = myAvUrl
    ? `<div class="av av-img"><img src="${myAvUrl}" alt="${esc(myName)}"></div>`
    : `<div class="av ${human}">${human === "w" ? "♔" : "♚"}</div>`;
  const clocksRunning = PRO?.isClockActiveForMatch
    ? PRO.isClockActiveForMatch({
        tcMinutes: tc.m,
        ended,
        gameOver: game.game_over(),
        plyCount: game.history().length,
        mode,
        onlineStatus: onlineRoom?.status || null
      })
    : Boolean(tc.m && !over && game.history().length >= 2 && mode !== "puzzle" && mode !== "analyze" && (mode !== "online" || onlineRoom?.status === "playing"));
  const onlineWaitingNow = isOnlineWaiting();
  const row = (c, id) => {
    const o = c === "w" ? "b" : "w", diff = pts(c) - pts(o), mine = c === human;
    const lostPieces = lost(o).sort((a, b) => D.VAL[b] - D.VAL[a]);
    const capImgs = lostPieces.map(t => `<img class="cap-mini" src="${pieceSrc({ color: o, type: t })}" alt="${t}">`).join("");
    const capHtml = `${capImgs ? `<span class="caps-row">${capImgs}</span>` : ""}${diff > 0 ? `<span class="cap-diff">+${diff}</span>` : ""}`;
    if (mode === "online" && !mine && onlineWaitingNow) {
      const el = $(id);
      const waitElapsed = fmt(onlineWaitStartAt ? (Date.now() - onlineWaitStartAt) : 0);
      const waitTitle = onlineRoom?.code ? tr("waitingOpponent") : tr("searchingOpponent");
      const waitSub = onlineRoom?.code
        ? `${esc(tr("waitingRoomSub"))}: <b>${esc(onlineRoom.code)}</b>`
        : esc(human === "w" ? tr("searchingSubWhite") : tr("searchingSubBlack"));
      const copyBtn = onlineRoom?.code
        ? `<button type="button" class="hd-btn online-wait-copy" onclick="copyRoomCode()">${esc(tr("copyCodeBtn"))}</button>`
        : "";
      const waitHtml = `
        <div class="av online-wait-av"><span class="hub-search-pulse" aria-hidden="true"></span></div>
        <div class="pn"><b>${esc(waitTitle)}</b><small>${waitSub}</small></div>
        <div class="online-wait-actions">
          <span class="online-wait-timer" id="onlineWaitTimer">${waitElapsed}</span>
          ${copyBtn}
          <button type="button" class="hd-btn online-wait-cancel" onclick="cancelOnlineWaiting()">${esc(tr("cancelBtn"))}</button>
        </div>`;
      if (el) {
        if (el._lastHtml !== waitHtml) {
          el._lastHtml = waitHtml;
          el.innerHTML = waitHtml;
        }
        el.classList.remove("active-turn");
      }
      return;
    }
    let av, nm;
    if (mode === "online") {
      const pInfo = onlineRoom?.players?.[c];
      const cat = onlineRoom?.cat || onlineCat || tc?.cat || "blitz";
      const myCat = getMyOnlineCatElo(cat);
      const pname = pInfo ? esc(pInfo.name) : (c === "w" ? tr("sideWhite") : tr("sideBlack"));
      const pelo = pInfo?.elo
        ? (pInfo.provisional ? `${pInfo.elo}?` : `${pInfo.elo}`)
        : (mine ? formatCatRating(myCat.elo, myCat.games) : "800?");
      const dot = pInfo ? (pInfo.connected ? "●" : "○") : "";
      const oppAvUrl = !mine ? resolvePlayerAvatarUrl(pInfo?.avatar) : "";
      const oppCountry = (!mine && pInfo?.country) ? `<span class="opp-country">${esc(pInfo.country)}</span>` : "";
      const oppVer = (!mine && pInfo?.verified) ? `<span class="opp-verified" title="Verified">✓</span>` : "";
      av = mine
        ? myAvHtml
        : (oppAvUrl
            ? `<div class="av av-img"><img src="${esc(oppAvUrl)}" alt="${pname}"></div>`
            : `<div class="av ${c}">${esc((pInfo?.name || (c === "w" ? "W" : "B"))[0].toUpperCase())}</div>`);
      const youSuffix = (myName !== "You" && myName !== "أنت") ? ` ${lang() === "ar" ? "أنت" : "You"}` : "";
      nm = mine
        ? `${S.country ? `<span class="opp-country">${esc(S.country)}</span>` : ""}${esc(myName)}<i>${pelo}${youSuffix}</i>`
        : `${oppCountry}${pname}${oppVer}<i>${pelo} ${dot}</i>`;
    } else if (mode === "lesson") {
      av = mine ? myAvHtml : `<div class="av ${c}">${c === "w" ? "♔" : "♚"}</div>`;
      nm = mine ? `${S.country ? S.country + " " : ""}${esc(myName)}<i>${tr("academyModalTitle")}</i>` : `${lang() === "ar" ? "الأكاديمية" : "Academy"}<i>+${activeLesson?.lesson?.xp || 50} XP</i>`;
    } else if (mode === "puzzle") {
      av = mine ? myAvHtml : `<div class="av ${c}">${c === "w" ? "♔" : "♚"}</div>`;
      nm = mine ? `${S.country ? S.country + " " : ""}${esc(myName)}<i>${S.puzElo || 800}</i>` : `Puzzle Target<i>${PUZZLES[puzIdx]?.elo || 1200}</i>`;
    } else if (mode === "analyze") {
      av = `<div class="av ${c}">${c === "w" ? "♔" : "♚"}</div>`;
      nm = `${c === "w" ? (lang() === "ar" ? "الأبيض" : "White") : (lang() === "ar" ? "الأسود" : "Black")}<i>Stockfish 19</i>`;
    } else if (mode === "local2p") {
      av = `<div class="av ${c}">${c === "w" ? "♔" : "♚"}</div>`;
      const pName = c === "w" ? local2pCfg.whiteName : local2pCfg.blackName;
      const sideLbl = c === "w" ? (lang() === "ar" ? "الأبيض" : "White") : (lang() === "ar" ? "الأسود" : "Black");
      nm = `${esc(pName)}<i>${sideLbl}</i>`;
    } else {
      av = mine ? myAvHtml : D.avatar(bot, bi);
      const botTagMeta = (!mine && isVsBotMode() && bot?.opening === "alien")
        ? ` · ${esc(bot.tag || "Alien & Martian")}`
        : "";
      nm = mine ? `${S.country ? S.country + " " : ""}${esc(myName)}<i>${S.elo}</i>` : `${esc(bot.n)}<i>${bot.e}${botTagMeta}</i>`;
    }
    const showThink = thinking && !mine && mode !== "analyze" && mode !== "local2p";
    const clkActive = clocksRunning && game.turn() === c && live();
    const rowHtml = av + `<div class="pn"><b>${nm}</b><small>${capHtml}</small></div><span class="think ${showThink ? "on" : ""}"></span>` +
      (tc.m && mode !== "puzzle" && mode !== "analyze" ? `<span class="clk${clkActive ? " on" : (!clocksRunning ? " standby" : "")}${clock[c] <= 15000 && clock[c] > 0 ? " low" : ""}" data-c="${c}">${fmt(clock[c])}</span>` : "");
    const el = $(id);
    if (el) {
      if (el._lastHtml !== rowHtml) {
        el._lastHtml = rowHtml;
        el.innerHTML = rowHtml;
      }
      el.classList.toggle("active-turn", game.turn() === c && !over && live() && !onlineWaitingNow);
      el.classList.toggle("player-self", Boolean(mine && mode !== "local2p"));
    }
  };
  const vsBotNow = isVsBotMode();
  const hideSelfBarNow = isHideSelfBarMode();
  const inGameNow = document.body.classList.contains("ingame");
  document.body.classList.toggle("vs-bot", inGameNow && vsBotNow);
  document.body.classList.toggle("coach-mode", inGameNow && mode === "coach");
  document.body.classList.toggle("hide-self-bar", inGameNow && hideSelfBarNow);
  document.body.classList.toggle("has-bot-bubble", inGameNow && vsBotNow && Boolean($("botBubble")?.classList.contains("on")));
  const myClkWrap = $("botMyClockWrap"), myClkVal = $("botMyClockVal");
  if (myClkWrap && myClkVal) {
    const showSelfClk = (vsBotNow || (hideSelfBarNow && mode !== "local2p" && mode !== "puzzle" && mode !== "analyze")) && Boolean(tc.m);
    myClkWrap.style.display = showSelfClk ? "inline-flex" : "none";
    if (showSelfClk) {
      myClkVal.dataset.c = human;
      const myClkOn = clocksRunning && game.turn() === human && live();
      myClkVal.className = `clk${myClkOn ? " on" : (!clocksRunning ? " standby" : "")}${clock[human] <= 15000 && clock[human] > 0 ? " low" : ""}`;
      myClkVal.textContent = fmt(clock[human]);
    }
  }
  row(flipped ? "w" : "b", "ptop"); row(flipped ? "b" : "w", "pbot");
}

function hideEndBanner() {
  const b = $("endBanner");
  if (b) b.classList.remove("on");
  if ($("endRevBtnBig")) $("endRevBtnBig").style.display = "flex";
  if ($("endNewMatchBtn")) $("endNewMatchBtn").textContent = tr("newMatch");
}

function showEndBanner(R, subLine) {
  const b = $("endBanner");
  if (!b) return;
  const is2p = mode === "local2p";
  const cls = is2p
    ? (R.winnerColor ? "win" : "draw")
    : (R.score === 1 ? "win" : R.score === 0 ? "loss" : "draw");
  const pillText = is2p
    ? (R.pill || tr("draw"))
    : (R.score === 1 ? tr("victory") : R.score === 0 ? tr("defeat") : tr("draw"));
  const titleText = is2p
    ? (R.headline || R.t)
    : (R.score === 1 ? tr("youWon") : R.score === 0 ? tr("youLost") : tr("drawTitle"));
  $("endBannerHead").className = "end-res-head " + cls;
  $("endBannerPill").textContent = pillText;
  $("endBannerTitle").textContent = titleText;
  $("endBannerSub").textContent = subLine || R.t;
  if ($("endRevBtnBig")) $("endRevBtnBig").style.display = mode === "puzzle" ? "none" : "flex";
  if ($("endNewMatchBtn")) $("endNewMatchBtn").textContent = tr("newMatch");
  const remBtn = $("endBannerRematchBtn");
  if (remBtn) {
    remBtn.style.display = (mode === "online" || is2p) ? "inline-flex" : "none";
    remBtn.textContent = is2p ? tr("local2pRematchSwap") : tr("rematch");
    remBtn.disabled = false;
  }
  b.classList.add("on");
}

function handleEndRematch() {
  if (mode === "local2p") { rematchLocal2P(); return; }
  requestRematch();
}

function startNewMatchFromEnd() {
  hideEndBanner();
  if (rushActive || (mode === "puzzle" && $("rushHud")?.style.display === "grid")) { openRushModal(); return; }
  if (mode === "local2p") { openLocal2pModal(); return; }
  if (mode === "play" || mode === "train") { openBotsPage(mode, false); return; }
  openPlayHub();
}

function result() {
  if (mode === "local2p") {
    return L2P.resolveLocal2PResult({
      ended,
      inCheckmate: game.in_checkmate(),
      gameOver: game.game_over(),
      inStalemate: game.in_stalemate(),
      turn: game.turn(),
      whiteName: local2pCfg.whiteName,
      blackName: local2pCfg.blackName,
      lang: lang()
    });
  }
  if (ended) {
    if (ended.text) return { t: ended.text, score: ended.winner === null ? .5 : (ended.winner === human ? 1 : 0), s: ended.sub || "" };
    return { t: ended.loser === human ? "Time out — you lose" : "Time out — you win", score: ended.loser === human ? 0 : 1 };
  }
  if (game.in_checkmate()) { const w = game.turn() === "w" ? "b" : "w"; return { t: "Checkmate — " + (w === human ? "you win" : (mode === "online" ? (w === "w" ? "White" : "Black") : bot.n) + " wins"), score: w === human ? 1 : 0 }; }
  if (game.game_over()) return { t: "Draw", score: .5, s: game.in_stalemate() ? "Stalemate" : "Draw by rule" };
  return null;
}

function updateLiveAccPill() {
  const pillEl = $("liveAccPill");
  if (!pillEl) return;
  if (mode === "puzzle" || mode === "lesson" || isStrictBlindfoldLive() || L2P.shouldHideLiveAssist(mode, ended, game.game_over())) { pillEl.style.display = "none"; return; }
  const items = reviewCache?.items || [...liveEvals.values()];
  const myItems = items.filter(it => it.color === human);
  if (!myItems.length) { pillEl.style.display = "none"; return; }
  let sum = 0;
  for (const it of myItems) {
    sum += Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * Math.min(it.cpLoss || 0, 1000)) - 3.1669));
  }
  const acc = Math.round(sum / myItems.length);
  pillEl.style.display = "inline-block";
  pillEl.textContent = `${tr("accuracyLive")}: ${acc}%`;
}

function info() {
  if (mode === "lesson") {
    $("drawBar")?.classList.remove("on");
    if ($("liveAccPill")) $("liveAccPill").style.display = "none";
    hideEndBanner();
    const les = activeLesson?.lesson;
    const l = lang();
    if ($("st")) {
      if (activeLesson?.solved) {
        $("st").textContent = tr("academyCompleted");
        if ($("sub")) $("sub").textContent = l === "ar" ? (les?.titleAr || "") : (les?.titleEn || "");
      } else if (activeLesson?.failed) {
        $("st").textContent = l === "ar" ? "ليست النقلة المطلوبة" : "Not the target move";
        if ($("sub")) $("sub").textContent = l === "ar" ? "جرب نقلة أخرى أو اضغط تلميح" : "Try again or tap Hint";
      } else {
        $("st").textContent = `${l === "ar" ? (les?.titleAr || "") : (les?.titleEn || "")} · ${(activeLesson?.stepIdx || 0) + 1}/${les?.steps?.length || 1}`;
        if ($("sub")) $("sub").textContent = (human === "w" ? (l === "ar" ? "دور الأبيض" : "White to move") : (l === "ar" ? "دور الأسود" : "Black to move"));
      }
    }
    return;
  }
  if (mode === "puzzle") {
    const p = PUZZLES[puzIdx];
    $("drawBar")?.classList.remove("on");
    if ($("liveAccPill")) $("liveAccPill").style.display = "none";
    if (!rushActive) hideEndBanner();
    if ($("st")) {
      if (puzSolved) { $("st").textContent = lang() === "ar" ? "أحسنت! تم حل اللغز" : "Puzzle Solved!"; if ($("sub")) $("sub").textContent = `Puzzle Elo ${S.puzElo} · ${tr("streakLabel")} ${S.puzStreak || 0}`; return; }
      if (puzFailed) { $("st").textContent = lang() === "ar" ? "ليست النقلة الأفضل" : "Not the best move"; if ($("sub")) $("sub").textContent = rushActive ? `Lives left: ${rushLives}` : "Try again or tap Hint"; return; }
      $("st").textContent = (rushActive ? `Rush #${rushScore + 1} · ` : (isDailyPuz ? "Daily Challenge · " : "")) + (human === "w" ? "White" : "Black") + " to move";
      if ($("sub")) $("sub").textContent = p ? p.desc : "";
    }
    return;
  }
  if (isOnlineWaiting()) {
    $("drawBar")?.classList.remove("on");
    if ($("liveAccPill")) $("liveAccPill").style.display = "none";
    hideEndBanner();
    if ($("st")) $("st").textContent = onlineRoom?.code ? tr("waitingOpponent") : tr("searchingOpponent");
    if ($("sub")) $("sub").textContent = onlineRoom?.code ? `${tr("waitingRoomSub")}: ${onlineRoom.code}` : (human === "w" ? tr("searchingSubWhite") : tr("searchingSubBlack"));
    return;
  }
  const hv = game.history({ verbose: true }), n = hv.length;
  const strictBlind = isStrictBlindfoldLive();
  const hideAssist = L2P.shouldHideLiveAssist(mode, ended, game.game_over()) || strictBlind;
  const oppName = mode === "online" ? (onlineRoom?.players?.[human === "w" ? "b" : "w"]?.name || "Opponent") : bot.n;
  const lastHumanPly = (n > 0 && hv[n - 1].color === human) ? n : (n >= 2 && hv[n - 2].color === human ? n - 1 : 0);
  const lastBadge = (!hideAssist && lastHumanPly > 0 && S.liveBadges) ? (reviewCache?.items?.[lastHumanPly - 1] || liveEvals.get(lastHumanPly)) : null;
  let t, s;
  if (mode === "local2p") {
    const turnName = game.turn() === "w" ? local2pCfg.whiteName : local2pCfg.blackName;
    t = `${turnName} · ${game.turn() === "w" ? tr("local2pTurnWhite") : tr("local2pTurnBlack")}`;
    s = strictBlind
      ? tr("blindfoldStrictNote")
      : (hideAssist ? (local2pCfg.autoFlip ? tr("local2pNoAssistSub") : tr("local2pNoFlipSub")) : `${tr("evalPrefix")} ${evalTxt}`);
  } else {
    t = mode === "analyze"
      ? (game.turn() === "w" ? (lang() === "ar" ? "دور الأبيض" : "White to move") : (lang() === "ar" ? "دور الأسود" : "Black to move"))
      : (game.turn() === human ? tr("yourMove") : oppName + " " + tr("toMove"));
    s = strictBlind
      ? tr("blindfoldStrictNote")
      : (mode === "online"
        ? `${(onlineRoom?.cat || "live").toUpperCase()} · Room ${onlineRoom?.code || ""}`
        : ((bot?.opening === "alien" && human === "b" && n < 2 && live() && mode !== "analyze")
          ? (lang() === "ar" ? "العب Caro-Kann (1...c6) ليُطلق Witty Alien الـ Alien أو Martian Gambit" : "Play Caro-Kann (1...c6) so Witty Alien plays Alien or Martian Gambit")
          : `${tr("evalPrefix")} ${evalTxt}`));
  }
  if (thinking) t = bot.n + " " + tr("thinking");
  else if (game.in_check() && !game.game_over()) t = tr("check");
  if (live() && !game.game_over() && !thinking && !strictBlind && mode !== "analyze" && mode !== "local2p" && game.turn() === human && alertOn() && hanging().length) t = tr("pieceHanging");
  const drawBar = $("drawBar");
  const drawTxt = drawBar?.querySelector("span");
  const drawBtns = drawBar?.querySelectorAll("button");
  if (mode === "online" && onlineRoom) {
    if (drawTxt) drawTxt.textContent = lang() === "ar" ? "الخصم يعرض التعادل" : "Opponent offers a draw";
    if (drawBtns?.length >= 2) {
      drawBtns[0].textContent = lang() === "ar" ? "قبول" : "Accept";
      drawBtns[1].textContent = lang() === "ar" ? "رفض" : "Decline";
    }
    drawBar.classList.toggle("on", Boolean(onlineRoom.drawOffer && onlineRoom.drawOffer !== human && onlineRoom.status === "playing"));
  } else if (mode === "local2p" && local2pDrawOffer && !ended && !game.game_over()) {
    if (drawTxt) drawTxt.textContent = local2pDrawOffer === "w" ? tr("local2pDrawBannerWhite") : tr("local2pDrawBannerBlack");
    if (drawBtns?.length >= 2) {
      drawBtns[0].textContent = lang() === "ar" ? "قبول" : "Accept";
      drawBtns[1].textContent = lang() === "ar" ? "رفض" : "Decline";
    }
    drawBar.classList.add("on");
  } else {
    drawBar?.classList.remove("on");
  }
  const R = result();
  if (R && live()) {
    t = R.t; s = R.s || "";
    if (mode === "local2p") {
      $("evfill").style.height = R.winnerColor === "w" ? "100%" : R.winnerColor === "b" ? "0%" : "50%";
    } else {
      $("evfill").style.height = R.score === 1 ? (human === "w" ? "100%" : "0%") : R.score === 0 ? (human === "w" ? "0%" : "100%") : "50%";
    }
    const applyOnlineRatingUpdate = () => {
      let deltaStr = "";
      if (onlineRoom?.ratingChanges) {
        const cat = onlineRoom.ratingChanges.cat;
        const rc = onlineRoom.ratingChanges[human];
        if (rc) {
          if (cat === "bullet" || cat === "blitz" || cat === "rapid") {
            const changed = (S[cat] !== rc.elo) || (S[cat + "Games"] !== (rc.catGames || 0));
            S[cat] = rc.elo;
            S[cat + "Games"] = rc.catGames || 0;
            if (changed) recordRatingSnapshot(rc.elo);
          }
          const placeTag = rc.provisional ? ` · Placement ${rc.catGames}/4` : (rc.unlockedOfficial ? " · Official Rating Unlocked" : "");
          deltaStr = ` · ${(cat || "").toUpperCase()} ${rc.elo}${rc.provisional ? "?" : ""} (${rc.delta >= 0 ? "+" : ""}${rc.delta})${placeTag}`;
          if (rc.unlockedOfficial && !done) toast(`Official ${(cat || "").toUpperCase()} rating unlocked: ${rc.elo}`, 4200);
        } else if (onlineRoom.ratingChanges.note) {
          deltaStr = ` · ${onlineRoom.ratingChanges.note}`;
        }
      }
      return deltaStr;
    };

    if (!done) {
      done = true;
      local2pDrawOffer = null;
      clearTimeout(local2pFlipTimer); local2pFlipTimer = 0;
      if (mode !== "analyze") recordCompletedGame(R);
      if (mode !== "analyze" && mode !== "local2p") {
        if (R.score === 1) {
          S.winStreak = (S.winStreak || 0) + 1;
          if (S.winStreak > (S.bestWinStreak || 0)) S.bestWinStreak = S.winStreak;
          S.leagueXp = Math.min(1000000, (S.leagueXp || 0) + 25);
          recordQuestProgress("win_any", 1);
          unlockBadge("first_win");
          if (game.in_checkmate()) unlockBadge("checkmate_art");
          if (blindfoldMatch) unlockBadge("blindfold_win");
          if (S.winStreak >= 3) unlockBadge("streak_3");
          if (S.winStreak >= 5) unlockBadge("streak_5");
          launchConfetti();
        } else if (R.score === 0) {
          S.winStreak = 0;
        }
      }

      let endSubText = R.s || R.t;
      if (mode === "analyze") {
        endSubText = R.s || R.t;
      } else if (mode === "local2p") {
        endSubText = R.s || R.t;
        pill(ready ? "on" : (engine ? "" : "off"), ready ? "Stockfish 19" : (engine ? "Loading engine" : "Engine offline"));
      } else if (mode === "play") {
        const exp = 1 / (1 + Math.pow(10, (bot.e - S.elo) / 400)), d = Math.round(32 * (R.score - exp));
        S.elo = Math.max(100, S.elo + d);
        if (S.elo > (S.peakElo || 800)) S.peakElo = S.elo;
        recordRatingSnapshot(S.elo);
        if (R.score === 1 && D.BOTS.findIndex(x => x.n === bot?.n) === (S.won || 0)) S.won = (S.won || 0) + 1;
        if ((S.won || 0) >= 5) unlockBadge("bot_master");
        save();
        endSubText = `${R.t} · Bot Rating ${S.elo} (${d >= 0 ? "+" : ""}${d})`;
      } else if (mode === "online") {
        const deltaStr = applyOnlineRatingUpdate();
        save();
        endSubText = `${R.t}${deltaStr}`;
      } else if (mode === "coach") {
        save();
        const activeCoach = getCoach();
        endSubText = lang() === "ar"
          ? `${R.t} · حُفظت للمراجعة مع ${activeCoach.n}`
          : `${R.t} · Saved for ${activeCoach.n} Review`;
        const endMsg = getCoachMatchEndGreeting(activeCoach, R.score, R);
        coachHistory.push({ role: "ai", text: endMsg });
        renderCoachChatLog();
        showCoachBubble(
          endMsg,
          [
            { label: lang() === "ar" ? "مراجعة المباراة" : "Game Review", fn: () => openAnalysis() },
            { label: lang() === "ar" ? "مباراة جديدة" : "New Game", fn: () => newGame() }
          ],
          "stockfish",
          activeCoach.id,
          false
        );
      } else {
        save();
        endSubText = `${R.t} · Training game saved`;
      }
      if (mode !== "analyze") showEndBanner(R, endSubText);
      if (isVsBotMode()) showBotSpeech(R.score === 1 ? "loss" : R.score === 0 ? "win" : "draw");
      if (mode === "local2p") {
        if (R.winnerColor) A.playSound("endWin");
        else A.playSound("endDraw");
      } else {
        if (R.score === 1) A.playSound("endWin");
        else if (R.score === 0) A.playSound("endLose");
        else A.playSound("endDraw");
      }
    } else {
      if (mode === "online" && onlineRoom?.ratingChanges) {
        const deltaStr = applyOnlineRatingUpdate();
        if (deltaStr) {
          const endSubText = `${R.t}${deltaStr}`;
          if ($("endBannerSub")) $("endBannerSub").textContent = endSubText;
          save();
        }
      }
      if (!live() || reviewMode) hideEndBanner();
      else if (mode !== "analyze") $("endBanner")?.classList.add("on");
    }
  } else {
    hideEndBanner();
  }
  let verdict = live() ? lastBadge : null;
  if (!live()) {
    t = "Review · move " + viewIdx + " of " + n;
    const item = (viewIdx > 0) ? (reviewCache?.items?.[viewIdx - 1] || liveEvals.get(viewIdx)) : null;
    verdict = item;
    s = item ? `${item.cls.label} · Eval ${item.evalStr}${item.bestSan && !["book", "best", "bril", "great"].includes(item.cls.code) ? " · Best: " + item.bestSan : ""}` : "Tap arrows to step through moves on the board";
    if (item) $("evfill").style.height = (100 / (1 + Math.exp(-item.evalAfter / 300))) + "%";
  }
  const opEl = $("openingTag");
  if (opEl) {
    const shownCount = live() ? n : viewIdx;
    const opName = D.detectOpening(hv.slice(0, shownCount).map(m => m.san));
    if (opName && shownCount > 0) {
      opEl.textContent = opName;
      opEl.classList.add("on");
    } else {
      opEl.textContent = "";
      opEl.classList.remove("on");
    }
  }
  if (reviewMode && reviewCache && !live()) {
    renderReviewPanelGraph(reviewCache);
  }
  updateLiveAccPill();

  const lv = $("liveVerdict");
  if (lv) {
    if (verdict && !hideAssist && (S.liveBadges || reviewMode) && mode !== "puzzle" && (mode !== "online" || ended)) {
      const showBest = verdict.bestSan && ["tricky", "inac", "mist", "miss", "blun", "good", "exc"].includes(verdict.cls.code) && verdict.bestSan !== verdict.san;
      lv.innerHTML = `<span class="lv-pill ${verdict.cls.cls}">${badgeGlyphHtml(verdict.cls)} ${esc(verdict.cls.label)}</span><b>${esc(verdict.san)}</b>${showBest ? `<span class="lv-best">Best: <b>${esc(verdict.bestSan)}</b></span>` : ""}`;
      lv.classList.add("on");
    } else {
      lv.innerHTML = "";
      lv.classList.remove("on");
    }
  }
  if ($("st")) $("st").textContent = t;
  if ($("sub")) $("sub").textContent = s;
}

function renderLiveStats() {
  const box = $("liveStats");
  if (!box) return;
  const items = reviewCache?.items || [...liveEvals.values()];
  if (!items.length || mode === "puzzle" || !S.liveBadges || L2P.shouldHideLiveAssist(mode, ended, game.game_over())) {
    box.classList.remove("on");
    box.innerHTML = "";
    return;
  }
  const counts = { book: 0, bril: 0, great: 0, best: 0, tricky: 0, inac: 0, mist: 0, miss: 0, blun: 0 };
  for (const it of items) {
    if (it.color === human && counts[it.cls.code] !== undefined) counts[it.cls.code]++;
  }
  const chips = [
    counts.book ? `<span class="b-book">${BADGE_SVGS.book} ${counts.book}</span>` : "",
    counts.bril ? `<span class="b-bril">!! ${counts.bril}</span>` : "",
    counts.great ? `<span class="b-great">! ${counts.great}</span>` : "",
    counts.best ? `<span class="b-best">${BADGE_SVGS.best} ${counts.best}</span>` : "",
    counts.tricky ? `<span class="b-tricky">!? ${counts.tricky}</span>` : "",
    counts.inac ? `<span class="b-inac">?! ${counts.inac}</span>` : "",
    counts.mist ? `<span class="b-mist">? ${counts.mist}</span>` : "",
    counts.miss ? `<span class="b-miss">${BADGE_SVGS.miss} ${counts.miss}</span>` : "",
    counts.blun ? `<span class="b-blun">?? ${counts.blun}</span>` : ""
  ].filter(Boolean);
  box.classList.toggle("on", chips.length > 0);
  box.innerHTML = chips.join("");
}

function movesList() {
  renderLiveStats();
  const h = game.history(), m = $("moves"), bm = $("barMoves"), cur = live() ? h.length : viewIdx;
  if (!h.length) {
    if (m && m._lastHtml !== "EMPTY") {
      m._lastHtml = "EMPTY";
      m.innerHTML = '<span class="empty">No moves yet.</span>';
    }
    const emptyMsg = esc(tr("movesEmptyHint"));
    if (bm && bm._lastHtml !== emptyMsg) {
      bm._lastHtml = emptyMsg;
      bm.innerHTML = `<span class="bm-empty">${emptyMsg}</span>`;
    }
    return;
  }
  const hideAssist = L2P.shouldHideLiveAssist(mode, ended, game.game_over());
  let mHtml = "", bmHtml = "";
  for (let i = 0; i < h.length; i += 2) {
    const w = i + 1, b = i + 2;
    const rw = hideAssist ? null : (reviewCache?.items?.[i] || (S.liveBadges ? liveEvals.get(w) : null));
    const rb = hideAssist ? null : (reviewCache?.items?.[i + 1] || (S.liveBadges ? liveEvals.get(b) : null));
    const bw = rw ? `<em class="badge ${rw.cls.cls}" title="${esc(rw.cls.label)}">${badgeGlyphHtml(rw.cls)}</em>` : "";
    const bb = rb ? `<em class="badge ${rb.cls.cls}" title="${esc(rb.cls.label)}">${badgeGlyphHtml(rb.cls)}</em>` : "";
    if (m) {
      mHtml += `<span class="n">${i / 2 + 1}</span><span data-p="${w}" class="${cur === w ? "cur" : ""}">${esc(h[i])}${bw}</span><span data-p="${b}" class="${cur === b ? "cur" : ""}">${h[i + 1] ? (esc(h[i + 1]) + bb) : ""}</span>`;
    }
    if (bm) {
      bmHtml += `<span class="bm-pair"><span class="bm-n">${i / 2 + 1}.</span><button type="button" class="bm-chip${cur === w ? " cur" : ""}" data-p="${w}">${esc(h[i])}${bw}</button>${h[i + 1] ? `<button type="button" class="bm-chip${cur === b ? " cur" : ""}" data-p="${b}">${esc(h[i + 1])}${bb}</button>` : ""}</span>`;
    }
  }
  if (m && m._lastHtml !== mHtml) {
    m._lastHtml = mHtml;
    m.innerHTML = mHtml;
    if (live()) m.scrollTop = m.scrollHeight;
  }
  if (bm && bm._lastHtml !== bmHtml) {
    bm._lastHtml = bmHtml;
    bm.innerHTML = bmHtml;
    if (live()) bm.scrollLeft = bm.scrollWidth;
    else {
      const curChip = bm.querySelector(".bm-chip.cur");
      if (curChip) {
        bm.scrollLeft = Math.max(0, curChip.offsetLeft - bm.clientWidth / 2 + curChip.offsetWidth / 2);
      }
    }
  }
}
if ($("moves")) {
  $("moves").onclick = e => {
    const s = e.target.closest("[data-p]"); if (!s || !s.textContent) return;
    const p = +s.dataset.p; viewIdx = (p >= game.history().length && !reviewMode) ? null : p; render();
    if (reviewMode && reviewCache) showReviewMoveCoachBubble();
  };
}
if ($("barMoves")) {
  $("barMoves").onclick = e => {
    const s = e.target.closest("[data-p]"); if (!s) return;
    const p = +s.dataset.p; viewIdx = (p >= game.history().length && !reviewMode) ? null : p; render();
    if (reviewMode && reviewCache) showReviewMoveCoachBubble();
  };
}

function updateToolbar() {
  const isOn = mode === "online", isPuz = mode === "puzzle", isLesson = mode === "lesson", isAnalyze = mode === "analyze";
  const onlineWaitingNow = isOnlineWaiting();
  const strictBlind = isStrictBlindfoldLive();
  const hideAssist = L2P.shouldHideLiveAssist(mode, ended, game.game_over()) || strictBlind || isLesson;
  const hv = game.history(), n = hv.length, cur = live() ? n : (viewIdx || 0);
  const canBack = cur > 0, canFwd = !live() && cur < n;

  if ($("movesRibbon")) {
    $("movesRibbon").style.display = (!isPuz && !isLesson && !onlineWaitingNow) ? "flex" : "none";
  }
  if ($("replayFirstBtn")) $("replayFirstBtn").disabled = !canBack;
  if ($("replayPrevBtn")) $("replayPrevBtn").disabled = !canBack;
  if ($("replayNextBtn")) $("replayNextBtn").disabled = !canFwd;
  if ($("replayLastBtn")) $("replayLastBtn").disabled = !canFwd;

  if ($("btnUndo")) $("btnUndo").disabled = isOn || isPuz || isLesson || n === 0 || (Boolean(ended) && !isAnalyze);
  if ($("btnHint")) $("btnHint").disabled = isOn || (isLesson ? Boolean(activeLesson?.solved) : (hideAssist || Boolean(ended)));

  const secBtn = $("btnGameSecondary"), secLbl = $("lblBtnSecondary");
  if (secBtn && secLbl) {
    secBtn.classList.remove("danger-accent");
    if (onlineWaitingNow) {
      secLbl.textContent = tr("cancelBtn");
      secBtn.classList.add("danger-accent");
    } else if (reviewMode) {
      secLbl.textContent = tr("exitReview");
    } else if (isLesson) {
      secLbl.textContent = activeLesson?.solved ? tr("newMatchShort") : tr("skipBtn");
    } else if (isPuz) {
      secLbl.textContent = (!puzSolved && !ended) ? tr("skipBtn") : tr("newMatchShort");
    } else if (isAnalyze) {
      secLbl.textContent = tr("resetBoardBtn");
    } else if (isOn && !ended && !game.game_over()) {
      if (n < 2) {
        secLbl.textContent = tr("abortBtn");
      } else {
        secLbl.textContent = resignArmed ? (lang() === "ar" ? "تأكيد؟" : "Confirm?") : tr("resignBtn");
        secBtn.classList.add("danger-accent");
      }
    } else if (!ended && !game.game_over() && n >= 2) {
      secLbl.textContent = resignArmed ? (lang() === "ar" ? "تأكيد؟" : "Confirm?") : tr("resignBtn");
      secBtn.classList.add("danger-accent");
    } else if (!ended && n < 2) {
      secLbl.textContent = tr("abortBtn");
    } else {
      secLbl.textContent = tr("newMatchShort");
    }
  }

  if ($("puzzleStrip")) $("puzzleStrip").style.display = isPuz ? "flex" : "none";
  if ($("btnAutoNextPuz")) {
    $("btnAutoNextPuz").classList.toggle("on", Boolean(S.autoNextPuz));
    $("btnAutoNextPuz").textContent = tr("autoNextPuzLbl") + (S.autoNextPuz ? " ✓" : "");
    $("btnAutoNextPuz").style.display = (isPuz && !rushActive) ? "inline-block" : "none";
  }
  if ($("premoveClearChip")) {
    const showPreClear = Boolean(live() && S.premove && premoveQueue.length && !isPuz && !isLesson && !onlineWaitingNow);
    $("premoveClearChip").style.display = showPreClear ? "inline-flex" : "none";
    if (showPreClear) {
      $("premoveClearChip").textContent = `✕ ${tr("clearPremoveLbl")}${premoveQueue.length > 1 ? " (" + premoveQueue.length + ")" : ""}`;
    }
  }
  if ($("btnRetryPuz")) {
    $("btnRetryPuz").textContent = tr("puzzleRetryBtn");
    $("btnRetryPuz").style.display = (isPuz && !rushActive && puzFailed && !puzSolved) ? "inline-block" : "none";
  }
  if ($("btnSolPuz")) {
    $("btnSolPuz").textContent = tr("puzzleSolutionBtn");
    $("btnSolPuz").style.display = (isPuz && !rushActive && puzFailed && !puzSolved) ? "inline-block" : "none";
  }
  if ($("btnNextPuz")) {
    $("btnNextPuz").textContent = tr("nextPuzzleBtn");
    $("btnNextPuz").style.display = isPuz ? "inline-block" : "none";
  }
  if ($("puzCatsBar")) $("puzCatsBar").style.display = isPuz ? "flex" : "none";
  if ($("analysisToolsBar")) $("analysisToolsBar").style.display = isAnalyze ? "block" : "none";
}

function clearAllPremoves() {
  if (!premoveQueue.length) return;
  premoveQueue = [];
  selected = null;
  render();
  toast(lang() === "ar" ? "تم إلغاء النقلات المسبقة" : "Premoves cleared", 1300);
}

function gameActionSecondary() {
  if (isOnlineWaiting()) { cancelOnlineWaiting(); return; }
  if (reviewMode) { exitBoardReview(); return; }
  if (mode === "lesson") {
    const lessons = PRO?.LESSONS || [];
    if (lessons.length) {
      const curIdx = lessons.findIndex(x => x.id === activeLesson?.lesson?.id);
      startLesson((curIdx + 1) % lessons.length);
    } else {
      exitGame();
    }
    return;
  }
  if (mode === "puzzle") { nextPuzzle(); return; }
  if (mode === "analyze") { openFreeAnalysis(); return; }
  const n = game.history().length;
  if (ended || game.game_over()) {
    startNewMatchFromEnd();
    return;
  }
  if (n < 2) {
    exitGame();
    return;
  }
  if (mode === "online") {
    resignOnline();
    return;
  }
  if (S.confirmResign && !resignArmed) {
    resignArmed = true;
    updateToolbar();
    toast(lang() === "ar" ? "اضغط مجدداً لتأكيد الاستسلام" : "Tap Resign again to confirm", 2800);
    clearTimeout(resignArmTimer);
    resignArmTimer = setTimeout(() => {
      resignArmed = false;
      updateToolbar();
    }, 4000);
    return;
  }
  resignArmed = false;
  clearTimeout(resignArmTimer);
  $("toast")?.classList.remove("on");
  clearTimeout(toast._t);
  stopAllEngineWork();
  if (mode === "local2p") {
    ended = L2P.buildLocal2PResignEnd(game.turn(), local2pCfg.whiteName, local2pCfg.blackName, lang());
  } else {
    ended = {
      winner: human === "w" ? "b" : "w",
      text: lang() === "ar" ? "تم الاستسلام" : "Resigned"
    };
  }
  render();
}

function openGameOptions() {
  const grid = $("gameOptGrid");
  if (!grid) return;
  const isOn = mode === "online", isPuz = mode === "puzzle", isLesson = mode === "lesson", isLocal2p = mode === "local2p";
  const isOver = Boolean(ended) || game.game_over();
  const hasMoves = game.history().length > 0;
  const rows = [
    { icon: S.snd ? D.ICONS.soundOn : D.ICONS.soundOff, label: `${tr("soundFxLbl")}: ${S.snd ? "ON" : "OFF"}`, fn: () => { toggleIslandSound(); openGameOptions(); } },
    { icon: D.ICONS.eye, label: `${tr("zenModeLbl")}: ${zenMode ? "ON" : "OFF"}`, fn: () => { $("gameOptOv").classList.remove("open"); toggleZenMode(); } }
  ];
  if (reviewMode && reviewCache) {
    rows.unshift(
      { icon: D.ICONS.review, label: tr("fullReport"), fn: () => { $("gameOptOv").classList.remove("open"); $("revOv")?.classList.add("open"); } },
      { icon: D.ICONS.flag, label: tr("exitReview"), fn: () => { $("gameOptOv").classList.remove("open"); exitBoardReview(); } }
    );
  }
  if (isVsBotMode()) {
    rows.push({
      icon: D.ICONS.coach,
      label: `${lang() === "ar" ? "فقاعة كلام البوت" : "Bot Speech Bubble"}: ${botSpeechMuted ? "OFF" : "ON"}`,
      fn: () => { toggleBotSpeechMuted(); openGameOptions(); }
    });
  }
  if (isLocal2p && !isOver) {
    rows.push({
      icon: D.ICONS.flip,
      label: `${tr("local2pAutoFlipLbl")}: ${local2pCfg.autoFlip ? "ON" : "OFF"}`,
      fn: () => {
        local2pCfg.autoFlip = !local2pCfg.autoFlip;
        flipped = L2P.shouldAutoFlipOnTurn("local2p", ended, game.game_over(), game.turn(), flipped, local2pCfg.autoFlip);
        render();
        openGameOptions();
      }
    });
  }
  if (isOn && !isOnlineWaiting()) {
    rows.push({ icon: D.ICONS.coach, label: tr("matchChatLbl"), fn: () => { $("gameOptOv").classList.remove("open"); $("chatOv")?.classList.add("open"); } });
  }
  if (!isOn && !isPuz && !isLesson && !isLocal2p && !isOver && !isStrictBlindfoldLive()) {
    rows.push({ icon: D.ICONS.sword, label: tr("threatPreviewLbl"), fn: () => { $("gameOptOv").classList.remove("open"); askThreat(); } });
  }
  if (hasMoves && !isPuz && !isLesson && (!isLocal2p || isOver) && !isStrictBlindfoldLive()) {
    rows.push({ icon: D.ICONS.review, label: tr("gameReviewBtn"), fn: () => { $("gameOptOv").classList.remove("open"); openAnalysis(); } });
  }
  if (!isPuz && !isLesson && !isOnlineWaiting()) {
    rows.push({ icon: D.ICONS.flip, label: tr("copyPgnBtn"), fn: () => { $("gameOptOv").classList.remove("open"); copyPGN(); } });
    rows.push({ icon: D.ICONS.flip, label: tr("copyFenBtn"), fn: () => { $("gameOptOv").classList.remove("open"); copyFEN(); } });
  }
  if (((isOn && !isOnlineWaiting()) || (isLocal2p && game.history().length >= 2)) && !isOver) {
    rows.push({ icon: D.ICONS.shield, label: tr("offerDrawLbl"), fn: () => { $("gameOptOv").classList.remove("open"); offerDraw(); } });
  }
  rows.push({ icon: D.ICONS.flag, label: tr("homeBtn"), danger: true, fn: () => { $("gameOptOv").classList.remove("open"); exitGame(); } });

  grid.innerHTML = rows.map((r, i) => `
    <button type="button" class="opt-row${r.danger ? " danger" : ""}" data-oi="${i}">
      <span class="opt-row-left">${r.icon}<span>${esc(r.label)}</span></span>
      <span class="phr-arrow" aria-hidden="true">›</span>
    </button>
  `).join("");
  grid.onclick = e => {
    const b = e.target.closest("[data-oi]");
    if (b) rows[+b.dataset.oi]?.fn?.();
  };
  $("gameOptOv").classList.add("open");
}

function extraAction() {
  if (mode === "online") { exitGame(); openOnline(); }
  else if (mode === "puzzle") { nextPuzzle(); }
  else if (mode === "play" || mode === "train") { openBotsPage(mode, true); }
  else openPlayHub();
}

function copyTextSafe(text, okMsg) {
  if (!navigator.clipboard?.writeText) { toast("Copy not supported here"); return; }
  navigator.clipboard.writeText(text).then(() => toast(okMsg)).catch(() => toast("Could not copy"));
}
function copyPGN() { copyTextSafe(game.pgn() || "*", "PGN copied!"); }
function copyFEN() { copyTextSafe(game.fen(), "FEN copied!"); }

/* ---------- Game Controls & Free Analysis Board ---------- */
function newGame() {
  hideLessonHud();
  gid++; stopAllEngineWork(); cancelActiveAnimations();
  lowTimeAlerted = { w: false, b: false };
  hintArrow = null; threatArrow = null; threatAlertSq = null; premoveQueue = []; reviewCache = null; reviewMode = false; preHumanEval = null; liveEvals.clear();
  userArrows = []; userHighlights.clear();
  if (customStartFen) {
    if (!game.load(customStartFen)) game.reset();
  } else {
    game.reset();
  }
  selected = null; ended = null; done = false; viewIdx = null; flipped = human === "b";
  clock = { w: tc.m * 60000, b: tc.m * 60000 }; evalTxt = "+0.0"; $("evfill").style.height = "50%";
  hideEndBanner();
  if (mode !== "coach") hideCoachBubble();
  botSpeechMuted = false;
  if (isVsBotMode()) showBotSpeech("start");
  else hideBotBubble();
  if (engine && ready) {
    engine.postMessage("ucinewgame");
    engine.postMessage("setoption name Hash value 32");
  }
  pill(ready ? "on" : (engine ? "" : "off"), ready ? "Stockfish 19" : (engine ? "Loading engine" : "Engine offline"));
  syncCoachUI(); render(); prepareLiveEval();
  if (mode === "coach") {
    const startTip = getCoachMatchStartAdvice(getCoach(), human);
    if (!coachHistory.length || coachHistory[coachHistory.length - 1]?.text !== startTip) {
      coachHistory = [{ role: "ai", text: startTip }];
      renderCoachChatLog();
    }
    showCoachBubble(startTip, defaultBubbleActions(), "stockfish");
  }
  engineMove();
}

function openAnalysisLinesModal() {
  renderAnalysisLines();
  $("analysisLinesOv")?.classList.add("open");
}

function renderAnalysisLines() {
  const box = $("analysisPvList");
  const topEv = $("analysisTopEval");
  const topLn = $("analysisTopLine");
  if (!ready) {
    const msg = lang() === "ar" ? "جاري التحضير…" : "Loading engine…";
    if (topEv) { topEv.textContent = "…"; topEv.className = "pv-eval"; }
    if (topLn) topLn.textContent = msg;
    if (box) box.innerHTML = `<div class="note" style="margin:0">${lang() === "ar" ? "جاري تجهيز محرك Stockfish 19…" : "Loading Stockfish 19 Multi-PV…"}</div>`;
    return;
  }
  if (!analysisLines.length) {
    const msg = lang() === "ar" ? "حساب أفضل الخطوط…" : "Calculating top lines…";
    if (topEv) { topEv.textContent = evalTxt || "+0.0"; topEv.className = "pv-eval"; }
    if (topLn) topLn.textContent = msg;
    if (box) box.innerHTML = `<div class="note" style="margin:0">${lang() === "ar" ? "جاري حساب أفضل 3 خطوط…" : "Calculating top 3 engine lines…"}</div>`;
    return;
  }
  const best = analysisLines[0];
  if (topEv && best) {
    topEv.textContent = best.eval;
    topEv.className = "pv-eval " + (best.cpWhite >= 40 ? "pos" : (best.cpWhite <= -40 ? "neg" : ""));
  }
  if (topLn && best) topLn.textContent = best.lineStr;
  updateAnalysisWdlUI(best ? best.cpWhite : null);
  if (box) {
    box.innerHTML = analysisLines.map((ln, idx) => {
      const cls = ln.cpWhite >= 40 ? "pos" : (ln.cpWhite <= -40 ? "neg" : "");
      return `<button type="button" class="pv-chip" onclick="playAnalysisLine(${idx})">
        <span class="pv-eval ${cls}">${esc(ln.eval)}</span>
        <span class="pv-line">${esc(ln.lineStr)}</span>
      </button>`;
    }).join("");
  }
}

function updateAnalysisWdlUI(cpWhite) {
  const bar = $("analysisWdlBar");
  const modalBar = $("modalWdlBar");
  if (cpWhite === null || cpWhite === undefined || !PRO?.estimateWdlFromCp) {
    if (bar) bar.style.display = "none";
    if (modalBar) modalBar.style.display = "none";
    return;
  }
  const wdl = PRO.estimateWdlFromCp(cpWhite);
  const label = lang() === "ar"
    ? `أبيض ${wdl.w}% · تعادل ${wdl.d}% · أسود ${wdl.l}%`
    : `W ${wdl.w}% · D ${wdl.d}% · B ${wdl.l}%`;
  const apply = (wrap, sw, sd, sb, meta) => {
    if (!wrap) return;
    wrap.style.display = "block";
    if (sw) sw.style.width = `${wdl.w}%`;
    if (sd) sd.style.width = `${wdl.d}%`;
    if (sb) sb.style.width = `${wdl.l}%`;
    if (meta) meta.textContent = label;
  };
  apply(bar, $("wdlSegW"), $("wdlSegD"), $("wdlSegB"), $("wdlLiveMeta"));
  apply(modalBar, $("modalWdlSegW"), $("modalWdlSegD"), $("modalWdlSegB"), $("modalWdlMeta"));
}

function refreshAnalysisMultiPV() {
  if (mode !== "analyze") return;
  clearTimeout(analysisDebounce);
  renderAnalysisLines();
  if (!ready || ended || game.game_over() || !live()) return;
  const snapFen = game.fen(), snapTurn = game.turn(), myGid = gid;
  analysisDebounce = setTimeout(async () => {
    const lines = await quickEngineMultiPV(snapFen, 190, 3);
    if (gid !== myGid || mode !== "analyze" || game.fen() !== snapFen) return;
    analysisLines = lines;
    if (lines[0]) {
      setEval("cp", snapTurn === "w" ? lines[0].cpWhite : -lines[0].cpWhite, snapTurn);
      evalTxt = lines[0].eval;
      hintArrow = { from: lines[0].from, to: lines[0].to };
      renderArrows();
      info();
      updateDynamicIsland();
    }
    renderAnalysisLines();
  }, 90);
}

function playAnalysisLine(idx) {
  if (mode !== "analyze" || !live()) return;
  const ln = analysisLines[idx];
  if (!ln || !ln.uci) return;
  const m = game.move({ from: ln.uci.slice(0, 2), to: ln.uci.slice(2, 4), promotion: ln.uci[4] });
  if (!m) return;
  $("analysisLinesOv")?.classList.remove("open");
  queueAnimFromMove(m);
  after(m);
  render();
  refreshAnalysisMultiPV();
}

function openFreeAnalysis(fenOrPgn = null) {
  stopPuzzleRushState();
  hideLessonHud();
  blindfoldMatch = false;
  customStartFen = null;
  setZenMode(false);
  gid++; stopAllEngineWork(); cancelActiveAnimations();
  lowTimeAlerted = { w: false, b: false };
  hintArrow = null; threatArrow = null; threatAlertSq = null; premoveQueue = []; reviewCache = null; reviewMode = false; preHumanEval = null; liveEvals.clear();
  userArrows = []; userHighlights.clear();
  mode = "analyze"; onlineRoom = null; tc = D.TCS[0]; human = "w"; flipped = false;
  selected = null; ended = null; done = false; viewIdx = null; analysisLines = [];
  game.reset();
  if (fenOrPgn) {
    const clean = String(fenOrPgn).trim();
    if (clean && game.load(clean)) {
      customStartFen = game.fen();
    } else if (clean && game.load_pgn(clean)) {
      const fenHdr = clean.match(/\[FEN\s+"([^"]+)"\]/i);
      if (fenHdr && fenHdr[1]) customStartFen = fenHdr[1];
    } else {
      game.reset();
    }
  }
  evalTxt = "+0.0"; $("evfill").style.height = "50%";
  hideEndBanner(); hideCoachBubble(); hideBotBubble();
  $("mode").textContent = tr("analyzeTitle");
  pill(ready ? "on" : (engine ? "" : "off"), ready ? "Stockfish 19" : (engine ? "Loading engine" : "Engine offline"));
  setPanelTab("moves");
  show("game");
  render();
  refreshAnalysisMultiPV();
}

function openFenPgnModal() {
  if ($("fenPgnErr")) $("fenPgnErr").style.display = "none";
  if ($("fenPgnInp")) $("fenPgnInp").value = game.fen();
  $("fenPgnOv")?.classList.add("open");
}

function downloadPGN() {
  const pgn = (game.pgn() || "").trim() || `[Event "Chessium Game"]\n[FEN "${game.fen()}"]\n\n*`;
  try {
    const blob = new Blob([pgn + "\n"], { type: "application/x-chess-pgn;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `chessium-${new Date().toISOString().slice(0, 10)}.pgn`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
    toast(lang() === "ar" ? "تم تنزيل ملف PGN ✓" : "PGN downloaded ✓");
  } catch {
    copyPGN();
  }
}


function applyFenPgnImport() {
  const txt = ($("fenPgnInp")?.value || "").trim();
  const errEl = $("fenPgnErr");
  if (!txt) {
    if (errEl) { errEl.style.display = "block"; errEl.textContent = "Paste a FEN or PGN string first."; }
    return;
  }
  const testGame = new Chess();
  let ok = testGame.load(txt);
  if (!ok) {
    testGame.reset();
    ok = testGame.load_pgn(txt);
  }
  if (!ok) {
    if (errEl) { errEl.style.display = "block"; errEl.textContent = lang() === "ar" ? "صيغة FEN أو PGN غير صالحة." : "Invalid FEN or PGN format."; }
    return;
  }
  $("fenPgnOv")?.classList.remove("open");
  openFreeAnalysis(txt);
  toast(lang() === "ar" ? "تم تحميل الموقف بنجاح ✓" : "Position loaded ✓");
}

function practiceCurrentPosition() {
  stopPuzzleRushState();
  hideLessonHud();
  blindfoldMatch = false;
  const curFen = disp().fen();
  gid++; stopAllEngineWork();
  mode = "train";
  bot = D.BOTS[Math.min(6, Math.max(2, Math.floor(((S.elo || 800) - 400) / 350)))];
  tc = D.TCS[0]; onlineRoom = null;
  if (!game.load(curFen)) game.reset();
  customStartFen = game.fen();
  human = game.turn(); flipped = human === "b";
  selected = null; ended = null; done = false; viewIdx = null;
  hintArrow = null; threatArrow = null; threatAlertSq = null; premoveQueue = [];
  if ($("analysisToolsBar")) $("analysisToolsBar").style.display = "none";
  $("mode").textContent = "Training · " + bot.n;
  pill(ready ? "on" : (engine ? "" : "off"), ready ? "Stockfish 19" : (engine ? "Loading engine" : "Engine offline"));
  botSpeechMuted = false;
  showBotSpeech("start");
  render();
  prepareLiveEval();
  toast(lang() === "ar" ? "العب ضد Stockfish من هذا الموقف!" : "Playing vs Stockfish from current position!");
}

function undo() {
  if (mode === "online" || mode === "puzzle" || mode === "lesson") return;
  if (!live()) viewIdx = null;
  gid++; stopAllEngineWork(); cancelActiveAnimations();
  ended = null; done = false; local2pDrawOffer = null; reviewCache = null; reviewMode = false; hintArrow = null; threatArrow = null; threatAlertSq = null; premoveQueue = [];
  game.undo();
  if (mode !== "analyze" && mode !== "local2p" && game.turn() !== human && game.history().length) game.undo();
  const len = game.history().length;
  for (const k of liveEvals.keys()) { if (k > len) liveEvals.delete(k); }
  selected = null;
  if (mode === "local2p") {
    flipped = L2P.shouldAutoFlipOnTurn("local2p", ended, game.game_over(), game.turn(), flipped, local2pCfg.autoFlip);
    render();
    return;
  }
  if (isVsBotMode()) replayBotSpeechForCurrentState();
  render();
  if (mode === "analyze") refreshAnalysisMultiPV();
  else { prepareLiveEval(); engineMove(); }
}
function flip() { flipped = !flipped; render(); }
function goStart() {
  viewIdx = 0;
  render();
  if (reviewMode && reviewCache) showReviewMoveCoachBubble();
}
function goLastMove() {
  const n = game.history().length;
  if (reviewMode) {
    viewIdx = n;
    render();
    if (reviewCache) showReviewMoveCoachBubble();
    return;
  }
  goEnd();
}
function goEnd() { reviewMode = false; viewIdx = null; render(); if (mode === "analyze") refreshAnalysisMultiPV(); }
function navBack() {
  const hv = game.history({ verbose: true }), n = hv.length;
  if (!n) return;
  const fromIdx = live() ? n : viewIdx;
  if (fromIdx <= 0) return;
  queueAnimFromMove(hv[fromIdx - 1], true);
  viewIdx = fromIdx - 1;
  render();
  if (reviewMode && reviewCache) showReviewMoveCoachBubble();
}
function navFwd() {
  if (live()) return;
  const hv = game.history({ verbose: true }), n = hv.length;
  const nextIdx = viewIdx + 1;
  if (nextIdx <= n && hv[nextIdx - 1]) queueAnimFromMove(hv[nextIdx - 1], false);
  viewIdx = (nextIdx >= n && !reviewMode) ? null : Math.min(n, nextIdx);
  if (reviewMode && reviewCache && viewIdx > 0) {
    const it = reviewCache.items[viewIdx - 1];
    if (it?.cls?.code === "bril") A.playSound("brilliant");
    else if (it?.cls?.code === "blun") A.playSound("blunder");
  }
  render();
  if (reviewMode && reviewCache) showReviewMoveCoachBubble();
  if (mode === "analyze" && live()) refreshAnalysisMultiPV();
}

function initReplayNextHold() {
  const btn = $("replayNextBtn");
  if (!btn || replayNextHoldBound) return;
  replayNextHoldBound = true;
  let holdTimer = 0;
  let repeatTimer = 0;
  let holding = false;
  let suppressClickUntil = 0;
  let activePointerId = null;

  const canAdvanceMore = () => {
    const n = game.history().length;
    if (live()) return false;
    return (viewIdx || 0) < n;
  };

  const stopHold = () => {
    clearTimeout(holdTimer);
    clearTimeout(repeatTimer);
    holdTimer = 0;
    repeatTimer = 0;
    holding = false;
    activePointerId = null;
    btn.classList.remove("holding");
  };

  const stepFastForward = (stepIdx) => {
    if (!holding || btn.disabled || !canAdvanceMore()) {
      stopHold();
      return;
    }
    navFwd();
    if (!holding || btn.disabled || !canAdvanceMore()) {
      stopHold();
      return;
    }
    const delay = PRO?.getFastForwardDelayMs ? PRO.getFastForwardDelayMs(stepIdx) : Math.max(55, 185 - stepIdx * 16);
    repeatTimer = setTimeout(() => stepFastForward(stepIdx + 1), delay);
  };

  btn.addEventListener("pointerdown", e => {
    if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
    if (btn.disabled || !canAdvanceMore()) return;
    stopHold();
    activePointerId = e.pointerId ?? null;
    if (activePointerId !== null && btn.setPointerCapture) {
      try { btn.setPointerCapture(activePointerId); } catch {}
    }
    holdTimer = setTimeout(() => {
      if (btn.disabled || !canAdvanceMore()) {
        stopHold();
        return;
      }
      holding = true;
      suppressClickUntil = Date.now() + 700;
      btn.classList.add("holding");
      stepFastForward(0);
    }, 260);
  });

  btn.addEventListener("click", e => {
    if (Date.now() <= suppressClickUntil) {
      e.preventDefault();
      e.stopImmediatePropagation();
      suppressClickUntil = 0;
    }
  }, true);

  const onRelease = e => {
    if (activePointerId !== null && e?.pointerId !== undefined && e.pointerId !== activePointerId) return;
    if (holding) suppressClickUntil = Date.now() + 450;
    stopHold();
  };

  btn.addEventListener("pointerup", onRelease);
  btn.addEventListener("pointercancel", onRelease);
  btn.addEventListener("lostpointercapture", onRelease);
  btn.addEventListener("pointerleave", e => {
    if (e.pointerType === "mouse" && !btn.hasPointerCapture?.(e.pointerId)) onRelease(e);
  });
  window.addEventListener("pointerup", onRelease);
  window.addEventListener("pointercancel", onRelease);
}
function closeEnd() { hideEndBanner(); }
setInterval(() => {
  const canTick = PRO?.isClockActiveForMatch
    ? PRO.isClockActiveForMatch({
        tcMinutes: tc.m,
        ended,
        gameOver: game.game_over(),
        plyCount: game.history().length,
        mode,
        onlineStatus: onlineRoom?.status || null
      })
    : Boolean(tc.m && !ended && !game.game_over() && game.history().length >= 2 && mode !== "puzzle" && mode !== "analyze" && (mode !== "online" || onlineRoom?.status === "playing"));
  if (!canTick) return;
  const c = game.turn(); clock[c] = Math.max(0, clock[c] - 100);
  if (clock[c] > 0 && clock[c] <= 10000) {
    if (!lowTimeAlerted[c] && (mode === "online" || mode === "local2p" || c === human)) {
      lowTimeAlerted[c] = true;
      A.playSound("lowTime");
    }
  } else if (clock[c] > 10000) {
    lowTimeAlerted[c] = false;
  }
  if (clock[c] <= 0 && mode !== "online") {
    clock[c] = 0; ended = { loser: c }; if (thinking && engine) engine.postMessage("stop"); thinking = false; multiSearch = null; render(); return;
  }
  drawClocks();
}, 100);

/* ---------- Bot Selection ---------- */
function seg(id, val, fn) {
  const el = $(id); [...el.children].forEach(b => b.classList.toggle("on", String(b.dataset.v) === String(val)));
  el.onclick = e => { const b = e.target.closest("button"); if (!b) return; fn(b.dataset.v); [...el.children].forEach(x => x.classList.toggle("on", x === b)); };
}
function syncNgBotGuide() {
  const b = D.BOTS[selBot];
  const noteEl = $("ngBotNote");
  const isAlien = b?.opening === "alien";
  const isBlindBot = Boolean(b?.blindfold);
  if (noteEl) {
    if (isAlien) {
      noteEl.style.display = "block";
      noteEl.textContent = tr("alienBotHint");
    } else if (isBlindBot) {
      noteEl.style.display = "block";
      noteEl.textContent = `${tr("blindfoldAlwaysTag")} · ${S.blindfoldElo || 2792} Elo`;
    } else {
      noteEl.style.display = "none";
    }
  }
  if ($("ngBlindEloWrap")) $("ngBlindEloWrap").style.display = b?.customElo ? "block" : "none";
}
function openNg() {
  openBotsPage(pending || "play", document.body.classList.contains("ingame") && (mode === "play" || mode === "train"));
}
function askNew(m) {
  pending = m === "train" ? "train" : "play";
  openBotsPage(pending, document.body.classList.contains("ingame") && (mode === "play" || mode === "train"));
}
function startGame() {
  stopPuzzleRushState();
  hideLessonHud();
  botsReturnToGame = false;
  if (pending === "play" && selBot > (S.won || 0)) selBot = S.won || 0;
  const baseBot = D.BOTS[selBot];
  if (baseBot?.blindfold && PRO) {
    bot = PRO.buildBlindfoldBotConfig(baseBot, S.blindfoldElo);
    blindfoldMatch = true;
  } else {
    bot = baseBot;
    blindfoldMatch = Boolean(baseBot?.blindfold);
  }
  tc = D.BOT_TCS[selBotTc] || D.TCS[0]; mode = pending; onlineRoom = null;
  human = selSide === "r" ? (Math.random() < .5 ? "w" : "b") : selSide;
  customStartFen = null;
  $("ng")?.classList.remove("open");
  $("mode").textContent = (mode === "train" ? "Training · " : "Play · ") + bot.n;
  setPanelTab("moves");
  show("game"); newGame();
}

function renderLocal2pTcGroups() {
  const box = $("local2pTcGroups");
  if (!box) return;
  const cats = [
    { key: "casual", lbl: tr("local2pUntimedCat") },
    { key: "bullet", lbl: tr("bullet") },
    { key: "blitz", lbl: tr("blitz") },
    { key: "rapid", lbl: tr("rapid") }
  ];
  box.innerHTML = cats.map(c => {
    const items = D.TCS.map((t, idx) => ({ t, idx })).filter(x => x.t.cat === c.key);
    const colsCls = items.length === 1 ? "cols-1" : items.length === 2 ? "cols-2" : "";
    return `
      <div class="local2p-tc-row">
        <div class="local2p-tc-head"><span>${esc(c.lbl)}</span></div>
        <div class="local2p-tc-btns ${colsCls}">
          ${items.map(x => `<button type="button" class="local2p-tc-btn${local2pCfg.tcIdx === x.idx ? " on" : ""}" data-l2ptc="${x.idx}">${esc(x.t.id === "none" ? tr("local2pUntimedCat") : x.t.n)}</button>`).join("")}
        </div>
      </div>`;
  }).join("");
  box.onclick = e => {
    const b = e.target.closest("[data-l2ptc]");
    if (!b) return;
    local2pCfg.tcIdx = +b.dataset.l2ptc;
    [...box.querySelectorAll(".local2p-tc-btn")].forEach(x => x.classList.toggle("on", x === b));
  };
}

function openLocal2pModal() {
  const l = lang();
  const defs = L2P.defaultNames(l);
  if ($("local2pWhiteInp")) {
    $("local2pWhiteInp").placeholder = defs.whiteName;
    if (!$("local2pWhiteInp").value.trim()) $("local2pWhiteInp").value = "";
  }
  if ($("local2pBlackInp")) {
    $("local2pBlackInp").placeholder = defs.blackName;
    if (!$("local2pBlackInp").value.trim()) $("local2pBlackInp").value = "";
  }
  renderLocal2pTcGroups();
  if ($("local2pAutoFlipSeg")) seg("local2pAutoFlipSeg", local2pCfg.autoFlip ? "1" : "0", v => { local2pCfg.autoFlip = (v === "1"); });
  $("local2pOv")?.classList.add("open");
}

function swapLocal2pInputs() {
  const wEl = $("local2pWhiteInp"), bEl = $("local2pBlackInp");
  if (!wEl || !bEl) return;
  const tmp = wEl.value;
  wEl.value = bEl.value;
  bEl.value = tmp;
}

function launchLocal2PMatch(cfg) {
  stopPuzzleRushState();
  hideLessonHud();
  setZenMode(false);
  gid++; stopAllEngineWork(); cancelActiveAnimations();
  clearTimeout(local2pFlipTimer); local2pFlipTimer = 0;
  local2pDrawOffer = null;
  lowTimeAlerted = { w: false, b: false };
  local2pCfg = {
    ...L2P.normalizeNames(cfg.whiteName, cfg.blackName, lang()),
    tcIdx: Number.isInteger(cfg.tcIdx) ? cfg.tcIdx : 0,
    autoFlip: cfg.autoFlip !== undefined ? Boolean(cfg.autoFlip) : Boolean(local2pCfg.autoFlip)
  };
  mode = "local2p"; onlineRoom = null; bot = D.BOTS[3];
  tc = D.TCS[local2pCfg.tcIdx] || D.TCS[0];
  human = "w";
  blindfoldMatch = false;
  hintArrow = null; threatArrow = null; threatAlertSq = null; premoveQueue = [];
  reviewCache = null; reviewMode = false; preHumanEval = null; liveEvals.clear();
  userArrows = []; userHighlights.clear();
  if (cfg.customFen && game.load(cfg.customFen)) {
    customStartFen = game.fen();
  } else {
    game.reset();
    customStartFen = null;
  }
  flipped = L2P.shouldAutoFlipOnTurn("local2p", null, false, game.turn(), false, local2pCfg.autoFlip);
  selected = null; ended = null; done = false; viewIdx = null;
  clock = { w: tc.m * 60000, b: tc.m * 60000 }; evalTxt = "+0.0"; $("evfill").style.height = "50%";
  hideEndBanner(); hideCoachBubble(); hideBotBubble(); $("local2pOv")?.classList.remove("open");
  const modeTags = [
    tr("local2pModeHeader"),
    tc.id === "none" ? tr("local2pUntimedCat") : tc.n
  ].filter(Boolean).join(" · ");
  $("mode").textContent = modeTags;
  pill("on", tr("local2pPill"));
  setPanelTab("moves");
  show("game");
  render();
}

function startLocal2PGame() {
  const wVal = $("local2pWhiteInp")?.value ?? "";
  const bVal = $("local2pBlackInp")?.value ?? "";
  launchLocal2PMatch({
    whiteName: wVal,
    blackName: bVal,
    tcIdx: local2pCfg.tcIdx,
    autoFlip: local2pCfg.autoFlip
  });
}

function rematchLocal2P() {
  const swapped = L2P.swapNames(local2pCfg, lang());
  launchLocal2PMatch({
    ...swapped,
    tcIdx: local2pCfg.tcIdx,
    autoFlip: local2pCfg.autoFlip
  });
}
function practiceLab() {
  stopPuzzleRushState();
  hideLessonHud();
  blindfoldMatch = false;
  customStartFen = null;
  const op = (D.OPENING_EXPLORER || []).find(x => x.id === currentLab) || D.OPENING_EXPLORER[0];
  unlockBadge("alien_fan");
  recordQuestProgress("practice_open", 1);
  bot = (op.id === "alien" || op.id === "martian")
    ? (D.BOTS.find(b => b.opening === "alien") || D.BOTS[4])
    : D.BOTS[3];
  tc = D.TCS[0];
  mode = "train";
  onlineRoom = null;
  human = op.side || "w";
  flipped = human === "b";
  gid++; stopAllEngineWork();
  hintArrow = null; threatArrow = null; premoveQueue = []; reviewCache = null; reviewMode = false; preHumanEval = null; liveEvals.clear();
  userArrows = []; userHighlights.clear();
  game.reset();
  const upto = labStep > 0 ? labStep : op.moves.length;
  for (let i = 0; i < upto; i++) game.move(op.moves[i]);
  selected = null; ended = null; done = false; viewIdx = null;
  clock = { w: 0, b: 0 }; evalTxt = "+0.0"; $("evfill").style.height = "50%";
  hideEndBanner();
  botSpeechMuted = false;
  showBotSpeech("start");
  $("mode").textContent = (lang() === "ar" ? "تدريب: " : "Practice: ") + (lang() === "ar" ? op.nameAr : op.nameEn);
  setPanelTab("moves");
  show("game");
  render();
  prepareLiveEval();
  engineMove();
  toast(lang() === "ar" ? "أكمل اللعب من هذا الافتتاح ضد Stockfish!" : "Continue playing this line vs Stockfish!");
}

/* ---------- Daily Puzzles, Tactical Drills & Puzzle Rush ---------- */
function stopPuzzleRushState() {
  rushActive = false;
  if (rushTimer) { clearInterval(rushTimer); rushTimer = 0; }
  if ($("rushHud")) $("rushHud").style.display = "none";
}

function renderRushHud() {
  if (!$("rushHud")) return;
  $("rushHud").style.display = rushActive ? "grid" : "none";
  if (!rushActive) return;
  $("rushScoreVal").textContent = rushScore;
  $("rushComboVal").textContent = "x" + Math.max(1, rushCombo);
  const full = Math.max(0, rushLives), empty = Math.max(0, 3 - full);
  $("rushLivesVal").innerHTML = `<span class="rush-hearts">${D.ICONS.heart.repeat(full)}${D.ICONS.heartOff.repeat(empty)}</span>`;
  if (rushMode === "surv") {
    $("rushTimerVal").textContent = "∞";
  } else {
    const ms = Math.max(0, rushEndsAt - Date.now());
    const sec = Math.ceil(ms / 1000);
    $("rushTimerVal").textContent = Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
  }
}

function openRushModal() {
  const l = lang();
  $("rushBestGrid").innerHTML = [
    [l === "ar" ? "الأفضل (3د)" : "Best 3m", S.rushBest3 || 0],
    [l === "ar" ? "الأفضل (5د)" : "Best 5m", S.rushBest5 || 0],
    [l === "ar" ? "البقاء" : "Survival", S.rushBestSurv || 0]
  ].map(([k, v]) => `<div class="prof-stat"><small>${k}</small><b>${v}</b></div>`).join("");
  seg("rushModeSeg", rushMode, v => rushMode = v);
  $("rushOv").classList.add("open");
}

function buildRushQueue() {
  const indexed = PUZZLES.map((p, i) => ({ i, e: p.elo || 1000 }));
  indexed.sort((a, b) => a.e - b.e);
  const out = [];
  for (let start = 0; start < indexed.length; start += 6) {
    const chunk = indexed.slice(start, start + 6);
    for (let k = chunk.length - 1; k > 0; k--) {
      const r = Math.floor(Math.random() * (k + 1));
      [chunk[k], chunk[r]] = [chunk[r], chunk[k]];
    }
    out.push(...chunk.map(x => x.i));
  }
  return out;
}

function startPuzzleRush() {
  stopPuzzleRushState();
  hideLessonHud();
  blindfoldMatch = false;
  customStartFen = null;
  $("rushOv").classList.remove("open");
  mode = "puzzle"; onlineRoom = null; tc = D.TCS[0]; isDailyPuz = false;
  rushActive = true;
  rushScore = 0;
  rushCombo = 0;
  rushLives = 3;
  rushQueue = buildRushQueue();
  rushPtr = 0;
  rushEndsAt = rushMode === "3m" ? Date.now() + 180000 : rushMode === "5m" ? Date.now() + 300000 : 0;
  setPanelTab("moves");
  hideEndBanner();
  loadPuzzle(rushQueue[0] ?? 0, false);
  renderPuzzleCats();
  renderRushHud();
  show("game");
  if (rushMode !== "surv") {
    rushTimer = setInterval(() => {
      if (!rushActive) { clearInterval(rushTimer); rushTimer = 0; return; }
      renderRushHud();
      if (Date.now() >= rushEndsAt) endPuzzleRush(lang() === "ar" ? "انتهى الوقت!" : "Time's Up!");
    }, 150);
  }
}

function endPuzzleRush(reasonText) {
  if (!rushActive) return;
  rushActive = false;
  if (rushTimer) { clearInterval(rushTimer); rushTimer = 0; }
  const modeKey = rushMode === "3m" ? "rushBest3" : rushMode === "5m" ? "rushBest5" : "rushBestSurv";
  const prevBest = S[modeKey] || 0;
  const isNewRecord = rushScore > prevBest;
  if (isNewRecord) S[modeKey] = rushScore;
  const xpGain = Math.max(10, rushScore * 6);
  S.leagueXp = Math.min(1000000, (S.leagueXp || 0) + xpGain);
  save();
  recordQuestProgress("play_rush", 1);
  if (rushScore >= 10) unlockBadge("rush_10");
  if (rushScore >= 20) unlockBadge("rush_20");
  renderRushHud();
  if (rushScore >= 5) {
    A.playSound("endWin");
    launchConfetti();
  } else {
    A.playSound("endLose");
  }
  const summary = `${reasonText} · Score ${rushScore} (${isNewRecord ? "New Best!" : "Best: " + (S[modeKey] || 0)}) · +${xpGain} XP`;
  showEndBanner({ score: rushScore >= 5 ? 1 : 0, t: summary }, summary);
  $("endBannerTitle").textContent = `Puzzle Rush: ${rushScore}`;
  $("endBannerPill").textContent = isNewRecord ? "NEW RECORD" : "RUSH OVER";
  $("endRevBtnBig").style.display = "none";
  $("endNewMatchBtn").textContent = lang() === "ar" ? "أعد السباق" : "Play Rush Again";
  updateDynamicIsland();
}

function getPuzzleKey(p) {
  if (!p) return "";
  if (typeof D.puzzleKey === "function") return D.puzzleKey(p);
  return String(p.fen || "").split(" ").slice(0, 2).join(" ");
}
function cleanPuzzleTitle(title) {
  return String(title || "").replace(/\s*#\d+\s*$/g, "").trim();
}
function savePuzzleProgress() {
  try { localStorage.setItem(PUZ_PROG_KEY, JSON.stringify(puzProg)); } catch {}
}
function getPuzzlePool(cat = puzCat) {
  return PUZZLES.map((p, i) => ({ p, i })).filter(x => cat === "all" || x.p.cat === cat);
}
function getResumePuzzleIndex(cat = puzCat) {
  const pool = getPuzzlePool(cat);
  if (!pool.length) return 0;
  const savedIdx = Number(puzProg.idxByCat?.[cat]);
  if (Number.isInteger(savedIdx) && pool.some(x => x.i === savedIdx)) {
    return savedIdx;
  }
  const solvedSet = new Set(puzProg.solved || []);
  const firstUnsolved = pool.find(x => !solvedSet.has(getPuzzleKey(x.p)));
  return firstUnsolved ? firstUnsolved.i : pool[0].i;
}
function recordPuzzleCursor(cat, idx) {
  if (!PUZ_VALID_CATS.includes(cat)) cat = "all";
  puzProg.cat = cat;
  if (!puzProg.idxByCat || typeof puzProg.idxByCat !== "object") puzProg.idxByCat = {};
  puzProg.idxByCat[cat] = idx;
  savePuzzleProgress();
}
function markPuzzleSolvedKey(p) {
  const key = getPuzzleKey(p);
  if (!key) return;
  if (!Array.isArray(puzProg.solved)) puzProg.solved = [];
  if (!puzProg.solved.includes(key)) {
    puzProg.solved.push(key);
    if (puzProg.solved.length > 3000) puzProg.solved = puzProg.solved.slice(-3000);
  }
  savePuzzleProgress();
}
function updatePuzzleProgressMeta() {
  const el = $("puzProgMeta");
  if (!el) return;
  if (mode !== "puzzle" || rushActive) { el.textContent = ""; return; }
  const isAr = lang() === "ar";
  if (isDailyPuz) {
    const streak = S.puzStreak || 0;
    el.textContent = isAr ? `يومي · السلسلة ${streak}` : `Daily · Streak ${streak}`;
    return;
  }
  const pool = getPuzzlePool(puzCat);
  const pos = Math.max(0, pool.findIndex(x => x.i === puzIdx));
  const solvedSet = new Set(puzProg.solved || []);
  const solvedCount = pool.reduce((acc, x) => acc + (solvedSet.has(getPuzzleKey(x.p)) ? 1 : 0), 0);
  el.textContent = isAr
    ? `${pos + 1} / ${pool.length} · تم حل ${solvedCount}`
    : `${pos + 1} / ${pool.length} · ${solvedCount} solved`;
}

function goPuzzles(daily = false) {
  stopPuzzleRushState();
  hideLessonHud();
  blindfoldMatch = false;
  customStartFen = null;
  mode = "puzzle"; onlineRoom = null; tc = D.TCS[0];
  setPanelTab("moves");
  isDailyPuz = Boolean(daily);
  if (daily) {
    loadPuzzle(D.getDailyPuzzleIndex(PUZZLES), true);
  } else {
    puzCat = PUZ_VALID_CATS.includes(puzProg.cat) ? puzProg.cat : "all";
    loadPuzzle(getResumePuzzleIndex(puzCat), false);
  }
  renderPuzzleCats();
  show("game");
}
function renderPuzzleCats() {
  const bar = $("puzCatsBar");
  if (!bar) return;
  const isAr = lang() === "ar";
  const cats = isAr
    ? [["daily", "اليومي"], ["all", "الكل"], ["mate", "كش مات"], ["fork", "شوكة"], ["pin", "ربط"], ["gambit", "جامبيت"], ["endgame", "نهايات"]]
    : [["daily", "Daily"], ["all", "All"], ["mate", "Checkmate"], ["fork", "Forks"], ["pin", "Pins"], ["gambit", "Gambits"], ["endgame", "Endgame"]];
  bar.innerHTML = cats.map(([k, lbl]) => {
    const active = (k === "daily" && isDailyPuz) || (!isDailyPuz && puzCat === k);
    return `<button type="button" role="tab" aria-selected="${active}" class="puz-cat ${active ? "on" : ""}" data-c="${k}">${lbl}</button>`;
  }).join("");
  const activeBtn = bar.querySelector(".puz-cat.on");
  if (activeBtn && typeof activeBtn.scrollIntoView === "function") {
    try { activeBtn.scrollIntoView({ behavior: "smooth", inline: "nearest", block: "nearest" }); } catch {}
  }
  bar.onclick = e => {
    const b = e.target.closest(".puz-cat"); if (!b) return;
    stopPuzzleRushState();
    const c = b.dataset.c;
    if (c === "daily") {
      isDailyPuz = true;
      loadPuzzle(D.getDailyPuzzleIndex(PUZZLES), true);
    } else {
      isDailyPuz = false;
      puzCat = c;
      loadPuzzle(getResumePuzzleIndex(c), false);
    }
    renderPuzzleCats();
  };
  updatePuzzleProgressMeta();
}
function buildPuzzleCoachMessage(p, stage = "start", mvHint = null) {
  const c = getCoach();
  const isAr = lang() === "ar";
  if (!p) return "";
  let expectedMv = mvHint;
  if (!expectedMv && p.sol?.[puzStep]) {
    try { expectedMv = new Chess(game.fen()).move(p.sol[puzStep]); } catch {}
  }
  const isMateMove = Boolean(expectedMv?.san?.includes("#"));
  const isCheckMove = Boolean(expectedMv?.san?.includes("+")) || isMateMove;
  const isCaptureMove = Boolean(expectedMv?.captured || expectedMv?.san?.includes("x"));
  const isPromoMove = Boolean(expectedMv?.promotion || expectedMv?.san?.includes("="));

  if (BOT_CHAT?.getPuzzleCoachDialogue) {
    return BOT_CHAT.getPuzzleCoachDialogue({
      coachId: c.id,
      cat: p.cat || "mate",
      stage,
      mvMeta: expectedMv ? {
        piece: expectedMv.piece,
        from: expectedMv.from,
        to: expectedMv.to,
        isCheck: isCheckMove,
        isCapture: isCaptureMove,
        isMate: isMateMove,
        isPromo: isPromoMove
      } : null,
      puzzleTitle: p.t || "",
      lang: isAr ? "ar" : "en",
      stepSeed: puzStep + (puzFailed ? 7 : 0)
    });
  }

  return isAr
    ? `ابحث عن النقلة الإجبارية الأقوى في "${p.t}".`
    : `Scan forcing checks and captures in "${p.t}".`;
}

function showPuzzleCoachBubble(stage = "start", mvHint = null) {
  if (mode !== "puzzle" || rushActive) return;
  const p = PUZZLES[puzIdx];
  if (!p) return;
  const c = getCoach();
  const text = buildPuzzleCoachMessage(p, stage, mvHint);
  const acts = [];
  if (puzSolved) {
    acts.push({ label: tr("nextPuzzleBtn"), fn: () => nextPuzzle() });
  } else {
    acts.push({ label: tr("hint"), fn: () => askHint() });
    acts.push({ label: tr("puzzleCoachBtn"), fn: () => askPuzzleCoachAI() });
    if (puzFailed) acts.push({ label: tr("puzzleSolutionBtn"), fn: () => revealPuzzleSolution() });
  }
  showCoachBubble(text, acts, "stockfish", c.id);
}

function askPuzzleCoachAI() {
  if (mode !== "puzzle" || rushActive) return;
  const p = PUZZLES[puzIdx];
  if (!p) return;
  const c = getCoach();
  const localMsg = buildPuzzleCoachMessage(p, "deep");
  const acts = [
    { label: tr("hint"), fn: () => askHint() },
    { label: tr("puzzleCoachBtn"), fn: () => askPuzzleCoachAI() }
  ];
  if (puzFailed) acts.push({ label: tr("puzzleSolutionBtn"), fn: () => revealPuzzleSolution() });
  showCoachBubble(localMsg, acts, "stockfish", c.id, false);
}

function loadPuzzle(idx, dailyFlag = isDailyPuz) {
  isDailyPuz = dailyFlag;
  puzIdx = ((idx % PUZZLES.length) + PUZZLES.length) % PUZZLES.length;
  const p = PUZZLES[puzIdx];
  gid++; clearCoachEval(); if (thinking && engine) engine.postMessage("stop");
  thinking = false; multiSearch = null; hintPending = false; hintArrow = null; threatArrow = null; premoveQueue = []; reviewCache = null; reviewMode = false; liveEvals.clear();
  userArrows = []; userHighlights.clear();
  game.load(p.fen); human = game.turn(); flipped = human === "b";
  selected = null; ended = null; done = false; viewIdx = null; puzStep = 0; puzSolved = false; puzFailed = false;
  hideBotBubble();
  if (rushActive) hideCoachBubble();
  $("mode").textContent = (rushActive ? "Puzzle Rush · " : (isDailyPuz ? "Daily · " : "Puzzle · ")) + cleanPuzzleTitle(p.t);
  pill("on", `Elo ${p.elo}`); $("evfill").style.height = "50%";
  if (!rushActive && !isDailyPuz) {
    recordPuzzleCursor(puzCat, puzIdx);
  }
  if (!rushActive) {
    if ($("endRevBtnBig")) $("endRevBtnBig").style.display = "flex";
    $("endNewMatchBtn").textContent = tr("newMatch");
  }
  renderRushHud();
  render();
  document.body.classList.toggle("puzzle-mode", document.body.classList.contains("ingame") && mode === "puzzle");
  updatePuzzleProgressMeta();
  if (!rushActive) showPuzzleCoachBubble("start");
}
function nextPuzzle() {
  if (rushActive) {
    rushPtr = (rushPtr + 1) % rushQueue.length;
    loadPuzzle(rushQueue[rushPtr], false);
    return;
  }
  isDailyPuz = false;
  const pool = getPuzzlePool(puzCat);
  if (!pool.length) return;
  const pos = pool.findIndex(x => x.i === puzIdx);
  const solvedSet = new Set(puzProg.solved || []);
  let nextIdx = pool[(pos + 1) % pool.length]?.i ?? ((puzIdx + 1) % PUZZLES.length);
  // Advance past any already-solved puzzle when wrapping so player stays on fresh tactics
  for (let step = 1; step <= pool.length; step++) {
    const cand = pool[(Math.max(0, pos) + step) % pool.length];
    if (cand && !solvedSet.has(getPuzzleKey(cand.p))) {
      nextIdx = cand.i;
      break;
    }
  }
  loadPuzzle(nextIdx, false);
  renderPuzzleCats();
}
function completePuzzleSolve() {
  puzSolved = true;
  recordQuestProgress("solve_puz", 1);
  if (rushActive) {
    rushScore++;
    rushCombo++;
    S.leagueXp = Math.min(1000000, (S.leagueXp || 0) + 5);
    save(false);
    A.playSound("brilliant");
    renderRushHud();
    render();
    setTimeout(() => { if (rushActive) nextPuzzle(); }, 280);
    return;
  }
  const curP = PUZZLES[puzIdx];
  markPuzzleSolvedKey(curP);
  if (!isDailyPuz) {
    const pool = getPuzzlePool(puzCat);
    const pos = pool.findIndex(x => x.i === puzIdx);
    const solvedSet = new Set(puzProg.solved || []);
    let upcoming = pool[(Math.max(0, pos) + 1) % pool.length]?.i ?? puzIdx;
    for (let step = 1; step <= pool.length; step++) {
      const cand = pool[(Math.max(0, pos) + step) % pool.length];
      if (cand && !solvedSet.has(getPuzzleKey(cand.p))) { upcoming = cand.i; break; }
    }
    recordPuzzleCursor(puzCat, upcoming);
  }
  S.puzElo = (S.puzElo || 800) + 18;
  const today = todayKey();
  if (isDailyPuz && S.lastDailyDate !== today) {
    S.puzStreak = (S.puzStreak || 0) + 1;
    S.lastDailyDate = today;
    if (S.puzStreak >= 3) unlockBadge("daily_3");
    toast(lang() === "ar" ? `تم حل لغز اليوم! السلسلة: ${S.puzStreak} (+18 Elo)` : `Daily Solved! Streak: ${S.puzStreak} (+18 Elo)`);
  } else {
    toast(lang() === "ar" ? "أحسنت! +18 نقطة ألغاز" : "Solved! +18 Puzzle Elo");
  }
  save();
  updatePuzzleProgressMeta();
  A.playSound("endWin");
  showPuzzleCoachBubble("solved");
  render();
  if (S.autoNextPuz) {
    const myGid = gid;
    setTimeout(() => { if (myGid === gid && mode === "puzzle" && !rushActive && puzSolved) nextPuzzle(); }, 850);
  }
}

function toggleAutoNextPuzzle() {
  S.autoNextPuz = !S.autoNextPuz;
  save(false);
  updateToolbar();
  toast(lang() === "ar"
    ? (S.autoNextPuz ? "تم تفعيل الانتقال التلقائي للألغاز" : "تم إيقاف الانتقال التلقائي")
    : (S.autoNextPuz ? "Auto-Next enabled" : "Auto-Next disabled"), 1400);
}
function retryPuzzleAttempt() {
  if (mode !== "puzzle" || rushActive) return;
  loadPuzzle(puzIdx, isDailyPuz);
}

function revealPuzzleSolution() {
  if (mode !== "puzzle") return;
  const p = PUZZLES[puzIdx];
  const expectedSan = p?.sol?.[puzStep];
  if (!expectedSan) return;
  const tmp = new Chess(game.fen());
  const mv = tmp.move(expectedSan);
  if (mv) {
    hintArrow = { from: mv.from, to: mv.to };
    if (!rushActive) showPuzzleCoachBubble("hint", mv);
    toast(`${tr("puzzleSolutionBtn")}: ${mv.san}`, 2600);
    render();
  }
}

function handlePuzzleMove(from, to, promotion) {
  if (puzSolved) return;
  const p = PUZZLES[puzIdx], expectedSan = p.sol[puzStep], snap = game.fen();
  const m = game.move({ from, to, promotion }); selected = null; hintArrow = null; threatArrow = null;
  if (!m) { skipNextAnim = false; render(); return; }
  skipNextAnim = false;
  const clean = s => s.replace(/[+#]/g, "");
  if (clean(m.san) === clean(expectedSan) || m.san === expectedSan) {
    A.soundForMove(m, game.in_check()); puzFailed = false; puzStep++;
    if (puzStep >= p.sol.length) { completePuzzleSolve(); return; }
    render();
    const myGid = gid;
    setTimeout(() => {
      if (myGid !== gid || mode !== "puzzle") return;
      const reply = p.sol[puzStep];
      if (reply) {
        const r = game.move(reply); if (r) A.soundForMove(r, game.in_check()); puzStep++;
        if (puzStep >= p.sol.length) completePuzzleSolve();
        else {
          if (!rushActive) showPuzzleCoachBubble("progress");
          render();
        }
      }
    }, rushActive ? 220 : 380);
  } else {
    A.playSound("error"); puzFailed = true;
    if (rushActive) {
      rushLives = Math.max(0, rushLives - 1);
      rushCombo = 0;
      game.load(snap);
      renderRushHud();
      render();
      if (rushLives <= 0) {
        endPuzzleRush(lang() === "ar" ? "نفدت الأرواح الثلاث!" : "3 Strikes!");
      }
      return;
    }
    S.puzElo = Math.max(400, (S.puzElo || 800) - 8); save();
    game.load(snap);
    showPuzzleCoachBubble("wrong");
    render();
  }
}

/* ---------- Real Stockfish Game Review + Chikaru Okamura Analysis ---------- */
function classifyMove(cpLoss, matchedBest, isSacrifice, isGreat = false, isBook = false, isMiss = false, isTricky = false) {
  if (isBook && cpLoss <= 35) return { code: "book", label: "Book", sym: "B", cls: "b-book" };
  if (isSacrifice && cpLoss <= 25) return { code: "bril", label: "Brilliant", sym: "!!", cls: "b-bril" };
  if (isGreat && cpLoss <= 12) return { code: "great", label: "Great", sym: "!", cls: "b-great" };
  if (matchedBest || cpLoss <= 12) return { code: "best", label: "Best", sym: "★", cls: "b-best" };
  if (isTricky && cpLoss > 12 && cpLoss <= 175) return { code: "tricky", label: "Tricky", sym: "!?", cls: "b-tricky" };
  if (cpLoss <= 35) return { code: "exc", label: "Excellent", sym: "+", cls: "b-exc" };
  if (cpLoss <= 75) return { code: "good", label: "Good", sym: "✓", cls: "b-good" };
  if (isMiss && cpLoss <= 340) return { code: "miss", label: "Miss", sym: "✕", cls: "b-miss" };
  if (cpLoss <= 150) return { code: "inac", label: "Inaccuracy", sym: "?!", cls: "b-inac" };
  if (cpLoss <= 300) return { code: "mist", label: "Mistake", sym: "?", cls: "b-mist" };
  return { code: "blun", label: "Blunder", sym: "??", cls: "b-blun" };
}
function evalToWhiteCp(score, turn) {
  if (!score) return 0;
  let cp = score.type === "mate" ? (score.val > 0 ? 10000 : -10000) : score.val;
  if (turn === "b") cp = -cp; return cp;
}
function formatWhiteScore(score, turn, cpWhite) {
  if (score && score.type === "mate") { const s = (turn === "b" ? -score.val : score.val); return (s > 0 ? "+" : "-") + "M" + Math.abs(score.val); }
  return (cpWhite >= 0 ? "+" : "") + (cpWhite / 100).toFixed(1);
}
function analyzePosition(fen, movetime = 155) {
  return new Promise(resolve => {
    revActive.curScore = null; revActive.multi = new Map(); revActive.resolvePos = resolve;
    engine.postMessage("position fen " + fen); engine.postMessage("go movetime " + movetime);
  });
}
function openAnalysis() {
  const hv = game.history({ verbose: true }), key = hv.map(m => m.san).join(" ");
  $("revOv").classList.add("open");
  if (hv.length && reviewCache && reviewCache.key === key) {
    renderReviewUI(reviewCache);
    if ($("revInspectBtn")) $("revInspectBtn").style.display = "inline-flex";
    if (!reviewCache.coachText || reviewCache.coachLang !== lang()) {
      askAtlasReview();
    } else {
      showReviewCoachBubble(reviewCache.coachText, reviewCache.coachSource || "stockfish");
    }
    return;
  }
  if ($("revCoachBubble")) $("revCoachBubble").classList.remove("on");
  if ($("revInspectBtn")) $("revInspectBtn").style.display = "none";
  runAnalysis(false);
}
async function runAnalysis(force) {
  const hv = game.history({ verbose: true }), key = hv.map(m => m.san).join(" ");
  if (!hv.length) {
    $("revOut").textContent = lang() === "ar" ? "العب نقلة واحدة على الأقل لمراجعة المباراة." : "Play at least one move to review the game.";
    $("revProgWrap").style.display = "none"; $("revAcc").style.display = "none"; $("revChart").style.display = "none"; $("revStats").innerHTML = ""; $("revList").innerHTML = "";
    $("revCoachBubble")?.classList.remove("on");
    if ($("revInspectBtn")) $("revInspectBtn").style.display = "none";
    return;
  }
  if (!force && reviewCache && reviewCache.key === key) {
    renderReviewUI(reviewCache);
    if ($("revInspectBtn")) $("revInspectBtn").style.display = "inline-flex";
    if (!reviewCache.coachText || reviewCache.coachLang !== lang()) askAtlasReview();
    else showReviewCoachBubble(reviewCache.coachText, reviewCache.coachSource || "stockfish");
    return;
  }
  if (!engine || !ready) {
    $("revOut").textContent = lang() === "ar" ? "نظام المراجعة المحلي غير جاهز بعد." : "Local review engine is offline or still loading.";
    $("revProgWrap").style.display = "none";
    return;
  }
  if (revActive) return;
  clearCoachEval();
  if (thinking) { engine.postMessage("stop"); thinking = false; multiSearch = null; }

  const c = customStartFen ? new Chess(customStartFen) : new Chess(); const fens = [c.fen()], turns = [c.turn()];
  for (const m of hv) { c.move(m.san); fens.push(c.fen()); turns.push(c.turn()); }
  $("revProgWrap").style.display = "block"; $("revProg").style.width = "0%";
  $("revAcc").style.display = "none"; $("revChart").style.display = "none"; $("revStats").innerHTML = ""; $("revList").innerHTML = ""; $("reanalyzeBtn").disabled = true;
  $("revCoachBubble")?.classList.remove("on");
  if ($("revInspectBtn")) $("revInspectBtn").style.display = "none";

  engine.postMessage("setoption name UCI_LimitStrength value false");
  engine.postMessage("setoption name Skill Level value 20");
  engine.postMessage("setoption name MultiPV value 2");

  const perPosMs = fens.length > 75 ? 115 : 155;
  revActive = { curScore: null, multi: new Map(), resolvePos: null };
  const posResults = [];
  try {
    for (let i = 0; i < fens.length; i++) {
      $("revOut").textContent = lang() === "ar"
        ? `جاري مراجعة الموقف ${i + 1} من ${fens.length}…`
        : `Reviewing position ${i + 1} of ${fens.length}…`;
      $("revProg").style.width = Math.round(((i + 1) / fens.length) * 100) + "%";
      posResults.push(await analyzePosition(fens[i], perPosMs));
    }
  } finally {
    revActive = null;
    engine.postMessage("setoption name MultiPV value 1");
    $("reanalyzeBtn").disabled = false;
  }

  const items = []; let sumAccW = 0, cntW = 0, sumAccB = 0, cntB = 0;
  const counts = { book: 0, bril: 0, great: 0, best: 0, exc: 0, good: 0, tricky: 0, inac: 0, mist: 0, miss: 0, blun: 0 };
  const sansHistory = [];
  for (let i = 0; i < hv.length; i++) {
    const mv = hv[i], beforeCp = evalToWhiteCp(posResults[i].score, turns[i]), afterCp = evalToWhiteCp(posResults[i + 1].score, turns[i + 1]);
    sansHistory.push(mv.san);
    const bestMove = posResults[i].best, playedUci = mv.from + mv.to + (mv.promotion || ""), matched = bestMove === playedUci;
    let bestSan = null;
    if (bestMove) { const tmp = new Chess(fens[i]); const bm = tmp.move({ from: bestMove.slice(0, 2), to: bestMove.slice(2, 4), promotion: bestMove[4] }); if (bm) bestSan = bm.san; }
    let pvLineSan = bestSan || "";
    if (posResults[i].pvUci?.length) {
      try {
        const pvSim = new Chess(fens[i]);
        const sanParts = [];
        for (const u of posResults[i].pvUci.slice(0, 4)) {
          const pm = pvSim.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
          if (!pm) break;
          sanParts.push(pm.san);
        }
        if (sanParts.length) pvLineSan = sanParts.join(" ");
      } catch {}
    }
    let secondGapCp = 0;
    if (posResults[i].secondScore) {
      const secWhiteCp = evalToWhiteCp(posResults[i].secondScore, turns[i]);
      const moverBest = mv.color === "w" ? beforeCp : -beforeCp;
      const moverSec = mv.color === "w" ? secWhiteCp : -secWhiteCp;
      secondGapCp = Math.max(0, moverBest - moverSec);
    }
    let oppThreatSan = "";
    const oppBestUci = posResults[i + 1]?.best;
    if (oppBestUci) {
      try {
        const thSim = new Chess(fens[i + 1]);
        const tm = thSim.move({ from: oppBestUci.slice(0, 2), to: oppBestUci.slice(2, 4), promotion: oppBestUci[4] });
        if (tm) oppThreatSan = tm.san;
      } catch {}
    }
    let hungPieces = [];
    try { hungPieces = findUndefendedPieces(new Chess(fens[i + 1]), mv.color); } catch {}
    const moverBefore = mv.color === "w" ? beforeCp : -beforeCp, moverAfter = mv.color === "w" ? afterCp : -afterCp;
    const cpLoss = matched ? 0 : Math.max(0, moverBefore - moverAfter);
    const isBook = D.isBookLine(sansHistory) && cpLoss <= 35;
    const isSac = !isBook && isPieceSacrifice(fens[i], mv, moverBefore, moverAfter, cpLoss, matched);
    const isGreat = !isBook && !isSac && cpLoss <= 12 && (
      mv.san.includes("#") ||
      (secondGapCp >= 160 && moverAfter >= -20) ||
      (moverBefore <= -80 && moverAfter >= -20) ||
      (moverBefore >= -40 && moverBefore <= 120 && moverAfter >= 220)
    );
    const isMiss = !isBook && !matched && !mv.san.includes("#") && (
      (moverBefore >= 180 && moverAfter <= 95 && cpLoss >= 120) ||
      (moverBefore >= 300 && cpLoss >= 200)
    );
    const oppElo = (mode === "play" || mode === "train") ? (bot?.e || S.elo || 1200) : (S.elo || 1200);
    const isTricky = !isBook && !isSac && !isGreat && !isMiss && PRO?.isTrickyMove
      ? PRO.isTrickyMove({ prevFen: fens[i], mv, moverBefore, moverAfter, cpLoss, matched, isBook, isSacrifice: isSac, isMiss, oppElo, ChessCtor: Chess })
      : false;
    const cls = classifyMove(cpLoss, matched, isSac, isGreat, isBook, isMiss, isTricky); counts[cls.code]++;
    const acc = Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * Math.min(cpLoss, 1000)) - 3.1669));
    if (mv.color === "w") { sumAccW += acc; cntW++; } else { sumAccB += acc; cntB++; }
    items.push({
      ply: i + 1,
      moveNum: Math.floor(i / 2) + 1,
      color: mv.color,
      san: mv.san,
      beforeEvalStr: formatWhiteScore(posResults[i].score, turns[i], beforeCp),
      evalAfter: afterCp,
      evalStr: formatWhiteScore(posResults[i + 1].score, turns[i + 1], afterCp),
      cpLoss: Math.round(cpLoss),
      bestMove,
      bestSan,
      pvLineSan,
      oppThreatSan,
      hungPieces,
      secondGapCp: Math.round(secondGapCp),
      cls
    });
  }
  reviewCache = { key, items, accW: cntW ? Math.round(sumAccW / cntW) : 100, accB: cntB ? Math.round(sumAccB / cntB) : 100, counts };
  if (mode !== "local2p") {
    recordQuestProgress("review_game", 1);
    const myAcc = human === "w" ? reviewCache.accW : reviewCache.accB;
    if (myAcc >= 85 && hv.length >= 10) unlockBadge("zero_blunder");
  }
  renderReviewUI(reviewCache);
  if ($("revInspectBtn")) $("revInspectBtn").style.display = "inline-flex";
  askAtlasReview();
}

function buildEvalGraphSvg(chartEl, rev, curPly) {
  const w = 320, mid = 39, n = rev.items.length;
  const pts = rev.items.map((it, idx) => {
    const x = n <= 1 ? w : Math.round((idx / (n - 1)) * w), clamped = Math.max(-800, Math.min(800, it.evalAfter));
    return `${x},${Math.round(mid - (clamped / 800) * (mid - 6))}`;
  });
  const cx = (curPly && n > 1) ? Math.round(((curPly - 1) / (n - 1)) * w) : -10;
  chartEl.innerHTML = `<line x1="0" y1="${mid}" x2="${w}" y2="${mid}" stroke="rgba(128,128,128,.35)" stroke-dasharray="3,3"/><polygon points="0,${mid} ${pts.join(" ")} ${w},${mid}" fill="rgba(215,170,98,.2)"/><polyline points="${pts.join(" ")}" fill="none" stroke="var(--gold)" stroke-width="2"/>${cx >= 0 ? `<line x1="${cx}" y1="0" x2="${cx}" y2="78" stroke="#639bff" stroke-width="2"/>` : ""}`;
  chartEl.onclick = e => {
    const r = chartEl.getBoundingClientRect();
    const idx = Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (n - 1));
    if (rev.items[idx]) jumpToReview(rev.items[idx].ply);
  };
}

function renderReviewPanelGraph(rev) {
  if (!$("revPanelChart")) return;
  if ($("revPanelAccW")) $("revPanelAccW").textContent = rev.accW + "%";
  if ($("revPanelAccB")) $("revPanelAccB").textContent = rev.accB + "%";
  buildEvalGraphSvg($("revPanelChart"), rev, live() ? rev.items.length : viewIdx);
  if ($("revPanelStats")) $("revPanelStats").innerHTML = [
    [BADGE_SVGS.book, rev.counts.book || 0, "b-book"],
    ["!!", rev.counts.bril, "b-bril"],
    ["!", rev.counts.great || 0, "b-great"],
    [BADGE_SVGS.best, rev.counts.best, "b-best"],
    ["!?", rev.counts.tricky || 0, "b-tricky"],
    ["?!", rev.counts.inac, "b-inac"],
    ["?", rev.counts.mist, "b-mist"],
    [BADGE_SVGS.miss, rev.counts.miss || 0, "b-miss"],
    ["??", rev.counts.blun, "b-blun"]
  ].map(([sym, cnt, cls]) => `<span class="rev-chip"><b class="badge ${cls}">${sym}</b> ${cnt}</span>`).join("");
}

function renderReviewUI(rev) {
  $("revProgWrap").style.display = "none";
  $("revOut").textContent = lang() === "ar"
    ? `تمت مراجعة ${rev.items.length} نقلة. ادخل الرقعة ليشرح المدرب كل نقلة وأفضل الخيارات.`
    : `Reviewed ${rev.items.length} moves. Open the board so your Coach can show the best moves.`;
  $("revAcc").style.display = "grid"; $("accW").textContent = rev.accW + "%"; $("accB").textContent = rev.accB + "%";
  const chart = $("revChart"); chart.style.display = "block";
  buildEvalGraphSvg(chart, rev, viewIdx);
  $("revStats").innerHTML = [
    ["Book", rev.counts.book || 0],
    ["!! Bril", rev.counts.bril],
    ["! Great", rev.counts.great || 0],
    ["★ Best", rev.counts.best],
    ["!? Tricky", rev.counts.tricky || 0],
    ["+ Exc", rev.counts.exc],
    ["✓ Good", rev.counts.good],
    ["?! Inac", rev.counts.inac],
    ["? Mist", rev.counts.mist],
    ["✕ Miss", rev.counts.miss || 0],
    ["?? Blun", rev.counts.blun]
  ].map(x => `<span class="rev-chip">${x[0]}: <b>${x[1]}</b></span>`).join("");
  $("revList").innerHTML = rev.items.map(it => `<div class="rv" onclick="jumpToReview(${it.ply})"><span class="n">${it.moveNum}${it.color === "w" ? "." : "…"}</span><div><b>${esc(it.san)}</b> <span class="badge ${it.cls.cls}">${badgeGlyphHtml(it.cls)} ${it.cls.label}</span></div><span style="font-weight:700">${it.evalStr}</span></div>`).join("");
}

function showReviewMoveCoachBubble(customText = null, customSrc = null, thinkingNow = false) {
  if (!reviewMode || !reviewCache) return;
  const cur = live() ? reviewCache.items.length : (viewIdx || 0);
  const it = cur > 0 ? reviewCache.items[cur - 1] : null;
  const acts = [{ label: tr("nextKeyMove"), fn: () => jumpToNextKeyMove() }];
  if (it && ["inac", "mist", "miss", "blun"].includes(it.cls?.code)) {
    acts.push({ label: tr("retryMistake"), fn: () => retryMistakeFromPly() });
  }
  if (it) {
    acts.push({ label: tr("reviewAskCoachBtn"), fn: () => askReviewMoveCoach() });
  }
  const msg = customText || (it
    ? buildReviewMoveCoachMessage(it)
    : (reviewCache.coachText || buildLocalStockfishCoachReply({ kind: "game_review" })));
  showCoachBubble(msg, acts, customSrc || "stockfish", getCoach().id, thinkingNow);
}

function enterBoardReview(startPly = 1) {
  if (!reviewCache || !reviewCache.items.length) return;
  reviewMode = true;
  hideBotBubble();
  hideEndBanner();
  $("revOv").classList.remove("open");
  viewIdx = Math.max(0, Math.min(reviewCache.items.length, startPly));
  setPanelTab("review");
  render();
  showReviewMoveCoachBubble();
}

function exitBoardReview() {
  reviewMode = false;
  viewIdx = null;
  document.body.classList.remove("review-mode");
  if (mode !== "coach") hideCoachBubble();
  setPanelTab("moves");
  if (isVsBotMode()) replayBotSpeechForCurrentState();
  render();
}

function retryMistakeFromPly() {
  if (!reviewMode || live() || !viewIdx || viewIdx <= 0) return;
  const targetPly = Math.max(0, viewIdx - 1);
  const keepSans = game.history().slice(0, targetPly);
  gid++; stopAllEngineWork(); hintArrow = null; threatArrow = null; premoveQueue = []; cancelActiveAnimations();
  reviewMode = false; reviewCache = null; viewIdx = null; ended = null; done = false;
  for (const k of liveEvals.keys()) { if (k > targetPly) liveEvals.delete(k); }
  if (customStartFen) game.load(customStartFen);
  else game.reset();
  for (const san of keepSans) game.move(san);
  blindfoldMatch = false;
  mode = "train";
  bot = D.BOTS[Math.min(6, Math.max(2, Math.floor(((S.elo || 800) - 400) / 350)))];
  tc = D.TCS[0];
  human = game.turn();
  flipped = human === "b";
  selected = null;
  hideEndBanner();
  hideCoachBubble();
  botSpeechMuted = false;
  showBotSpeech("start");
  $("mode").textContent = (lang() === "ar" ? "إعادة المحاولة · " : "Retry · ") + bot.n;
  setPanelTab("moves");
  render();
  updateDynamicIsland();
  prepareLiveEval();
  toast(lang() === "ar" ? "جرب نقلة أقوى من هذا الموقف!" : "Play a stronger move from this position!");
}

function jumpToNextKeyMove() {
  if (!reviewCache) return;
  const cur = live() ? 0 : (viewIdx || 0);
  const keyCodes = new Set(["bril", "great", "tricky", "mist", "miss", "blun", "inac"]);
  const next = reviewCache.items.find(it => it.ply > cur && keyCodes.has(it.cls.code))
    || reviewCache.items.find(it => keyCodes.has(it.cls.code));
  if (next) jumpToReview(next.ply);
  else toast("No key turning points left!");
}

async function askReviewMoveCoach() {
  if (!reviewCache || live() || !viewIdx) { toast(lang() === "ar" ? "اختر نقلة أولاً" : "Select a move first"); return; }
  const targetPly = viewIdx;
  const key = reviewCache.key;
  const it = reviewCache.items[targetPly - 1];
  if (!it) return;
  const d = disp();
  if (!reviewMode) setPanelTab("coach");
  const snap = { fen: d.fen(), pgn: game.history().slice(0, targetPly).join(" "), turn: d.turn(), evalText: it.evalStr };
  const c = getCoach();
  const quickMsg = buildReviewMoveCoachMessage(it, { coachOverride: c.id });
  if (reviewMode) showReviewMoveCoachBubble(quickMsg, "stockfish", navigator.onLine);
  else showCoachBubble(quickMsg, defaultBubbleActions(), "stockfish", c.id, navigator.onLine);
  coachHistory.push({ role: "user", text: `Review ${it.moveNum}${it.color === "w" ? "." : "..."}${it.san} (${it.cls.label})` });
  renderCoachChatLog();
  const out = await requestCoachReply({
    kind: "review_move",
    lastMove: it.san,
    bestMove: it.bestSan || "",
    cpLoss: it.cpLoss || 0,
    reviewSummary: `${it.moveNum}${it.color === "w" ? "." : "..."}${it.san} (${it.cls.label}), best move: ${it.bestSan || it.san}, eval: ${it.evalStr}`,
    snap,
    coachOverride: c.id
  });
  if (!reviewCache || reviewCache.key !== key) return;
  coachHistory.push({ role: "ai", text: out.reply });
  renderCoachChatLog();
  if (reviewMode && viewIdx === targetPly) {
    showReviewMoveCoachBubble(out.reply, out.source, false);
  } else if (!reviewMode) {
    showCoachBubble(out.reply, defaultBubbleActions(), out.source, c.id, false);
  }
}

function jumpToReview(ply) {
  const hv = game.history({ verbose: true });
  const prev = live() ? hv.length : (viewIdx || 0);
  reviewMode = true;
  hideBotBubble();
  if (ply === prev + 1 && hv[ply - 1]) queueAnimFromMove(hv[ply - 1], false);
  else if (ply === prev - 1 && hv[prev - 1]) queueAnimFromMove(hv[prev - 1], true);
  viewIdx = Math.max(0, Math.min(hv.length, ply));
  $("revOv").classList.remove("open");
  setPanelTab("review");
  render();
  showReviewMoveCoachBubble();
}

/* ---------- Authoritative Online Servers & Chat Moderation ---------- */
function isOnlineWaiting() {
  return mode === "online" && (!onlineRoom || onlineRoom.status === "waiting");
}

function stopOnlineWaitTimer() {
  onlineWaitStartAt = 0;
  if (onlineWaitTimer) {
    clearInterval(onlineWaitTimer);
    onlineWaitTimer = 0;
  }
}

function enterOnlineWaitingView(chosenTc, isInviteRoom = false) {
  stopPuzzleRushState();
  hideLessonHud();
  setZenMode(false);
  gid++; stopAllEngineWork(); cancelActiveAnimations();
  lowTimeAlerted = { w: false, b: false };
  hintArrow = null; threatArrow = null; threatAlertSq = null; premoveQueue = [];
  reviewCache = null; reviewMode = false; preHumanEval = null; liveEvals.clear();
  userArrows = []; userHighlights.clear();
  mode = "online";
  tc = chosenTc || D.TCS[onlineTcIdx] || D.TCS[4];
  if (!isInviteRoom) onlineRoom = null;
  human = onlineRoom?.yourColor || (PRO?.resolveOnlineWaitingSide ? PRO.resolveOnlineWaitingSide(onlineSide) : (onlineSide === "b" ? "b" : "w"));
  flipped = human === "b";
  game.reset();
  customStartFen = null;
  selected = null; ended = null; done = false; viewIdx = null;
  clock = { w: tc.m * 60000, b: tc.m * 60000 };
  evalTxt = "+0.0";
  if ($("evfill")) $("evfill").style.height = "50%";
  hideEndBanner(); hideCoachBubble(); hideBotBubble();
  $("playHubOv")?.classList.remove("open");
  if ($("waitingRoomBox")) $("waitingRoomBox").style.display = "none";

  stopOnlineWaitTimer();
  onlineWaitStartAt = Date.now();
  onlineWaitTimer = setInterval(() => {
    if (!isOnlineWaiting()) { stopOnlineWaitTimer(); return; }
    const elapsed = fmt(Date.now() - onlineWaitStartAt);
    const tEl = $("onlineWaitTimer");
    if (tEl) tEl.textContent = elapsed;
    const diE = $("diEval");
    if (diE && document.body.classList.contains("ingame")) diE.textContent = elapsed;
  }, 500);

  $("mode").textContent = "Online · " + (isInviteRoom ? tr("waitingOpponent") : tr("searchingOpponent"));
  pill("on", isInviteRoom && onlineRoom?.code ? ("Room · " + onlineRoom.code) : tr("searchingLabel"));
  setPanelTab("moves");
  show("game");
  render();
}

function cancelOnlineWaiting() {
  stopOnlineWaitTimer();
  if (onlineQueued || pendingQuickMatchTc !== null) cancelQuick();
  if (onlineRoom && onlineRoom.status === "waiting") cancelCreatedRoom();
  onlineRoom = null;
  onlineQueued = false;
  home();
}

async function sendWSHello() {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  const idToken = await window.ChessiumAuth?.getIdToken?.();
  ws.send(JSON.stringify({ type: "hello", token: wsToken, idToken: idToken || undefined, ...getWsProfilePayload() }));
}

function connectWS() {
  if (!navigator.onLine) { setWsPill("off", "Offline"); return; }
  if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return;
  const proto = location.protocol === "https:" ? "wss:" : "ws:";
  try {
    ws = new WebSocket(`${proto}//${location.host}/ws`);
  } catch {
    setWsPill("off", "Offline");
    return;
  }
  ws.onopen = () => {
    wsReady = true;
    setWsPill("on", "Connected");
    sendWSHello();
    if (pendingQuickMatchTc !== null) {
      const tcToQueue = pendingQuickMatchTc;
      pendingQuickMatchTc = null;
      ws.send(JSON.stringify({ type: "match:quick", tcIdx: tcToQueue, side: onlineSide, ...getWsProfilePayload() }));
    }
  };
  ws.onmessage = e => {
    let msg; try { msg = JSON.parse(e.data); } catch { return; }
    if (msg.type === "welcome") { if (!wsToken) { wsToken = msg.token; localStorage.setItem("chx_tok", wsToken); } return; }
    if (msg.type === "profile:update" && msg.profile) {
      const prevB = S.bullet, prevZ = S.blitz, prevR = S.rapid;
      const prevBg = S.bulletGames, prevZg = S.blitzGames, prevRg = S.rapidGames;
      const prevOg = S.onlineGames || 0, prevOw = S.onlineWins || 0;
      S.bullet = msg.profile.bullet || 800; S.blitz = msg.profile.blitz || 800; S.rapid = msg.profile.rapid || 800;
      if (msg.profile.catGames) {
        S.bulletGames = msg.profile.catGames.bullet || 0;
        S.blitzGames = msg.profile.catGames.blitz || 0;
        S.rapidGames = msg.profile.catGames.rapid || 0;
      }
      if (typeof msg.profile.games === "number") S.onlineGames = Math.max(S.onlineGames || 0, msg.profile.games);
      if (typeof msg.profile.wins === "number") S.onlineWins = Math.max(S.onlineWins || 0, msg.profile.wins);
      const changed = (
        S.bullet !== prevB || S.blitz !== prevZ || S.rapid !== prevR ||
        S.bulletGames !== prevBg || S.blitzGames !== prevZg || S.rapidGames !== prevRg ||
        S.onlineGames !== prevOg || S.onlineWins !== prevOw
      );
      if (changed && onlineRoom?.ratingChanges?.[human]?.elo) {
        recordRatingSnapshot(onlineRoom.ratingChanges[human].elo);
      }
      save(changed);
      if ($("home").classList.contains("on")) home();
      if ($("profileOv")?.classList.contains("open")) renderProfileModal();
      if ($("game").classList.contains("on") && mode === "online") players();
      return;
    }
    if (msg.type === "lobby:update") {
      onlineLobby = msg;
      updateHubLobbyMeta();
      renderOpenRooms(); renderLeaderboard(); return;
    }
    if (msg.type === "match:queued") {
      onlineQueued = true;
      setHubSearchUI(true, msg.cat || onlineCat, D.TCS[msg.tcIdx]?.n || "");
      return;
    }
    if (msg.type === "match:cancelled") {
      onlineQueued = false;
      setHubSearchUI(false);
      return;
    }
    if (msg.type === "chat:warn") { toast(msg.message || "Chat slowed down"); return; }
    if (msg.type === "auth:required") {
      const wasWait = isOnlineWaiting();
      onlineQueued = false;
      pendingQuickMatchTc = null;
      setHubSearchUI(false);
      stopOnlineWaitTimer();
      if (wasWait) { onlineRoom = null; home(); }
      toast(msg.message || tr("onlineAuthRequired"), 3200);
      openAuthModal();
      showAuthError(msg.message || tr("onlineAuthRequired"));
      return;
    }
    if (msg.type === "room:error") {
      const wasWait = isOnlineWaiting();
      stopOnlineWaitTimer();
      if (wasWait) { onlineRoom = null; home(); }
      const err = $("onlineErr");
      if (err && $("playHubOv")?.classList.contains("open")) { err.style.display = "block"; err.textContent = msg.message || "Room error"; }
      else toast(msg.message || "Room error");
      return;
    }
    if (msg.type === "room:state") handleRoomState(msg);
  };
  ws.onclose = () => { wsReady = false; setWsPill("off", navigator.onLine ? "Reconnecting" : "Offline"); if (navigator.onLine) setTimeout(connectWS, 2500); };
}
function setWsPill(c, t) {
  const pillEl = $("wsPill");
  if (!pillEl) return;
  pillEl.className = "pill hub-ws-pill " + c;
  if (pillEl.lastChild) pillEl.lastChild.textContent = t;
}
function openOnline() {
  stopPuzzleRushState();
  openPlayHub();
}
function saveNick() {
  if (wsReady) sendWSHello();
}
function quickMatch() {
  if (!requireOnlineAuth(true)) return;
  if (!navigator.onLine) { toast(lang() === "ar" ? "لا يوجد اتصال بالإنترنت" : "No internet connection"); return; }
  if ($("onlineErr")) $("onlineErr").style.display = "none";
  const chosenTc = D.TCS[onlineTcIdx] || D.TCS[4];
  onlineQueued = true;
  setHubSearchUI(true, onlineCat || chosenTc.cat || "blitz", chosenTc.n || "");
  enterOnlineWaitingView(chosenTc, false);
  if (wsReady) {
    pendingQuickMatchTc = null;
    ws.send(JSON.stringify({ type: "match:quick", tcIdx: onlineTcIdx, side: onlineSide, ...getWsProfilePayload() }));
  } else {
    pendingQuickMatchTc = onlineTcIdx;
    connectWS();
  }
}
function cancelQuick() {
  pendingQuickMatchTc = null;
  if (wsReady) ws.send(JSON.stringify({ type: "match:cancel" }));
  onlineQueued = false;
  setHubSearchUI(false);
}
function createOnlineRoom() {
  if (!requireOnlineAuth(true)) return;
  if (!navigator.onLine) { toast(lang() === "ar" ? "لا يوجد اتصال بالإنترنت" : "No internet connection"); return; }
  if ($("onlineErr")) $("onlineErr").style.display = "none";
  const chosenTc = D.TCS[onlineTcIdx] || D.TCS[4];
  onlineRoom = null;
  enterOnlineWaitingView(chosenTc, true);
  if (wsReady) {
    ws.send(JSON.stringify({ type: "room:create", tcIdx: onlineTcIdx, side: onlineSide, isPublic: true, rated: onlineCat !== "casual", ...getWsProfilePayload() }));
  } else {
    connectWS();
  }
}
function cancelCreatedRoom() {
  if (wsReady && onlineRoom) ws.send(JSON.stringify({ type: "room:leave", code: onlineRoom.code }));
  onlineRoom = null;
  if ($("waitingRoomBox")) $("waitingRoomBox").style.display = "none";
}
function copyRoomCode() { if (onlineRoom) copyTextSafe(onlineRoom.code, "Room code copied!"); }
function joinRoomCode() {
  if (!requireOnlineAuth(true)) return;
  if (!navigator.onLine) { toast(lang() === "ar" ? "لا يوجد اتصال بالإنترنت" : "No internet connection"); return; }
  const code = ($("joinCodeInp")?.value || "").trim().toUpperCase();
  if (!code || !wsReady) return;
  if ($("onlineErr")) $("onlineErr").style.display = "none";
  ws.send(JSON.stringify({ type: "room:join", code, ...getWsProfilePayload() }));
}
function joinRoomByCode(code) {
  if (!requireOnlineAuth(true)) return;
  if (!navigator.onLine) { toast(lang() === "ar" ? "لا يوجد اتصال بالإنترنت" : "No internet connection"); return; }
  if (wsReady) {
    if ($("onlineErr")) $("onlineErr").style.display = "none";
    ws.send(JSON.stringify({ type: "room:join", code, ...getWsProfilePayload() }));
  }
}
function refreshLobby() { if (wsReady) ws.send(JSON.stringify({ type: "lobby:list" })); }
function leaveOnlineLobby() { if (onlineQueued) cancelQuick(); if (onlineRoom && onlineRoom.status === "waiting") cancelCreatedRoom(); }
function renderOpenRooms() {
  const box = $("openRoomsList");
  if (!box) return;
  if (!onlineLobby.openRooms || !onlineLobby.openRooms.length) { box.innerHTML = '<div class="note" style="margin-top:4px">No open tables yet.</div>'; return; }
  box.innerHTML = onlineLobby.openRooms.map(r => `<div class="room-item"><div><b>${esc(r.host)} (${r.hostElo || 800}) · ${esc(r.code)}</b><small>${esc((r.cat || "").toUpperCase())} · ${esc(r.tcName)} · Host plays ${r.hostColor === "w" ? "White" : "Black"}</small></div><button onclick="joinRoomByCode('${esc(r.code)}')">Join</button></div>`).join("");
}
function renderLeaderboard() {
  const cat = onlineCat === "casual" ? "blitz" : onlineCat;
  if ($("lbCatLabel")) $("lbCatLabel").textContent = cat.charAt(0).toUpperCase() + cat.slice(1);
  const box = $("lbList");
  if (!box) return;
  const rows = PRO?.mergeOnlineLeaderboard
    ? PRO.mergeOnlineLeaderboard(onlineLobby.leaderboard?.[cat] || [], cloudLeaderboardRows, cat)
    : (onlineLobby.leaderboard?.[cat] || []);
  box.innerHTML = rows.length ? rows.map((r, i) => `<div class="lb-row"><span><b>#${i + 1}</b> ${esc(r.name)}${r.country ? ` <span class="opp-country">${esc(r.country)}</span>` : ""}${r.verified ? " ✓" : ""}</span><span style="color:var(--gold);font-weight:700">${r.elo}${r.provisional ? "?" : ""} <small style="color:var(--mut);font-weight:400">(${r.catGames || r.games}g)</small></span></div>`).join("") : '<div class="note" style="margin-top:4px">Play rated online matches to appear on the leaderboard.</div>';
}

function handleRoomState(room) {
  stopPuzzleRushState();
  const prevStatus = onlineRoom?.status || null;
  const wasQueuedOrWaiting = onlineQueued || prevStatus === "waiting" || (mode === "online" && !onlineRoom);
  onlineRoom = room; onlineQueued = false; setHubSearchUI(false);
  if ($("waitingRoomBox")) $("waitingRoomBox").style.display = "none";
  $("playHubOv")?.classList.remove("open");

  if (room.status === "waiting") {
    mode = "online";
    tc = room.tc || D.TCS[onlineTcIdx] || D.TCS[4];
    human = room.yourColor || human || "w";
    flipped = human === "b";
    clock = { w: room.clocks.w, b: room.clocks.b };
    if (!$("game").classList.contains("on") || !onlineWaitStartAt) {
      enterOnlineWaitingView(tc, true);
    } else {
      $("mode").textContent = "Online · " + tr("waitingOpponent");
      pill("on", "Room · " + room.code);
      render();
    }
    return;
  }

  stopOnlineWaitTimer();
  const entering = mode !== "online" || !$("game").classList.contains("on") || wasQueuedOrWaiting;
  if (entering || room.history.length === 0) {
    hideLessonHud();
    customStartFen = null;
    if (entering) blindfoldMatch = false;
    gid++; clearCoachEval(); if (thinking && engine) engine.postMessage("stop");
    lowTimeAlerted = { w: false, b: false };
    thinking = false; multiSearch = null; hintPending = false; hintArrow = null; threatArrow = null; premoveQueue = []; done = false; ended = null; viewIdx = null; reviewCache = null; reviewMode = false; liveEvals.clear();
    hideEndBanner(); hideCoachBubble(); hideBotBubble(); onlineLastCount = 0; chatMuted = false;
  }
  mode = "online"; tc = room.tc || D.TCS[0]; human = room.yourColor || "w"; flipped = human === "b"; clock = { w: room.clocks.w, b: room.clocks.b };
  const prevLen = onlineLastCount;
  game.reset(); for (const san of room.history) game.move(san);
  onlineLastCount = room.history.length;
  if (room.history.length > prevLen && !entering) {
    const hv = game.history({ verbose: true }), lastMv = hv[hv.length - 1];
    if (lastMv && lastMv.color !== human) { queueAnimFromMove(lastMv); A.soundForMove(lastMv, game.in_check()); }
    viewIdx = null; reviewCache = null; reviewMode = false;
  }
  if (room.status === "ended" && room.result) ended = { winner: room.result.winner, text: room.result.text, sub: `${(room.cat || "online").toUpperCase()} · ${room.tc.n}` };
  else ended = null;
  if (room.rematch && room.status === "ended") {
    const me = room.rematch[human], opp = room.rematch[human === "w" ? "b" : "w"];
    const bRem = $("endBannerRematchBtn");
    if (me && !opp) { if (bRem) { bRem.textContent = "Waiting…"; bRem.disabled = true; } }
    else if (!me && opp) { if (bRem) { bRem.textContent = "Accept Rematch!"; bRem.disabled = false; } }
  }
  renderOnlineChat(room);
  const oppInfo = room.players?.[human === "w" ? "b" : "w"];
  const oppName = oppInfo?.name || "Opponent";
  const oppElo = oppInfo?.elo ? ` (${oppInfo.elo}${oppInfo.provisional ? "?" : ""})` : "";
  $("mode").textContent = "Online · " + oppName; pill("on", "Live · " + room.code);
  if (entering) {
    setPanelTab("moves");
    if (!$("game").classList.contains("on")) show("game");
    if (room.status === "playing") {
      A.playSound("notify");
      if (wasQueuedOrWaiting) toast(`${tr("matchFoundToast")} ${oppName}${oppElo}`, 2400);
    }
  }
  render();
  if (room.status === "playing" && game.turn() === human) runPremove();
}

function renderOnlineChat(room) {
  const chatLog = $("chatLog");
  if (chatMuted) {
    chatLog.innerHTML = '<div class="note">Chat muted for this match.</div>';
    return;
  }
  chatLog.innerHTML = (room.chat || []).map((c, idx) => `
    <div class="chat-msg">
      <span><b>${esc(c.from)}:</b>${esc(c.text)}</span>
      ${c.color !== human ? `<button class="rep-btn" onclick="reportChatMsg(${idx})" title="Report message">${D.ICONS.flag}</button>` : ""}
    </div>`).join("");
  chatLog.scrollTop = chatLog.scrollHeight;
}

async function reportChatMsg(idx) {
  const c = onlineRoom?.chat?.[idx];
  if (!c) return;
  try {
    const tok = await window.ChessiumAuth?.getIdToken?.();
    const headers = { "Content-Type": "application/json" };
    if (tok) headers.Authorization = "Bearer " + tok;
    await fetch("/api/report", {
      method: "POST",
      headers,
      body: JSON.stringify({ roomCode: onlineRoom.code, reportedName: c.from, messageText: c.text, reason: "harassment" })
    });
    await window.ChessiumAuth?.submitChatReportToCloud?.({
      roomCode: onlineRoom.code, reportedName: c.from, messageText: c.text, reason: "harassment"
    });
    toast("تم إرسال البلاغ للمراجعة ✓");
  } catch (e) {
    toast("تم تسجيل البلاغ على السيرفر");
  }
}
function toggleMuteChat() {
  chatMuted = !chatMuted;
  $("muteChatBtn").textContent = chatMuted ? "Unmute" : "Mute";
  if (onlineRoom) renderOnlineChat(onlineRoom);
}

function offerDraw() {
  if (mode === "local2p") {
    if (ended || game.game_over() || game.history().length < 2) return;
    local2pDrawOffer = game.turn();
    toast(tr("local2pDrawOfferToast"));
    info();
    return;
  }
  if (wsReady && onlineRoom) ws.send(JSON.stringify({ type: "game:draw_offer", code: onlineRoom.code }));
}
function respondDraw(accept) {
  if (mode === "local2p") {
    local2pDrawOffer = null;
    if (accept) {
      stopAllEngineWork();
      ended = {
        winner: null,
        text: lang() === "ar" ? "تعادل بالاتفاق" : "Draw by agreement",
        sub: lang() === "ar" ? "اتفق اللاعبان على التعادل" : "Both players agreed to a draw"
      };
      render();
    } else {
      info();
    }
    return;
  }
  if (wsReady && onlineRoom) ws.send(JSON.stringify({ type: "game:draw_respond", code: onlineRoom.code, accept }));
}
let resignArmed = false, resignArmTimer = 0;
function resignOnline() {
  if (!wsReady || !onlineRoom) return;
  if (S.confirmResign && !resignArmed) {
    resignArmed = true;
    updateToolbar();
    toast(lang() === "ar" ? "اضغط مجدداً لتأكيد الاستسلام" : "Tap Resign again to confirm", 2800);
    clearTimeout(resignArmTimer);
    resignArmTimer = setTimeout(() => {
      resignArmed = false;
      updateToolbar();
    }, 4000);
    return;
  }
  resignArmed = false;
  clearTimeout(resignArmTimer);
  updateToolbar();
  ws.send(JSON.stringify({ type: "game:resign", code: onlineRoom.code }));
}
function requestRematch() { if (wsReady && onlineRoom) ws.send(JSON.stringify({ type: "game:rematch", code: onlineRoom.code })); }
function sendChat() { const inp = $("chatInp"), t = (inp.value || "").trim(); if (!t || !wsReady || !onlineRoom) return; ws.send(JSON.stringify({ type: "game:chat", code: onlineRoom.code, text: t })); inp.value = ""; }
function sendQuickChat(t) { if (wsReady && onlineRoom) ws.send(JSON.stringify({ type: "game:chat", code: onlineRoom.code, text: t })); }

/* ---------- Sectioned Settings Controller (Menu -> Theme / Games / Account) ---------- */
function renderSetMenuPreview() {
  const user = window.ChessiumAuth?.getUser?.();
  const l = lang();
  const displayName = (S.nick && S.nick !== "Chessium Player") ? S.nick : (user?.displayName || "Chessium Player");
  if ($("setProfAv")) $("setProfAv").innerHTML = renderProfileAvatarHtml(displayName);
  if ($("setProfName")) $("setProfName").textContent = (S.country ? S.country + " " : "") + displayName;
  if ($("setProfSub")) {
    $("setProfSub").textContent = S.bio
      ? S.bio
      : (l === "ar" ? "تعديل الصورة الشخصية والاسم والدولة والمزامنة" : "Customize photo, name, country & cloud sync");
  }
  const c = getCoach();
  if ($("setCoachAv")) $("setCoachAv").innerHTML = `<img src="${c.img}" alt="${esc(c.n)}">`;
  if ($("setCoachName")) $("setCoachName").textContent = c.n;
  if ($("setCoachSub")) {
    $("setCoachSub").textContent = l === "ar"
      ? `${tr("setCoachTitle")} · ${c.role}`
      : `${tr("setCoachTitle")} · ${c.role}`;
  }
  if ($("lblSetCoachChange")) $("lblSetCoachChange").textContent = tr("changeCoachBtn");
  updateSyncUI();
}

function renderThemeSettings() {
  const l = lang();
  const tog = (k, label, sub) => `<div class="tg"><div><span>${label}</span>${sub ? `<small>${sub}</small>` : ""}</div><button class="sw2 ${S[k] ? "on" : ""}" data-k="${k}" aria-label="${label}"></button></div>`;

  $("sws").innerHTML = D.THEMES.map((t, i) => `<button class="sw ${i === S.theme ? "on" : ""}" data-i="${i}" title="${t[0]}" style="background:linear-gradient(135deg,${t[1]} 50%,${t[2]} 50%)"></button>`).join("");
  $("sws").onclick = e => {
    const b = e.target.closest(".sw"); if (!b) return;
    S.theme = +b.dataset.i; save(); applyTheme();
    [...$("sws").children].forEach(x => x.classList.toggle("on", x === b));
  };

  if ($("bds")) {
    $("bds").innerHTML = D.BACKDROPS.map((bd, i) => `<button class="bd-sw ${i === S.backdrop ? "on" : ""}" data-i="${i}" title="${esc(l === "ar" ? bd.nameAr : bd.nameEn)}" style="background:${bd.bg};border-color:${i === S.backdrop ? "var(--gold)" : bd.border}"></button>`).join("");
    $("bds").onclick = e => {
      const b = e.target.closest(".bd-sw"); if (!b) return;
      S.backdrop = +b.dataset.i; save(); applyTheme();
      [...$("bds").children].forEach(x => x.classList.toggle("on", x === b));
    };
  }

  $("pss").innerHTML = D.SETS.map(s => {
    const src = D.LOCAL_PNG_SETS.includes(s) ? `/piece/${s}/wn.png` : (D.CDN + s + "/wN.svg");
    const lbl = D.SKIN_NAMES?.[s] || s;
    return `<button class="ps ${s === S.pc ? "on" : ""}" data-s="${s}" title="${lbl}"><img src="${src}" alt="${lbl}" loading="lazy"><small>${esc(lbl)}</small></button>`;
  }).join("");
  $("pss").onclick = e => {
    const b = e.target.closest(".ps"); if (!b) return;
    S.pc = b.dataset.s; save(); preloadPieceSet(S.pc); render();
    [...$("pss").children].forEach(x => x.classList.toggle("on", x === b));
  };

  const tBox = $("setThemeTgs");
  if (!tBox) return;
  tBox.innerHTML = `
    <div class="set-sec">${l === "ar" ? "اللغة والمظهر" : "Language & Appearance"}</div>
    <div style="padding:10px 0;border-bottom:1px solid var(--line)">
      <div style="font-size:13px;margin-bottom:6px">${tr("langLabel")}</div>
      <div class="seg" id="uiLangSeg">
        <button data-v="en">English</button>
        <button data-v="ar">العربية</button>
      </div>
    </div>
    ${tog("dark", l === "ar" ? "الوضع الداكن (فحمي كلاسيكي)" : "Dark Mode (Chess Charcoal)", l === "ar" ? "التبديل بين الوضع الداكن والفاتح" : "Switch UI between warm dark charcoal and daylight theme")}
    ${tog("confetti", l === "ar" ? "احتفال الفوز (Confetti)" : "Victory Confetti Burst", l === "ar" ? "مؤثرات احتفالية عند الانتصار" : "Celebration particles on match victory")}

    <div class="set-sec">${l === "ar" ? "الأصوات والاهتزاز" : "Audio & Piece Sounds"}</div>
    <div style="padding:10px 0;border-bottom:1px solid var(--line)">
      <div style="font-size:13px;margin-bottom:6px">${tr("soundPackLabel")}</div>
      <div class="seg" id="soundPackSeg">
        <button data-v="wood">${l === "ar" ? "خشبي حقيقي" : "Real Wood"}</button>
        <button data-v="glass">${l === "ar" ? "زجاجي نقي" : "Glass"}</button>
        <button data-v="tournament">${l === "ar" ? "بطولات" : "Tournament"}</button>
      </div>
    </div>
    ${tog("snd", l === "ar" ? "المؤثرات الصوتية" : "Sound Effects", l === "ar" ? "أصوات مميزة للحركة والأكل والكش" : "Distinct clips for move, capture, check & game end")}
    <div class="vol-wrap">
      <span style="font-size:12px;color:var(--mut)">${l === "ar" ? "الصوت" : "Volume"}</span>
      <input type="range" min="0" max="100" value="${S.vol}" oninput="S.vol=+this.value;this.nextElementSibling.textContent=this.value+'%';save()" aria-label="Volume">
      <span style="font-size:12px;width:34px;text-align:right">${S.vol}%</span>
    </div>
    <div class="snd-test">
      <button onclick="A.playSound('move')">▶ Move</button>
      <button onclick="A.playSound('capture')">▶ Capture</button>
      <button onclick="A.playSound('castle')">▶ Castle</button>
      <button onclick="A.playSound('check')">▶ Check</button>
      <button onclick="A.playSound('endWin')">▶ Victory</button>
    </div>
    ${tog("vibrate", l === "ar" ? "الاهتزاز على الجوال" : "Mobile Haptic Vibration", l === "ar" ? "اهتزاز خفيف عند الأكل والكش" : "Vibrate on captures, checks & game end")}
  `;

  tBox.onclick = e => {
    const b = e.target.closest(".sw2"); if (!b) return;
    const k = b.dataset.k; S[k] = !S[k]; save();
    if (k === "dark") applyTheme();
    renderThemeSettings();
    updateDynamicIsland();
  };
  seg("uiLangSeg", lang(), v => {
    S.uiLang = v;
    save();
    applyLanguage();
    if ($("home").classList.contains("on")) home();
  });
  seg("soundPackSeg", S.soundPack, v => {
    S.soundPack = v;
    save();
    if (A.preloadPack) A.preloadPack(v);
    A.playSound("move");
  });
}

function renderGamesSettings() {
  const l = lang();
  const tog = (k, label, sub) => `<div class="tg"><div><span>${label}</span>${sub ? `<small>${sub}</small>` : ""}</div><button class="sw2 ${S[k] ? "on" : ""}" data-k="${k}" aria-label="${label}"></button></div>`;
  const gBox = $("setGamesTgs");
  if (!gBox) return;

  gBox.innerHTML = `
    <div class="set-sec">${l === "ar" ? "التحكم والمباريات" : "Controls & Match Play"}</div>
    ${tog("premove", l === "ar" ? "الحركة المسبقة المتعددة (Premove)" : "Multi-Move Premoves", l === "ar" ? "تجهيز نقلة أو سلسلة نقلات مسبقة أثناء دور الخصم" : "Queue one or multiple moves ahead during opponent's turn")}
    <div style="padding:10px 0;border-bottom:1px solid var(--line)">
      <div style="font-size:13px;margin-bottom:6px">${l === "ar" ? "طريقة تحريك القطع" : "Move Input Method"}</div>
      <div class="seg" id="moveInputSeg">
        <button data-v="both">${l === "ar" ? "لمس + سحب" : "Tap + Drag"}</button>
        <button data-v="tap">${l === "ar" ? "لمس فقط" : "Tap Only"}</button>
        <button data-v="drag">${l === "ar" ? "سحب فقط" : "Drag Only"}</button>
      </div>
    </div>
    ${tog("autoQueen", l === "ar" ? "ترقية تلقائية للوزير" : "Auto-Queen Promotion", l === "ar" ? "تخطي نافذة اختيار الترقية في المباريات السريعة" : "Skip promotion popup in fast games")}
    ${tog("confirmResign", l === "ar" ? "تأكيد قبل الاستسلام" : "Confirm Before Resigning", l === "ar" ? "السؤال قبل الانسحاب في المباريات الأونلاين" : "Ask before resigning online matches")}

    <div class="set-sec">${l === "ar" ? "تحذير التهديدات والمساعدة" : "Threat Warnings & Visual Aids"}</div>
    ${tog("threatWarn", tr("threatWarnTitle"), tr("threatWarnSub"))}
    ${tog("hang", l === "ar" ? "تنبيه القطع المعلقة" : "Hanging-Piece Warning", l === "ar" ? "تظليل القطع غير المحمية ضد البوتات" : "Highlight undefended pieces in bot games")}
    ${tog("arrows", l === "ar" ? "الأسهم والتظليل" : "Board Arrows & Highlights", l === "ar" ? "السحب بالزر الأيمن على الكمبيوتر لرسم الأسهم" : "Right-click drag on PC to draw arrows")}
    ${tog("legalDots", l === "ar" ? "نقاط النقلات القانونية" : "Show Legal Move Dots", l === "ar" ? "إظهار الدوائر والحلقات على المربعات المتاحة" : "Show dots & capture rings on legal squares")}
    ${tog("evalBar", l === "ar" ? "شريط التقييم الحي" : "Show Evaluation Bar", l === "ar" ? "شريط أفضلية Stockfish بجانب الرقعة" : "Live Stockfish advantage bar beside board")}
    ${tog("liveBadges", l === "ar" ? "علامات التقييم الحية (!! / ? / ??)" : "Live Move Badges (!! / ? / ??)", l === "ar" ? "إظهار علامات جودة النقلة مباشرة على الرقعة" : "Show Brilliant, Great, Best, Mistake & Blunder badges on board")}
    <div style="padding:10px 0;border-bottom:1px solid var(--line)">
      <div style="font-size:13px;margin-bottom:6px">${tr("coordModeLabel")}</div>
      <div class="seg" id="coordModeSeg">
        <button data-v="inside">${l === "ar" ? "داخل الرقعة" : "Inside"}</button>
        <button data-v="outside">${l === "ar" ? "خارج الرقعة" : "Outside"}</button>
        <button data-v="off">${l === "ar" ? "إخفاء" : "Off"}</button>
      </div>
    </div>

    <div class="set-sec">${l === "ar" ? "المدرب الذكي" : "AI Coach"}</div>
    <button type="button" class="set-prof-card set-coach-card" onclick="openCoachPicker('settings')" style="margin-bottom:8px">
      <div class="prof-av set-prof-av set-coach-av"><img src="${getCoach().img}" alt="${esc(getCoach().n)}"></div>
      <div class="set-prof-meta">
        <b>${esc(getCoach().n)}</b>
        <small>${esc(getCoachQuote(getCoach(), l === "ar"))}</small>
      </div>
      <span class="set-coach-pill">${esc(tr("changeCoachBtn"))}</span>
    </button>
    <div style="padding:10px 0;border-bottom:1px solid var(--line)">
      <div style="font-size:13px;margin-bottom:6px">${l === "ar" ? "لغة المدرب الذكي" : "AI Coach Language"}</div>
      <div class="seg" id="coachLangSeg">
        <button data-v="auto">Auto (AR+EN)</button>
        <button data-v="ar">العربية</button>
        <button data-v="en">English</button>
      </div>
    </div>
  `;

  gBox.onclick = e => {
    const b = e.target.closest(".sw2"); if (!b) return;
    const k = b.dataset.k; S[k] = !S[k]; save();
    if (k === "premove" && !S.premove) { premoveQueue = []; selected = null; }
    if (k === "evalBar") applyTheme();
    if (k === "threatWarn") {
      if (!S.threatWarn) threatAlertSq = null;
      else if ($("game").classList.contains("on")) prepareLiveEval();
    }
    renderGamesSettings();
    render();
  };
  seg("moveInputSeg", S.moveInput, v => { S.moveInput = v; save(); });
  seg("coordModeSeg", S.coordMode, v => {
    S.coordMode = v;
    S.coords = v === "inside";
    save();
    applyTheme();
    render();
  });
  seg("coachLangSeg", S.coachLang, v => { S.coachLang = v; save(); });
}

function renderSettingsModal() {
  renderSetMenuPreview();
  if (setView === "theme") renderThemeSettings();
  else if (setView === "games") renderGamesSettings();
}
const renderToggles = renderSettingsModal;

function setSettingsSection(sec = "menu") {
  setView = ["menu", "theme", "games"].includes(sec) ? sec : "menu";
  $("setMenuPane")?.classList.toggle("on", setView === "menu");
  $("setThemePane")?.classList.toggle("on", setView === "theme");
  $("setGamesPane")?.classList.toggle("on", setView === "games");
  if ($("setBackBtn")) $("setBackBtn").style.display = setView === "menu" ? "none" : "grid";
  if ($("lblSettingsTitle")) {
    $("lblSettingsTitle").textContent = setView === "theme"
      ? tr("setThemeCat")
      : setView === "games"
        ? tr("setGamesCat")
        : tr("settingsTitle");
  }
  const setCard = $("set")?.querySelector(".card");
  if (setCard) setCard.scrollTop = 0;
  renderSettingsModal();
}

function closeSetAndOpenProfile() {
  $("set")?.classList.remove("open");
  openProfileModal();
}

function closeSetAndOpenStats() {
  $("set")?.classList.remove("open");
  openProfileModal();
  requestAnimationFrame(() => {
    const target = $("lblRatingCurveTitle");
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

function openSet(section = "menu") {
  setSettingsSection(typeof section === "string" ? section : "menu");
  $("set").classList.add("open");
}

/* ---------- Endgame Mastery & Coordinate Vision Trainer ---------- */
function openEndgameModal() {
  const list = $("endgameList");
  const l = lang();
  if (list) {
    list.innerHTML = (D.ENDGAME_DRILLS || []).map(eg => `
      <button type="button" class="endgame-row" onclick="startEndgameDrill('${esc(eg.id)}')">
        <div>
          <b>${esc(l === "ar" ? eg.nameAr : eg.nameEn)}</b>
          <small>${esc(l === "ar" ? eg.goalAr : eg.goalEn)}</small>
        </div>
        <span class="endgame-elo">${eg.side === "w" ? (l === "ar" ? "الأبيض" : "White") : (l === "ar" ? "الأسود" : "Black")} · ${eg.elo}</span>
      </button>
    `).join("");
  }
  $("endgameOv")?.classList.add("open");
}

function startEndgameDrill(id) {
  const eg = (D.ENDGAME_DRILLS || []).find(x => x.id === id);
  if (!eg) return;
  $("endgameOv")?.classList.remove("open");
  stopPuzzleRushState();
  hideLessonHud();
  blindfoldMatch = false;
  setZenMode(false);
  gid++; stopAllEngineWork(); cancelActiveAnimations();
  lowTimeAlerted = { w: false, b: false };
  hintArrow = null; threatArrow = null; threatAlertSq = null; premoveQueue = []; reviewCache = null; reviewMode = false; preHumanEval = null; liveEvals.clear();
  userArrows = []; userHighlights.clear();
  mode = "train"; onlineRoom = null; tc = D.TCS[0];
  bot = D.BOTS.find(b => b.e >= eg.elo && b.opening !== "alien" && !b.blindfold) || D.BOTS[5];
  human = eg.side; flipped = human === "b";
  selected = null; ended = null; done = false; viewIdx = null;
  if (!game.load(eg.fen)) game.reset();
  customStartFen = game.fen();
  clock = { w: tc.m * 60000, b: tc.m * 60000 };
  evalTxt = "+0.0"; $("evfill").style.height = "50%";
  hideEndBanner(); hideCoachBubble();
  botSpeechMuted = false;
  showBotSpeech("start");
  $("mode").textContent = (lang() === "ar" ? "نهاية: " : "Endgame · ") + (lang() === "ar" ? eg.nameAr : eg.nameEn);
  pill(ready ? "on" : (engine ? "" : "off"), ready ? "Stockfish 19" : (engine ? "Loading engine" : "Engine offline"));
  syncCoachUI();
  setPanelTab("moves");
  show("game");
  render();
  prepareLiveEval();
  toast(lang() === "ar" ? eg.goalAr : eg.goalEn, 3600);
}

let coordTimer = 0, coordActive = false, coordScore = 0, coordTimeLeft = 30, coordTarget = "e4", coordFlipped = false;
function pickNextCoord() {
  const files = "abcdefgh", ranks = "12345678";
  let next = coordTarget;
  while (next === coordTarget) {
    next = files[Math.floor(Math.random() * 8)] + ranks[Math.floor(Math.random() * 8)];
  }
  coordTarget = next;
  if ($("coordTargetVal")) $("coordTargetVal").textContent = coordTarget;
}

function renderCoordBoard() {
  const b = $("coordBoard");
  if (!b) return;
  const F = coordFlipped ? "hgfedcba" : "abcdefgh", R = coordFlipped ? "12345678" : "87654321";
  b.innerHTML = "";
  const frag = document.createDocumentFragment();
  for (let ri = 0; ri < 8; ri++) {
    for (let fi = 0; fi < 8; fi++) {
      const sq = F[fi] + R[ri];
      const cell = document.createElement("div");
      const isDark = ("abcdefgh".indexOf(F[fi]) + +R[ri]) % 2 === 1;
      cell.className = "sq " + (isDark ? "d" : "l");
      cell.dataset.sq = sq;
      frag.appendChild(cell);
    }
  }
  b.appendChild(frag);
  b.onclick = e => {
    const cell = e.target.closest("[data-sq]");
    if (cell) handleCoordTap(cell.dataset.sq);
  };
}

function updateCoordHud() {
  if ($("coordScoreVal")) $("coordScoreVal").textContent = String(coordScore);
  if ($("coordTimeVal")) $("coordTimeVal").textContent = coordTimeLeft + "s";
  if ($("coordBestVal")) $("coordBestVal").textContent = String(S.coordBest || 0);
  if ($("coordTargetVal")) $("coordTargetVal").textContent = coordTarget;
}

function openCoordTrainer() {
  coordActive = false;
  clearInterval(coordTimer); coordTimer = 0;
  coordScore = 0; coordTimeLeft = 30;
  pickNextCoord();
  renderCoordBoard();
  updateCoordHud();
  $("coordOv")?.classList.add("open");
}

function closeCoordTrainer() {
  coordActive = false;
  clearInterval(coordTimer); coordTimer = 0;
  $("coordOv")?.classList.remove("open");
}

function flipCoordTrainer() {
  coordFlipped = !coordFlipped;
  renderCoordBoard();
}

function startCoordDrill() {
  clearInterval(coordTimer);
  coordActive = true;
  coordScore = 0;
  coordTimeLeft = 30;
  pickNextCoord();
  updateCoordHud();
  coordTimer = setInterval(() => {
    coordTimeLeft--;
    updateCoordHud();
    if (coordTimeLeft <= 0) {
      clearInterval(coordTimer); coordTimer = 0;
      coordActive = false;
      if (coordScore > (S.coordBest || 0)) {
        S.coordBest = coordScore;
        save();
        updateCoordHud();
        A.playSound("endWin");
        toast(lang() === "ar" ? `رقم قياسي جديد: ${coordScore} مربع!` : `New Coordinate Record: ${coordScore}!`);
      } else {
        A.playSound("move");
        toast(lang() === "ar" ? `انتهى الوقت! نتيجتك: ${coordScore}` : `Time's up! Score: ${coordScore}`);
      }
    }
  }, 1000);
}

function handleCoordTap(sq) {
  if (!coordActive) startCoordDrill();
  const cell = $("coordBoard")?.querySelector(`[data-sq="${sq}"]`);
  if (sq === coordTarget) {
    coordScore++;
    A.playSound("move");
    if (cell) { cell.classList.add("coord-ok"); setTimeout(() => cell.classList.remove("coord-ok"), 220); }
    pickNextCoord();
  } else {
    A.playSound("illegal");
    if (cell) { cell.classList.add("coord-bad"); setTimeout(() => cell.classList.remove("coord-bad"), 240); }
  }
  updateCoordHud();
}

/* ---------- Interactive Chess Academy ---------- */
function setLessonCat(cat) {
  lessonFilterCat = cat || "all";
  document.querySelectorAll("#lessonsCatSeg button").forEach(b => {
    b.classList.toggle("on", b.dataset.cat === lessonFilterCat);
  });
  renderLessonsList(lessonFilterCat);
}

function renderLessonsList(filterCat = lessonFilterCat) {
  const listEl = $("lessonsList");
  if (!listEl || !PRO?.LESSONS) return;
  const isAr = lang() === "ar";
  const cat = filterCat || "all";
  const filtered = PRO.LESSONS
    .map((les, idx) => ({ les, idx }))
    .filter(({ les }) => {
      if (cat === "all") return true;
      if (cat === "pieces") return les.category === "pieces" || les.category === "basics";
      return les.category === cat;
    });
  listEl.innerHTML = filtered.map(({ les, idx }) => {
    const isDone = S.lessonsDone.includes(les.id);
    return `<button type="button" class="lesson-card${isDone ? " done" : ""}" onclick="startLesson(${idx})">
      <div class="lesson-card-num">${isDone ? "✓" : (idx + 1)}</div>
      <div class="lesson-card-body">
        <div class="lesson-card-head">
          <b>${esc(isAr ? les.titleAr : les.titleEn)}</b>
          <span class="lesson-card-tag">${esc(isAr ? les.levelAr : les.levelEn)} · +${les.xp} XP</span>
        </div>
        <small>${esc(isAr ? les.descAr : les.descEn)}</small>
      </div>
    </button>`;
  }).join("");
}

function openLessonsModal() {
  setLessonCat(lessonFilterCat || "all");
  $("lessonsOv")?.classList.add("open");
}

function renderLessonHud() {
  const hud = $("lessonHud");
  if (!hud) return;
  if (mode !== "lesson" || !activeLesson) {
    hud.style.display = "none";
    return;
  }
  const bubbleOpen = Boolean($("coachBubble")?.classList.contains("on"));
  hud.style.display = bubbleOpen ? "none" : "block";
  const les = activeLesson.lesson;
  const st = les.steps[activeLesson.stepIdx];
  const isAr = lang() === "ar";
  if ($("lessonStepPill")) {
    $("lessonStepPill").textContent = activeLesson.solved
      ? (isAr ? "مكتمل ✓" : "DONE ✓")
      : `${isAr ? "خطوة" : "STEP"} ${activeLesson.stepIdx + 1}/${les.steps.length}`;
  }
  if ($("lessonTitleVal")) $("lessonTitleVal").textContent = isAr ? les.titleAr : les.titleEn;
  if ($("lessonPromptVal")) {
    $("lessonPromptVal").textContent = activeLesson.solved
      ? `${tr("academyCompleted")}${activeLesson.feedback ? " — " + activeLesson.feedback : ""}`
      : (activeLesson.feedback || (isAr ? st?.promptAr : st?.promptEn) || "");
  }
  if ($("lessonHintBtn")) $("lessonHintBtn").disabled = Boolean(activeLesson.solved);
}

function showLessonMoveGuide() {
  if (mode !== "lesson" || !activeLesson) return;
  const st = activeLesson.lesson.steps[activeLesson.stepIdx];
  if (!st) return;
  const fromSq = st.demoSq || (() => {
    try {
      const mv = new Chess(game.fen()).move(st.expected);
      return mv?.from || null;
    } catch { return null; }
  })();
  if (!fromSq) return;
  const targets = Array.isArray(st.demoTargets) && st.demoTargets.length
    ? st.demoTargets
    : game.moves({ square: fromSq, verbose: true }).map(m => m.to);
  lessonGuideSqs = [fromSq, ...targets];
  lessonGuideArrows = targets.slice(0, 6).map(to => ({ from: fromSq, to }));
  render();
  toast(lang() === "ar" ? "لاحظ مربعات حركة هذه القطعة باللون الأزرق" : "Blue highlights show how this piece moves!", 2000);
}

function showLessonCoachBubble() {
  if (mode !== "lesson" || !activeLesson) return;
  const les = activeLesson.lesson;
  const st = les.steps[activeLesson.stepIdx];
  const isAr = lang() === "ar";
  const c = getCoach();
  const basePrompt = activeLesson.solved
    ? `${tr("academyCompleted")}${activeLesson.feedback ? " — " + activeLesson.feedback : ""}`
    : (activeLesson.feedback || (isAr ? st?.promptAr : st?.promptEn) || "");
  let text = basePrompt;
  if (!activeLesson.solved && activeLesson.failed && st?.expected) {
    let mvTip = "";
    try {
      const mv = new Chess(game.fen()).move(st.expected);
      if (mv) mvTip = isAr ? `ركّز على النقل من ${mv.from} (${mv.san}) — ${basePrompt}` : `Try moving from ${mv.from} (${basePrompt})`;
    } catch {}
    text = mvTip || basePrompt;
  } else if (!activeLesson.solved && !activeLesson.feedback) {
    text = basePrompt;
  }
  const acts = [];
  if (!activeLesson.solved) {
    acts.push({ label: tr("academyShowMovesBtn"), fn: () => showLessonMoveGuide() });
    acts.push({ label: tr("hint"), fn: () => showLessonHint() });
    acts.push({ label: tr("puzzleCoachBtn"), fn: () => askLessonCoachAI() });
  } else {
    acts.push({
      label: tr("academyNextLessonBtn"),
      fn: () => {
        const lessons = PRO?.LESSONS || [];
        const curIdx = lessons.findIndex(x => x.id === les.id);
        startLesson((curIdx + 1) % lessons.length);
      }
    });
  }
  showCoachBubble(text, acts, "stockfish", c.id);
  renderLessonHud();
}

async function askLessonCoachAI() {
  if (mode !== "lesson" || !activeLesson) return;
  const les = activeLesson.lesson;
  const st = les.steps[activeLesson.stepIdx];
  const isAr = lang() === "ar";
  const c = getCoach();
  const acts = [
    { label: tr("academyShowMovesBtn"), fn: () => showLessonMoveGuide() },
    { label: tr("hint"), fn: () => showLessonHint() },
    { label: tr("puzzleCoachBtn"), fn: () => askLessonCoachAI() }
  ];
  const localMsg = (isAr ? st?.promptAr : st?.promptEn) || "";
  showCoachBubble(localMsg, acts, "stockfish", c.id, navigator.onLine);
  if (!navigator.onLine) return;
  const myGid = gid;
  const out = await requestCoachReply({
    kind: "lesson_guide",
    message: `${isAr ? les.titleAr : les.titleEn}: ${localMsg}`,
    bestMove: st?.expected || "",
    coachOverride: c.id
  });
  if (gid !== myGid || mode !== "lesson") return;
  showCoachBubble(out.reply, acts, out.source, c.id, false);
}

function loadLessonStep(stepIdx) {
  const les = activeLesson?.lesson;
  const st = les?.steps?.[stepIdx];
  if (!st) return;
  activeLesson.stepIdx = stepIdx;
  activeLesson.failed = false;
  activeLesson.feedback = "";
  lessonGuideSqs = [];
  lessonGuideArrows = [];
  customStartFen = st.fen;
  game.load(st.fen);
  human = st.side || game.turn();
  flipped = human === "b";
  selected = null;
  premoveQueue = [];
  ended = null;
  done = false;
  viewIdx = null;
  hintArrow = null;
  threatArrow = null;
  userArrows = [];
  userHighlights.clear();
  $("mode").textContent = (lang() === "ar" ? "أكاديمية · " : "Academy · ") + (lang() === "ar" ? les.titleAr : les.titleEn);
  pill("on", `+${les.xp} XP`);
  $("evfill").style.height = "50%";
  showLessonCoachBubble();
  render();
}

function startLesson(idx) {
  const les = PRO?.LESSONS?.[idx];
  if (!les) return;
  $("lessonsOv")?.classList.remove("open");
  stopPuzzleRushState();
  setZenMode(false);
  gid++; stopAllEngineWork(); cancelActiveAnimations();
  lowTimeAlerted = { w: false, b: false };
  blindfoldMatch = false;
  mode = "lesson";
  onlineRoom = null;
  tc = D.TCS[0];
  reviewCache = null;
  reviewMode = false;
  preHumanEval = null;
  liveEvals.clear();
  premoveQueue = [];
  hideEndBanner(); hideBotBubble();
  activeLesson = { lesson: les, idx, stepIdx: 0, solved: false, failed: false, feedback: "" };
  document.body.classList.add("lesson-mode");
  show("game");
  setPanelTab("moves");
  loadLessonStep(0);
}

function completeActiveLesson() {
  if (!activeLesson || activeLesson.solved) return;
  activeLesson.solved = true;
  lessonGuideSqs = [];
  lessonGuideArrows = [];
  const les = activeLesson.lesson;
  if (!S.lessonsDone.includes(les.id)) {
    S.lessonsDone.push(les.id);
    S.leagueXp = Math.min(1000000, (S.leagueXp || 0) + (les.xp || 50));
    if (PRO?.LESSONS && S.lessonsDone.length >= PRO.LESSONS.length) {
      unlockBadge("academy_grad");
      toast(tr("academyAllDone"), 3800);
    } else {
      toast(`${tr("academyCompleted")} +${les.xp} XP`, 2800);
    }
    save();
  } else {
    toast(tr("academyCompleted"), 2200);
  }
  A.playSound("endWin");
  showLessonCoachBubble();
  render();
}

function handleLessonMove(from, to, promotion) {
  if (!activeLesson || activeLesson.solved) return;
  const les = activeLesson.lesson;
  const st = les.steps[activeLesson.stepIdx];
  if (!st) return;
  const snap = game.fen();
  const m = game.move({ from, to, promotion });
  selected = null;
  hintArrow = null;
  lessonGuideSqs = [];
  lessonGuideArrows = [];
  if (!m) { skipNextAnim = false; render(); return; }
  const clean = s => String(s || "").replace(/[+#]/g, "");
  if (m.san === st.expected || clean(m.san) === clean(st.expected)) {
    queueAnimFromMove(m);
    A.soundForMove(m, game.in_check());
    activeLesson.failed = false;
    const isAr = lang() === "ar";
    activeLesson.feedback = (isAr ? st.explainAr : st.explainEn) || "";
    const myGid = gid;
    const hasNext = activeLesson.stepIdx + 1 < les.steps.length;
    showLessonCoachBubble();
    render();
    if (st.reply) {
      setTimeout(() => {
        if (myGid !== gid || mode !== "lesson" || !activeLesson) return;
        const r = game.move(st.reply);
        if (r) {
          queueAnimFromMove(r);
          A.soundForMove(r, game.in_check());
          render();
        }
        if (hasNext) {
          setTimeout(() => {
            if (myGid !== gid || mode !== "lesson" || !activeLesson) return;
            loadLessonStep(activeLesson.stepIdx + 1);
          }, 560);
        } else {
          completeActiveLesson();
        }
      }, 360);
    } else if (hasNext) {
      setTimeout(() => {
        if (myGid !== gid || mode !== "lesson" || !activeLesson) return;
        loadLessonStep(activeLesson.stepIdx + 1);
      }, 650);
    } else {
      completeActiveLesson();
    }
  } else {
    skipNextAnim = false;
    A.playSound("error");
    activeLesson.failed = true;
    game.load(snap);
    showLessonCoachBubble();
    render();
    toast(lang() === "ar" ? "ليست النقلة المطلوبة — اضغط توضيح الحركة أو تلميح" : "Not the target move — tap How It Moves or Hint", 1900);
  }
}

function showLessonHint() {
  if (mode !== "lesson" || !activeLesson || activeLesson.solved) return;
  const st = activeLesson.lesson.steps[activeLesson.stepIdx];
  if (!st?.expected) return;
  const tmp = new Chess(game.fen());
  const mv = tmp.move(st.expected);
  if (mv) {
    const c = getCoach();
    const isAr = lang() === "ar";
    hintArrow = { from: mv.from, to: mv.to };
    renderArrows();
    const hintMsg = isAr
      ? `حرّك من ${mv.from} إلى ${mv.to} (${mv.san}) — ${st.promptAr || ""}`
      : `Move from ${mv.from} to ${mv.to} (${mv.san}) — ${st.promptEn || ""}`;
    const acts = [
      { label: tr("academyShowMovesBtn"), fn: () => showLessonMoveGuide() },
      { label: tr("hint"), fn: () => showLessonHint() },
      { label: tr("puzzleCoachBtn"), fn: () => askLessonCoachAI() }
    ];
    showCoachBubble(hintMsg, acts, "stockfish", c.id);
    toast(mv.san, 2200);
  }
}

["set", "revOv", "appOv", "ng", "coachNg", "coachPickerOv", "local2pOv", "authOv", "histOv", "profileOv", "rushOv", "leagueOv", "playHubOv", "gameOptOv", "fenPgnOv", "endgameOv", "coordOv", "lessonsOv", "chatOv", "legalOv"].forEach(id => {
  const el = $(id);
  if (!el) return;
  el.onclick = e => {
    if (e.target.id === id) {
      if (id === "playHubOv") closePlayHub();
      else if (id === "coordOv") closeCoordTrainer();
      else el.classList.remove("open");
    }
  };
});

/* ---------- PC Keyboard Shortcuts ---------- */
window.addEventListener("keydown", e => {
  if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
  if (e.key === "Escape") {
    document.querySelectorAll(".ov.open").forEach(o => {
      if (o.id === "coordOv") closeCoordTrainer();
      else o.classList.remove("open");
    });
    syncBottomNav(getCurrentViewId());
    clearAnns(); return;
  }
  if (!$("game").classList.contains("on")) return;
  if (e.key === "ArrowLeft") { e.preventDefault(); navBack(); }
  else if (e.key === "ArrowRight") { e.preventDefault(); navFwd(); }
  else if (e.key === "ArrowUp") { e.preventDefault(); goStart(); }
  else if (e.key === "ArrowDown") { e.preventDefault(); goEnd(); }
  else if (e.key === " " && mode === "analyze") { e.preventDefault(); playAnalysisLine(0); }
  else if (e.key === "f" || e.key === "F") flip();
  else if (e.key === "h" || e.key === "H") askHint();
  else if (e.key === "t" || e.key === "T") askThreat();
  else if (e.key === "u" || e.key === "U") undo();
  else if (e.key === "c" || e.key === "C") { clearAnns(); clearAllPremoves(); }
});

/* ---------- PWA Install & SW ---------- */
let deferredInstall = null;
const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
window.addEventListener("beforeinstallprompt", e => {
  e.preventDefault(); deferredInstall = e;
  if (!isStandalone) { $("installBtn").style.display = "grid"; $("pwaInstallAction").style.display = "block"; }
});
window.addEventListener("appinstalled", () => { deferredInstall = null; $("installBtn").style.display = "none"; $("pwaInstallAction").style.display = "none"; });
if (!isStandalone && /android|iphone|ipad|ipod/i.test(navigator.userAgent)) $("installBtn").style.display = "grid";
function openAppModal() { $("appOv").classList.add("open"); }
async function triggerPWAInstall() {
  if (!deferredInstall) return;
  try {
    await deferredInstall.prompt();
    await deferredInstall.userChoice;
  } catch {}
  deferredInstall = null;
  if ($("pwaInstallAction")) $("pwaInstallAction").style.display = "none";
}
function copyAppUrl() { copyTextSafe(location.origin, "URL copied!"); }
if ("serviceWorker" in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let swReloading = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController || swReloading) return;
    swReloading = true;
    window.location.reload();
  });
  navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" })
    .then(reg => { reg.update().catch(() => {}); })
    .catch(() => {});
}

/* ---------- Boot ---------- */
function initEngine() {
  try {
    engine = new Worker("/stockfish-19-lite-single.js");
    engine.onmessage = e => onEngine(String(e.data));
    engine.onerror = () => fail("Local engine failed to load.");
    engine.postMessage("uci");
    setTimeout(() => { if (!ready) fail("Engine did not respond."); }, 20000);
  } catch (e) { fail(e.message); }
}

function bootAuth() {
  if (window.ChessiumAuth) {
    window.ChessiumAuth.init(onAuthStateUpdated);
  } else {
    setTimeout(bootAuth, 80);
  }
}

document.addEventListener("pointermove", e => {
  if (drag || document.body.classList.contains("dragging-piece")) return;
  const card = e.target.closest?.(".userbar, .playbig, .spotlight-card, .quests-box");
  if (!card) return;
  const r = card.getBoundingClientRect();
  if (!r.width || !r.height) return;
  card.style.setProperty("--mx", Math.round(((e.clientX - r.left) / r.width) * 100) + "%");
  card.style.setProperty("--my", Math.round(((e.clientY - r.top) / r.height) * 100) + "%");
}, { passive: true });

applyTheme();
applyLanguage();
initBottomNavScrubber();
initReplayNextHold();
syncCoachUI();
updateConnectivityUI();
render();
initEngine();
connectWS();
if (new URLSearchParams(location.search).get("onboarding") === "1") {
  dismissBootSplash(true);
  openOnboardingFlow(1);
} else {
  authBootTimer = setTimeout(() => {
    if (!document.body.classList.contains("auth-booting")) return;
    const savedUser = window.ChessiumAuth?.getUser?.() || null;
    const rememberSession = Boolean(savedUser || getAuthHint() || !navigator.onLine);
    const showWelcome = !rememberSession && PRO?.shouldShowWelcomeGate?.({
      user: savedUser,
      authReady: true,
      guestDismissed: welcomeGuestDismissed,
      isOnboarding: false,
      searchParams: location.search
    });
    if (showWelcome) openWelcomeGate();
    else home();
    dismissBootSplash(false);
  }, 6000);
}
bootAuth();
