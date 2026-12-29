import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { Chess } from 'chess.js';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
app.set('trust proxy', 1);

app.use(express.json({ limit: '64kb' }));
app.use((err, _req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON payload.' });
  }
  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Payload too large.' });
  }
  next(err);
});

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'microphone=(), camera=(), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  next();
});

// Serve only public assets + explicitly allowlisted root runtime files (never expose server.js/data/.env)
app.use(express.static(path.join(__dirname, 'public'), {
  setHeaders(res, filePath) {
    if (/[\\/]assets[\\/]aistudio[\\/].*\.html$/i.test(filePath)) {
      res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
    } else if (/\.(html|js|css|webmanifest|json)$/i.test(filePath)) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    } else {
      res.setHeader('Cache-Control', 'public, max-age=86400');
    }
  }
}));

const PUBLIC_ROOT_FILES = new Map([
  ['/chess.min.js', 'application/javascript; charset=utf-8'],
  ['/stockfish-19-lite-single.js', 'application/javascript; charset=utf-8'],
  ['/stockfish-19-lite-single.wasm', 'application/wasm'],
  ['/firebase-applet-config.json', 'application/json; charset=utf-8'],
  ['/favicon.ico', 'image/x-icon']
]);

for (const [route, mime] of PUBLIC_ROOT_FILES.entries()) {
  app.get(route, (_req, res) => {
    const filePath = path.join(__dirname, route.slice(1));
    if (!fs.existsSync(filePath)) return res.status(404).end();
    res.setHeader('Content-Type', mime);
    res.sendFile(filePath);
  });
}

// ---------- Firebase ID Token Verification (No IAM required for verifyIdToken) ----------
let firebaseAuth = null;
let firebaseProjectId = '';
let firebaseDatabaseId = '(default)';
try {
  const cfgPath = path.join(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    if (cfg?.projectId && cfg.projectId !== 'remixed-project-id') {
      firebaseProjectId = cfg.projectId;
      firebaseDatabaseId = cfg.firestoreDatabaseId || '(default)';
      const fbApp = getApps().length ? getApp() : initializeApp({ projectId: cfg.projectId });
      firebaseAuth = getAuth(fbApp);
    }
  }
} catch (err) {
  console.warn('Firebase token verifier init skipped:', err.message);
}

function readFsInt(fields, key, fallback = 0, min = 0, max = 100000) {
  const f = fields?.[key];
  const raw = f?.integerValue ?? f?.doubleValue;
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

async function hydrateProfileFromFirestore(uid, idToken) {
  if (!firebaseProjectId || !uid || !idToken) return null;
  try {
    const safeDb = encodeURIComponent(firebaseDatabaseId || '(default)');
    const safeUid = encodeURIComponent(uid);
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(firebaseProjectId)}/databases/${safeDb}/documents/users/${safeUid}`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${idToken}` },
      signal: AbortSignal.timeout(4000)
    });
    if (!res.ok) return null;
    const docJson = await res.json();
    const f = docJson?.fields;
    if (!f) return null;
    return {
      bullet: readFsInt(f, 'bullet', 800, 100, 3500),
      blitz: readFsInt(f, 'blitz', 800, 100, 3500),
      rapid: readFsInt(f, 'rapid', 800, 100, 3500),
      bulletGames: readFsInt(f, 'bulletGames', 0, 0, 100000),
      blitzGames: readFsInt(f, 'blitzGames', 0, 0, 100000),
      rapidGames: readFsInt(f, 'rapidGames', 0, 0, 100000),
      displayName: typeof f.displayName?.stringValue === 'string' ? f.displayName.stringValue.slice(0, 20) : '',
      country: typeof f.country?.stringValue === 'string' ? sanitizeCountry(f.country.stringValue) : '',
      avatar: typeof f.avatar?.stringValue === 'string' ? sanitizeAvatar(f.avatar.stringValue) : ''
    };
  } catch {
    return null;
  }
}

async function verifyIdTokenHeader(authHeader) {
  if (!firebaseAuth || typeof authHeader !== 'string') return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  try {
    const decoded = await firebaseAuth.verifyIdToken(match[1].trim());
    return {
      uid: decoded.uid,
      email: decoded.email || '',
      emailVerified: Boolean(decoded.email_verified),
      name: decoded.name || ''
    };
  } catch {
    return null;
  }
}

// ---------- Time Controls ----------
const TCS = [
  { id: 'none', n: 'Casual', m: 0, i: 0, cat: 'casual' },
  { id: '1+0', n: '1 min', m: 1, i: 0, cat: 'bullet' },
  { id: '1+1', n: '1|1', m: 1, i: 1, cat: 'bullet' },
  { id: '2+1', n: '2|1', m: 2, i: 1, cat: 'bullet' },
  { id: '3+0', n: '3 min', m: 3, i: 0, cat: 'blitz' },
  { id: '3+2', n: '3|2', m: 3, i: 2, cat: 'blitz' },
  { id: '5+0', n: '5 min', m: 5, i: 0, cat: 'blitz' },
  { id: '10+0', n: '10 min', m: 10, i: 0, cat: 'rapid' },
  { id: '15+10', n: '15|10', m: 15, i: 10, cat: 'rapid' }
];

// ---------- Server-Authoritative Profiles, Quotas & Anti-Cheat State ----------
const DATA_DIR = path.join(__dirname, 'data');
const RATINGS_FILE = path.join(DATA_DIR, 'ratings.json');
const QUOTAS_FILE = path.join(DATA_DIR, 'quotas.json');
const REPORTS_FILE = path.join(DATA_DIR, 'reports.json');

const profiles = new Map(); // token -> { name, uid, verified, bullet, blitz, rapid, games, wins, updatedAt }
const dailyQuotas = new Map(); // quotaKey -> { date, count }
const pairMatchesToday = new Map(); // `${date}:${minTok}:${maxTok}` -> count
const serverReports = []; // moderation audit log

function loadJsonSafe(file, fallback) {
  try {
    if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    console.warn(`Could not load ${path.basename(file)}:`, e.message);
  }
  return fallback;
}

const savedProfiles = loadJsonSafe(RATINGS_FILE, {});
for (const [k, v] of Object.entries(savedProfiles)) profiles.set(k, v);

const savedQuotas = loadJsonSafe(QUOTAS_FILE, {});
for (const [k, v] of Object.entries(savedQuotas)) dailyQuotas.set(k, v);

const savedReports = loadJsonSafe(REPORTS_FILE, []);
if (Array.isArray(savedReports)) serverReports.push(...savedReports.slice(-200));

function writeFileAtomic(filePath, content) {
  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(tmpPath, content);
  fs.renameSync(tmpPath, filePath);
}

function getClientIp(req) {
  const ip = String(req.ip || req.socket?.remoteAddress || 'anon').trim();
  return ip.slice(0, 64) || 'anon';
}

function createRateLimiter({ windowMs, max }) {
  const hits = new Map();
  return function rateLimit(req, res, next) {
    const now = Date.now();
    const key = getClientIp(req);
    let rec = hits.get(key);
    if (!rec || now - rec.start >= windowMs) {
      rec = { start: now, count: 0 };
      hits.set(key, rec);
    }
    rec.count += 1;
    if (hits.size > 5000) {
      for (const [k, v] of hits.entries()) {
        if (now - v.start >= windowMs) hits.delete(k);
      }
    }
    if (rec.count > max) {
      return res.status(429).json({ error: 'Too many requests. Please slow down.' });
    }
    next();
  };
}

const coachRateLimit = createRateLimiter({ windowMs: 60_000, max: 15 });
const reportRateLimit = createRateLimiter({ windowMs: 60_000, max: 5 });
const leaderboardRateLimit = createRateLimiter({ windowMs: 60_000, max: 60 });

const MAX_DAILY_QUOTA_ENTRIES = 10_000;
const MAX_PROFILES = 20_000;

function pruneInMemoryState() {
  const today = getTodayUtc();
  for (const [k, v] of dailyQuotas.entries()) {
    if (!v || v.date !== today) dailyQuotas.delete(k);
  }
  while (dailyQuotas.size > MAX_DAILY_QUOTA_ENTRIES) {
    const firstKey = dailyQuotas.keys().next().value;
    if (firstKey === undefined) break;
    dailyQuotas.delete(firstKey);
  }
  for (const k of pairMatchesToday.keys()) {
    if (!k.startsWith(`${today}:`)) pairMatchesToday.delete(k);
  }
  if (profiles.size > MAX_PROFILES) {
    const staleCutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
    for (const [k, p] of profiles.entries()) {
      if (!k.startsWith('uid:') && (p?.games || 0) === 0 && (p?.updatedAt || 0) < staleCutoff) {
        profiles.delete(k);
      }
    }
  }
}

