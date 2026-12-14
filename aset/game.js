/* ============================================================================
   EKSPEDISI GELOMBANG — MESIN SIMULASI, AUDIO & LOGIKA GAME (game.js)
   Ide Cerita Ridwan Sukma - Retro Komputer
   ============================================================================ */

const STORAGE_KEY = "ekspedisi_gelombang_shirly_v2";

// State Bawaan Pemain
const defaultState = {
  playerName: "Penjelajah Gelombang",
  playerClass: "XI SMA",
  unlockedPos: 1,
  starsByPos: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  score: 0,
  reflection: "",
  bgmEnabled: true,
  sfxEnabled: true,
  ttsEnabled: true,
  customQuestions: { 1: [], 2: [], 3: [], 4: [], 5: [] }
};

let appState = loadState();
let currentGameMode = "adventure"; // 'adventure' | 'practice'
let activePosId = 1;
let simParams = {};
let animFrameId = null;
let simTime = 0;
let lastTargetCelebrated = false;
let celebrationParticles = [];

// State Kuis Aktif
let quizQueue = [];
let quizIndex = 0;
let quizCorrectCount = 0;
let quizAnswered = false;

/* ============================================================================
   1. PENYIMPANAN DATA LOKAL (LOCALSTORAGE)
   ============================================================================ */
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return JSON.parse(JSON.stringify(defaultState));
    const parsed = JSON.parse(raw);
    return {
      ...JSON.parse(JSON.stringify(defaultState)),
      ...parsed,
      starsByPos: { ...defaultState.starsByPos, ...(parsed.starsByPos || {}) },
      customQuestions: { ...defaultState.customQuestions, ...(parsed.customQuestions || {}) }
    };
  } catch (err) {
    return JSON.parse(JSON.stringify(defaultState));
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
  } catch (err) {
    // Abaikan jika browser membatasi penyimpanan lokal
  }
  refreshHud();
}

/* ============================================================================
   2. PEMUAT GAMBAR PINTAR DARI FOLDER aset/ (.png / .jpg / .jpeg)
   ============================================================================ */
