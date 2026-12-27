import { initializeApp } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js";
import {
  getAuth,
  setPersistence,
  browserLocalPersistence,
  onAuthStateChanged,
  GoogleAuthProvider,
  OAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
  reload
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js";
import {
  getFirestore,
  initializeFirestore,
  enableNetwork,
  disableNetwork,
  setLogLevel,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js";

const OperationType = {
  CREATE: "create",
  UPDATE: "update",
  DELETE: "delete",
  LIST: "list",
  GET: "get",
  WRITE: "write"
};

let app = null;
let auth = null;
let db = null;
let currentUser = null;
let authReady = false;
let initialized = false;
let profileDocExists = false;
let existingCreatedAt = null;
let existingHasUid = false;
let existingNeedsMigration = false;
let onAuthChangeCb = null;
let lastEmittedAuthKey = "";
let lastVerifySentAt = 0;

const ALLOWED_USER_KEYS = new Set([
  "uid", "displayName", "email", "provider", "avatar", "bio", "country",
  "botElo", "peakElo", "puzElo", "bullet", "blitz", "rapid",
  "bulletGames", "blitzGames", "rapidGames", "wonBots", "puzStreak", "lastDailyDate",
  "theme", "pc", "dark", "premove", "moveInput", "autoQueen",
  "arrows", "hang", "threatWarn", "confirmResign", "coords", "legalDots", "evalBar", "liveBadges",
  "snd", "vol", "vibrate", "coachId", "coachElo", "coachLang", "voiceAuto",
  "uiLang", "backdrop", "coordMode", "soundPack", "confetti",
  "winStreak", "bestWinStreak", "rushBest3", "rushBest5", "rushBestSurv",
  "leagueXp", "badges", "dailyQuestState", "ratingHistory",
  "createdAt", "updatedAt"
]);

const utf8Enc = new TextEncoder();
function clipUtf8(val, maxBytes) {
  const s = String(val ?? "");
  if (utf8Enc.encode(s).length <= maxBytes) return s;
  let out = "";
  let bytes = 0;
  for (const ch of s) {
    const bLen = utf8Enc.encode(ch).length;
    if (bytes + bLen > maxBytes) break;
    out += ch;
    bytes += bLen;
  }
  return out;
}

function isFirestoreTimestamp(val) {
  return Boolean(val && typeof val === "object" && typeof val.toMillis === "function");
}

function clampInt(val, min, max, fallback) {
  const n = Number(val);
  return Math.max(min, Math.min(max, Math.round(Number.isFinite(n) ? n : fallback)));
}

function handleFirestoreError(error, operationType, path) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid || null,
      email: auth?.currentUser?.email || null,
      emailVerified: auth?.currentUser?.emailVerified ?? null,
      isAnonymous: auth?.currentUser?.isAnonymous ?? null,
      tenantId: auth?.currentUser?.tenantId || null,
      providerInfo: (auth?.currentUser?.providerData || []).map((p) => ({
        providerId: p.providerId,
        email: p.email
      }))
    },
    operationType,
    path
  };
  console.error("Firestore Error:", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function mapAuthError(err) {
  const code = err?.code || "";
  if (code === "auth/operation-not-allowed") {
    return "هذا المزود غير مفعل حالياً في Firebase Console > Authentication > Sign-in method (Enable Google / Apple / Email).";
  }
  if (code === "auth/unauthorized-domain") {
    const host = typeof window !== "undefined" ? window.location.hostname : "";
    return `هذا النطاق (${host}) غير مصرح به في Firebase Console > Authentication > Settings > Authorized domains. أضف "${host}" ثم أعد المحاولة.`;
  }
  if (code === "auth/popup-closed-by-user") return "تم إغلاق نافذة تسجيل الدخول قبل الإتمام.";
  if (code === "auth/cancelled-popup-request") return "تم إلغاء طلب تسجيل الدخول السابق. اضغط مرة واحدة فقط وانتظر النافذة.";
  if (code === "auth/popup-blocked") return "المتصفح منع النافذة المنبثقة. اسمح بالنوافذ المنبثقة ثم حاول مجدداً.";
  if (code === "auth/account-exists-with-different-credential") return "هذا البريد مرتبط بطريقة تسجيل دخول مختلفة (مثل Google أو كلمة المرور).";
  if (code === "auth/too-many-requests") return "محاولات كثيرة متتالية. انتظر دقيقة ثم حاول مجدداً.";
  if (code === "auth/user-disabled") return "هذا الحساب موقوف حالياً.";
  if (code === "auth/requires-recent-login") return "يرجى إعادة تسجيل الدخول لإتمام هذه العملية.";
  if (code === "auth/missing-password") return "يرجى إدخال كلمة المرور.";
  if (code === "auth/invalid-credential" || code === "auth/invalid-login-credentials" || code === "auth/wrong-password" || code === "auth/user-not-found") {
    return "البريد الإلكتروني أو كلمة المرور غير صحيحة.";
  }
  if (code === "auth/email-already-in-use") return "هذا البريد مسجل مسبقاً. جرّب تسجيل الدخول.";
  if (code === "auth/weak-password") return "كلمة المرور ضعيفة (6 أحرف على الأقل).";
  if (code === "auth/invalid-email") return "صيغة البريد الإلكتروني غير صحيحة.";
  if (code === "auth/network-request-failed") return "أنت غير متصل بالإنترنت. يمكنك اللعب أوفلاين وسيتم المزامنة لاحقاً.";
  if (code === "auth/quota-exceeded") return "تم تجاوز الحد اليومي للمزامنة مؤقتاً. حاول لاحقاً.";
  return err?.message || "تعذر تسجيل الدخول.";
}

function getProviderName(user) {
  const id = user?.providerData?.[0]?.providerId || "";
  if (id.includes("google")) return "google";
  if (id.includes("apple")) return "apple";
  if (id.includes("password")) return "password";
  return "unknown";
}

function sanitizeAvatarField(raw) {
  if (typeof raw !== "string") return "";
  const val = raw.trim();
  if (!val) return "";
  if (/^preset:[a-z0-9_-]{1,24}$/i.test(val)) return val;
  if (/^\/assets\/[a-z0-9_./-]{1,120}\.(png|jpe?g|webp)$/i.test(val) && !val.includes("..")) return val;
  if (/^https:\/\/lh[0-9a-z-]*\.googleusercontent\.com\/[A-Za-z0-9_./=-]{4,300}$/i.test(val)) return val;
  if (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]{10,64000}$/.test(val)) return val;
  return "";
}