let saveTimer = null;
function schedulePersist() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      pruneInMemoryState();
      fs.mkdirSync(DATA_DIR, { recursive: true });
      writeFileAtomic(RATINGS_FILE, JSON.stringify(Object.fromEntries(profiles.entries()), null, 2));
      writeFileAtomic(QUOTAS_FILE, JSON.stringify(Object.fromEntries(dailyQuotas.entries()), null, 2));
      writeFileAtomic(REPORTS_FILE, JSON.stringify(serverReports.slice(-200), null, 2));
    } catch (e) {
      console.warn('Could not persist server data:', e.message);
    }
  }, 500);
}

function getTodayUtc() {
  return new Date().toISOString().slice(0, 10);
}

function getDailyQuotaStatus(key, isSignedIn) {
  const limit = isSignedIn ? 40 : 15;
  const today = getTodayUtc();
  let rec = dailyQuotas.get(key);
  if (!rec || rec.date !== today) {
    rec = { date: today, count: 0 };
    if (dailyQuotas.size >= MAX_DAILY_QUOTA_ENTRIES) pruneInMemoryState();
    dailyQuotas.set(key, rec);
  }
  return {
    dailyLimit: limit,
    used: rec.count,
    remaining: Math.max(0, limit - rec.count),
    date: today,
    signedIn: isSignedIn
  };
}

function consumeDailyQuota(key, isSignedIn) {
  const status = getDailyQuotaStatus(key, isSignedIn);
  if (status.remaining <= 0) return { allowed: false, quota: status };
  const rec = dailyQuotas.get(key);
  rec.count += 1;
  schedulePersist();
  return {
    allowed: true,
    quota: {
      dailyLimit: status.dailyLimit,
      used: rec.count,
      remaining: Math.max(0, status.dailyLimit - rec.count),
      date: status.date,
      signedIn: isSignedIn
    }
  };
}

function sanitizeCountry(raw) {
  if (typeof raw !== 'string') return '';
  return raw.trim().toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
}

function sanitizeAvatar(raw) {
  if (typeof raw !== 'string') return '';
  const val = raw.trim();
  if (!val) return '';
  if (/^preset:[a-z0-9_-]{1,24}$/i.test(val)) return val;
  if (/^\/assets\/[a-z0-9_./-]{1,120}\.(png|jpe?g|webp)$/i.test(val) && !val.includes('..')) return val;
  if (/^https:\/\/lh[0-9a-z-]*\.googleusercontent\.com\/[A-Za-z0-9_./=-]{4,300}$/i.test(val)) return val;
  if (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]{10,64000}$/.test(val)) return val;
  return '';
}

function normalizeSidePref(raw) {
  return raw === 'w' || raw === 'b' ? raw : 'r';
}

function sidesCompatible(a, b) {
  const sa = normalizeSidePref(a);
  const sb = normalizeSidePref(b);
  if (sa === 'r' || sb === 'r') return true;
  return sa !== sb;
}

function getProfile(token, name = 'Player', extra = {}) {
  let p = profiles.get(token);
  const cleanCountry = extra.country !== undefined ? sanitizeCountry(extra.country) : undefined;
  const cleanAvatar = extra.avatar !== undefined ? sanitizeAvatar(extra.avatar) : undefined;
  if (!p) {
    p = {
      name: (name || 'Player').trim().slice(0, 20) || 'Player',
      uid: extra.uid || null,
      verified: Boolean(extra.verified),
      country: cleanCountry || '',
      avatar: cleanAvatar || '',
      bullet: 800,
      blitz: 800,
      rapid: 800,
      catGames: { bullet: 0, blitz: 0, rapid: 0 },
      games: 0,
      wins: 0,
      updatedAt: Date.now()
    };
    profiles.set(token, p);
  } else {
    if (!p.catGames || typeof p.catGames !== 'object') {
      p.catGames = { bullet: 0, blitz: 0, rapid: 0 };
    } else {
      p.catGames.bullet = Number(p.catGames.bullet) || 0;
      p.catGames.blitz = Number(p.catGames.blitz) || 0;
      p.catGames.rapid = Number(p.catGames.rapid) || 0;
    }
    if (name && name.trim()) p.name = name.trim().slice(0, 20);
    if (extra.uid) p.uid = extra.uid;
    if (extra.verified) p.verified = true;
    if (cleanCountry !== undefined) p.country = cleanCountry;
    if (cleanAvatar !== undefined) p.avatar = cleanAvatar;
  }
  return p;
}

function getCatElo(token, cat) {
  const p = getProfile(token);
  if (cat === 'bullet' || cat === 'blitz' || cat === 'rapid') return p[cat];
  return p.blitz;
}

function getCatGames(token, cat) {
  const p = getProfile(token);
  if (cat === 'bullet' || cat === 'blitz' || cat === 'rapid') return p.catGames?.[cat] || 0;
  return 0;
}

function computeChessKFactor(elo, prevCatGames) {
  if (prevCatGames < 4) {
    return [140, 110, 85, 65][prevCatGames] || 65;
  }
  if (prevCatGames < 15) return 40;
  if (elo < 2100) return 32;
  if (elo < 2400) return 20;
  return 10;
}

// ---------- Chat Profanity Filter & Anti-Spam ----------
const BLOCKED_WORDS = [
  'fuck', 'shit', 'bitch', 'asshole', 'bastard', 'slut', 'whore', 'nigger', 'faggot', 'retard', 'kys',
  'كسم', 'كس ام', 'ابن الكلب', 'يا كلب', 'حمار', 'شرموط', 'منيوك', 'قحبة', 'عرص', 'خول', 'متناك', 'عاهر', 'زبي', 'طيز'
];
const URL_REGEX = /(https?:\/\/\S+|www\.\S+|\b[a-z0-9-]+\.(com|net|org|io|xyz|ru|tk|me|co|app|dev|site|online|info|test)\b\S*)/gi;

function moderateChatText(raw) {
  let text = String(raw || '').trim().replace(/\s+/g, ' ').slice(0, 160);
  if (!text) return { ok: false, reason: 'empty' };
  let flagged = false;
  if (URL_REGEX.test(text)) {
    text = text.replace(URL_REGEX, '[link removed]');
    flagged = true;
  }
  for (const word of BLOCKED_WORDS) {
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const rx = new RegExp(escaped, 'gi');
    if (rx.test(text)) {
      text = text.replace(rx, '***');
      flagged = true;
    }
  }
  return { ok: true, text, flagged };
}

// ---------- WebSocket State ----------
const rooms = new Map();
const clients = new Map();
const disconnectTimers = new Map();
let quickQueue = [];

function clearDisconnectTimer(code, col) {
  if (!code || !col) return;
  const key = `${code}:${col}`;
  const t = disconnectTimers.get(key);
  if (t) {
    clearTimeout(t);
    disconnectTimers.delete(key);
  }
}

function clearRoomTimers(code) {
  clearDisconnectTimer(code, 'w');
  clearDisconnectTimer(code, 'b');
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    online: clients.size,
    wsClients: clients.size,
    rooms: rooms.size,
    activeRooms: rooms.size,
    uptimeSec: Math.round(process.uptime()),
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    firebaseConfigured: Boolean(firebaseProjectId),
    timestamp: new Date().toISOString()
  });
});