function buildShirlyFallbackSvg(mood) {
  const faceEmoji = mood === "selebrasi" ? "😄👍" : mood === "mikir" ? "🤔💡" : "😊📱";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="340" viewBox="0 0 260 340">
    <rect x="20" y="20" width="220" height="300" rx="28" fill="#0f2d52" stroke="#2dd4bf" stroke-width="4"/>
    <circle cx="130" cy="115" r="46" fill="#fed7aa"/>
    <path d="M84 115 C84 62, 176 62, 176 115 L182 195 L78 195 Z" fill="#1e293b"/>
    <circle cx="130" cy="120" r="36" fill="#fed7aa"/>
    <rect x="82" y="168" width="96" height="110" rx="18" fill="#0d9488"/>
    <text x="130" y="228" fill="#fff" font-family="sans-serif" font-size="30" text-anchor="middle">${faceEmoji}</text>
    <text x="130" y="268" fill="#99f6e4" font-family="sans-serif" font-size="15" font-weight="bold" text-anchor="middle">SHIRLY</text>
  </svg>`;
  return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
}

function probeAssetUrl(baseName, onFound, onNotFound) {
  const extensions = ["png", "jpg", "jpeg", "webp"];
  let idx = 0;

  function tryNext() {
    if (idx >= extensions.length) {
      if (onNotFound) onNotFound();
      return;
    }
    const candidateUrl = `${ASSET_CONFIG.folder}/${baseName}.${extensions[idx]}`;
    idx++;
    const img = new Image();
    img.onload = () => onFound(candidateUrl);
    img.onerror = tryNext;
    img.src = candidateUrl;
  }

  tryNext();
}

function setSmartBackground(baseName) {
  const bgEl = document.getElementById("dynamic-bg");
  if (!bgEl) return;

  probeAssetUrl(
    baseName,
    (validUrl) => {
      bgEl.style.backgroundImage = `url('${validUrl}')`;
    },
    () => {
      // Tetap gunakan gradasi cerah #app-shell jika file latar tidak ditemukan
    }
  );
}

// Cache gambar Shirly yang sudah dihapus latar putihnya (transparan bersih)
const transparentShirlyCache = {};

function makeWhiteBackgroundTransparent(img) {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0);

    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imgData.data;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      if (r > 238 && g > 238 && b > 238) {
        data[i + 3] = 0;
      } else if (r > 222 && g > 222 && b > 222) {
        data[i + 3] = Math.round(((255 - Math.max(r, g, b)) / 33) * 255);
      }
    }

    ctx.putImageData(imgData, 0, 0);
    return canvas.toDataURL("image/png");
  } catch (e) {
    return img.src;
  }
}

function setSmartImage(imgEl, baseName, mood = "senyum", moodBadgeId = null) {
  if (!imgEl) return;

  // Perbarui lencana ekspresi Shirly agar perbedaan Senyum / Mikir / Selebrasi langsung terbaca
  if (moodBadgeId) {
    const badgeEl = document.getElementById(moodBadgeId);
    if (badgeEl) {
      badgeEl.className = `shirly-mood-pill mood-${mood}`;
      if (mood === "selebrasi") badgeEl.textContent = "🎉 Shirly Selebrasi!";
      else if (mood === "mikir") badgeEl.textContent = "🤔 Shirly Mikir & Petunjuk";
      else badgeEl.textContent = "😊 Shirly Menyapa";
    }
  }

  // Picu animasi pop halus setiap pergantian pose
  imgEl.classList.remove("shirly-pop-anim");
  void imgEl.offsetWidth;
  imgEl.classList.add("shirly-pop-anim");

  if (transparentShirlyCache[baseName]) {
    imgEl.src = transparentShirlyCache[baseName];
    return;
  }

  probeAssetUrl(
    baseName,
    (validUrl) => {
      const tempImg = new Image();
      tempImg.onload = () => {
        const cleanDataUrl = makeWhiteBackgroundTransparent(tempImg);
        transparentShirlyCache[baseName] = cleanDataUrl;
        imgEl.src = cleanDataUrl;
      };
      tempImg.onerror = () => {
        imgEl.src = validUrl;
      };
      tempImg.src = validUrl;
    },
    () => {
      imgEl.src = buildShirlyFallbackSvg(mood);
    }
  );
}

/* ============================================================================
   3. MUSIK LATAR (BGM / BGSOUND), EFEK SUARA & NARASI SUARA SHIRLY (TTS)
   ============================================================================ */
let audioCtx = null;
let bgmIntervalId = null;
let bgmStepIndex = 0;

function ensureAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) audioCtx = new AudioContextClass();
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

// Memainkan satu langkah nada BGM
function playBgmStep(ac) {
  const melodyNotes = [
    523.25, 659.25, 783.99, 659.25,
    587.33, 698.46, 880.00, 698.46,
    523.25, 659.25, 783.99, 1046.50,
    880.00, 783.99, 659.25, 587.33
  ];
  const bassNotes = [
    130.81, 0, 196.00, 0,
    146.83, 0, 220.00, 0,
    130.81, 0, 196.00, 0,
    174.61, 0, 196.00, 0
  ];

  const now = ac.currentTime;
  const mFreq = melodyNotes[bgmStepIndex % melodyNotes.length];
  const bFreq = bassNotes[bgmStepIndex % bassNotes.length];

  if (mFreq > 0) {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(mFreq, now);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  if (bFreq > 0) {
    const bOsc = ac.createOscillator();
    const bGain = ac.createGain();
    bOsc.type = "sine";
    bOsc.frequency.setValueAtTime(bFreq, now);
    bGain.gain.setValueAtTime(0.065, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.29);
    bOsc.connect(bGain);
    bGain.connect(ac.destination);
    bOsc.start(now);
    bOsc.stop(now + 0.31);
  }

  bgmStepIndex++;
}

// Melodi Musik Latar (Bgsound) Ceria Ala Game Edukasi Petualangan
async function startBgm() {
  if (!appState.bgmEnabled) return;
  const ctx = ensureAudioContext();
  if (!ctx) return;

  if (ctx.state === "suspended") {
    try {
      await ctx.resume();
    } catch (e) {
      // Abaikan
    }
  }

  if (bgmIntervalId) return;

  // Langsung bunyikan ketukan pertama tanpa jeda
  playBgmStep(ctx);

  bgmIntervalId = setInterval(() => {
    if (!appState.bgmEnabled) return;
    const ac = ensureAudioContext();
    if (!ac || ac.state !== "running") return;
    playBgmStep(ac);
  }, 280);

  updateBgmButtonsUi();
}

function stopBgm() {
  if (bgmIntervalId) {
    clearInterval(bgmIntervalId);
    bgmIntervalId = null;
  }
  updateBgmButtonsUi();
}

function toggleBgm() {
  appState.bgmEnabled = !appState.bgmEnabled;
  if (appState.bgmEnabled) {
    startBgm();
    showToast("🎵 Musik latar (Bgsound) dinyalakan.");
  } else {
    stopBgm();
    showToast("🔇 Musik latar dimatikan.");
  }
  saveState();
}

function updateBgmButtonsUi() {
  const isOn = appState.bgmEnabled;
  const topBtn = document.getElementById("btn-bgm-toggle");
  const topLbl = document.getElementById("bgm-btn-label");
  if (topBtn) topBtn.classList.toggle("active", isOn);
  if (topLbl) topLbl.textContent = isOn ? "Musik On" : "Musik Off";

  ["btn-map-bgm", "btn-arena-bgm"].forEach((id) => {
    const b = document.getElementById(id);
    if (b) b.textContent = isOn ? "🎵 Musik On" : "🔇 Musik Off";
  });
}

function playTone(freq = 520, duration = 0.14, type = "sine") {
  if (!appState.sfxEnabled) return;
  try {
    const ac = ensureAudioContext();
    if (!ac) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    gain.gain.setValueAtTime(0.13, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + duration);
  } catch (e) {
    // Abaikan jika browser menahan audio sebelum interaksi
  }
}

function playButtonPop() {
  playTone(620, 0.07, "triangle");
  setTimeout(() => playTone(840, 0.08, "triangle"), 55);
}

function playSuccessChime() {
  playTone(523.25, 0.12, "triangle");
  setTimeout(() => playTone(659.25, 0.14, "triangle"), 110);
  setTimeout(() => playTone(783.99, 0.22, "triangle"), 220);
}

function playErrorTone() {
  playTone(220, 0.18, "sawtooth");
  setTimeout(() => playTone(185, 0.22, "sawtooth"), 140);
}

// Narasi Suara Shirly (Web Speech API Bahasa Indonesia dengan jeda aman Chrome/Edge)
function speakShirly(text) {
  const lobbyBubble = document.getElementById("lobby-speech-bubble");
  if (!appState.ttsEnabled || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    setTimeout(() => {
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "id-ID";
      utter.rate = 1.02;
      utter.pitch = 1.15;

      const voices = window.speechSynthesis.getVoices();
      const idVoice =
        voices.find((v) => v.lang && v.lang.toLowerCase().includes("id") && v.name.toLowerCase().includes("female")) ||
        voices.find((v) => v.lang && v.lang.toLowerCase().includes("id"));
      if (idVoice) utter.voice = idVoice;

      utter.onstart = () => {
        if (lobbyBubble) lobbyBubble.classList.add("is-speaking");
      };
      utter.onend = () => {
        if (lobbyBubble) lobbyBubble.classList.remove("is-speaking");
      };
      utter.onerror = () => {
        if (lobbyBubble) lobbyBubble.classList.remove("is-speaking");
      };

      window.speechSynthesis.speak(utter);
    }, 70);
  } catch (e) {
    // Abaikan jika perangkat tidak mendukung SpeechSynthesis
  }
}

// Toast Notifikasi
let toastTimer = null;
function showToast(msg) {
  const box = document.getElementById("toast-box");
  if (!box) return;
  box.textContent = msg;
  box.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove("show"), 3000);
}

/* ============================================================================
   4. NAVIGASI LAYAR, HUD & PETA 5 POS PETUALANGAN BERWARNA
   ============================================================================ */
function switchScreen(screenId) {
  document.querySelectorAll(".screen").forEach((el) => el.classList.remove("active"));
  const target = document.getElementById(screenId);
  if (target) target.classList.add("active");

  if (screenId === "scr-lobby") {
    stopWaveAnimation();
    setSmartBackground(ASSET_CONFIG.lobbyBgBase);
    setSmartImage(
      document.getElementById("lobby-shirly-img"),
      ASSET_CONFIG.shirlySenyumBase,
      "senyum",
      "lobby-shirly-mood"
    );
  } else if (screenId === "scr-map") {
    stopWaveAnimation();
    setSmartBackground(ASSET_CONFIG.lobbyBgBase);
    setSmartImage(
      document.getElementById("map-shirly-img"),
      ASSET_CONFIG.shirlySenyumBase,
      "senyum",
      "map-shirly-mood"
    );
    renderPosMap();
  }
}

function getTotalStars() {
  return Object.values(appState.starsByPos).reduce((acc, v) => acc + (Number(v) || 0), 0);
}

function refreshHud() {
  const totalStars = getTotalStars();
  document.getElementById("hud-player-name").textContent = appState.playerName || "Penjelajah Gelombang";
  document.getElementById("hud-pos-progress").textContent = appState.unlockedPos;
  document.getElementById("hud-total-stars").textContent = totalStars;
  document.getElementById("hud-progress-bar").style.width = `${(appState.unlockedPos / 5) * 100}%`;

  const mapScore = document.getElementById("map-total-score");
  const mapStars = document.getElementById("map-total-stars");
  if (mapScore) mapScore.textContent = appState.score;
  if (mapStars) mapStars.textContent = totalStars;
}

function renderPosMap() {
  const grid = document.getElementById("pos-cards-grid");
  const routeBar = document.getElementById("adventure-route-bar");
  const heading = document.getElementById("map-mode-heading");
  const sub = document.getElementById("map-mode-sub");
  const mapShirlyText = document.getElementById("map-shirly-text");

  if (currentGameMode === "practice") {
    heading.textContent = "🔬 Latihan Konsep — Pilih Simulator Bebas";
    sub.textContent = "Seluruh 5 laboratorium gelombang terbuka untuk eksperimen mandiri";
    if (mapShirlyText) {
      mapShirlyText.textContent = `"Di Mode Latihan Konsep, kamu bebas mencoba salah satu dari 5 laboratorium gelombang kapan saja!"`;
    }
  } else {
    heading.textContent = "🧭 Mode Petualangan — 5 Pos Ekspedisi Berwarna";
    sub.textContent = "Selesaikan simulasi & kuis di tiap pos untuk membuka pos berikutnya";
    if (mapShirlyText) {
      mapShirlyText.textContent = `"${ASSET_CONFIG.mapIntroVoice}"`;
    }
  }

  // Render Jalur Progres 5 Pos Berwarna di Bagian Atas Peta
  if (routeBar) {
    routeBar.innerHTML = "";
    POS_DATA.forEach((p) => {
      const stars = appState.starsByPos[p.id] || 0;
      const isCurrent = p.id === appState.unlockedPos;
      const step = document.createElement("div");
      step.className = `route-step ${stars > 0 ? "done" : isCurrent ? "current" : ""}`;
      step.innerHTML = `<span>${stars > 0 ? "✅ Pos " + p.id : isCurrent ? "🧭 Pos " + p.id : "🔒 Pos " + p.id}</span><span>${p.title.split(": ")[1]}</span>`;
      routeBar.appendChild(step);
    });
  }

  const btnColors = ["btn-sky", "btn-amber", "btn-emerald", "btn-violet", "btn-coral"];

  grid.innerHTML = "";
  POS_DATA.forEach((pos, idx) => {
    const isUnlocked = currentGameMode === "practice" || pos.id <= appState.unlockedPos;
    const stars = appState.starsByPos[pos.id] || 0;
    const card = document.createElement("article");
    card.className = `pos-node-card pos-theme-${pos.id} ${isUnlocked ? "" : "locked"}`;
    const btnColorClass = btnColors[idx % btnColors.length];

    card.innerHTML = `
      <div class="pos-thumb" id="pos-thumb-${pos.id}">
        <span class="pos-badge-num">POS ${pos.id}</span>
        <span class="pos-stars-badge">${isUnlocked ? `★ ${stars}/3` : "🔒 Terkunci"}</span>
      </div>
      <div class="pos-card-body">
        <h3>${pos.title.replace(`Pos ${pos.id}: `, "")}</h3>
        <p>${pos.shortDesc}</p>
        <button type="button" class="btn-game-3d ${btnColorClass} btn-block" ${isUnlocked ? "" : "disabled"}>
          ${isUnlocked ? (stars > 0 ? "Mainkan Ulang ›" : "▶ Mulai Pos " + pos.id) : "Terkunci"}
        </button>
      </div>
    `;

    // Pasang thumbnail pos dengan probe format otomatis
    const thumbEl = card.querySelector(`#pos-thumb-${pos.id}`);
    probeAssetUrl(ASSET_CONFIG.posBgBase[pos.id], (validUrl) => {
      thumbEl.style.backgroundImage = `url('${validUrl}')`;
    });

    if (isUnlocked) {
      card.querySelector("button").addEventListener("click", () => {
        playButtonPop();
        openPosArena(pos.id);
      });
    }
    grid.appendChild(card);
  });
}