function sanitizeProfilePayload(S, user, isCreate) {
  const rawName = String(S.nick || user.displayName || user.email?.split("@")[0] || "Chessium Player").trim() || "Chessium Player";
  const safeName = clipUtf8(rawName, 60).trim() || "Chessium Player";
  const allowedInputs = ["both", "tap", "drag"];
  const allowedCoaches = ["nadia", "viktor", "mei", "atlas", "gotham", "magnus", "alexandra", "andrea"];
  const allowedLangs = ["auto", "ar", "en"];
  const allowedUiLangs = ["en", "ar"];
  const allowedCoordModes = ["inside", "outside", "off"];
  const allowedSoundPacks = ["wood", "glass", "tournament"];
  const cleanBadges = Array.isArray(S.badges)
    ? [...new Set(S.badges.filter(x => typeof x === "string" && x.length > 0).map(x => clipUtf8(x, 32)))].slice(0, 24)
    : [];
  const cleanHistory = Array.isArray(S.ratingHistory)
    ? S.ratingHistory.map(n => clampInt(n, 100, 3500, 800)).slice(-30)
    : [];

  const botElo = clampInt(S.elo, 100, 3500, 800);
  const peakElo = Math.max(botElo, clampInt(S.peakElo, 100, 3500, botElo));

  const base = {
    displayName: safeName,
    email: clipUtf8(user.email || "", 120),
    provider: getProviderName(user),
    avatar: sanitizeAvatarField(S.avatar),
    bio: clipUtf8(S.bio || "", 220),
    country: clipUtf8(S.country || "", 30),
    botElo,
    peakElo,
    puzElo: clampInt(S.puzElo, 100, 3500, 800),
    bullet: clampInt(S.bullet, 100, 3500, 800),
    blitz: clampInt(S.blitz, 100, 3500, 800),
    rapid: clampInt(S.rapid, 100, 3500, 800),
    bulletGames: clampInt(S.bulletGames, 0, 100000, 0),
    blitzGames: clampInt(S.blitzGames, 0, 100000, 0),
    rapidGames: clampInt(S.rapidGames, 0, 100000, 0),
    wonBots: clampInt(S.won, 0, 20, 0),
    puzStreak: clampInt(S.puzStreak, 0, 10000, 0),
    lastDailyDate: clipUtf8(S.lastDailyDate || "", 12),
    theme: clampInt(S.theme, 0, 30, 0),
    pc: clipUtf8(S.pc || "neo", 24) || "neo",
    dark: Boolean(S.dark),
    premove: Boolean(S.premove),
    moveInput: allowedInputs.includes(S.moveInput) ? S.moveInput : "both",
    autoQueen: Boolean(S.autoQueen),
    arrows: Boolean(S.arrows),
    hang: Boolean(S.hang),
    threatWarn: S.threatWarn !== false,
    confirmResign: Boolean(S.confirmResign),
    coords: Boolean(S.coords),
    legalDots: Boolean(S.legalDots),
    evalBar: Boolean(S.evalBar),
    liveBadges: S.liveBadges !== false,
    snd: Boolean(S.snd),
    vol: clampInt(S.vol, 0, 100, 80),
    vibrate: Boolean(S.vibrate),
    coachId: allowedCoaches.includes(S.coachId) ? S.coachId : "atlas",
    coachElo: clampInt(S.coachElo, 400, 3200, 1200),
    coachLang: allowedLangs.includes(S.coachLang) ? S.coachLang : "auto",
    voiceAuto: Boolean(S.voiceAuto),
    uiLang: allowedUiLangs.includes(S.uiLang) ? S.uiLang : "en",
    backdrop: clampInt(S.backdrop, 0, 10, 0),
    coordMode: allowedCoordModes.includes(S.coordMode) ? S.coordMode : "inside",
    soundPack: allowedSoundPacks.includes(S.soundPack) ? S.soundPack : "wood",
    confetti: S.confetti !== false,
    winStreak: clampInt(S.winStreak, 0, 5000, 0),
    bestWinStreak: clampInt(S.bestWinStreak, 0, 5000, 0),
    rushBest3: clampInt(S.rushBest3, 0, 500, 0),
    rushBest5: clampInt(S.rushBest5, 0, 500, 0),
    rushBestSurv: clampInt(S.rushBestSurv, 0, 500, 0),
    leagueXp: clampInt(S.leagueXp, 0, 1000000, 0),
    badges: cleanBadges,
    dailyQuestState: clipUtf8(S.dailyQuestState || "", 60),
    ratingHistory: cleanHistory,
    updatedAt: serverTimestamp()
  };
  if (isCreate) {
    base.uid = user.uid;
    base.createdAt = serverTimestamp();
  }
  return base;
}

