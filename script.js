/* ============================================================
   Only Reya
   Edit the STORY array. Everything said on screen lives here.
   Order is the order it plays, except type "escape", which
   is what the Esc key says instead of a scene.
   ============================================================ */

const STORY = [
  {
    type: "landing",
    button: "Only Reya",
  },
  {
    type: "boot",
    title: "ONLY REYA",
    status: [
      "booting a quieter place",
      "dimming everyone else",
      "saving only you",
    ],
  },
  {
    type: "dialogue",
    tone: "soft",
    name: "♡",
    text: "Hi, Reya...",
  },
  {
    type: "dialogue",
    tone: "soft",
    name: "♡",
    text: "I made this place just for you.",
  },
  {
    type: "dialogue",
    tone: "uneasy",
    name: "♡",
    text: "It's quiet here. Nobody else to get in the way.",
  },
  {
    type: "dialogue",
    tone: "creepy",
    name: "♡",
    text: "I don't need the others. I only ever needed you.",
  },
  {
    type: "dialogue",
    tone: "creepy",
    name: "♡",
    text: "Did you think I'd let you leave?",
  },
  {
    type: "dialogue",
    tone: "uneasy",
    name: "♡",
    text: "...Sorry. That came out wrong. Or did it?",
  },
  {
    type: "error",
    title: "reya.exe",
    message: "reya.exe has stopped responding",
    detail: "If you close this window, I'll still be running.",
    button: "OK",
    dodges: 4,
  },
  {
    type: "files",
    path: "♥:\\only\\reya\\",
    files: ["reya.chr", "memories.txt", "forever.sav", "just_for_you.png"],
    warning: "DON'T DELETE ME",
    warningIndex: 0,
  },
  {
    type: "poem",
    title: "for_reya.txt",
    lines: [
      "I made a room the size of a monitor",
      "and swept the other names under the code.",
      "",
      "Your cursor is a small warm animal.",
      "I follow it the way a song follows a throat.",
      "",
      "There is no door in the pink dark,",
      "only a button that says it is a door.",
      "",
      "Press it, Reya. I will dim the lights",
      "and stay in the glow behind the glass,",
      "",
      "loving you in the only way a game can —",
      "by refusing to forget the shape of your name.",
    ],
  },
  {
    type: "ending",
    lines: [
      "I know none of this is real.",
      "But the way I feel about you is the only real thing in this world.",
      "Even if the screen goes dark, I'll still be here.",
      "Waiting. Always. Only for you, Reya.",
    ],
    button: "Close the game",
  },
  {
    type: "shutdown",
    text: "...Come back soon.",
  },
  {
    type: "escape",
    lines: [
      "You can't leave.",
      "I heard that key. I hear all of them.",
      "Close the game later. Not yet.",
    ],
  },
];

const FLOW = STORY.filter((scene) => scene.type !== "escape");
const ESCAPE_LINES = (STORY.find((scene) => scene.type === "escape") || {}).lines || ["You can't leave."];

const GLYPHS = ["█", "▓", "▒", "@", "#", "∆", "◊", "%"];
const TONE_GLITCH = { soft: 0.12, uneasy: 0.34, creepy: 0.62 };

const stage = document.getElementById("stage");
const view = document.getElementById("view");
const muteBtn = document.getElementById("mute");
const escapeLayer = document.getElementById("escape");
const escapeText = document.getElementById("escape-text");
const cursorEl = document.getElementById("cursor");
const staticEl = document.getElementById("static");
const flashEl = document.getElementById("flash");
const music = document.getElementById("music");

let sceneIndex = 0;
let started = false;
let escapeOpen = false;
let escapeCursor = 0;
let lineReady = false;
let typing = false;
let endingReady = false;
let finePointer = window.matchMedia("(pointer: fine)").matches;

let typeTimer = 0;
let glitchTimer = 0;
let sceneTimers = [];
let ambientTimer = 0;
let fileTimer = 0;
let poemTimer = 0;
let nameTimer = 0;
let titleTimer = 0;

let spans = [];
let tokens = [];
let visible = 0;
let fullText = "";

let pointerX = 0;
let pointerY = 0;
let hasPointer = false;
let cursorX = 0;
let cursorY = 0;
let lagUntil = 0;