/* ============================================================================
   5. ARENA POS SIMULASI FISIKA INTERAKTIF (CANVAS REAL-TIME)
   ============================================================================ */
function openPosArena(posId) {
  activePosId = posId;
  lastTargetCelebrated = false;
  celebrationParticles = [];
  const pos = POS_DATA.find((p) => p.id === posId);
  if (!pos) return;

  simParams = {};
  pos.controls.forEach((c) => {
    simParams[c.key] = c.val;
  });

  setSmartBackground(ASSET_CONFIG.posBgBase[posId]);
  const portraitFrame = document.getElementById("arena-shirly-frame");
  if (portraitFrame) portraitFrame.classList.remove("celebrating");

  setSmartImage(
    document.getElementById("arena-shirly-img"),
    ASSET_CONFIG.shirlySenyumBase,
    "senyum",
    "arena-shirly-mood"
  );

  document.getElementById("arena-pos-title").textContent = pos.title;
  document.getElementById("arena-pos-subtitle").textContent = pos.subtitle;
  document.getElementById("arena-pos-num").textContent = pos.id;
  document.getElementById("arena-shirly-text").textContent = pos.shirlyIntro;
  document.getElementById("arena-mission-target").textContent = pos.missionText;
  document.getElementById("arena-formula-box").innerHTML = `<strong>Rumus Kunci:</strong> ${pos.formulaText}`;

  renderPosControls(pos);
  updateSimTelemetry(pos);
  switchScreen("scr-arena");
  startWaveAnimation();
  speakShirly(pos.shirlyIntro);
}