async function init(cb) {
  onAuthChangeCb = cb;
  try {
    let res = await fetch("./firebase-applet-config.json", { cache: "no-store" }).catch(() => null);
    if (!res || !res.ok) {
      res = await fetch("/firebase-applet-config.json", { cache: "no-store" }).catch(() => null);
    }
    if (!res || !res.ok) throw new Error("Missing firebase-applet-config.json");
    const cfg = await res.json();
    if (!cfg?.projectId || cfg.projectId === "remixed-project-id") {
      authReady = true;
      onAuthChangeCb?.(null);
      return;
    }
    setLogLevel("silent");
    app = initializeApp(cfg);
    const dbId = cfg.firestoreDatabaseId && cfg.firestoreDatabaseId !== "(default)"
      ? cfg.firestoreDatabaseId
      : undefined;
    try {
      db = initializeFirestore(
        app,
        {
          experimentalForceLongPolling: true,
          useFetchStreams: false
        },
        dbId
      );
    } catch {
      db = dbId ? getFirestore(app, dbId) : getFirestore(app);
    }
    auth = getAuth(app);
    try {
      await setPersistence(auth, browserLocalPersistence);
    } catch {}
    initialized = true;

    async function testConnection() {
      if (!db || !navigator.onLine) return;
      try {
        await getDocFromServer(doc(db, "test", "connection"));
      } catch (error) {
        if (error instanceof Error && error.message.includes("the client is offline")) {
          console.error("Please check your Firebase configuration.");
        }
      }
    }

    if (!navigator.onLine) {
      disableNetwork(db).catch(() => {});
    } else {
      testConnection();
    }

    window.addEventListener("offline", () => {
      if (db) disableNetwork(db).catch(() => {});
    });
    window.addEventListener("online", () => {
      if (!db) return;
      enableNetwork(db).then(() => testConnection()).catch(() => {});
    });

    const resetProfileMeta = () => {
      profileDocExists = false;
      existingCreatedAt = null;
      existingHasUid = false;
      existingNeedsMigration = false;
    };

    const emitAuthChange = (user, force = false) => {
      const nextUid = user?.uid || "";
      const nextVerified = Boolean(user?.emailVerified);
      const authKey = `${nextUid || "guest"}:${nextVerified ? "1" : "0"}`;
      if (!force && lastEmittedAuthKey && lastEmittedAuthKey === authKey) {
        currentUser = user;
        return;
      }
      const prevUid = currentUser?.uid || "";
      if (prevUid !== nextUid) {
        resetProfileMeta();
      }
      currentUser = user;
      authReady = true;
      lastEmittedAuthKey = authKey;
      onAuthChangeCb?.(user);
    };

    onAuthStateChanged(auth, (user) => {
      emitAuthChange(user, false);
    });
    if (typeof auth.authStateReady === "function") {
      try { await auth.authStateReady(); } catch {}
    }
    if (!authReady) {
      emitAuthChange(auth.currentUser || null, true);
    }
  } catch (e) {
    console.warn("Firebase offline or unavailable:", e?.message || e);
    authReady = true;
    onAuthChangeCb?.(null);
  }
}