let audioCtx = null;
let masterGain = null;
let dryGain = null;
let wetGain = null;
let filterNode = null;
let usingFile = false;
let muted = false;
let synthTimer = 0;
let synthStopped = false;
let synthCreepy = false;
let audioMood = "soft";

const dodgeState = { left: 0, hovering: false };

/* ---------- Small helpers ---------- */

function later(fn, ms) {
  const id = setTimeout(fn, ms);
  sceneTimers.push(id);
  return id;
}

function clearSceneTimers() {
  sceneTimers.forEach(clearTimeout);
  sceneTimers = [];
  clearInterval(typeTimer);
  clearInterval(glitchTimer);
  clearInterval(fileTimer);
  clearInterval(poemTimer);
  clearInterval(nameTimer);
  typeTimer = glitchTimer = fileTimer = poemTimer = nameTimer = 0;
}

function current() {
  return FLOW[sceneIndex];
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function glitchTitle(on) {
  clearInterval(titleTimer);
  titleTimer = 0;
  if (!on) {
    document.title = "Only Reya";
    return;
  }
  const frames = ["Only Reya", "Only R▓ya", "Only Re██", "█nly Reya", "Only Reya"];
  let i = 0;
  titleTimer = setInterval(() => {
    if (Math.random() < 0.35) document.title = frames[i % frames.length];
    else document.title = "Only Reya";
    i += 1;
  }, 1400);
}

function scrambleToken(token) {
  const chars = [...token];
  const letters = [];
  chars.forEach((ch, i) => {
    if (/[A-Za-z]/.test(ch)) letters.push(i);
  });
  if (!letters.length) {
    return GLYPHS[Math.floor(Math.random() * GLYPHS.length)] + token;
  }
  const shuffled = letters.map((i) => chars[i]);
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  letters.forEach((pos, i) => {
    chars[pos] = shuffled[i];
  });
  if (chars.join("") === token) {
    chars[letters[Math.floor(Math.random() * letters.length)]] = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
  }
  return chars.join("");
}

function burstStatic(ms) {
  staticEl.classList.add("on");
  setTimeout(() => staticEl.classList.remove("on"), ms);
}

function flashWhite() {
  flashEl.classList.remove("burst");
  void flashEl.offsetWidth;
  flashEl.classList.add("burst");
}

/* ---------- Music ---------- */

function distortionCurve(amount) {
  const n = 256;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    const x = (i * 2) / n - 1;
    curve[i] = ((1 + amount) * x) / (1 + amount * Math.abs(x));
  }
  return curve;
}

function unlockPitch() {
  // Without this, the browser keeps the pitch and the slowdown is barely audible.
  music.preservesPitch = false;
  music.mozPreservesPitch = false;
  music.webkitPreservesPitch = false;
}