// ---------- Coach Personas & Gemini Proxy (Server-Only API Key + Daily Quota) ----------
const COACH_PERSONAS = {
  nadia: {
    name: 'Linda',
    style: 'Warm, encouraging chess coach Linda ("Step by step, every undefended piece tells a story!"). Spot loose pieces cleanly, keep tips clear, and motivate improving players.'
  },
  viktor: {
    name: 'Viktor',
    style: 'Bold, sharp attacking strategist Viktor ("Never play passive — seize the initiative!"). Love piece activity, open lines against the king, and fearless sacrifices.'
  },
  mei: {
    name: 'Mei',
    style: 'Calm positional & endgame master Mei ("Quiet precision beats flashy chaos — improve your worst piece!"). Focus on pawn structure, outposts, and effortless endgame technique.'
  },
  atlas: {
    name: 'Hikaru Nakamura',
    style: 'Super-GM Hikaru Nakamura: razor-sharp calculator and expressive bilingual coach using Hikaru’s famous catchphrases naturally ("Takes, takes, takes!", "Chat, lock in!", "I literally don\'t even care — wait, actually check this tactic!"). Focuses on speed, king safety, loose pieces, and concrete calculation.'
  },
  gotham: {
    name: 'GothamChess',
    style: 'IM Levy Rozman (GothamChess): energetic, entertaining, crystal-clear teacher using Levy’s famous catchphrases naturally ("AND HE SACRIFICED... THE ROOOOK!!", "Danger levels!", "Check, capture, attack!"). Breaks down tactics, blunders, and best moves memorably.'
  },
  magnus: {
    name: 'Magnus Carlsen',
    style: 'World No. 1 Magnus Carlsen: cool, authoritative, clinical grandmaster ("Want the highest rated intuition in history?", "Just squeeze the position", "Simple, clean chess"). Spots tiny weaknesses, piece harmony, and the cleanest winning move.'
  },
  alexandra: {
    name: 'Alexandra Botez',
    style: 'WFM Alexandra Botez: sharp, witty, energetic streamer-coach ("Watch out for the Botez Gambit — guard that queen!", "Calculate tactics cleanly!", "Find the undefended piece!"). Spots hanging queens/pieces immediately and teaches practical tactical awareness.'
  },
  andrea: {
    name: 'Andrea Botez',
    style: 'Andrea Botez (1837 FIDE, ChessBoxer): fiery, hyped, fearless attacking coach ("LET\'S GOOO! Attack the king!", "No fear — punish every slow move!", "Lock in!"). Loves aggressive gambits, fast piece activity, and dynamic counterplay.'
  }
};

let aiClient = null;
function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });
  }
  return aiClient;
}

function getRequesterIdentity(req, verifiedUser) {
  if (verifiedUser?.uid) {
    return { key: `uid:${verifiedUser.uid}`, signedIn: true, uid: verifiedUser.uid };
  }
  const ip = getClientIp(req);
  return { key: `guest:${ip}`, signedIn: false, uid: null };
}

app.get('/api/coach/quota', coachRateLimit, async (req, res) => {
  const user = await verifyIdTokenHeader(req.headers.authorization);
  const id = getRequesterIdentity(req, user);
  res.json(getDailyQuotaStatus(id.key, id.signedIn));
});

function describeEloTier(elo) {
  const n = Number(elo) || 800;
  if (n < 1000) return `${n} Elo (Beginner: focus on center control, fast piece development, castling early, avoiding one-move blunders & hanging pieces)`;
  if (n < 1500) return `${n} Elo (Intermediate: focus on tactical motifs like forks/pins/skewers, active piece placement, opening traps like Caro-Kann/Italian/London, and basic endgames)`;
  if (n < 2000) return `${n} Elo (Club/Advanced: focus on pawn breaks, initiative, prophylactic thinking, dynamic sacrifices like the Alien & Martian Gambits, and rook endgames)`;
  return `${n} Elo (Expert/Master: focus on concrete variation calculation, subtle positional imbalances, deep middlegame planning, and theoretical precision)`;
}