function renderPosControls(pos) {
  const container = document.getElementById("arena-controls-container");
  container.innerHTML = "";

  pos.controls.forEach((ctrl) => {
    const group = document.createElement("div");
    group.className = "control-group";
    group.innerHTML = `
      <div class="control-label-row">
        <span>${ctrl.label}</span>
        <span class="control-val" id="val-${ctrl.key}">${simParams[ctrl.key]} ${ctrl.unit}</span>
      </div>
      <input
        type="range"
        id="slider-${ctrl.key}"
        min="${ctrl.min}"
        max="${ctrl.max}"
        step="${ctrl.step}"
        value="${simParams[ctrl.key]}"
      />
    `;

    const slider = group.querySelector("input");
    slider.addEventListener("input", (e) => {
      simParams[ctrl.key] = parseFloat(e.target.value);
      document.getElementById(`val-${ctrl.key}`).textContent = `${simParams[ctrl.key]} ${ctrl.unit}`;
      playTone(460 + Math.random() * 140, 0.04, "sine");
      updateSimTelemetry(pos);
    });

    container.appendChild(group);
  });
}

function updateSimTelemetry(pos) {
  const teleEl = document.getElementById("arena-telemetry");
  const pill = document.getElementById("arena-stability-pill");
  const shirlyImg = document.getElementById("arena-shirly-img");
  const portraitFrame = document.getElementById("arena-shirly-frame");
  const dialogText = document.getElementById("arena-shirly-text");
  const isMatched = pos.checkTarget(simParams);

  if (isMatched) {
    pill.textContent = "✓ Parameter Stabil & Sesuai Target!";
    pill.classList.add("ready");
    if (portraitFrame) portraitFrame.classList.add("celebrating");
    if (!lastTargetCelebrated) {
      lastTargetCelebrated = true;
      setSmartImage(shirlyImg, ASSET_CONFIG.shirlySelebrasiBase, "selebrasi", "arena-shirly-mood");
      if (dialogText && pos.shirlySuccess) dialogText.textContent = pos.shirlySuccess;
      playSuccessChime();
      spawnCelebrationSparks();
      speakShirly(pos.shirlySuccess || "Hebat! Parameter gelombang sudah sesuai target misi!");
    }
  } else {
    pill.textContent = "Menyelaraskan Parameter...";
    pill.classList.remove("ready");
    if (portraitFrame) portraitFrame.classList.remove("celebrating");
    if (lastTargetCelebrated) {
      lastTargetCelebrated = false;
      setSmartImage(shirlyImg, ASSET_CONFIG.shirlySenyumBase, "senyum", "arena-shirly-mood");
      if (dialogText) dialogText.textContent = pos.shirlyIntro;
    }
  }

  if (pos.id === 1) {
    const lambda = (simParams.speed / simParams.freq).toFixed(2);
    const period = (1 / simParams.freq).toFixed(2);
    teleEl.innerHTML = `
      <div class="tele-card"><small>Panjang Gelombang (λ)</small><strong>${lambda} m</strong></div>
      <div class="tele-card"><small>Periode (T)</small><strong>${period} s</strong></div>
      <div class="tele-card"><small>Amplitudo (A)</small><strong>${simParams.amp} cm</strong></div>
    `;
  } else if (pos.id === 2) {
    const n = simParams.harmonic;
    const nodes = n + 1;
    const baseFreq = Math.round((Math.sqrt(simParams.tension) * 15) / simParams.length);
    teleEl.innerHTML = `
      <div class="tele-card"><small>Jumlah Perut (P)</small><strong>${n} Perut</strong></div>
      <div class="tele-card"><small>Jumlah Simpul (S)</small><strong>${nodes} Simpul</strong></div>
      <div class="tele-card"><small>Frekuensi (fₙ)</small><strong>${baseFreq * n} Hz</strong></div>
    `;
  } else if (pos.id === 3) {
    const beat = Math.abs(simParams.f1 - simParams.f2);
    const delay = (((simParams.dist * 2) / 340) * 1000).toFixed(1);
    teleEl.innerHTML = `
      <div class="tele-card"><small>Pelayangan (f_layang)</small><strong>${beat} Hz</strong></div>
      <div class="tele-card"><small>Waktu Pantul Gema</small><strong>${delay} ms</strong></div>
      <div class="tele-card"><small>Cepat Rambat Bunyi</small><strong>340 m/s</strong></div>
    `;
  } else if (pos.id === 4) {
    const dy = ((((simParams.lambda * 1e-9) * simParams.screenL) / (simParams.slit * 1e-3)) * 1000).toFixed(2);
    teleEl.innerHTML = `
      <div class="tele-card"><small>Jarak Pita Terang (Δy)</small><strong>${dy} mm</strong></div>
      <div class="tele-card"><small>Panjang Gelombang</small><strong>${simParams.lambda} nm</strong></div>
      <div class="tele-card"><small>Lebar Celah (d)</small><strong>${simParams.slit} mm</strong></div>
    `;
  } else if (pos.id === 5) {
    const phaseDiff = Math.abs(simParams.phase - 180);
    const ampDiff = Math.abs(simParams.ampCancel - 15);
    const stability = Math.max(0, Math.round(100 - phaseDiff * 0.45 - ampDiff * 3.5));
    teleEl.innerHTML = `
      <div class="tele-card"><small>Beda Fase (Δφ)</small><strong>${simParams.phase}°</strong></div>
      <div class="tele-card"><small>Stabilitas Menara</small><strong>${stability}%</strong></div>
      <div class="tele-card"><small>Status Interferensi</small><strong>${stability >= 90 ? "Destruktif ✓" : "Aktif"}</strong></div>
    `;
  }
}

function spawnCelebrationSparks() {
  const colors = ["#fbbf24", "#2dd4bf", "#38bdf8", "#f472b6", "#a78bfa", "#34d399"];
  for (let i = 0; i < 45; i++) {
    celebrationParticles.push({
      x: 100 + Math.random() * 520,
      y: 130 + Math.random() * 90,
      vx: (Math.random() - 0.5) * 6.5,
      vy: -2.2 - Math.random() * 4.5,
      size: 4 + Math.random() * 4,
      color: colors[i % colors.length],
      life: 70 + Math.random() * 30
    });
  }
}