async function getIdToken() {
  if (!auth?.currentUser) return null;
  try {
    return await auth.currentUser.getIdToken();
  } catch {
    return null;
  }
}

async function signInWithGoogle() {
  if (!auth) throw new Error("Firebase غير جاهز حالياً.");
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    return (await signInWithPopup(auth, provider)).user;
  } catch (err) {
    throw new Error(mapAuthError(err));
  }
}

async function signInWithApple() {
  if (!auth) throw new Error("Firebase غير جاهز حالياً.");
  try {
    const provider = new OAuthProvider("apple.com");
    provider.addScope("email");
    provider.addScope("name");
    return (await signInWithPopup(auth, provider)).user;
  } catch (err) {
    throw new Error(mapAuthError(err));
  }
}

async function signInWithEmail(email, password) {
  if (!auth) throw new Error("Firebase غير جاهز حالياً.");
  try {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    return cred.user;
  } catch (err) {
    throw new Error(mapAuthError(err));
  }
}

async function registerWithEmail(email, password, displayName) {
  if (!auth) throw new Error("Firebase غير جاهز حالياً.");
  try {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (displayName?.trim()) {
      await updateProfile(cred.user, { displayName: displayName.trim().slice(0, 32) });
    }
    try {
      await sendEmailVerification(cred.user);
      lastVerifySentAt = Date.now();
    } catch {}
    return cred.user;
  } catch (err) {
    throw new Error(mapAuthError(err));
  }
}

async function resetPassword(email) {
  if (!auth) throw new Error("Firebase غير جاهز حالياً.");
  try {
    await sendPasswordResetEmail(auth, email.trim());
  } catch (err) {
    throw new Error(mapAuthError(err));
  }
}

async function resendVerification() {
  if (!auth?.currentUser) return;
  if (auth.currentUser.emailVerified) return;
  const now = Date.now();
  if (now - lastVerifySentAt < 60000) {
    const waitSec = Math.ceil((60000 - (now - lastVerifySentAt)) / 1000);
    throw new Error(`انتظر ${waitSec} ثانية قبل إعادة إرسال رابط التفعيل.`);
  }
  try {
    await sendEmailVerification(auth.currentUser);
    lastVerifySentAt = now;
  } catch (err) {
    throw new Error(mapAuthError(err));
  }
}

let loadInFlightPromise = null;

async function refreshUser() {
  if (!auth?.currentUser) return null;
  if (auth.currentUser.emailVerified) {
    currentUser = auth.currentUser;
    return currentUser;
  }
  const prevVerified = Boolean(auth.currentUser.emailVerified);
  await reload(auth.currentUser);
  const nextVerified = Boolean(auth.currentUser.emailVerified);
  if (nextVerified && !prevVerified) {
    try { await auth.currentUser.getIdToken(true); } catch {}
  }
  currentUser = auth.currentUser;
  if (nextVerified !== prevVerified) {
    lastEmittedAuthKey = `${currentUser.uid}:${nextVerified ? "1" : "0"}`;
    onAuthChangeCb?.(currentUser);
  }
  return currentUser;
}