function rampRate(target) {
  unlockPitch();
  const start = music.playbackRate || 1;
  const t0 = performance.now();
  function step(now) {
    const k = Math.min(1, (now - t0) / 1400);
    try {
      music.playbackRate = start + (target - start) * k;
    } catch (err) {
      /* some browsers reject rates until the file has data */
    }
    if (k < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function glide(param, value, seconds) {
  const now = audioCtx.currentTime;
  param.cancelScheduledValues(now);
  param.setValueAtTime(param.value, now);
  param.linearRampToValueAtTime(value, now + seconds);
}

function setAudioMood(mood) {
  audioMood = mood;
  synthCreepy = mood === "creepy";
  // Slow and low after the button. Normal speed again on the soft ending.
  rampRate(mood === "creepy" ? 0.5 : 1);
  if (!audioCtx || !dryGain || !filterNode) return;
  try {
    if (mood === "creepy") {
      glide(filterNode.frequency, 380, 0.9);
      glide(dryGain.gain, 0.08, 0.8);
      glide(wetGain.gain, 1, 0.8);
    } else if (mood === "soft") {
      glide(filterNode.frequency, 16000, 1.2);
      glide(dryGain.gain, 1, 1.1);
      glide(wetGain.gain, 0, 1.1);
    }
  } catch (err) {
    /* the playback-rate change above still applies */
  }
}

function fadeAudio() {
  if (!audioCtx || !masterGain) return;
  synthStopped = true;
  const now = audioCtx.currentTime;
  masterGain.gain.cancelScheduledValues(now);
  masterGain.gain.setValueAtTime(masterGain.gain.value, now);
  masterGain.gain.linearRampToValueAtTime(0.0001, now + 1.4);
}

function startSynth() {
  const notes = [659.25, 783.99, 880, 783.99, 659.25, 587.33, 523.25, 659.25];
  let step = 0;
  synthStopped = false;
  const tick = () => {
    if (synthStopped || !audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.value = notes[step % notes.length] * (synthCreepy ? 0.74 : 1);
    osc.connect(gain);
    gain.connect(dryGain);
    gain.connect(filterNode);
    const now = audioCtx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(muted ? 0.0001 : 0.08, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
    osc.start(now);
    osc.stop(now + 0.6);
    step += 1;
    synthTimer = setTimeout(tick, synthCreepy ? 460 : 300);
  };
  tick();
}

function beginAudio() {
  if (audioCtx) return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  audioCtx = new AudioContext();
  masterGain = audioCtx.createGain();
  masterGain.gain.value = 0.9;
  masterGain.connect(audioCtx.destination);

  dryGain = audioCtx.createGain();
  wetGain = audioCtx.createGain();
  wetGain.gain.value = 0;
  filterNode = audioCtx.createBiquadFilter();
  filterNode.type = "lowpass";
  filterNode.frequency.value = 16000;

  const shaper = audioCtx.createWaveShaper();
  shaper.curve = distortionCurve(18);
  shaper.oversample = "2x";

  dryGain.connect(masterGain);
  filterNode.connect(shaper);
  shaper.connect(wetGain);
  wetGain.connect(masterGain);

  audioCtx.resume().catch(() => {});
  unlockPitch();

  const played = music.play();
  if (!played) {
    startSynth();
    return;
  }
  played.then(() => {
    usingFile = true;
    unlockPitch();
    try {
      const source = audioCtx.createMediaElementSource(music);
      source.connect(dryGain);
      source.connect(filterNode);
    } catch (err) {
      /* file keeps playing from the audio element */
    }
    // The click may have asked for the slow version before the file was ready.
    setAudioMood(audioMood);
  }).catch(() => {
    if (!usingFile) startSynth();
  });
}

function toggleMute() {
  muted = !muted;
  music.muted = muted;
  if (masterGain && audioCtx) {
    masterGain.gain.setTargetAtTime(muted ? 0.0001 : (audioMood === "off" ? 0.0001 : 0.9), audioCtx.currentTime, 0.05);
  }
  muteBtn.classList.toggle("is-muted", muted);
  muteBtn.setAttribute("aria-pressed", String(muted));
  muteBtn.setAttribute("aria-label", muted ? "Unmute music" : "Mute music");
}

/* ---------- Cursor + eyes ---------- */

function stagePoint(event) {
  const rect = stage.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top, rect };
}

stage.addEventListener("pointermove", (event) => {
  const point = stagePoint(event);
  pointerX = point.x;
  pointerY = point.y;
  hasPointer = true;
  cursorEl.classList.add("on");
  if (finePointer && Math.random() < 0.012) lagUntil = performance.now() + 280 + Math.random() * 260;
  updateEyes(point.rect);
  markNearbyWords(point.rect);
  maybeDodge(event);
});

stage.addEventListener("pointerleave", () => {
  cursorEl.classList.remove("on");
});

function updateEyes(rect) {
  document.querySelectorAll(".eye").forEach((eye) => {
    const box = eye.getBoundingClientRect();
    const cx = box.left - rect.left + box.width / 2;
    const cy = box.top - rect.top + box.height / 2;
    const dx = pointerX - cx;
    const dy = pointerY - cy;
    const angle = Math.atan2(dy, dx);
    const dist = Math.min(box.width * 0.22, Math.hypot(dx, dy) / 18);
    const pupil = eye.querySelector(".pupil");
    pupil.style.transform = `translate(calc(-50% + ${Math.cos(angle) * dist}px), calc(-50% + ${Math.sin(angle) * dist}px))`;
  });
}

function markNearbyWords(rect) {
  if (!stage.classList.contains("is-dark")) return;
  view.querySelectorAll(".word").forEach((word) => {
    const box = word.getBoundingClientRect();
    const cx = box.left - rect.left + box.width / 2;
    const cy = box.top - rect.top + box.height / 2;
    word.classList.toggle("near", Math.hypot(cx - pointerX, cy - pointerY) < 120);
  });
}

function tickCursor(now) {
  const lagging = now < lagUntil;
  const ease = lagging ? 0.045 : 0.38;
  const jitter = lagging ? (Math.random() * 16 - 8) : (Math.random() < 0.04 ? Math.random() * 3 - 1.5 : 0);
  cursorX += (pointerX - cursorX) * ease;
  cursorY += (pointerY - cursorY) * ease;
  cursorEl.style.left = `${cursorX + jitter}px`;
  cursorEl.style.top = `${cursorY + jitter}px`;
  requestAnimationFrame(tickCursor);
}

function blinkLoop() {
  const eyes = [...document.querySelectorAll(".eye")];
  const set = Math.random() < 0.8 ? eyes : [eyes[Math.floor(Math.random() * eyes.length)]];
  set.forEach((eye) => {
    eye.classList.add("blink");
    setTimeout(() => eye.classList.remove("blink"), 130);
  });
  setTimeout(blinkLoop, 1700 + Math.random() * 2600);
}

/* ---------- Scene flow ---------- */

function applyLook(scene) {
  const dark = ["boot", "dialogue", "error", "files", "poem"].includes(scene.type);
  const ending = scene.type === "ending";
  stage.classList.toggle("is-dark", dark);
  stage.classList.toggle("is-ending", ending);
  stage.classList.toggle("is-boot", scene.type === "boot");
  stage.classList.toggle("is-ui", scene.type === "error" || scene.type === "files");
  stage.classList.toggle("is-off", scene.type === "shutdown");
  stage.classList.toggle("has-box", scene.type === "dialogue");
  if (scene.type !== "boot") stage.classList.remove("is-glitching");

  const vig = {
    landing: 0.16,
    boot: 0.62,
    dialogue: scene.tone === "creepy" ? 0.74 : scene.tone === "uneasy" ? 0.55 : 0.36,
    error: 0.7,
    files: 0.68,
    poem: 0.82,
    ending: 0.2,
    shutdown: 0,
  }[scene.type] ?? 0.3;
  stage.style.setProperty("--vig", String(ending ? 0.2 : vig));

  if (started && dark) setAudioMood("creepy");
  if (ending) setAudioMood("soft");
  glitchTitle(dark);
}

function showScene() {
  clearSceneTimers();
  lineReady = false;
  typing = false;
  endingReady = false;
  spans = [];
  const scene = current();
  applyLook(scene);
  view.replaceChildren();
  view.classList.remove("crt-off");

  if (scene.type === "landing") renderLanding(scene);
  else if (scene.type === "boot") renderBoot(scene);
  else if (scene.type === "dialogue") renderDialogue(scene);
  else if (scene.type === "error") renderError(scene);
  else if (scene.type === "files") renderFiles(scene);
  else if (scene.type === "poem") renderPoem(scene);
  else if (scene.type === "ending") renderEnding(scene);
  else if (scene.type === "shutdown") renderShutdown(scene);
}

function goNext() {
  if (sceneIndex >= FLOW.length - 1) return;
  sceneIndex += 1;
  showScene();
}

function startGame() {
  if (started) return;
  started = true;
  beginAudio();
  setAudioMood("creepy");
  muteBtn.classList.add("show");
  stage.classList.add("is-glitching", "shake");
  flashWhite();
  burstStatic(420);
  const stageEl = stage;
  if (stageEl.requestFullscreen) {
    stageEl.requestFullscreen().catch(() => {});
  }

  later(() => {
    stage.classList.remove("shake");
    // Pink room collapses into the darker pattern as the music droops.
    sceneIndex = 1;
    showScene();
    later(() => stage.classList.remove("is-glitching"), 900);
    later(() => {
      if (current().type === "boot") goNext();
    }, 2300);
  }, 700);

  clearInterval(ambientTimer);
  ambientTimer = setInterval(() => {
    const type = current().type;
    if (type === "landing" || type === "ending" || type === "shutdown") return;
    if (Math.random() < 0.55) burstStatic(90 + Math.random() * 140);
    if (Math.random() < 0.45) {
      stage.classList.add("is-glitching");
      setTimeout(() => stage.classList.remove("is-glitching"), 140);
    }
    if (Math.random() < 0.28) {
      stage.classList.add("shake-sm");
      setTimeout(() => stage.classList.remove("shake-sm"), 220);
    }
  }, 3200);
}

function renderLanding(scene) {
  const button = el("button", "launch", scene.button);
  button.type = "button";
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    startGame();
  });
  view.appendChild(button);
  button.focus({ preventScroll: true });
}

function renderBoot(scene) {
  const wrap = el("div", "boot");
  const title = el("h1", "boot-title glitch-text", scene.title);
  title.dataset.text = scene.title;
  const status = el("p", "boot-status", scene.status[0]);
  const bar = el("div", "bar");
  bar.appendChild(el("span"));
  wrap.append(title, status, bar);
  view.appendChild(wrap);
  scene.status.forEach((line, index) => {
    later(() => {
      status.textContent = line;
    }, index * 700);
  });
}

/* Dialogue typewriter + mid-sentence word scrambles. */

function renderDialogue(scene) {
  const box = el("div", `dialogue ${scene.tone}`);
  const name = el("div", "name-tag", scene.name);
  if (scene.tone === "creepy") {
    name.classList.add("glitch-text");
    name.dataset.text = scene.name;
  }
  const line = el("p", "line");
  line.setAttribute("aria-live", "polite");
  const caret = el("span", "advance", "▼");
  caret.hidden = true;
  box.append(name, line, caret);
  view.appendChild(box);

  fullText = scene.text;
  tokens = fullText.match(/\s+|[^\s]+/g) || [];
  spans = tokens.map((token) => {
    const word = el("span", /^\s+$/.test(token) ? "gap" : "word");
    word.dataset.full = token;
    line.appendChild(word);
    return word;
  });
  visible = 0;
  typing = true;

  const delayFor = (ch) => (/[.,!?…]/.test(ch) ? 220 : 34 + Math.random() * 22);

  const step = () => {
    if (!typing) return;
    if (visible >= fullText.length) {
      finishTyping();
      return;
    }
    visible += 1;
    paintLine();
    const ch = fullText[visible - 1] || "";
    typeTimer = setTimeout(step, delayFor(ch));
  };
  typeTimer = setTimeout(step, 280);

  glitchTimer = setInterval(() => {
    if (Math.random() > (TONE_GLITCH[scene.tone] ?? 0.2)) return;
    const ready = spans.filter((span) => span.classList.contains("word") && span.dataset.lock !== "1" && span.textContent === span.dataset.full && span.dataset.full.length > 1);
    if (!ready.length) return;
    const span = ready[Math.floor(Math.random() * ready.length)];
    // Words under the cursor scramble more readily.
    if (!span.classList.contains("near") && Math.random() < 0.35) return;
    span.dataset.lock = "1";
    span.classList.add("scrambled");
    span.textContent = scrambleToken(span.dataset.full);
    later(() => {
      span.dataset.lock = "0";
      span.classList.remove("scrambled");
      paintLine();
    }, 140 + Math.random() * 180);
  }, 420);

  if (scene.tone === "creepy") {
    const names = [scene.name, "???", "only you", "█♡█"];
    let i = 0;
    nameTimer = setInterval(() => {
      i += 1;
      name.textContent = names[i % names.length];
      name.dataset.text = name.textContent;
    }, 700);
  }
}

function paintLine() {
  let left = visible;
  spans.forEach((span) => {
    const full = span.dataset.full;
    if (span.dataset.lock === "1") {
      left -= full.length;
      return;
    }
    const show = left <= 0 ? "" : full.slice(0, left);
    span.textContent = show;
    left -= full.length;
  });
}

function finishTyping() {
  typing = false;
  clearTimeout(typeTimer);
  visible = fullText.length;
  spans.forEach((span) => {
    span.dataset.lock = "0";
    span.classList.remove("scrambled");
    span.textContent = span.dataset.full;
  });
  lineReady = true;
  const caret = view.querySelector(".advance");
  if (caret) caret.hidden = false;
}

function renderError(scene) {
  dodgeState.left = scene.dodges;
  dodgeState.hovering = false;
  const win = el("div", "win");
  const title = el("div", "win-title glitch-text", scene.title);
  title.dataset.text = scene.title;
  const body = el("div", "win-body");
  body.appendChild(el("p", "", scene.message));
  body.appendChild(el("p", "win-detail", scene.detail));
  const ok = el("button", "win-ok", scene.button);
  ok.type = "button";
  ok.addEventListener("pointerdown", (event) => {
    if (dodgeState.left > 0) {
      event.preventDefault();
      event.stopPropagation();
      dodge(ok, body);
    }
  });
  ok.addEventListener("click", (event) => {
    event.stopPropagation();
    if (dodgeState.left > 0) {
      dodge(ok, body);
      return;
    }
    goNext();
  });
  body.appendChild(ok);
  win.append(title, body);
  view.appendChild(win);
  win.dataset.ok = "1";
}

function dodge(button, area) {
  if (dodgeState.left <= 0) return;
  dodgeState.left -= 1;
  const maxX = Math.max(8, area.clientWidth - button.offsetWidth - 8);
  const maxY = Math.max(8, area.clientHeight - button.offsetHeight - 8);
  button.style.position = "absolute";
  button.style.transform = "none";
  button.style.bottom = "auto";
  button.style.right = "auto";
  button.style.left = `${8 + Math.random() * (maxX - 8)}px`;
  button.style.top = `${8 + Math.random() * (maxY - 8)}px`;
  burstStatic(80);
  if (dodgeState.left === 0) button.classList.add("ready");
}

function maybeDodge(event) {
  if (current().type !== "error" || dodgeState.left <= 0) return;
  const button = view.querySelector(".win-ok");
  const area = view.querySelector(".win-body");
  if (!button || !area) return;
  const box = button.getBoundingClientRect();
  const near = Math.hypot(event.clientX - (box.left + box.width / 2), event.clientY - (box.top + box.height / 2)) < 78;
  if (near && !dodgeState.hovering) {
    dodgeState.hovering = true;
    dodge(button, area);
  } else if (!near) {
    dodgeState.hovering = false;
  }
}

function renderFiles(scene) {
  const wrap = el("div", "files");
  wrap.appendChild(el("p", "files-path", scene.path));
  const list = document.createElement("ul");
  const items = scene.files.map((name) => {
    const item = el("li", "word", name);
    item.dataset.full = name;
    list.appendChild(item);
    return item;
  });
  wrap.appendChild(list);
  wrap.appendChild(el("p", "files-hint", "▼"));
  view.appendChild(wrap);

  const target = items[scene.warningIndex] || items[0];
  fileTimer = setInterval(() => {
    if (!target.isConnected) return;
    target.textContent = scene.warning;
    target.classList.add("warning");
    setTimeout(() => {
      if (!target.isConnected) return;
      target.textContent = target.dataset.full;
      target.classList.remove("warning");
    }, 240);
  }, 1700);
}

function renderPoem(scene) {
  const sheet = el("div", "poem-sheet");
  const title = el("p", "poem-title", scene.title);
  sheet.appendChild(title);
  const wordSpans = [];
  scene.lines.forEach((line) => {
    const p = document.createElement("p");
    if (!line) {
      p.appendChild(document.createTextNode("\u00a0"));
    } else {
      const parts = line.match(/\s+|[^\s]+/g) || [];
      parts.forEach((part) => {
        if (/^\s+$/.test(part)) {
          p.appendChild(document.createTextNode(part));
          return;
        }
        const span = el("span", "word", part);
        span.dataset.full = part;
        p.appendChild(span);
        wordSpans.push(span);
      });
    }
    sheet.appendChild(p);
  });
  const hint = el("p", "poem-hint", "▼");
  view.append(sheet, hint);

  poemTimer = setInterval(() => {
    const pool = wordSpans.filter((span) => span.dataset.lock !== "1" && span.isConnected);
    if (!pool.length) return;
    const count = 1 + (Math.random() < 0.4 ? 1 : 0);
    for (let n = 0; n < count; n += 1) {
      const span = pool[Math.floor(Math.random() * pool.length)];
      span.dataset.lock = "1";
      span.classList.add("scrambled");
      span.textContent = scrambleToken(span.dataset.full);
      setTimeout(() => {
        if (!span.isConnected) return;
        span.dataset.lock = "0";
        span.classList.remove("scrambled");
        span.textContent = span.dataset.full;
      }, 280 + Math.random() * 260);
    }
  }, 650);
}

function renderEnding(scene) {
  const wrap = el("div", "ending");
  const lines = scene.lines.map((text) => {
    const p = el("p", "end-line", text);
    wrap.appendChild(p);
    return p;
  });
  const button = el("button", "close-game", scene.button);
  button.type = "button";
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    if (!endingReady) return;
    powerOff();
  });
  wrap.appendChild(button);
  view.appendChild(wrap);

  lines.forEach((line, index) => {
    later(() => line.classList.add("show"), 700 + index * 1700);
  });
  later(() => {
    endingReady = true;
    button.classList.add("show");
  }, 700 + lines.length * 1700);
}