function startWaveAnimation() {
  stopWaveAnimation();
  const canvas = document.getElementById("wave-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  function renderFrame() {
    const rect = canvas.parentElement.getBoundingClientRect();
    if (canvas.width !== Math.floor(rect.width) || canvas.height !== Math.floor(rect.height)) {
      canvas.width = Math.max(300, Math.floor(rect.width));
      canvas.height = Math.max(240, Math.floor(rect.height));
    }

    const w = canvas.width;
    const h = canvas.height;
    const midY = h / 2;

    ctx.clearRect(0, 0, w, h);

    // Grid Laboratorium
    ctx.strokeStyle = "rgba(56, 189, 248, 0.14)";
    ctx.lineWidth = 1;
    for (let gx = 0; gx < w; gx += 40) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
      ctx.stroke();
    }
    for (let gy = 0; gy < h; gy += 40) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
    }

    // Garis Sumbu Setimbang
    ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(20, midY);
    ctx.lineTo(w - 20, midY);
    ctx.stroke();
    ctx.setLineDash([]);

    if (activePosId === 1) drawPos1MechanicalWave(ctx, w, h, midY);
    else if (activePosId === 2) drawPos2StandingWave(ctx, w, h, midY);
    else if (activePosId === 3) drawPos3SoundBeats(ctx, w, h, midY);
    else if (activePosId === 4) drawPos4LightInterference(ctx, w, h, midY);
    else if (activePosId === 5) drawPos5SpectrumStorm(ctx, w, h, midY);

    // Partikel selebrasi warna-warni saat target tercapai
    for (let i = celebrationParticles.length - 1; i >= 0; i--) {
      const pt = celebrationParticles[i];
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.vy += 0.12;
      pt.life -= 1;
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = Math.max(0, pt.life / 85);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      if (pt.life <= 0) celebrationParticles.splice(i, 1);
    }
    ctx.globalAlpha = 1;

    simTime += 0.045;
    animFrameId = requestAnimationFrame(renderFrame);
  }

  animFrameId = requestAnimationFrame(renderFrame);
}

function stopWaveAnimation() {
  if (animFrameId) {
    cancelAnimationFrame(animFrameId);
    animFrameId = null;
  }
}