async function signOutUser() {
  if (!auth) return;
  await signOut(auth);
}

function isIntInRange(val, min, max) {
  return typeof val === "number" && Number.isFinite(val) && val >= min && val <= max;
}

function isOptStr(data, key, maxLen, allowedList = null) {
  if (!(key in data)) return true;
  const v = data[key];
  if (typeof v !== "string" || v.length > maxLen) return false;
  return !allowedList || allowedList.includes(v);
}

function isOptNum(data, key, min, max) {
  return !(key in data) || isIntInRange(data[key], min, max);
}

function isOptBool(data, key) {
  return !(key in data) || typeof data[key] === "boolean";
}

function inspectExistingProfile(data, uid) {
  existingCreatedAt = isFirestoreTimestamp(data.createdAt) ? data.createdAt : null;
  existingHasUid = typeof data.uid === "string" && data.uid === uid;
  const keys = Object.keys(data);
  const hasUnknownKey = keys.some(k => !ALLOWED_USER_KEYS.has(k));
  const validName = typeof data.displayName === "string" && data.displayName.length >= 1 && data.displayName.length <= 64;
  const validRequiredNums =
    isIntInRange(data.botElo, 100, 3500) &&
    isIntInRange(data.puzElo, 100, 3500) &&
    isIntInRange(data.wonBots, 0, 20);
  const validOptionals =
    isOptStr(data, "email", 120) &&
    isOptStr(data, "provider", 20, ["google", "apple", "password", "unknown"]) &&
    isOptStr(data, "avatar", 65000) &&
    isOptStr(data, "bio", 240) &&
    isOptStr(data, "country", 32) &&
    isOptNum(data, "peakElo", 100, 3500) &&
    isOptNum(data, "bullet", 100, 3500) &&
    isOptNum(data, "blitz", 100, 3500) &&
    isOptNum(data, "rapid", 100, 3500) &&
    isOptNum(data, "bulletGames", 0, 100000) &&
    isOptNum(data, "blitzGames", 0, 100000) &&
    isOptNum(data, "rapidGames", 0, 100000) &&
    isOptNum(data, "puzStreak", 0, 10000) &&
    isOptStr(data, "lastDailyDate", 12) &&
    isOptNum(data, "theme", 0, 30) &&
    isOptStr(data, "pc", 24) &&
    isOptStr(data, "moveInput", 10, ["both", "tap", "drag"]) &&
    isOptNum(data, "vol", 0, 100) &&
    isOptStr(data, "coachId", 20, ["nadia", "viktor", "mei", "atlas", "gotham", "magnus", "alexandra", "andrea"]) &&
    isOptNum(data, "coachElo", 400, 3200) &&
    isOptStr(data, "coachLang", 10, ["auto", "ar", "en"]) &&
    isOptStr(data, "uiLang", 6, ["en", "ar"]) &&
    isOptNum(data, "backdrop", 0, 10) &&
    isOptStr(data, "coordMode", 10, ["inside", "outside", "off"]) &&
    isOptStr(data, "soundPack", 16, ["wood", "glass", "tournament"]) &&
    isOptNum(data, "winStreak", 0, 5000) &&
    isOptNum(data, "bestWinStreak", 0, 5000) &&
    isOptNum(data, "rushBest3", 0, 500) &&
    isOptNum(data, "rushBest5", 0, 500) &&
    isOptNum(data, "rushBestSurv", 0, 500) &&
    isOptNum(data, "leagueXp", 0, 1000000) &&
    isOptStr(data, "dailyQuestState", 64) &&
    isOptBool(data, "dark") &&
    isOptBool(data, "premove") &&
    isOptBool(data, "autoQueen") &&
    isOptBool(data, "arrows") &&
    isOptBool(data, "hang") &&
    isOptBool(data, "threatWarn") &&
    isOptBool(data, "confirmResign") &&
    isOptBool(data, "coords") &&
    isOptBool(data, "legalDots") &&
    isOptBool(data, "evalBar") &&
    isOptBool(data, "liveBadges") &&
    isOptBool(data, "snd") &&
    isOptBool(data, "vibrate") &&
    isOptBool(data, "voiceAuto") &&
    isOptBool(data, "confetti") &&
    (!("badges" in data) || (Array.isArray(data.badges) && data.badges.length <= 24 && (data.badges.length === 0 || typeof data.badges[0] === "string"))) &&
    (!("ratingHistory" in data) || (Array.isArray(data.ratingHistory) && data.ratingHistory.length <= 30 && (data.ratingHistory.length === 0 || isIntInRange(data.ratingHistory[0], 100, 3500))));
  existingNeedsMigration = hasUnknownKey || !existingCreatedAt || !existingHasUid || !validName || !validRequiredNums || !validOptionals;
}