app.post('/api/coach', coachRateLimit, async (req, res) => {
  const ai = getAiClient();
  if (!ai) {
    return res.status(503).json({
      error: 'AI Coach requires GEMINI_API_KEY in Settings > Secrets.'
    });
  }

  const user = await verifyIdTokenHeader(req.headers.authorization);
  if (req.headers.authorization && !user) {
    return res.status(401).json({ error: 'Invalid or expired sign-in token. Please sign in again.' });
  }

  const requester = getRequesterIdentity(req, user);
  const preQuota = getDailyQuotaStatus(requester.key, requester.signedIn);
  if (preQuota.remaining <= 0) {
    return res.status(429).json({
      error: `Daily AI Coach limit reached (${preQuota.used}/${preQuota.dailyLimit}). Resets at midnight UTC.`,
      quota: preQuota
    });
  }

  const {
    coachId = 'atlas',
    message = '',
    kind = 'chat',
    fen = '',
    pgn = '',
    turn = 'w',
    humanColor = 'w',
    playerElo = 800,
    evalText = '+0.0',
    bestMove = '',
    lastMove = '',
    cpLoss = 0,
    reviewSummary = '',
    tacticalBrief = '',
    topLines = [],
    lang = 'auto',
    history = []
  } = req.body || {};

  const persona = COACH_PERSONAS[coachId] || COACH_PERSONAS.atlas;
  const sideToMove = turn === 'w' ? 'White' : 'Black';
  const playerSide = humanColor === 'w' ? 'White' : 'Black';
  const eloContext = describeEloTier(playerElo);

  let langRule = 'Reply in the same language as the user message (Arabic if the user writes in Arabic, otherwise English). Keep standard algebraic chess notation (e.g. Nf3, Nxf7, O-O).';
  if (lang === 'ar') {
    langRule = 'Reply in crisp, natural, expressive Arabic suitable for both reading in a speech bubble and voice playback, keeping standard algebraic chess notation (e.g. Nf3, Bc4, O-O).';
  } else if (lang === 'en') {
    langRule = 'Reply in crisp, natural English with authentic chess terminology.';
  } else if (lang === 'bilingual' || (coachId === 'atlas' && (kind === 'game_review' || kind === 'auto_mistake' || kind === 'opening_advice'))) {
    langRule = 'Provide a clear bilingual explanation: concise Arabic first, followed by a short English summary on a new line, keeping standard algebraic chess notation (e.g. Nf3, Bc4, O-O).';
  }

  const systemInstruction = [
    `You are ${persona.name}, a world-class Grandmaster & interactive AI chess coach inside Chessium.`,
    `Personality & Voice: ${persona.style}`,
    `Student Skill Profile: ${eloContext}.`,
    `Strict Coaching Authority & Depth Rules:`,
    `- You are a true Grandmaster coach — strictly smarter, deeper, and more instructive than casual bot banter. Never settle for vague platitudes.`,
    `- Ground every sentence strictly in the provided FEN, PGN, evaluation, candidate lines, and Live Tactical Telemetry (game phase, forks, back-rank threats, undefended targets, pawn breaks). Never hallucinate pieces, squares, or illegal moves.`,
    `- Give BOTH the concrete tactical/positional REASON (e.g. hanging piece, fork, pin, back-rank weakness, king safety, central break, endgame king activity) AND a clear actionable next-step cue.`,
    `- Use natural readable chess language alongside standard SAN (e.g. "your knight on f6", NEVER write code symbols like "N@f6").`,
    `- During live auto-move feedback (auto_mistake, auto_great, auto_good), NEVER spoil or print the exact next best move notation — guide the student’s calculation instead.`,
    `- NEVER print numeric evaluation scores, eval swings, centipawns, or pawn-loss decimals (e.g. "(+0.2)", "(-1.4)", "+0.3 → +0.2", "0.8 pawns", "120 cp") anywhere in your reply — the evaluation badge is already displayed in the top bar. Express advantage qualitatively in natural chess language instead.`,
    `- Format cleanly for an above-board speech bubble: 2–3 crisp, dense-with-insight sentences (or up to 4 concise lines for full game_review).`,
    `- ${langRule}`
  ].join('\n');

  const linesStr = Array.isArray(topLines) && topLines.length
    ? topLines.slice(0, 3).map((l, idx) => `#${idx + 1}: ${String(l.san || l.uci || '')} (${String(l.eval || '')})${l.line ? ` -> ${String(l.line).slice(0, 72)}` : ''}`).join(' | ')
    : '';

  const boardContext = [
    `Board FEN: ${String(fen).slice(0, 120)}`,
    `Moves so far: ${String(pgn || '(starting position)').slice(0, 1800)}`,
    `Student color: ${playerSide} | Student Rating: ${playerElo} | Turn to move: ${sideToMove}`,
    `Evaluation (White perspective): ${evalText}`,
    lastMove ? `Last move played: ${lastMove}` : '',
    bestMove ? `Best move here: ${bestMove}` : '',
    linesStr ? `Top Candidate Continuations: ${linesStr}` : '',
    tacticalBrief ? `Live Tactical Telemetry: ${String(tacticalBrief).slice(0, 900)}` : '',
    cpLoss ? `Centipawn loss on last move: ${cpLoss}` : '',
    reviewSummary ? `Game Review Breakdown:\n${String(reviewSummary).slice(0, 1400)}` : ''
  ].filter(Boolean).join('\n');

  let taskPrompt = '';
  if (kind === 'auto_mistake') {
    taskPrompt = `The student (${playerElo} Elo) just played ${lastMove}, a costly inaccuracy/mistake. Pinpoint the concrete tactical/positional flaw in ${lastMove} (using the telemetry: loose piece, fork, back-rank, exposed king, or dropped center) and teach them what motif to scan before moving next, WITHOUT mentioning numeric evals/centipawns and WITHOUT revealing or printing the exact best move (${bestMove || 'best move'}). Keep it 2 insightful sentences without repeating catchphrases.`;
  } else if (kind === 'auto_great') {
    taskPrompt = `The student (${playerElo} Elo) just played an accurate/strong move (${lastMove}). Explain concretely WHY ${lastMove} works right now (initiative, weak square, king safety, or tactical gain) and name the next strategic motif to press, WITHOUT printing future move notation or repeating catchphrases.`;
  } else if (kind === 'auto_good') {
    taskPrompt = `The student (${playerElo} Elo) just played ${lastMove}. Deliver a crisp GM coaching observation on what ${lastMove} accomplished plus one concrete focus point from the current phase/telemetry, WITHOUT naming exact next best move notation or repeating catchphrases.`;
  } else if (kind === 'plan') {
    taskPrompt = `Using the Top Candidate Continuations and Live Tactical Telemetry (phase, pawn breaks, forks, pins, king attack count, open files, passed pawns, king safety), give ${sideToMove} a razor-sharp 2-step GM plan tailored to ${playerElo} Elo: (1) immediate tactical priority, (2) concrete positional improvement.`;
  } else if (kind === 'threat') {
    taskPrompt = `Inspect immediate checks, forks, pins, skewers, hanging pieces, back-rank weaknesses, king-zone pressure, and forcing captures right now, and give ${playerSide} a clear priority checklist of what to defend or exploit first.`;
  } else if (kind === 'opening_advice') {
    taskPrompt = `Identify the opening structure/system from the moves so far and recommend the #1 strategic plan + 2 concrete thematic pawn breaks or piece squares suited for ${playerElo} Elo.`;
  } else if (kind === 'game_review') {
    taskPrompt = `Deliver ${persona.name}'s sharp, genuinely instructive post-game Grandmaster synthesis from the turning points, game phase breakdown, and move history, WITHOUT mentioning "Stockfish" or "engine", and WITHOUT numeric eval figures. Do NOT introduce yourself or mention your own name (your name and portrait are already shown above the bubble), do NOT cite accuracy percentages, and do NOT print an "Opening: ..." header (those are already shown right below the bubble). Cover: (1) the decisive pattern or turning point that shaped the result, (2) one concrete lesson the student should drill next, and invite them to step onto the board to inspect each move with arrows.`;
  } else if (kind === 'review_move') {
    taskPrompt = `The student is stepping through Board Review right after move ${lastMove || 'the move'} (best move: ${bestMove || 'same'}). Do NOT mention "Stockfish", "engine", or numeric eval scores like (+0.2) or pawn-loss decimals. Do NOT repeat signature catchphrases like "Takes, takes, takes", "Danger levels", "LET'S GOOO", or "Botez Gambit" across moves. State directly in 2 crisp, deeply analytical sentences in ${persona.name}'s voice: (1) why ${lastMove} succeeded or failed tactically/positionally (referencing concrete pieces, squares, threats, or king safety), and (2) if ${bestMove || lastMove} differed, explain why ${bestMove} was stronger and what follow-up idea it unlocks.`;
  } else if (kind === 'puzzle_guide') {
    taskPrompt = `The student is solving a chess puzzle (${String(message || 'tactical puzzle').slice(0, 300)}). Without spoiling the exact move notation unless they asked, tell ${sideToMove} clearly what tactical motif, target square, or forcing pattern (check, capture, fork, pin, or mate) to look for right now!`;
  } else if (kind === 'lesson_guide') {
    taskPrompt = `The student is practicing an interactive academy lesson (${String(message || 'chess fundamentals').slice(0, 300)}). Explain clearly in ${persona.name}'s voice what this move achieves and what the student should do on the board right now.`;
  } else if (kind === 'explain') {
    taskPrompt = `Break down the tactical and positional purpose behind ${lastMove || 'the current position'}, what changed on the board, and what ${sideToMove} should calculate next.`;
  } else if (kind === 'voice') {
    taskPrompt = `The student asked aloud: "${String(message || '').slice(0, 500)}". Answer concisely in natural spoken-friendly GM style.`;
  } else {
    taskPrompt = String(message || 'What is the best concrete idea for me right here?').slice(0, 600);
  }

  const recent = Array.isArray(history)
    ? history.slice(-6).map((m) => `${m.role === 'user' ? 'Student' : persona.name}: ${String(m.text || '').slice(0, 260)}`).join('\n')
    : '';

  const fullPrompt = [
    '=== CURRENT CHESS POSITION ===',
    boardContext,
    recent ? `\n=== RECENT CHAT ===\n${recent}` : '',
    `\n=== REQUEST ===\n${taskPrompt}`
  ].filter(Boolean).join('\n');

  const deepKinds = new Set(['chat', 'plan', 'threat', 'opening_advice', 'game_review', 'puzzle_guide', 'lesson_guide', 'explain', 'voice']);
  const thinkingLevel = deepKinds.has(kind) ? ThinkingLevel.MEDIUM : ThinkingLevel.LOW;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: fullPrompt,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel }
      }
    });
    const text = (response.text || '').trim();
    if (!text) {
      return res.status(502).json({ error: 'Coach returned an empty response.' });
    }
    const { quota } = consumeDailyQuota(requester.key, requester.signedIn);
    res.json({ reply: text, coach: persona.name, quota });
  } catch (err) {
    const status = err?.status || 500;
    console.error('Gemini Coach error:', err?.message || err);
    res.status(status >= 400 && status < 600 ? status : 500).json({
      error: 'AI Coach is temporarily unavailable. Please try again shortly.'
    });
  }
});

// ---------- Chat Report Endpoint ----------
app.post('/api/report', reportRateLimit, async (req, res) => {
  const user = await verifyIdTokenHeader(req.headers.authorization);
  const { roomCode = '', reportedName = '', messageText = '', reason = 'harassment' } = req.body || {};
  const cleanRoom = String(roomCode).trim().slice(0, 16);
  const cleanName = String(reportedName).trim().slice(0, 32);
  const cleanMsg = String(messageText).trim().slice(0, 200);
  const allowedReasons = ['harassment', 'profanity', 'spam', 'cheating', 'other'];
  const cleanReason = allowedReasons.includes(reason) ? reason : 'other';
  if (!cleanRoom || !cleanName || !cleanMsg) {
    return res.status(400).json({ error: 'Invalid report payload.' });
  }
  const entry = {
    id: crypto.randomUUID(),
    reporterUid: user?.uid || 'guest',
    reportedName: cleanName,
    roomCode: cleanRoom,
    messageText: cleanMsg,
    reason: cleanReason,
    ts: Date.now()
  };
  serverReports.push(entry);
  if (serverReports.length > 200) serverReports.splice(0, serverReports.length - 200);
  schedulePersist();
  res.json({ ok: true, id: entry.id });
});

app.get('/api/leaderboard', leaderboardRateLimit, (_req, res) => {
  res.json(getLeaderboard());
});

function escapeSeoAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function resolvePublicOrigin(req) {
  const configured = String(process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (/^https?:\/\/[a-zA-Z0-9.-]+(?::\d+)?$/.test(configured)) {
    return configured;
  }
  const fwdProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  const proto = fwdProto === 'https' || fwdProto === 'http' ? fwdProto : req.protocol;
  const rawHost = String(req.headers['x-forwarded-host'] || req.get('host') || 'localhost:3000').split(',')[0].trim();
  const safeHost = /^[a-zA-Z0-9.-]+(?::\d+)?$/.test(rawHost) ? rawHost : 'localhost:3000';
  return `${proto}://${safeHost}`;
}

const INDEX_HTML_PATH = path.join(__dirname, 'index.html');
let cachedIndexHtml = '';
let cachedIndexMtime = 0;

function readIndexHtmlTemplate() {
  const stat = fs.statSync(INDEX_HTML_PATH);
  if (!cachedIndexHtml || stat.mtimeMs !== cachedIndexMtime) {
    cachedIndexHtml = fs.readFileSync(INDEX_HTML_PATH, 'utf8');
    cachedIndexMtime = stat.mtimeMs;
  }
  return cachedIndexHtml;
}

app.get('/robots.txt', (req, res) => {
  const origin = resolvePublicOrigin(req);
  res.type('text/plain; charset=utf-8').send(
    `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /ws\n\nSitemap: ${origin}/sitemap.xml\n`
  );
});

app.get('/sitemap.xml', (req, res) => {
  const origin = escapeSeoAttr(resolvePublicOrigin(req));
  const lastmod = new Date().toISOString().slice(0, 10);
  res.type('application/xml; charset=utf-8').send(
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n` +
    `  <url>\n` +
    `    <loc>${origin}/</loc>\n` +
    `    <lastmod>${lastmod}</lastmod>\n` +
    `    <changefreq>weekly</changefreq>\n` +
    `    <priority>1.0</priority>\n` +
    `    <xhtml:link rel="alternate" hreflang="en" href="${origin}/"/>\n` +
    `    <xhtml:link rel="alternate" hreflang="ar" href="${origin}/"/>\n` +
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${origin}/"/>\n` +
    `  </url>\n` +
    `</urlset>\n`
  );
});

app.get('*', (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.setHeader('X-Robots-Tag', 'index, follow');
  try {
    const origin = resolvePublicOrigin(req);
    const safeOrigin = escapeSeoAttr(origin);
    const safeUrl = `${safeOrigin}/`;
    const safeImg = `${safeOrigin}/og-chessium.jpg`;
    let html = readIndexHtmlTemplate()
      .replaceAll('__CHESSIUM_ORIGIN__', safeOrigin)
      .replace('id="metaOgUrl" content="/"', `id="metaOgUrl" content="${safeUrl}"`)
      .replace('id="linkCanonical" href="/"', `id="linkCanonical" href="${safeUrl}"`)
      .replace('id="hreflangEn" href="/"', `id="hreflangEn" href="${safeUrl}"`)
      .replace('id="hreflangAr" href="/"', `id="hreflangAr" href="${safeUrl}"`)
      .replace('id="hreflangDefault" href="/"', `id="hreflangDefault" href="${safeUrl}"`)
      .replace('id="metaOgImage" content="/og-chessium.jpg"', `id="metaOgImage" content="${safeImg}"`)
      .replace('id="metaTwitterImage" content="/og-chessium.jpg"', `id="metaTwitterImage" content="${safeImg}"`);
    const gscToken = String(process.env.GOOGLE_SITE_VERIFICATION || '').trim();
    if (gscToken && /^[a-zA-Z0-9_-]{8,128}$/.test(gscToken)) {
      html = html.replace('</head>', `<meta name="google-site-verification" content="${gscToken}">\n</head>`);
    }
    res.type('text/html; charset=utf-8').send(html);
  } catch {
    res.sendFile(INDEX_HTML_PATH);
  }
});

// ---------- Authoritative Multiplayer WebSocket Server ----------
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 96 * 1024 });

function genCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[crypto.randomInt(chars.length)];
  return rooms.has(code) ? genCode() : code;
}

function send(ws, payload) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function getLeaderboard() {
  const all = [...profiles.values()].filter((p) => p.games > 0);
  const top = (cat) =>
    all
      .filter((p) => (p.catGames?.[cat] || 0) > 0 || p[cat] !== 800)
      .slice()
      .sort((a, b) => {
        const aEst = (a.catGames?.[cat] || 0) >= 4 ? 1 : 0;
        const bEst = (b.catGames?.[cat] || 0) >= 4 ? 1 : 0;
        if (bEst !== aEst) return bEst - aEst;
        return b[cat] - a[cat];
      })
      .slice(0, 10)
      .map((p) => ({
        name: p.name,
        elo: p[cat],
        catGames: p.catGames?.[cat] || 0,
        provisional: (p.catGames?.[cat] || 0) < 4,
        games: p.games,
        verified: Boolean(p.verified)
      }));
  return {
    bullet: top('bullet'),
    blitz: top('blitz'),
    rapid: top('rapid')
  };
}

function getLobbyPayload() {
  const openRooms = [];
  for (const room of rooms.values()) {
    if (room.status === 'waiting' && room.isPublic) {
      const host = room.players.w || room.players.b;
      openRooms.push({
        code: room.code,
        host: host?.name || 'Player',
        hostElo: host?.elo || 800,
        tcIdx: room.tcIdx,
        tcName: room.tc.n,
        cat: room.tc.cat,
        hostColor: room.players.w ? 'w' : 'b'
      });
    }
  }
  const queues = { bullet: 0, blitz: 0, rapid: 0, casual: 0 };
  for (const q of quickQueue) {
    queues[q.cat] = (queues[q.cat] || 0) + 1;
  }
  return {
    type: 'lobby:update',
    onlineCount: clients.size,
    queueCount: quickQueue.length,
    queues,
    openRooms,
    leaderboard: getLeaderboard()
  };
}

function broadcastLobby() {
  const payload = getLobbyPayload();
  for (const ws of clients.keys()) {
    send(ws, payload);
  }
}

function getLiveClocks(room) {
  const clocks = { w: room.clocks.w, b: room.clocks.b };
  if (room.status === 'playing' && room.tc.m > 0 && room.chess.history().length >= 2 && room.lastMoveAt) {
    const turn = room.chess.turn();
    const elapsed = Date.now() - room.lastMoveAt;
    clocks[turn] = Math.max(0, clocks[turn] - elapsed);
  }
  return clocks;
}

function serializeRoomFor(room, viewerColor) {
  const clocks = getLiveClocks(room);
  return {
    type: 'room:state',
    code: room.code,
    isPublic: room.isPublic,
    tcIdx: room.tcIdx,
    tc: room.tc,
    cat: room.tc.cat,
    rated: room.rated,
    status: room.status,
    fen: room.chess.fen(),
    pgn: room.status === 'ended' ? room.chess.pgn() : '',
    history: room.chess.history(),
    turn: room.chess.turn(),
    clocks,
    yourColor: viewerColor,
    players: {
      w: room.players.w ? { name: room.players.w.name, country: room.players.w.country || '', avatar: room.players.w.avatar || '', elo: room.players.w.elo, provisional: (room.players.w.catGames || 0) < 4, catGames: room.players.w.catGames || 0, connected: room.players.w.connected, verified: Boolean(room.players.w.verified) } : null,
      b: room.players.b ? { name: room.players.b.name, country: room.players.b.country || '', avatar: room.players.b.avatar || '', elo: room.players.b.elo, provisional: (room.players.b.catGames || 0) < 4, catGames: room.players.b.catGames || 0, connected: room.players.b.connected, verified: Boolean(room.players.b.verified) } : null
    },
    drawOffer: room.drawOffer,
    rematch: room.rematch,
    result: room.result,
    ratingChanges: room.ratingChanges || null,
    chat: room.chat.slice(-40)
  };
}

function broadcastRoom(room) {
  if (room.players.w?.ws) send(room.players.w.ws, serializeRoomFor(room, 'w'));
  if (room.players.b?.ws) send(room.players.b.ws, serializeRoomFor(room, 'b'));
}

function getPlayerColor(room, token) {
  if (room.players.w?.token === token) return 'w';
  if (room.players.b?.token === token) return 'b';
  return null;
}