function drawPos1MechanicalWave(ctx, w, h, midY) {
  const ampPx = (simParams.amp / 25) * (h * 0.36);
  const lambdaM = simParams.speed / simParams.freq;
  const k = (2 * Math.PI) / (lambdaM * 95);
  const omega = simParams.freq * 1.4;

  ctx.strokeStyle = "#2dd4bf";
  ctx.lineWidth = 4;
  ctx.shadowColor = "#2dd4bf";
  ctx.shadowBlur = 12;
  ctx.beginPath();

  for (let x = 30; x <= w - 30; x += 3) {
    const y = midY - ampPx * Math.sin(omega * simTime - k * (x - 30));
    if (x === 30) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;

  for (let x = 50; x <= w - 50; x += 45) {
    const y = midY - ampPx * Math.sin(omega * simTime - k * (x - 30));
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPos2StandingWave(ctx, w, h, midY) {
  const n = simParams.harmonic;
  const span = w - 80;
  const ampPx = h * 0.3;
  const cosT = Math.cos(simTime * (1.8 + n * 0.4));

  [1, -1].forEach((dir) => {
    ctx.strokeStyle = dir === 1 ? "#fbbf24" : "#38bdf8";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    for (let i = 0; i <= span; i += 3) {
      const x = 40 + i;
      const y = midY - dir * ampPx * Math.sin((n * Math.PI * i) / span) * cosT;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  });

  ctx.font = "bold 12px sans-serif";
  ctx.textAlign = "center";
  for (let s = 0; s <= n; s++) {
    const sx = 40 + (span * s) / n;
    ctx.fillStyle = "#f43f5e";
    ctx.beginPath();
    ctx.arc(sx, midY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fecdd3";
    ctx.fillText("S", sx, midY + 22);
  }

  for (let p = 0; p < n; p++) {
    const px = 40 + (span * (p + 0.5)) / n;
    ctx.fillStyle = "#99f6e4";
    ctx.fillText("P", px, midY - ampPx - 10);
  }
}

function drawPos3SoundBeats(ctx, w, h, midY) {
  const beatFreq = Math.abs(simParams.f1 - simParams.f2);
  const ampPx = h * 0.32;

  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 30; x <= w - 30; x += 2) {
    const tNorm = (x - 30) / (w - 60);
    const carrier = Math.sin(48 * tNorm - simTime * 3);
    const envelope = Math.cos(Math.PI * beatFreq * tNorm - simTime * 0.8);
    const y = midY - ampPx * envelope * carrier;
    if (x === 30) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  ctx.fillStyle = "#fde68a";
  ctx.font = "bold 13px sans-serif";
  ctx.fillText(`Gelombang Pelayangan Bunyi (${beatFreq} Hz)`, 32, 28);
}

function drawPos4LightInterference(ctx, w, h, midY) {
  const wl = simParams.lambda;
  let laserColor = "#22c55e";
  if (wl < 450) laserColor = "#8b5cf6";
  else if (wl < 495) laserColor = "#3b82f6";
  else if (wl < 570) laserColor = "#22c55e";
  else if (wl < 595) laserColor = "#eab308";
  else if (wl < 620) laserColor = "#f97316";
  else laserColor = "#ef4444";

  const slitX = w * 0.34;
  const screenX = w * 0.82;

  ctx.strokeStyle = laserColor;
  ctx.lineWidth = 6;
  ctx.shadowColor = laserColor;
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.moveTo(30, midY);
  ctx.lineTo(slitX, midY);
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.fillStyle = "#94a3b8";
  ctx.fillRect(slitX - 4, 24, 8, midY - 46);
  ctx.fillRect(slitX - 4, midY - 8, 8, 16);
  ctx.fillRect(slitX - 4, midY + 22, 8, h - midY - 46);

  ctx.fillStyle = "#0f172a";
  ctx.fillRect(screenX, 24, 28, h - 48);
  ctx.strokeStyle = "#cbd5e1";
  ctx.strokeRect(screenX, 24, 28, h - 48);

  const fringeSpacing = (wl / 550) * (0.25 / simParams.slit) * simParams.screenL * 24;
  for (let py = 26; py < h - 26; py += 2) {
    const distFromCenter = py - midY;
    const intensity = Math.pow(Math.cos((Math.PI * distFromCenter) / Math.max(12, fringeSpacing)), 2);
    ctx.fillStyle = laserColor;
    ctx.globalAlpha = intensity;
    ctx.fillRect(screenX + 2, py, 24, 2);

    if (intensity > 0.85 && Math.abs(distFromCenter) < fringeSpacing * 2.5) {
      ctx.globalAlpha = 0.16;
      ctx.beginPath();
      ctx.moveTo(slitX, midY);
      ctx.lineTo(screenX, py);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function drawPos5SpectrumStorm(ctx, w, h, midY) {
  const ampStorm = (15 / 25) * (h * 0.28);
  const ampCancel = (simParams.ampCancel / 25) * (h * 0.28);
  const phaseRad = (simParams.phase * Math.PI) / 180;
  const k = 0.032;
  const omega = simParams.freqSync * 1.4;

  ctx.strokeStyle = "rgba(244, 63, 94, 0.65)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let x = 30; x <= w - 30; x += 3) {
    const y = midY - ampStorm * Math.sin(omega * simTime - k * x);
    if (x === 30) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  ctx.strokeStyle = "#2dd4bf";
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let x = 30; x <= w - 30; x += 3) {
    const y1 = ampStorm * Math.sin(omega * simTime - k * x);
    const y2 = ampCancel * Math.sin(omega * simTime - k * x + phaseRad);
    const yRes = midY - (y1 + y2);
    if (x === 30) ctx.moveTo(x, yRes);
    else ctx.lineTo(x, yRes);
  }
  ctx.stroke();
}

/* ============================================================================
   6. SISTEM KUIS PER POS & TANTANGAN SPEKTRUM
   ============================================================================ */
function startQuizForPos(posId) {
  const pos = POS_DATA.find((p) => p.id === posId);
  if (!pos) return;

  const extraQs = appState.customQuestions[posId] || [];
  quizQueue = [...pos.questions, ...extraQs];
  quizIndex = 0;
  quizCorrectCount = 0;

  document.getElementById("quiz-tag").textContent = `Tantangan Soal — ${pos.title}`;
  openModal("modal-quiz");
  renderQuizQuestion();
}

function startSpectrumChallengeMode() {
  const allQs = [];
  POS_DATA.forEach((p) => {
    p.questions.forEach((q) => allQs.push({ ...q, posTitle: p.title }));
  });
  quizQueue = allQs.sort(() => Math.random() - 0.5).slice(0, 5);
  quizIndex = 0;
  quizCorrectCount = 0;
  activePosId = 0;

  document.getElementById("quiz-tag").textContent = "⚡ Tantangan Spektrum Lintas Gelombang";
  openModal("modal-quiz");
  renderQuizQuestion();
}

function renderQuizQuestion() {
  const item = quizQueue[quizIndex];
  if (!item) return;

  quizAnswered = false;
  setSmartImage(
    document.getElementById("quiz-shirly-img"),
    ASSET_CONFIG.shirlyMikirBase,
    "mikir",
    "quiz-shirly-mood"
  );
  document.getElementById("quiz-shirly-caption").textContent = item.hint || "Cermati besaran gelombang pada soal ya!";
  document.getElementById("quiz-header-title").textContent = `Pertanyaan ${quizIndex + 1} dari ${quizQueue.length}`;
  document.getElementById("quiz-question-text").textContent = item.q;

  const fbBox = document.getElementById("quiz-feedback");
  fbBox.classList.add("hidden");

  const nextBtn = document.getElementById("btn-quiz-next");
  nextBtn.classList.add("hidden");
  nextBtn.textContent = quizIndex + 1 < quizQueue.length ? "Soal Berikutnya ›" : "Selesaikan Evaluasi ✓";

  const optsList = document.getElementById("quiz-options-list");
  optsList.innerHTML = "";

  const letters = ["A", "B", "C", "D"];
  item.opts.forEach((optText, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "quiz-option-btn";
    btn.textContent = `${letters[idx]}. ${optText}`;
    btn.addEventListener("click", () => handleQuizAnswer(idx, btn));
    optsList.appendChild(btn);
  });
}

function handleQuizAnswer(selectedIdx, btnEl) {
  if (quizAnswered) return;
  quizAnswered = true;

  const item = quizQueue[quizIndex];
  const allBtns = document.querySelectorAll(".quiz-option-btn");
  allBtns.forEach((b) => (b.disabled = true));

  const fbBox = document.getElementById("quiz-feedback");
  const shirlyImg = document.getElementById("quiz-shirly-img");
  const caption = document.getElementById("quiz-shirly-caption");

  if (selectedIdx === item.ans) {
    btnEl.classList.add("correct");
    quizCorrectCount++;
    appState.score += 100;
    playSuccessChime();
    setSmartImage(shirlyImg, ASSET_CONFIG.shirlySelebrasiBase, "selebrasi", "quiz-shirly-mood");
    caption.textContent = "Hebat! Analisis konsep gelombangmu tepat sekali!";
    fbBox.innerHTML = `<strong>✓ Jawaban Tepat! (+100 Poin)</strong><br>${item.exp}`;
    speakShirly("Hebat! Jawabanmu tepat sekali!");
  } else {
    btnEl.classList.add("wrong");
    if (allBtns[item.ans]) allBtns[item.ans].classList.add("correct");
    playErrorTone();
    setSmartImage(shirlyImg, ASSET_CONFIG.shirlyMikirBase, "mikir", "quiz-shirly-mood");
    caption.textContent = "Tidak apa-apa, yuk simak pembahasan singkatnya!";
    fbBox.innerHTML = `<strong>✕ Belum Tepat.</strong><br>${item.exp}`;
  }

  fbBox.classList.remove("hidden");
  document.getElementById("btn-quiz-next").classList.remove("hidden");
  saveState();
}

function finishQuizSession() {
  closeModal("modal-quiz");

  if (activePosId >= 1 && activePosId <= 5) {
    const pos = POS_DATA.find((p) => p.id === activePosId);
    const simBonus = pos && pos.checkTarget(simParams) ? 1 : 0;
    const rawStars = Math.min(3, Math.max(1, Math.round((quizCorrectCount / quizQueue.length) * 2) + simBonus));

    if (rawStars > (appState.starsByPos[activePosId] || 0)) {
      appState.starsByPos[activePosId] = rawStars;
    }
    if (activePosId === appState.unlockedPos && appState.unlockedPos < 5) {
      appState.unlockedPos += 1;
    }
    saveState();
    playSuccessChime();
    showToast(`Pos ${activePosId} selesai! Kamu meraih ${rawStars} Bintang (★).`);
    switchScreen("scr-map");
  } else {
    saveState();
    playSuccessChime();
    showToast(`Tantangan Spektrum selesai! Benar ${quizCorrectCount}/${quizQueue.length} soal.`);
  }
}

/* ============================================================================
   7. MODAL UTILITAS, LENCANA, HASIL BELAJAR & MODE GURU
   ============================================================================ */
function openModal(modalId) {
  if (modalId === "modal-badges") renderBadgesModal();
  if (modalId === "modal-results") renderResultsModal();
  if (modalId === "modal-settings") {
    document.getElementById("input-player-name").value = appState.playerName;
    document.getElementById("input-player-class").value = appState.playerClass;
    document.getElementById("chk-bgm").checked = appState.bgmEnabled;
    document.getElementById("chk-sfx").checked = appState.sfxEnabled;
    document.getElementById("chk-tts").checked = appState.ttsEnabled;
  }
  const el = document.getElementById(modalId);
  if (el) el.classList.add("open");
}

function closeModal(modalId) {
  const el = document.getElementById(modalId);
  if (el) el.classList.remove("open");
}

function renderBadgesModal() {
  const grid = document.getElementById("badges-grid");
  const totalStars = getTotalStars();
  grid.innerHTML = "";

  BADGES_META.forEach((b) => {
    const unlocked =
      b.id === "perfect"
        ? totalStars >= 12
        : (appState.starsByPos[Number(b.id.replace("pos", ""))] || 0) > 0;

    const div = document.createElement("div");
    div.className = `badge-item ${unlocked ? "unlocked" : ""}`;
    div.innerHTML = `
      <div style="font-size: 2rem; margin-bottom: 6px;">${unlocked ? b.icon : "🔒"}</div>
      <h4 style="font-size: 0.9rem; color: ${unlocked ? "#fde68a" : "#94a3b8"};">${b.title}</h4>
      <p style="font-size: 0.75rem; color: #cbd5e1; margin-top: 4px;">${b.desc}</p>
    `;
    grid.appendChild(div);
  });
}

function renderResultsModal() {
  const box = document.getElementById("results-summary-box");
  document.getElementById("student-reflection-input").value = appState.reflection || "";

  let rows = "";
  POS_DATA.forEach((p) => {
    const st = appState.starsByPos[p.id] || 0;
    rows += `
      <tr>
        <td>${p.title}</td>
        <td>${st > 0 ? "Selesai" : "Belum"}</td>
        <td>${"★".repeat(st)}${"☆".repeat(3 - st)} (${st}/3)</td>
      </tr>
    `;
  });

  box.innerHTML = `
    <div style="display: flex; justify-content: space-between; margin-bottom: 10px; font-size: 0.85rem;">
      <span><strong>Siswa:</strong> ${appState.playerName} (${appState.playerClass})</span>
      <span style="color: #fde68a; font-weight: 800;">Total Skor: ${appState.score}</span>
    </div>
    <table class="data-table">
      <thead><tr><th>Pos Petualangan</th><th>Status</th><th>Bintang</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/* ============================================================================
   8. INISIALISASI EVENT LISTENER & SPLASH SCREEN PEMBUKA
   ============================================================================ */
function runSplashLoader() {
  const fill = document.getElementById("splash-load-fill");
  const label = document.getElementById("splash-load-label");
  const loaderWrap = document.getElementById("splash-loader-wrap");
  const startBtn = document.getElementById("btn-splash-start");

  const steps = [
    { pct: 35, txt: "Menyiapkan instrumen gelombang..." },
    { pct: 70, txt: "Memanggil pemandu Shirly..." },
    { pct: 100, txt: "Observatorium siap dijelajahi!" }
  ];

  let idx = 0;
  const timer = setInterval(() => {
    if (idx < steps.length) {
      if (fill) fill.style.width = `${steps[idx].pct}%`;
      if (label) label.textContent = steps[idx].txt;
      idx++;
    } else {
      clearInterval(timer);
      if (loaderWrap) loaderWrap.classList.add("hidden");
      if (startBtn) startBtn.classList.remove("hidden");
    }
  }, 340);
}

document.addEventListener("DOMContentLoaded", () => {
  refreshHud();
  updateBgmButtonsUi();
  setSmartBackground(ASSET_CONFIG.lobbyBgBase);
  setSmartImage(
    document.getElementById("lobby-shirly-img"),
    ASSET_CONFIG.shirlySenyumBase,
    "senyum",
    "lobby-shirly-mood"
  );
  runSplashLoader();

  // Muat daftar suara browser lebih awal agar langsung siap saat tombol Mulai ditekan
  if ("speechSynthesis" in window) {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
  }

  // Tombol MULAI EKSPEDISI di Splash Screen: membuka lobby + menyalakan BGM + sapaan suara Shirly
  document.getElementById("btn-splash-start").addEventListener("click", () => {
    ensureAudioContext();
    playSuccessChime();
    startBgm();
    switchScreen("scr-lobby");
    const introText = ASSET_CONFIG.lobbyGreetingVoice;
    document.getElementById("lobby-shirly-text").textContent = `"${introText}"`;
    speakShirly(introText);
  });

  // Tombol Ulangi Sapaan Suara Shirly di Lobby
  document.getElementById("btn-lobby-speak").addEventListener("click", () => {
    ensureAudioContext();
    playButtonPop();
    speakShirly(ASSET_CONFIG.lobbyGreetingVoice);
  });

  // Tombol Ulangi Panduan Suara Shirly di Peta Mode Petualangan
  document.getElementById("btn-map-speak").addEventListener("click", () => {
    ensureAudioContext();
    playButtonPop();
    const mapTxt = document.getElementById("map-shirly-text").textContent.replace(/"/g, "");
    speakShirly(mapTxt);
  });

  // Tombol Toggle Musik Latar (Bgsound) di Lobby, Peta & Arena
  ["btn-bgm-toggle", "btn-map-bgm", "btn-arena-bgm"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("click", toggleBgm);
  });

  // Navigasi antar layar
  document.querySelectorAll("[data-nav]").forEach((btn) => {
    btn.addEventListener("click", () => {
      playButtonPop();
      switchScreen(btn.dataset.nav);
    });
  });

  // Buka modal utilitas
  document.querySelectorAll("[data-modal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      playButtonPop();
      openModal(btn.dataset.modal);
    });
  });

  document.getElementById("btn-open-profile").addEventListener("click", () => {
    playButtonPop();
    openModal("modal-settings");
  });

  // Tutup modal
  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      playTone(420, 0.08, "sine");
      closeModal(btn.dataset.closeModal);
    });
  });

  // Tombol 4 Mode Utama di Lobby
  document.getElementById("btn-mode-adventure").addEventListener("click", () => {
    currentGameMode = "adventure";
    playSuccessChime();
    switchScreen("scr-map");
    speakShirly(ASSET_CONFIG.mapIntroVoice);
  });

  document.getElementById("btn-mode-practice").addEventListener("click", () => {
    currentGameMode = "practice";
    playButtonPop();
    switchScreen("scr-map");
  });

  document.getElementById("btn-mode-challenge").addEventListener("click", () => {
    playSuccessChime();
    startSpectrumChallengeMode();
  });

  // Tombol Layar Penuh
  document.getElementById("btn-fullscreen").addEventListener("click", () => {
    playButtonPop();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  });

  // Kontrol Arena Simulasi
  document.getElementById("btn-start-pos-quiz").addEventListener("click", () => {
    playButtonPop();
    startQuizForPos(activePosId);
  });

  document.getElementById("btn-reset-sim").addEventListener("click", () => {
    playButtonPop();
    openPosArena(activePosId);
    showToast("Parameter simulasi dikembalikan ke awal.");
  });

  document.getElementById("btn-speak-shirly").addEventListener("click", () => {
    playButtonPop();
    const text = document.getElementById("arena-shirly-text").textContent;
    speakShirly(text);
  });

  document.getElementById("btn-arena-sound").addEventListener("click", () => {
    const baseFreq = activePosId === 3 ? simParams.f1 : 330 + activePosId * 65;
    playTone(baseFreq, 0.35, "sine");
    if (activePosId === 3) {
      playTone(simParams.f2, 0.35, "sine");
    }
  });

  // Lanjut soal kuis
  document.getElementById("btn-quiz-next").addEventListener("click", () => {
    playButtonPop();
    if (quizIndex + 1 < quizQueue.length) {
      quizIndex++;
      renderQuizQuestion();
    } else {
      finishQuizSession();
    }
  });

  // Simpan Pengaturan Profil & Audio
  document.getElementById("btn-save-settings").addEventListener("click", () => {
    appState.playerName = document.getElementById("input-player-name").value.trim() || "Penjelajah Gelombang";
    appState.playerClass = document.getElementById("input-player-class").value.trim() || "XI SMA";
    appState.bgmEnabled = document.getElementById("chk-bgm").checked;
    appState.sfxEnabled = document.getElementById("chk-sfx").checked;
    appState.ttsEnabled = document.getElementById("chk-tts").checked;
    if (appState.bgmEnabled) startBgm();
    else stopBgm();
    saveState();
    closeModal("modal-settings");
    showToast("Pengaturan & profil penjelajah disimpan!");
  });

  // Simpan Refleksi & Export/Import
  document.getElementById("btn-save-reflection").addEventListener("click", () => {
    appState.reflection = document.getElementById("student-reflection-input").value.trim();
    saveState();
    showToast("Catatan refleksi berhasil disimpan!");
  });

  document.getElementById("btn-export-json").addEventListener("click", () => {
    downloadFile("hasil-ekspedisi-gelombang.json", JSON.stringify(appState, null, 2), "application/json");
    showToast("Berkas JSON hasil belajar diunduh.");
  });

  document.getElementById("btn-export-csv").addEventListener("click", () => {
    const csvLines = [
      "Nama Siswa,Kelas,Pos Terbuka,Total Skor,Total Bintang,Refleksi",
      `"${appState.playerName}","${appState.playerClass}",${appState.unlockedPos},${appState.score},${getTotalStars()},"${(appState.reflection || "").replace(/"/g, '""')}"`
    ];
    downloadFile("rekap-ekspedisi-gelombang.csv", csvLines.join("\n"), "text/csv;charset=utf-8;");
    showToast("Rekap CSV berhasil diunduh.");
  });

  document.getElementById("input-import-json").addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const imported = JSON.parse(ev.target.result);
        appState = { ...defaultState, ...imported };
        saveState();
        renderResultsModal();
        showToast("Data progres berhasil dimuat dari berkas JSON!");
      } catch (err) {
        showToast("Format berkas JSON tidak valid.");
      }
    };
    reader.readAsText(file);
  });

  // Mode Kelas (Guru): Tambah Soal & Reset Progres
  document.getElementById("btn-teacher-add-q").addEventListener("click", () => {
    const posId = Number(document.getElementById("teacher-pos-select").value);
    const qText = document.getElementById("teacher-q-text").value.trim();
    const opts = [
      document.getElementById("teacher-opt-0").value.trim(),
      document.getElementById("teacher-opt-1").value.trim(),
      document.getElementById("teacher-opt-2").value.trim(),
      document.getElementById("teacher-opt-3").value.trim()
    ];
    const ans = Number(document.getElementById("teacher-correct-idx").value);
    const exp = document.getElementById("teacher-exp-text").value.trim() || "Pembahasan ditambahkan oleh guru.";

    if (!qText || opts.some((o) => !o)) {
      showToast("Lengkapi pertanyaan dan keempat opsi jawaban terlebih dahulu.");
      return;
    }

    if (!appState.customQuestions[posId]) appState.customQuestions[posId] = [];
    appState.customQuestions[posId].push({
      q: qText,
      opts,
      ans,
      hint: "Soal tambahan dari Guru—perhatikan rumus utama pos ini.",
      exp
    });
    saveState();

    document.getElementById("teacher-q-text").value = "";
    [0, 1, 2, 3].forEach((i) => (document.getElementById(`teacher-opt-${i}`).value = ""));
    document.getElementById("teacher-exp-text").value = "";
    showToast(`Soal baru berhasil ditambahkan ke Pos ${posId}!`);
  });

  document.getElementById("btn-teacher-reset-progress").addEventListener("click", () => {
    appState.unlockedPos = 1;
    appState.starsByPos = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    appState.score = 0;
    appState.reflection = "";
    saveState();
    showToast("Progres siswa telah direset ke Pos 1.");
  });
});