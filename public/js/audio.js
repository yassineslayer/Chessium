/* Chessium Real Acoustic Sound Engine (Real Wood / Tournament Wood / Glass Packs) */
window.CHESSIUM_AUDIO = (() => {
  let AC = null, noiseBuf = null;
  let getSettings = () => ({ snd: true, vol: 80, vibrate: true, soundPack: "wood" });

  const PACK_URLS = {
    wood: {
      move: "./sound/wood/Move.mp3",
      capture: "./sound/wood/Capture.mp3",
      castle: "./sound/wood/Castle.mp3",
      check: "./sound/wood/Check.mp3",
      promote: "./sound/wood/Confirmation.mp3",
      premove: "./sound/wood/Select.mp3",
      lowTime: "./sound/wood/LowTime.mp3",
      error: "./sound/wood/Error.mp3",
      illegal: "./sound/wood/Error.mp3",
      endWin: "./sound/wood/Victory.mp3",
      endLose: "./sound/wood/Defeat.mp3",
      endDraw: "./sound/wood/Draw.mp3",
      quest: "./sound/wood/GenericNotify.mp3",
      achievement: "./sound/wood/GenericNotify.mp3",
      brilliant: "./sound/wood/Confirmation.mp3",
      blunder: "./sound/wood/Error.mp3"
    },
    tournament: {
      move: "./sound/tournament/Move.mp3",
      capture: "./sound/tournament/Capture.mp3",
      castle: "./sound/tournament/Castle.mp3",
      check: "./sound/tournament/Check.mp3",
      promote: "./sound/wood/Confirmation.mp3",
      premove: "./sound/wood/Select.mp3",
      lowTime: "./sound/tournament/LowTime.mp3",
      error: "./sound/tournament/Error.mp3",
      illegal: "./sound/tournament/Error.mp3",
      endWin: "./sound/tournament/Victory.mp3",
      endLose: "./sound/tournament/Defeat.mp3",
      endDraw: "./sound/tournament/Draw.mp3",
      quest: "./sound/wood/GenericNotify.mp3",
      achievement: "./sound/wood/GenericNotify.mp3",
      brilliant: "./sound/wood/Confirmation.mp3",
      blunder: "./sound/tournament/Error.mp3"
    }
  };

  const KIND_GAIN = {
    move: 1.0,
    capture: 1.0,
    castle: 1.0,
    check: 0.95,
    promote: 0.92,
    premove: 0.55,
    lowTime: 0.85,
    error: 0.78,
    illegal: 0.78,
    endWin: 0.9,
    endLose: 0.88,
    endDraw: 0.85,
    quest: 0.85,
    achievement: 0.88,
    brilliant: 0.9,
    blunder: 0.82
  };

  const rawCache = new Map();
  const pendingFetch = new Map();
  const bufCache = new Map();
  const pendingDecode = new Map();

  function configure(fn) {
    getSettings = fn;
  }

  function ensureAC() {
    if (!AC) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      AC = new Ctx();
      const len = Math.floor(AC.sampleRate * 0.12);
      noiseBuf = AC.createBuffer(1, len, AC.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
    }
    if (AC.state === "suspended") {
      AC.resume().catch(() => {});
    }
    return AC;
  }

  function volGain() {
    const s = getSettings();
    return Math.max(0, Math.min(1, (s.vol ?? 80) / 100));
  }

  function pack() {
    return getSettings()?.soundPack || "wood";
  }

  function fetchSample(url) {
    if (rawCache.has(url)) return Promise.resolve(rawCache.get(url));
    if (pendingFetch.has(url)) return pendingFetch.get(url);
    const p = fetch(url)
      .then(res => (res.ok ? res.arrayBuffer() : null))
      .then(ab => {
        if (ab) rawCache.set(url, ab);
        pendingFetch.delete(url);
        return ab;
      })
      .catch(() => {
        pendingFetch.delete(url);
        return null;
      });
    pendingFetch.set(url, p);
    return p;
  }

  function decodeSample(url) {
    if (bufCache.has(url)) return Promise.resolve(bufCache.get(url));
    if (pendingDecode.has(url)) return pendingDecode.get(url);
    const ctx = ensureAC();
    if (!ctx) return Promise.resolve(null);
    const p = fetchSample(url)
      .then(ab => {
        if (!ab) return null;
        return ctx.decodeAudioData(ab.slice(0));
      })
      .then(buf => {
        if (buf) bufCache.set(url, buf);
        pendingDecode.delete(url);
        return buf;
      })
      .catch(() => {
        pendingDecode.delete(url);
        return null;
      });
    pendingDecode.set(url, p);
    return p;
  }

  function preloadPack(packName) {
    const map = PACK_URLS[packName];
    if (!map) return;
    const urls = [...new Set(Object.values(map))];
    urls.forEach(url => {
      if (AC && AC.state === "running") decodeSample(url);
      else fetchSample(url);
    });
  }

  function playBuffer(buf, gainMult = 1) {
    const ctx = ensureAC();
    if (!ctx || !buf) return false;
    const v = Math.max(0, Math.min(1.2, volGain() * gainMult));
    if (v <= 0.001) return true;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    g.gain.setValueAtTime(v, ctx.currentTime);
    src.connect(g);
    g.connect(ctx.destination);
    src.start(ctx.currentTime);
    return true;
  }

  function playSample(url, gainMult = 1, kindFallback = "move") {
    const v = Math.max(0, Math.min(1, volGain() * gainMult));
    if (v <= 0.001) return;

    const cached = bufCache.get(url);
    if (cached && playBuffer(cached, gainMult)) return;

    // Decode into WebAudio buffer for all subsequent low-latency plays
    decodeSample(url);

    // Immediate HTML5 Audio playback for the first uncached click
    if (typeof Audio !== "undefined") {
      try {
        const el = new Audio(url);
        el.volume = v;
        const pr = el.play();
        if (pr && typeof pr.catch === "function") {
          pr.catch(() => playSynthFallback(kindFallback));
        }
        return;
      } catch {}
    }
    playSynthFallback(kindFallback);
  }

  function playThud(delay = 0, f1 = 200, f2 = 88, dur = 0.075, noiseFreq = 900, gain = 0.45) {
    const ctx = ensureAC();
    if (!ctx) return;
    const v = volGain() * gain;
    if (v <= 0.001) return;
    const t = ctx.currentTime + delay;
    const p = pack();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = p === "glass" ? "sine" : "triangle";
    const mult = p === "glass" ? 1.85 : (p === "tournament" ? 1.18 : 1);
    o.frequency.setValueAtTime(f1 * mult, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(40, f2 * mult), t + dur);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + dur + 0.01);

    if (noiseBuf) {
      const src = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), ng = ctx.createGain();
      src.buffer = noiseBuf;
      flt.type = "bandpass";
      flt.frequency.value = p === "glass" ? noiseFreq * 1.9 : (p === "tournament" ? noiseFreq * 1.3 : noiseFreq);
      flt.Q.value = p === "glass" ? 3.2 : 1.4;
      ng.gain.setValueAtTime(v * (p === "glass" ? 0.28 : 0.55), t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
      src.connect(flt); flt.connect(ng); ng.connect(ctx.destination);
      src.start(t); src.stop(t + 0.05);
    }
  }

  function playTone(freq, delay, dur, type = "sine", gain = 0.22) {
    const ctx = ensureAC();
    if (!ctx) return;
    const v = volGain() * gain;
    if (v <= 0.001) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(v, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function playSynthFallback(kind) {
    const p = pack();
    try {
      if (kind === "move") {
        if (p === "glass") {
          playTone(620, 0, 0.06, "sine", 0.16);
          playThud(0, 210, 120, 0.045, 1600, 0.22);
        } else {
          playThud(0, 190, 85, 0.065, 800, 0.42);
        }
      } else if (kind === "capture") {
        if (p === "glass") {
          playTone(880, 0, 0.08, "triangle", 0.22);
          playThud(0.01, 290, 110, 0.08, 2200, 0.35);
        } else {
          playThud(0, 330, 105, 0.09, 1800, 0.6);
          playThud(0.022, 160, 72, 0.08, 1100, 0.38);
        }
      } else if (kind === "castle") {
        playThud(0, 185, 85, 0.06, 800, 0.4);
        playThud(0.085, 220, 98, 0.07, 950, 0.44);
      } else if (kind === "promote") {
        playThud(0, 220, 100, 0.06, 1000, 0.35);
        playTone(523.25, 0.03, 0.14, "triangle", 0.2);
        playTone(659.25, 0.10, 0.16, "triangle", 0.22);
        playTone(783.99, 0.18, 0.22, "sine", 0.24);
      } else if (kind === "check") {
        playTone(880, 0.03, 0.24, "sine", 0.26);
        playTone(1318.5, 0.04, 0.20, "triangle", 0.16);
      } else if (kind === "endWin") {
        playTone(523.25, 0, 0.18, "triangle", 0.22);
        playTone(659.25, 0.11, 0.18, "triangle", 0.22);
        playTone(783.99, 0.22, 0.22, "triangle", 0.24);
        playTone(1046.5, 0.34, 0.38, "sine", 0.26);
      } else if (kind === "endLose") {
        playTone(329.63, 0, 0.20, "triangle", 0.22);
        playTone(261.63, 0.14, 0.22, "triangle", 0.20);
        playTone(220.00, 0.28, 0.36, "sine", 0.22);
      } else if (kind === "endDraw") {
        playTone(392.00, 0, 0.22, "sine", 0.20);
        playTone(587.33, 0.14, 0.28, "sine", 0.18);
      } else if (kind === "brilliant") {
        playTone(659.25, 0, 0.14, "sine", 0.22);
        playTone(987.77, 0.07, 0.22, "triangle", 0.24);
      } else if (kind === "blunder") {
        playTone(196, 0, 0.16, "sawtooth", 0.14);
        playTone(146.8, 0.09, 0.22, "triangle", 0.18);
      } else if (kind === "quest" || kind === "achievement") {
        playTone(587.33, 0, 0.12, "triangle", 0.2);
        playTone(783.99, 0.08, 0.14, "triangle", 0.22);
        playTone(1174.66, 0.17, 0.28, "sine", 0.24);
      } else if (kind === "premove") {
        playTone(520, 0, 0.045, "sine", 0.12);
      } else if (kind === "lowTime") {
        playTone(740, 0, 0.09, "triangle", 0.18);
        playTone(587.33, 0.09, 0.11, "triangle", 0.16);
      } else if (kind === "error" || kind === "illegal") {
        playThud(0, 135, 65, 0.12, 450, 0.38);
      }
    } catch {}
  }

  function playSound(kind) {
    const s = getSettings();
    if (!s.snd) return;
    const p = pack();
    const map = PACK_URLS[p];
    try {
      if (map && map[kind]) {
        playSample(map[kind], KIND_GAIN[kind] ?? 1.0, kind);
      } else {
        playSynthFallback(kind);
      }

      if (s.vibrate && navigator.vibrate) {
        if (kind === "capture") navigator.vibrate(18);
        else if (kind === "check") navigator.vibrate([25, 30, 25]);
        else if (kind === "endWin") navigator.vibrate([40, 30, 70]);
        else if (kind === "endLose") navigator.vibrate(60);
        else if (kind === "brilliant") navigator.vibrate([12, 20, 18]);
        else if (kind === "blunder") navigator.vibrate(35);
      }
    } catch {}
  }

  function soundForMove(m, isCheck) {
    if (m.flags.includes("p")) playSound("promote");
    else if (m.flags.includes("k") || m.flags.includes("q")) playSound("castle");
    else if (m.flags.includes("c") || m.flags.includes("e")) playSound("capture");
    else playSound("move");
    if (isCheck) setTimeout(() => playSound("check"), 85);
  }

  // Eagerly fetch raw MP3 bytes & decode buffers upon first user gesture for zero-latency moves
  try {
    setTimeout(() => preloadPack(pack()), 250);
    const unlock = () => {
      ensureAC();
      preloadPack(pack());
    };
    window.addEventListener("pointerdown", unlock, { once: true, passive: true });
    window.addEventListener("keydown", unlock, { once: true, passive: true });
  } catch {}

  return {
    configure,
    playSound,
    soundForMove,
    preloadPack
  };
})();