async function fetchProfileSnap(ref) {
  try {
    return await getDocFromServer(ref);
  } catch (err) {
    if (err?.code === "unavailable" || err?.code === "failed-precondition" || !navigator.onLine) {
      return await getDoc(ref);
    }
    throw err;
  }
}

async function loadCloudProfile() {
  if (!db || !auth?.currentUser || !auth.currentUser.emailVerified || !navigator.onLine) return null;
  const uid = auth.currentUser.uid;
  const path = `users/${uid}`;
  const run = (async () => {
    try {
      const snap = await fetchProfileSnap(doc(db, "users", uid));
      if (auth?.currentUser?.uid !== uid) return null;
      if (snap.exists()) {
        const data = snap.data() || {};
        profileDocExists = true;
        inspectExistingProfile(data, uid);
        return data;
      }
      profileDocExists = false;
      existingCreatedAt = null;
      existingHasUid = false;
      existingNeedsMigration = false;
      return null;
    } catch (error) {
      if (error?.code === "unavailable" || error?.code === "failed-precondition" || !navigator.onLine) return null;
      handleFirestoreError(error, OperationType.GET, path);
    }
  })();
  loadInFlightPromise = run.catch(() => null);
  try {
    return await run;
  } finally {
    loadInFlightPromise = null;
  }
}

let saveQueuePromise = Promise.resolve();

async function hydrateServerCreatedAt(ref, uid) {
  try {
    const snap = await getDocFromServer(ref);
    if (auth?.currentUser?.uid !== uid) return;
    if (snap.exists()) {
      profileDocExists = true;
      inspectExistingProfile(snap.data() || {}, uid);
    }
  } catch {}
}