function applyRatedResult(room) {
  if (room.ratingsApplied || !room.rated) return;
  room.ratingsApplied = true;
  const cat = room.tc.cat;
  if (cat !== 'bullet' && cat !== 'blitz' && cat !== 'rapid') return;
  if (!room.players.w || !room.players.b) return;

  const wt = room.players.w.token;
  const bt = room.players.b.token;
  // Anti-cheat: block self-play Elo manipulation
  if (wt === bt || (room.players.w.uid && room.players.w.uid === room.players.b.uid)) {
    room.ratingChanges = {
      cat,
      note: 'Same account match — unrated',
      w: { elo: room.players.w.elo, delta: 0, catGames: room.players.w.catGames || 0 },
      b: { elo: room.players.b.elo, delta: 0, catGames: room.players.b.catGames || 0 }
    };
    return;
  }

  // Anti-cheat: require minimum moves before awarding Elo
  const plyCount = room.chess.history().length;
  if (plyCount < 2 || (room.result?.reason === 'agreement' && plyCount < 4)) {
    room.ratingChanges = {
      cat,
      note: 'Too few moves for rated Elo update',
      w: { elo: room.players.w.elo, delta: 0, catGames: room.players.w.catGames || 0 },
      b: { elo: room.players.b.elo, delta: 0, catGames: room.players.b.catGames || 0 }
    };
    return;
  }

  // Anti-win-trading: limit rated Elo gain between identical opponent pairs to 3 games/day
  const pair = [wt, bt].sort().join(':');
  const pairKey = `${getTodayUtc()}:${pair}`;
  const seenToday = pairMatchesToday.get(pairKey) || 0;
  if (seenToday >= 3) {
    room.ratingChanges = {
      cat,
      note: 'Anti-farm cap reached for same opponent today',
      w: { elo: room.players.w.elo, delta: 0, catGames: room.players.w.catGames || 0 },
      b: { elo: room.players.b.elo, delta: 0, catGames: room.players.b.catGames || 0 }
    };
    return;
  }
  pairMatchesToday.set(pairKey, seenToday + 1);

  const pw = getProfile(wt, room.players.w.name);
  const pb = getProfile(bt, room.players.b.name);
  const rw = pw[cat];
  const rb = pb[cat];
  const prevGW = pw.catGames[cat] || 0;
  const prevGB = pb.catGames[cat] || 0;

  const sw = room.result.winner === 'w' ? 1 : room.result.winner === 'b' ? 0 : 0.5;
  const sb = 1 - sw;

  const expW = 1 / (1 + Math.pow(10, (rb - rw) / 400));
  const expB = 1 - expW;
  const kW = computeChessKFactor(rw, prevGW);
  const kB = computeChessKFactor(rb, prevGB);

  let dw = Math.round(kW * (sw - expW));
  let db = Math.round(kB * (sb - expB));
  if (sw === 1 && dw === 0) dw = 1;
  if (sw === 0 && dw === 0) dw = -1;
  if (sb === 1 && db === 0) db = 1;
  if (sb === 0 && db === 0) db = -1;

  pw[cat] = Math.max(100, rw + dw);
  pb[cat] = Math.max(100, rb + db);
  pw.catGames[cat] = prevGW + 1;
  pb.catGames[cat] = prevGB + 1;
  pw.games += 1;
  pb.games += 1;
  if (sw === 1) pw.wins += 1;
  if (sb === 1) pb.wins += 1;
  pw.updatedAt = Date.now();
  pb.updatedAt = Date.now();

  room.players.w.elo = pw[cat];
  room.players.w.catGames = pw.catGames[cat];
  room.players.b.elo = pb[cat];
  room.players.b.catGames = pb.catGames[cat];
  room.ratingChanges = {
    cat,
    w: {
      elo: pw[cat],
      delta: dw,
      catGames: pw.catGames[cat],
      provisional: pw.catGames[cat] < 4,
      unlockedOfficial: pw.catGames[cat] === 4
    },
    b: {
      elo: pb[cat],
      delta: db,
      catGames: pb.catGames[cat],
      provisional: pb.catGames[cat] < 4,
      unlockedOfficial: pb.catGames[cat] === 4
    }
  };

  schedulePersist();

  if (room.players.w.ws) send(room.players.w.ws, { type: 'profile:update', profile: pw });
  if (room.players.b.ws) send(room.players.b.ws, { type: 'profile:update', profile: pb });
}

function finalizeRoom(room, result) {
  clearRoomTimers(room.code);
  room.status = 'ended';
  room.result = result;
  applyRatedResult(room);
  broadcastRoom(room);
  broadcastLobby();
}

function evaluateGameEnd(room) {
  if (room.chess.isCheckmate()) {
    const winner = room.chess.turn() === 'w' ? 'b' : 'w';
    return { winner, reason: 'checkmate', text: `Checkmate — ${winner === 'w' ? 'White' : 'Black'} wins` };
  }
  if (room.chess.isStalemate()) return { winner: null, reason: 'stalemate', text: 'Draw — Stalemate' };
  if (room.chess.isThreefoldRepetition()) return { winner: null, reason: 'repetition', text: 'Draw — Threefold repetition' };
  if (room.chess.isInsufficientMaterial()) return { winner: null, reason: 'material', text: 'Draw — Insufficient material' };
  if (room.chess.isDraw()) return { winner: null, reason: 'draw', text: 'Draw by 50-move rule' };
  return null;
}

function createRoom({ tcIdx = 6, side = 'r', isPublic = true, rated = true, creator }) {
  const safeTcIdx = Number.isInteger(tcIdx) && tcIdx >= 0 && tcIdx < TCS.length ? tcIdx : 6;
  const tc = TCS[safeTcIdx];
  const color = side === 'w' || side === 'b' ? side : (Math.random() < 0.5 ? 'w' : 'b');
  const code = genCode();
  const creatorElo = getCatElo(creator.token, tc.cat);
  const creatorCatGames = getCatGames(creator.token, tc.cat);
  const room = {
    code,
    isPublic: Boolean(isPublic),
    rated: rated && tc.cat !== 'casual',
    tcIdx: safeTcIdx,
    tc,
    chess: new Chess(),
    players: {
      w: color === 'w' ? { token: creator.token, uid: creator.uid || null, verified: Boolean(creator.verified), name: creator.name, country: creator.country || '', avatar: creator.avatar || '', elo: creatorElo, catGames: creatorCatGames, ws: creator.ws, connected: true } : null,
      b: color === 'b' ? { token: creator.token, uid: creator.uid || null, verified: Boolean(creator.verified), name: creator.name, country: creator.country || '', avatar: creator.avatar || '', elo: creatorElo, catGames: creatorCatGames, ws: creator.ws, connected: true } : null
    },
    clocks: { w: tc.m * 60000, b: tc.m * 60000 },
    lastMoveAt: null,
    status: 'waiting',
    result: null,
    ratingChanges: null,
    ratingsApplied: false,
    drawOffer: null,
    rematch: { w: false, b: false },
    chat: [],
    createdAt: Date.now()
  };
  rooms.set(code, room);
  return { room, color };
}

function leaveQueue(ws) {
  const before = quickQueue.length;
  quickQueue = quickQueue.filter((q) => q.ws !== ws);
  if (quickQueue.length !== before) broadcastLobby();
}

function findRoomByToken(token) {
  for (const room of rooms.values()) {
    if (room.status !== 'ended' && getPlayerColor(room, token)) return room;
  }
  return null;
}

const MAX_TOTAL_ROOMS = 1000;
const MAX_WAITING_ROOMS_PER_TOKEN = 2;
const GUEST_TOKEN_RX = /^[a-zA-Z0-9_-]{8,64}$/;