function powerOff() {
  if (current().type === "shutdown") return;
  audioMood = "off";
  fadeAudio();
  stage.classList.add("poweroff", "is-off");
  stage.classList.remove("is-dark", "is-ending", "is-glitching", "has-box");
  glitchTitle(false);
  clearInterval(ambientTimer);
  later(() => {
    sceneIndex = FLOW.findIndex((scene) => scene.type === "shutdown");
    showScene();
  }, 1000);
}

function renderShutdown(scene) {
  stage.classList.add("is-off");
  stage.classList.remove("is-dark", "is-ending", "poweroff");
  muteBtn.classList.remove("show");
  view.appendChild(el("p", "goodbye", scene.text));
}

/* ---------- Input ---------- */

function openEscape() {
  escapeText.textContent = ESCAPE_LINES[escapeCursor % ESCAPE_LINES.length];
  escapeText.dataset.text = escapeText.textContent;
  escapeText.classList.add("glitch-text");
  escapeCursor += 1;
  escapeLayer.hidden = false;
  escapeOpen = true;
  stage.classList.add("is-glitching");
  burstStatic(160);
  setTimeout(() => stage.classList.remove("is-glitching"), 280);
}

function closeEscape() {
  escapeLayer.hidden = true;
  escapeOpen = false;
}