async function performSaveCloudProfile(S, expectedUid = null) {
  if (!db || !auth?.currentUser || !auth.currentUser.emailVerified || !navigator.onLine) return false;
  if (expectedUid && auth.currentUser.uid !== expectedUid) return false;
  if (loadInFlightPromise) {
    await loadInFlightPromise;
  }
  if (!auth?.currentUser || (expectedUid && auth.currentUser.uid !== expectedUid)) return false;
  const user = auth.currentUser;
  const path = `users/${user.uid}`;
  const ref = doc(db, "users", user.uid);
  try {
    if (!profileDocExists) {
      const snap = await fetchProfileSnap(ref);
      profileDocExists = snap.exists();
      if (profileDocExists) {
        inspectExistingProfile(snap.data() || {}, user.uid);
      }
    }
    if (!profileDocExists) {
      try {
        await setDoc(ref, sanitizeProfilePayload(S, user, true));
        profileDocExists = true;
        existingHasUid = true;
        existingNeedsMigration = false;
        await hydrateServerCreatedAt(ref, user.uid);
      } catch (createErr) {
        if (createErr?.code === "permission-denied") {
          const snap = await getDocFromServer(ref);
          if (snap.exists()) {
            profileDocExists = true;
            inspectExistingProfile(snap.data() || {}, user.uid);
            const payload = sanitizeProfilePayload(S, user, true);
            payload.createdAt = existingCreatedAt || serverTimestamp();
            await setDoc(ref, payload);
            existingHasUid = true;
            existingNeedsMigration = false;
            if (!existingCreatedAt) await hydrateServerCreatedAt(ref, user.uid);
          } else {
            throw createErr;
          }
        } else {
          throw createErr;
        }
      }
    } else if (existingNeedsMigration) {
      if (!existingCreatedAt) {
        const snap = await fetchProfileSnap(ref);
        if (!snap.exists()) {
          profileDocExists = false;
          await setDoc(ref, sanitizeProfilePayload(S, user, true));
          profileDocExists = true;
          existingHasUid = true;
          existingNeedsMigration = false;
          await hydrateServerCreatedAt(ref, user.uid);
          return true;
        }
        inspectExistingProfile(snap.data() || {}, user.uid);
      }
      try {
        const payload = sanitizeProfilePayload(S, user, true);
        payload.createdAt = existingCreatedAt || serverTimestamp();
        await setDoc(ref, payload);
        existingHasUid = true;
        existingNeedsMigration = false;
        if (!existingCreatedAt) await hydrateServerCreatedAt(ref, user.uid);
      } catch (migErr) {
        if (migErr?.code === "permission-denied" || migErr?.code === "not-found") {
          const snap = await getDocFromServer(ref);
          if (!snap.exists()) {
            profileDocExists = false;
            await setDoc(ref, sanitizeProfilePayload(S, user, true));
            profileDocExists = true;
            existingHasUid = true;
            existingNeedsMigration = false;
            await hydrateServerCreatedAt(ref, user.uid);
          } else {
            profileDocExists = true;
            inspectExistingProfile(snap.data() || {}, user.uid);
            const retryPayload = sanitizeProfilePayload(S, user, true);
            retryPayload.createdAt = existingCreatedAt || serverTimestamp();
            await setDoc(ref, retryPayload);
            existingHasUid = true;
            existingNeedsMigration = false;
          }
        } else {
          throw migErr;
        }
      }
    } else {
      try {
        await updateDoc(ref, sanitizeProfilePayload(S, user, false));
      } catch (innerErr) {
        const code = innerErr?.code || "";
        if (code === "not-found") {
          profileDocExists = false;
          await setDoc(ref, sanitizeProfilePayload(S, user, true));
          profileDocExists = true;
          existingHasUid = true;
          existingNeedsMigration = false;
          await hydrateServerCreatedAt(ref, user.uid);
        } else if (code === "permission-denied") {
          const snap = await getDocFromServer(ref);
          if (!snap.exists()) {
            profileDocExists = false;
            await setDoc(ref, sanitizeProfilePayload(S, user, true));
            profileDocExists = true;
            existingHasUid = true;
            existingNeedsMigration = false;
            await hydrateServerCreatedAt(ref, user.uid);
          } else {
            profileDocExists = true;
            inspectExistingProfile(snap.data() || {}, user.uid);
            const payload = sanitizeProfilePayload(S, user, true);
            payload.createdAt = existingCreatedAt || serverTimestamp();
            await setDoc(ref, payload);
            existingHasUid = true;
            existingNeedsMigration = false;
          }
        } else {
          throw innerErr;
        }
      }
    }
    return true;
  } catch (error) {
    if (error?.code === "unavailable" || error?.code === "failed-precondition" || !navigator.onLine) return false;
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function saveCloudProfile(S, expectedUid = null) {
  const uid = expectedUid || auth?.currentUser?.uid || null;
  const run = saveQueuePromise.then(() => performSaveCloudProfile(S, uid));
  saveQueuePromise = run.catch(() => false);
  return run;
}

async function syncGamesQueue(queue) {
  if (!db || !auth?.currentUser || !auth.currentUser.emailVerified || !navigator.onLine) {
    return { syncedIds: [], remaining: queue };
  }
  const uid = auth.currentUser.uid;
  if (!profileDocExists) return { syncedIds: [], remaining: queue };

  const syncedIds = [];
  const remaining = [];
  for (const g of queue) {
    const safeId = String(g.id || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64) || `g_${Date.now()}`;
    try {
      await setDoc(doc(db, "users", uid, "games", safeId), {
        ownerId: uid,
        mode: ["play", "train", "coach", "online"].includes(g.mode) ? g.mode : "play",
        opponent: clipUtf8(g.opponent || "Bot", 38) || "Bot",
        humanColor: g.humanColor === "b" ? "b" : "w",
        result: ["win", "loss", "draw"].includes(g.result) ? g.result : "draw",
        pgn: clipUtf8(g.pgn || "*", 12000),
        movesCount: Math.max(0, Math.min(500, Math.round(Number(g.movesCount) || 0))),
        tc: clipUtf8(g.tc || "Casual", 16),
        createdAt: serverTimestamp()
      });
      syncedIds.push(g.id);
    } catch (error) {
      remaining.push(g);
      console.warn("Game sync deferred:", error?.message || error);
    }
  }
  return { syncedIds, remaining };
}

async function loadCloudGames() {
  if (!db || !auth?.currentUser || !auth.currentUser.emailVerified || !navigator.onLine) return [];
  const uid = auth.currentUser.uid;
  const path = `users/${uid}/games`;
  try {
    const q = query(
      collection(db, "users", uid, "games"),
      where("ownerId", "==", uid),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data(), synced: true }));
  } catch (error) {
    if (error?.code === "unavailable" || error?.code === "failed-precondition" || !navigator.onLine) return [];
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

async function syncLeaderboardEntry(S) {
  if (!db || !auth?.currentUser || !auth.currentUser.emailVerified || !navigator.onLine) return false;
  const user = auth.currentUser;
  const uid = user.uid;
  if (!profileDocExists) {
    try {
      const snap = await fetchProfileSnap(doc(db, "users", uid));
      profileDocExists = snap.exists();
      if (profileDocExists) inspectExistingProfile(snap.data() || {}, uid);
    } catch {}
  }
  if (!profileDocExists) return false;
  const path = `leaderboard/${uid}`;
  const rawName = String(S.nick || user.displayName || user.email?.split("@")[0] || "Chessium Player").trim() || "Chessium Player";
  const displayName = clipUtf8(rawName, 60).trim() || "Chessium Player";
  const rawAv = typeof S.avatar === "string" ? S.avatar.trim() : "";
  const safeAvatar = (rawAv.startsWith("preset:") || ((rawAv.startsWith("/assets/") || rawAv.startsWith("./assets/")) && !rawAv.includes("..")))
    ? clipUtf8(rawAv, 64)
    : "";
  const bulletGames = clampInt(S.bulletGames, 0, 100000, 0);
  const blitzGames = clampInt(S.blitzGames, 0, 100000, 0);
  const rapidGames = clampInt(S.rapidGames, 0, 100000, 0);
  const games = Math.max(bulletGames + blitzGames + rapidGames, clampInt(S.onlineGames, 0, 300000, 0));
  const wins = Math.min(games, clampInt(S.onlineWins, 0, 300000, 0));
  const payload = {
    uid,
    displayName,
    country: clipUtf8(S.country || "", 30),
    avatar: safeAvatar,
    verified: Boolean(user.emailVerified),
    bullet: clampInt(S.bullet, 100, 3500, 800),
    blitz: clampInt(S.blitz, 100, 3500, 800),
    rapid: clampInt(S.rapid, 100, 3500, 800),
    bulletGames,
    blitzGames,
    rapidGames,
    games,
    wins,
    updatedAt: serverTimestamp()
  };
  try {
    await setDoc(doc(db, "leaderboard", uid), payload);
    return true;
  } catch (error) {
    if (error?.code === "unavailable" || error?.code === "failed-precondition" || !navigator.onLine) return false;
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

async function loadCloudLeaderboard() {
  if (!db || !auth?.currentUser || !navigator.onLine) return [];
  const path = "leaderboard";
  try {
    const q = query(collection(db, "leaderboard"), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (error) {
    if (error?.code === "unavailable" || error?.code === "failed-precondition" || !navigator.onLine) return [];
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

async function submitChatReportToCloud({ roomCode, reportedName, messageText, reason }) {
  if (!db || !auth?.currentUser || !auth.currentUser.emailVerified || !navigator.onLine) return false;
  const uid = auth.currentUser.uid;
  const id = `rep_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `chatReports/${id}`;
  const allowedReasons = ["harassment", "profanity", "spam", "cheating", "other"];
  try {
    await setDoc(doc(db, "chatReports", id), {
      reporterId: uid,
      reportedName: clipUtf8(reportedName || "Opponent", 32) || "Opponent",
      roomCode: clipUtf8(roomCode || "LIVE", 16) || "LIVE",
      messageText: clipUtf8(messageText || "-", 200) || "-",
      reason: allowedReasons.includes(reason) ? reason : "harassment",
      status: "open",
      createdAt: serverTimestamp()
    });
    return true;
  } catch (error) {
    if (error?.code === "unavailable" || error?.code === "failed-precondition" || !navigator.onLine) return false;
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

window.ChessiumAuth = {
  init,
  isInitialized: () => initialized,
  isReady: () => authReady,
  getUser: () => currentUser,
  getIdToken,
  signInWithGoogle,
  signInWithApple,
  signInWithEmail,
  registerWithEmail,
  resetPassword,
  resendVerification,
  refreshUser,
  signOutUser,
  loadCloudProfile,
  saveCloudProfile,
  syncLeaderboardEntry,
  loadCloudLeaderboard,
  syncGamesQueue,
  loadCloudGames,
  submitChatReportToCloud,
  _sanitizeProfilePayload: sanitizeProfilePayload
};