const wsHeartbeat = setInterval(() => {
  for (const ws of clients.keys()) {
    if (ws.isAlive === false) {
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    try { ws.ping(); } catch {}
  }
}, 30_000);
wsHeartbeat.unref?.();

wss.on('connection', (ws) => {
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });

  const client = {
    id: crypto.randomUUID(),
    token: crypto.randomUUID(),
    uid: null,
    verified: false,
    name: 'Chessium Player',
    country: '',
    avatar: '',
    roomCode: null,
    lastChatAt: 0,
    helloTimestamps: [],
    moveTimestamps: []
  };
  clients.set(ws, client);

  send(ws, { type: 'welcome', token: client.token });
  broadcastLobby();

  ws.on('message', async (raw) => {
    let msg;
    try { msg = JSON.parse(String(raw)); } catch { return; }
    if (!msg || typeof msg.type !== 'string') return;

    if (msg.type === 'hello') {
      const nowHello = Date.now();
      client.helloTimestamps = client.helloTimestamps.filter((t) => nowHello - t < 10_000);
      if (client.helloTimestamps.length >= 8) return;
      client.helloTimestamps.push(nowHello);

      const guestTok = typeof msg.token === 'string' && GUEST_TOKEN_RX.test(msg.token) && !msg.token.startsWith('uid:') ? msg.token : null;
      if (typeof msg.idToken === 'string' && msg.idToken.length > 20 && firebaseAuth) {
        try {
          const decoded = await firebaseAuth.verifyIdToken(msg.idToken);
          client.uid = decoded.uid;
          client.verified = Boolean(decoded.email_verified);
          client.token = 'uid:' + decoded.uid;
          if (guestTok && profiles.has(guestTok) && !profiles.has(client.token)) {
            const gp = profiles.get(guestTok);
            if (gp && gp.games > 0) {
              profiles.set(client.token, {
                ...gp,
                uid: client.uid,
                verified: client.verified,
                updatedAt: Date.now()
              });
              schedulePersist();
            }
          }
          // Hydrate display metadata only from Firestore; keep Elo ratings server-authoritative
          const curP = profiles.get(client.token);
          if (!curP || (!curP.country && !curP.avatar)) {
            const fsCloud = await hydrateProfileFromFirestore(decoded.uid, msg.idToken);
            if (fsCloud) {
              getProfile(client.token, fsCloud.displayName || client.name, {
                uid: client.uid,
                verified: client.verified,
                country: fsCloud.country || undefined,
                avatar: fsCloud.avatar || undefined
              });
              schedulePersist();
            }
          }
        } catch {
          // Invalid token: clear any previous signed-in identity on this socket and notify client
          client.uid = null;
          client.verified = false;
          client.name = 'Chessium Player';
          client.country = '';
          client.avatar = '';
          if (guestTok) client.token = guestTok;
          send(ws, { type: 'auth:error', message: 'Invalid or expired sign-in token.' });
        }
      } else if (guestTok) {
        const wasSignedIn = Boolean(client.uid);
        client.token = guestTok;
        client.uid = null;
        client.verified = false;
        if (wasSignedIn) {
          client.name = 'Chessium Player';
          client.country = '';
          client.avatar = '';
        }
      }
      if (typeof msg.name === 'string' && msg.name.trim()) {
        client.name = msg.name.trim().slice(0, 20);
      } else if (!msg.idToken) {
        client.name = 'Chessium Player';
      }
      if (msg.country !== undefined) client.country = sanitizeCountry(msg.country);
      if (msg.avatar !== undefined) client.avatar = sanitizeAvatar(msg.avatar);
      const profile = getProfile(client.token, client.name, {
        uid: client.uid,
        verified: client.verified,
        country: msg.country !== undefined ? client.country : undefined,
        avatar: msg.avatar !== undefined ? client.avatar : undefined
      });
      if (!client.country && profile.country) client.country = profile.country;
      if (!client.avatar && profile.avatar) client.avatar = profile.avatar;
      send(ws, { type: 'profile:update', profile });
      send(ws, getLobbyPayload());
      const activeRoom = findRoomByToken(client.token);
      if (activeRoom) {
        const col = getPlayerColor(activeRoom, client.token);
        if (col && activeRoom.players[col]) {
          clearDisconnectTimer(activeRoom.code, col);
          activeRoom.players[col].ws = ws;
          activeRoom.players[col].connected = true;
          activeRoom.players[col].name = client.name;
          activeRoom.players[col].country = client.country;
          activeRoom.players[col].avatar = client.avatar;
          client.roomCode = activeRoom.code;
          broadcastRoom(activeRoom);
        }
      }
      return;
    }

    if (msg.type === 'lobby:list') {
      send(ws, getLobbyPayload());
      return;
    }

    if (msg.type === 'match:quick') {
      if (firebaseAuth && !client.uid) {
        send(ws, { type: 'auth:required', message: 'Sign in required to play online.' });
        return;
      }
      leaveQueue(ws);
      if (typeof msg.name === 'string' && msg.name.trim()) {
        client.name = msg.name.trim().slice(0, 20);
      }
      if (msg.country !== undefined) client.country = sanitizeCountry(msg.country);
      if (msg.avatar !== undefined) client.avatar = sanitizeAvatar(msg.avatar);
      const tcIdx = Number.isInteger(msg.tcIdx) && msg.tcIdx >= 0 && msg.tcIdx < TCS.length ? msg.tcIdx : 6;
      const tc = TCS[tcIdx];
      const sidePref = normalizeSidePref(msg.side);
      const myElo = getCatElo(client.token, tc.cat);

      const nowMs = Date.now();
      let matchIdx = quickQueue.findIndex((q) => {
        if (q.token === client.token || q.tcIdx !== tcIdx || !sidesCompatible(q.side, sidePref) || q.ws.readyState !== WebSocket.OPEN) return false;
        const waitSec = Math.max(0, (nowMs - q.joinedAt) / 1000);
        const maxDiff = Math.min(2000, 300 + waitSec * 50);
        return Math.abs((q.elo || 800) - myElo) <= maxDiff;
      });
      if (matchIdx === -1) {
        matchIdx = quickQueue.findIndex(
          (q) => q.token !== client.token && q.cat === tc.cat && sidesCompatible(q.side, sidePref) && (nowMs - q.joinedAt > 8000) && q.ws.readyState === WebSocket.OPEN
        );
      }

      if (matchIdx !== -1) {
        const opponent = quickQueue.splice(matchIdx, 1)[0];
        const oppClient = clients.get(opponent.ws);
        let creatorSide = normalizeSidePref(opponent.side);
        if (creatorSide === 'r') {
          if (sidePref === 'w') creatorSide = 'b';
          else if (sidePref === 'b') creatorSide = 'w';
        }
        const { room } = createRoom({
          tcIdx: opponent.tcIdx,
          side: creatorSide,
          isPublic: false,
          rated: tc.cat !== 'casual',
          creator: {
            token: opponent.token,
            uid: opponent.uid,
            verified: opponent.verified,
            name: opponent.name,
            country: opponent.country || '',
            avatar: opponent.avatar || '',
            ws: opponent.ws
          }
        });
        const openColor = room.players.w ? 'b' : 'w';
        room.players[openColor] = {
          token: client.token,
          uid: client.uid,
          verified: client.verified,
          name: client.name,
          country: client.country || '',
          avatar: client.avatar || '',
          elo: getCatElo(client.token, room.tc.cat),
          catGames: getCatGames(client.token, room.tc.cat),
          ws,
          connected: true
        };
        room.status = 'playing';
        room.lastMoveAt = Date.now();
        if (oppClient) oppClient.roomCode = room.code;
        client.roomCode = room.code;
        broadcastRoom(room);
        broadcastLobby();
      } else {
        quickQueue.push({
          ws,
          token: client.token,
          uid: client.uid,
          verified: client.verified,
          name: client.name,
          country: client.country || '',
          avatar: client.avatar || '',
          side: sidePref,
          tcIdx,
          cat: tc.cat,
          elo: myElo,
          joinedAt: Date.now()
        });
        send(ws, { type: 'match:queued', tcIdx, cat: tc.cat, side: sidePref });
        broadcastLobby();
      }
      return;
    }

    if (msg.type === 'match:cancel') {
      leaveQueue(ws);
      send(ws, { type: 'match:cancelled' });
      return;
    }

    if (msg.type === 'room:create') {
      if (firebaseAuth && !client.uid) {
        send(ws, { type: 'auth:required', message: 'Sign in required to play online.' });
        return;
      }
      if (rooms.size >= MAX_TOTAL_ROOMS) {
        send(ws, { type: 'room:error', message: 'Server room limit reached. Try again shortly.' });
        return;
      }
      let waitingOwned = 0;
      for (const r of rooms.values()) {
        if (r.status === 'waiting' && getPlayerColor(r, client.token)) waitingOwned += 1;
      }
      if (waitingOwned >= MAX_WAITING_ROOMS_PER_TOKEN) {
        send(ws, { type: 'room:error', message: 'Close your existing waiting room before creating another.' });
        return;
      }
      leaveQueue(ws);
      if (typeof msg.name === 'string' && msg.name.trim()) {
        client.name = msg.name.trim().slice(0, 20);
      }
      if (msg.country !== undefined) client.country = sanitizeCountry(msg.country);
      if (msg.avatar !== undefined) client.avatar = sanitizeAvatar(msg.avatar);
      const { room, color } = createRoom({
        tcIdx: msg.tcIdx,
        side: msg.side,
        isPublic: msg.isPublic !== false,
        rated: msg.rated !== false,
        creator: {
          token: client.token,
          uid: client.uid,
          verified: client.verified,
          name: client.name,
          country: client.country || '',
          avatar: client.avatar || '',
          ws
        }
      });
      client.roomCode = room.code;
      send(ws, serializeRoomFor(room, color));
      broadcastLobby();
      return;
    }

    if (msg.type === 'room:join') {
      if (firebaseAuth && !client.uid) {
        send(ws, { type: 'auth:required', message: 'Sign in required to play online.' });
        return;
      }
      leaveQueue(ws);
      if (typeof msg.name === 'string' && msg.name.trim()) {
        client.name = msg.name.trim().slice(0, 20);
      }
      if (msg.country !== undefined) client.country = sanitizeCountry(msg.country);
      if (msg.avatar !== undefined) client.avatar = sanitizeAvatar(msg.avatar);
      const code = String(msg.code || '').trim().toUpperCase();
      const room = rooms.get(code);
      if (!room) {
        send(ws, { type: 'room:error', message: 'Room not found.' });
        return;
      }
      const existingColor = getPlayerColor(room, client.token);
      if (existingColor) {
        clearDisconnectTimer(room.code, existingColor);
        room.players[existingColor].ws = ws;
        room.players[existingColor].connected = true;
        room.players[existingColor].name = client.name;
        room.players[existingColor].country = client.country || '';
        room.players[existingColor].avatar = client.avatar || '';
        client.roomCode = room.code;
        broadcastRoom(room);
        return;
      }
      if (room.status !== 'waiting') {
        send(ws, { type: 'room:error', message: 'Room is already full.' });
        return;
      }
      const openColor = room.players.w ? 'b' : 'w';
      room.players[openColor] = {
        token: client.token,
        uid: client.uid,
        verified: client.verified,
        name: client.name,
        country: client.country || '',
        avatar: client.avatar || '',
        elo: getCatElo(client.token, room.tc.cat),
        catGames: getCatGames(client.token, room.tc.cat),
        ws,
        connected: true
      };
      room.status = 'playing';
      room.lastMoveAt = Date.now();
      client.roomCode = room.code;
      broadcastRoom(room);
      broadcastLobby();
      return;
    }

    if (msg.type === 'room:leave') {
      leaveQueue(ws);
      const code = String(msg.code || client.roomCode || '').trim().toUpperCase();
      const room = rooms.get(code);
      if (!room) return;
      const col = getPlayerColor(room, client.token);
      if (!col) return;
      if (room.status === 'waiting') {
        rooms.delete(code);
        client.roomCode = null;
        broadcastLobby();
      } else if (room.status === 'playing') {
        const winner = col === 'w' ? 'b' : 'w';
        finalizeRoom(room, {
          winner,
          reason: 'resign',
          text: `${room.players[col]?.name || 'Opponent'} left — ${winner === 'w' ? 'White' : 'Black'} wins`
        });
      }
      client.roomCode = null;
      return;
    }

    const code = String(msg.code || client.roomCode || '').trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) return;
    const myColor = getPlayerColor(room, client.token);
    if (!myColor) return;

    if (msg.type === 'game:chat') {
      const now = Date.now();
      if (now - client.lastChatAt < 1000) {
        send(ws, { type: 'chat:warn', message: 'Slow down — chat rate limit.' });
        return;
      }
      const mod = moderateChatText(msg.text);
      if (!mod.ok) return;
      client.lastChatAt = now;
      room.chat.push({
        id: crypto.randomUUID().slice(0, 12),
        from: room.players[myColor]?.name || myColor,
        color: myColor,
        text: mod.text,
        flagged: mod.flagged,
        ts: now
      });
      if (room.chat.length > 40) room.chat.splice(0, room.chat.length - 40);
      broadcastRoom(room);
      return;
    }

    if (msg.type === 'game:move') {
      if (room.status !== 'playing') return;
      const now = Date.now();
      client.moveTimestamps = client.moveTimestamps.filter((t) => now - t < 2000);
      if (client.moveTimestamps.length >= 15) return;
      client.moveTimestamps.push(now);

      if (typeof msg.from !== 'string' || typeof msg.to !== 'string' || !/^[a-h][1-8]$/.test(msg.from) || !/^[a-h][1-8]$/.test(msg.to)) {
        send(ws, serializeRoomFor(room, myColor));
        return;
      }
      if (room.chess.turn() !== myColor) {
        send(ws, { type: 'room:error', message: 'Not your turn.' });
        return;
      }
      const hadClocksStarted = room.chess.history().length >= 2;
      if (room.tc.m > 0 && hadClocksStarted && room.lastMoveAt) {
        room.clocks[myColor] = Math.max(0, room.clocks[myColor] - (now - room.lastMoveAt));
        if (room.clocks[myColor] <= 0) {
          const winner = myColor === 'w' ? 'b' : 'w';
          finalizeRoom(room, { winner, reason: 'timeout', text: `Time out — ${winner === 'w' ? 'White' : 'Black'} wins` });
          return;
        }
      }
      let move = null;
      try {
        move = room.chess.move({ from: msg.from, to: msg.to, promotion: msg.promotion || undefined });
      } catch {
        move = null;
      }
      if (!move) {
        send(ws, serializeRoomFor(room, myColor));
        return;
      }
      if (room.tc.m > 0 && hadClocksStarted) room.clocks[myColor] += room.tc.i * 1000;
      room.lastMoveAt = now;
      room.drawOffer = null;
      const endRes = evaluateGameEnd(room);
      if (endRes) finalizeRoom(room, endRes);
      else broadcastRoom(room);
      return;
    }

    if (msg.type === 'game:resign' && room.status === 'playing') {
      const winner = myColor === 'w' ? 'b' : 'w';
      finalizeRoom(room, {
        winner,
        reason: 'resign',
        text: `${room.players[myColor]?.name || (myColor === 'w' ? 'White' : 'Black')} resigned`
      });
      return;
    }

    if (msg.type === 'game:draw_offer' && room.status === 'playing') {
      room.drawOffer = myColor;
      broadcastRoom(room);
      return;
    }

    if (msg.type === 'game:draw_respond' && room.status === 'playing') {
      if (room.drawOffer && room.drawOffer !== myColor) {
        if (msg.accept) {
          finalizeRoom(room, { winner: null, reason: 'agreement', text: 'Draw by agreement' });
        } else {
          room.drawOffer = null;
          broadcastRoom(room);
        }
      }
      return;
    }

    if (msg.type === 'game:rematch' && room.status === 'ended') {
      room.rematch[myColor] = true;
      if (room.rematch.w && room.rematch.b) {
        const oldW = room.players.w;
        const oldB = room.players.b;
        room.players.w = oldB;
        room.players.b = oldW;
        room.chess = new Chess();
        room.clocks = { w: room.tc.m * 60000, b: room.tc.m * 60000 };
        room.lastMoveAt = Date.now();
        room.status = 'playing';
        room.result = null;
        room.ratingChanges = null;
        room.ratingsApplied = false;
        room.drawOffer = null;
        room.rematch = { w: false, b: false };
      }
      broadcastRoom(room);
    }
  });

  ws.on('close', () => {
    leaveQueue(ws);
    clients.delete(ws);
    if (client.roomCode) {
      const room = rooms.get(client.roomCode);
      if (room) {
        const col = getPlayerColor(room, client.token);
        if (col && room.players[col]) {
          room.players[col].connected = false;
          room.players[col].ws = null;
          if (room.status === 'waiting') {
            clearRoomTimers(room.code);
            rooms.delete(client.roomCode);
          } else if (room.status === 'playing') {
            broadcastRoom(room);
            clearDisconnectTimer(room.code, col);
            const timerKey = `${room.code}:${col}`;
            const t = setTimeout(() => {
              disconnectTimers.delete(timerKey);
              const liveRoom = rooms.get(room.code);
              if (!liveRoom || liveRoom.status !== 'playing') return;
              if (liveRoom.players[col] && !liveRoom.players[col].connected) {
                const winner = col === 'w' ? 'b' : 'w';
                finalizeRoom(liveRoom, {
                  winner,
                  reason: 'abandonment',
                  text: `${liveRoom.players[col]?.name || 'Opponent'} disconnected — ${winner === 'w' ? 'White' : 'Black'} wins`
                });
              }
            }, 20000);
            disconnectTimers.set(timerKey, t);
          } else {
            broadcastRoom(room);
          }
        }
      }
    }
    broadcastLobby();
  });
});

let lastCleanupPruneAt = 0;
setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    if (room.status === 'playing' && room.tc.m > 0 && room.chess.history().length >= 2 && room.lastMoveAt) {
      const turn = room.chess.turn();
      const remaining = room.clocks[turn] - (now - room.lastMoveAt);
      if (remaining <= 0) {
        room.clocks[turn] = 0;
        const winner = turn === 'w' ? 'b' : 'w';
        finalizeRoom(room, { winner, reason: 'timeout', text: `Time out — ${winner === 'w' ? 'White' : 'Black'} wins` });
      }
    }
    const bothDisconnected = !room.players.w?.connected && !room.players.b?.connected;
    const staleAge = room.status === 'ended' ? 30 * 60 * 1000 : 2 * 60 * 60 * 1000;
    if (bothDisconnected && now - room.createdAt > staleAge) {
      clearRoomTimers(code);
      rooms.delete(code);
    }
  }
  if (now - lastCleanupPruneAt > 10 * 60 * 1000) {
    lastCleanupPruneAt = now;
    pruneInMemoryState();
  }
}, 500);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Chessium running at http://0.0.0.0:${PORT}`);
});