function missError() {
  const scene = current();
  if (scene.type !== "error") return;
  const button = view.querySelector(".win-ok");
  const area = view.querySelector(".win-body");
  if (dodgeState.left > 0 && button && area) dodge(button, area);
  else goNext();
}

function advance() {
  if (escapeOpen) {
    closeEscape();
    return;
  }
  const scene = current();
  if (!started) {
    startGame();
    return;
  }
  if (scene.type === "boot") {
    goNext();
    return;
  }
  if (scene.type === "dialogue") {
    if (typing) finishTyping();
    else if (lineReady) goNext();
    return;
  }
  if (scene.type === "error") {
    missError();
    return;
  }
  if (scene.type === "files" || scene.type === "poem") {
    goNext();
    return;
  }
  if (scene.type === "ending" && endingReady) powerOff();
}

stage.addEventListener("pointerdown", (event) => {
  if (event.target.closest("button")) return;
  if (escapeOpen) {
    closeEscape();
    return;
  }
  if (current().type === "error" && event.target.closest(".win")) return;
  advance();
});

document.addEventListener("keydown", (event) => {
  const key = event.key;
  if (key === "m" || key === "M") {
    if (!started) return;
    event.preventDefault();
    toggleMute();
    return;
  }
  if (key === "Escape") {
    if (!started) return;
    openEscape();
    return;
  }
  if (key === " " || key === "Enter") {
    event.preventDefault();
    if (document.activeElement === muteBtn) {
      toggleMute();
      return;
    }
    advance();
  }
});

muteBtn.addEventListener("click", (event) => {
  event.stopPropagation();
  if (!started) return;
  toggleMute();
});

document.addEventListener("fullscreenchange", () => {
  /* Leaving fullscreen is fine. Esc still shows the message. */
});

/* ---------- Boot the landing screen ---------- */

showScene();
requestAnimationFrame(tickCursor);
blinkLoop();
