/* ═══════════════════════════════════════════════
   FOCUSVILLE – dashboard.js  v2
   StorageService · Validation · Settings · Timer
   ═══════════════════════════════════════════════ */

/* ─── STORAGE SERVICE ────────────────────────── */
const StorageService = {
  KEYS: {
    TASKS: "fv_tasks",
    TIMER: "fv_timer",
    STATS: "fv_stats",
    ANALYTICS: "fv_analytics",
    PROFILE: "fv_profile",
    SETTINGS: "fv_settings",
  },

  _get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(key);
      return raw !== null ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  },

  _set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.warn("[FV] Storage write failed:", e);
      return false;
    }
  },

  getTasks() {
    return this._get(this.KEYS.TASKS, { tasks: [], nextId: 1 });
  },
  saveTasks(data) {
    this._set(this.KEYS.TASKS, data);
  },

  getTimer() {
    return this._get(this.KEYS.TIMER, null);
  },
  saveTimer(data) {
    this._set(this.KEYS.TIMER, data);
  },

  getStats() {
    const today = new Date().toDateString();
    const saved = this._get(this.KEYS.STATS, null);
    if (saved && saved.date === today) return saved;
    return {
      date: today,
      todayPomodoros: 0,
      todayFocusSeconds: 0,
      streak: saved ? (saved.streak ?? 0) : 0,
    };
  },
  saveStats(data) {
    this._set(this.KEYS.STATS, data);
  },

  getAnalytics() {
    const today = new Date().toDateString();
    const saved = this._get(this.KEYS.ANALYTICS, null);
    if (saved && saved.date === today) return saved;
    return {
      date: today,
      hourData: new Array(24).fill(0),
      // [Req5] MINUTES focused on hours of the day (resets every day as hourData) → Y-axis according to hours
      hourMins: new Array(24).fill(0),
      weekData: saved
        ? saved.weekData || new Array(7).fill(0)
        : new Array(7).fill(0),
      // [Req5] MINUTES concentrated by day of the week (kept over day as weekData)
      dayMins: saved ? saved.dayMins || new Array(7).fill(0) : new Array(7).fill(0),
      weekMins: saved ? saved.weekMins || {} : {},
    };
  },
  saveAnalytics(data) {
    this._set(this.KEYS.ANALYTICS, data);
  },

  getProfile() {
    return this._get(this.KEYS.PROFILE, {});
  },
  saveProfile(data) {
    this._set(this.KEYS.PROFILE, data);
  },

  getSettings() {
    const defaults = {
      sound: true,
      volume: 0.7,
      timer: {
        pomodoro: 25,
        shortBreak: 5,
        longBreak: 15,
        longBreakInterval: 4,
      },
      autoStartBreaks: false,
      autoStartPomodoros: false,
    };
    const saved = this._get(this.KEYS.SETTINGS, null);
    if (!saved) return defaults;
    return {
      ...defaults,
      ...saved,
      timer: { ...defaults.timer, ...(saved.timer || {}) },
    };
  },
  saveSettings(data) {
    this._set(this.KEYS.SETTINGS, data);
  },
};

/* ─── UI MESSAGES ────────────────────────────── */
const UI_MESSAGES = {
  // Active task display (timer section)
  NO_TASKS: "Create a task to start focusing.",
  NO_ACTIVE_TASK: "— No task selected —",
  LABEL_WORKING_ON: "Working on:",
  LABEL_SELECT: "Click a task to focus:",

  // Toast notifications
  POMO_DONE: "🍅 Pomodoro complete! Take a break.",
  BREAK_DONE: "☕ Break over — back to focus!",
  TASK_ACTIVATED: "Task set as active",
  TASK_LOCKED: "Cannot set a completed task as active.",
  TASK_UPDATED: "Task updated",
  TASK_ADDED: "Task added",
  TASK_DELETED: "Task deleted",
  TIMER_RESET: "Timer reset",
  PROFILE_ERR: "Please fix the errors before saving.",
  PROFILE_SAVED: "Profile saved ✓",
  AVATAR_SAVED: "Profile picture updated ✓",
};

/* Christmas flavour copy (DesignChrismast.md §11.2): one map, used only while html[data-season="xmas"] is set,
   falling back to UI_MESSAGES. Functional strings never change; no emoji (season toasts show the pixel holly). */
const SEASON_COPY = {
  SEASON_START: "It's snowing in FocusVille!",
  MERRY: "Merry Christmas from FocusVille!",
  POMO_LIGHT: "Pomodoro complete! The tree has a new light. Time for a cocoa break.",
  POMO_STAR: "Pomodoro complete! The tree's star is lit. Time for a cocoa break.",
  POMO_DONE: "Pomodoro complete! Time for a cocoa break.",
  BREAK_DONE: "Cocoa's finished. Back to focus!",
  TASKS_EMPTY: "Add one below and get cosy.",
  MUSIC_HINT: "Christmas tunes play first this season.",
};
const isXmasSeason = () => document.documentElement.getAttribute("data-season") === "xmas";

const MODE_LABELS = { pomodoro: "Pomodoro", short: "Short Break", long: "Long Break" };

/* ─── PROFILE VALIDATORS ─────────────────────── */
const Validators = {
  name(v) {
    if (!v || !v.trim()) return "Full name is required.";
    const t = v.trim();
    if (t.length < 2 || t.length > 50)
      return "Name must be between 2 and 50 characters.";
    if (!/^[A-Za-zÀ-ɏḀ-ỿ\s\-']+$/.test(t))
      return "Name may only contain letters, spaces, hyphens (-) and apostrophes (').";
    return null;
  },
};

/* ─── PROFILE PICTURE — crop result to a compact data URL ──── */
function cropToDataUrl(imgEl, srcX, srcY, srcW, srcH) {
  const SIZE = 256;
  const TARGET_B64 = Math.ceil(100 * 1024 * 1.37); // ~100 KB
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(imgEl, srcX, srcY, srcW, srcH, 0, 0, SIZE, SIZE);
  let quality = 0.88;
  let dataUrl = canvas.toDataURL("image/webp", quality);
  while (dataUrl.length > TARGET_B64 && quality > 0.15) {
    quality = Math.max(0.15, quality - 0.1);
    dataUrl = canvas.toDataURL("image/webp", quality);
  }
  return dataUrl;
}

/* ─── RING CIRCUMFERENCE ─────────────────────── */
const RING_CIRCUMFERENCE = 2 * Math.PI * 96; // r=96 → ≈603

/* ─── LOAD APP DATA ──────────────────────────── */
let settings = StorageService.getSettings();
let statsData = StorageService.getStats();
let analytics = StorageService.getAnalytics();

let tasksRaw = StorageService.getTasks();
let tasks = tasksRaw.tasks;
let nextTaskId = tasksRaw.nextId;

function buildModes() {
  return {
    pomodoro: {
      label: "Pomodoro",
      minutes: settings.timer.pomodoro,
      color: "sage",
    },
    short: {
      label: "Short Break",
      minutes: settings.timer.shortBreak,
      color: "sky",
    },
    long: {
      label: "Long Break",
      minutes: settings.timer.longBreak,
      color: "gold",
    },
  };
}
let MODES = buildModes();

/* ─── MODE THEME HELPER ──────────────────────── */
function applyModeTheme(mode) {
  const section = document.getElementById("timer-section");
  if (!section) return;
  section.classList.remove("mode-theme-short", "mode-theme-long");
  if (mode === "short") section.classList.add("mode-theme-short");
  else if (mode === "long") section.classList.add("mode-theme-long");
}

/* ─── TIMER STATE ────────────────────────────── */
let timerState = {
  mode: "pomodoro",
  secondsLeft: MODES.pomodoro.minutes * 60,
  totalSeconds: MODES.pomodoro.minutes * 60,
  running: false,
  interval: null,
  sessionCount: 0,
  activeTaskId: null,
};

// Restore timer from storage (always paused — user must press Start)
(function restoreTimer() {
  const saved = StorageService.getTimer();
  if (!saved) return;
  const mode = saved.mode && MODES[saved.mode] ? saved.mode : "pomodoro";
  timerState.mode = mode;
  timerState.secondsLeft =
    saved.secondsLeft != null ? saved.secondsLeft : MODES[mode].minutes * 60;
  timerState.totalSeconds =
    saved.totalSeconds != null ? saved.totalSeconds : MODES[mode].minutes * 60;
  timerState.sessionCount = saved.sessionCount != null ? saved.sessionCount : 0;
  timerState.activeTaskId =
    saved.activeTaskId != null ? saved.activeTaskId : null;
  timerState.running = false;
})();

/* ─── PERSIST HELPERS ────────────────────────── */
function persistTimer() {
  StorageService.saveTimer({
    mode: timerState.mode,
    secondsLeft: timerState.secondsLeft,
    totalSeconds: timerState.totalSeconds,
    sessionCount: timerState.sessionCount,
    activeTaskId: timerState.activeTaskId,
  });
}

function persistTasks() {
  StorageService.saveTasks({ tasks, nextId: nextTaskId });
}
function persistStats() {
  statsData.date = new Date().toDateString();
  StorageService.saveStats(statsData);
}
function persistAnalytics() {
  analytics.date = new Date().toDateString();
  StorageService.saveAnalytics(analytics);
}

/* ─── NAV ────────────────────────────────────── */
const PAGES = ["dashboard", "farm", "analytics", "profile", "chat", "settings", "flashcards"];

function showPage(name) {
  PAGES.forEach((p) => {
    document.getElementById(`page-${p}`).classList.toggle("active", p === name);
  });
  // Scoped to [data-page] so non-page nav pills (e.g. the Spotify button,
  // which opens a drawer instead of switching pages) are left untouched.
  document.querySelectorAll(".app-nav-item[data-page]").forEach((el) => {
    el.classList.toggle("active", el.dataset.page === name);
  });
  // The "+" tools button lights up while one of its tools is the open page.
  const toolsBtn = document.getElementById("tools-btn");
  if (toolsBtn) toolsBtn.classList.toggle("active", name === "flashcards");
  if (name === "analytics") renderAnalytics();
  if (name === "settings") renderSettingsUI();
  if (name === "flashcards" && typeof Flashcards !== "undefined") Flashcards.onShow();
  if (typeof FarmBridge !== "undefined") FarmBridge.onPageChange(name);
}

document.querySelectorAll(".app-nav-item[data-page]").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    e.preventDefault();
    showPage(btn.dataset.page);
  });
});
document
  .getElementById("settings-btn")
  .addEventListener("click", () => showPage("settings"));

/* ─── TOOLS MENU ("+" in the nav) ────────────────
   A drop-down list of tools. The button itself never navigates; picking an
   item opens that tool's page (data-tool = page name). */
const ToolsMenu = {
  init() {
    this.wrap = document.getElementById("tools-wrap");
    this.btn = document.getElementById("tools-btn");
    this.menu = document.getElementById("tools-menu");
    if (!this.wrap || !this.btn || !this.menu) return;
    this.btn.addEventListener("click", () => (this.isOpen() ? this.close() : this.open()));
    this.menu.addEventListener("click", (e) => {
      const item = e.target.closest("[data-tool]");
      if (!item) return;
      this.close();
      showPage(item.dataset.tool);
    });
    // Click anywhere else closes it (the toggle button is inside .tools-wrap).
    document.addEventListener("click", (e) => {
      if (this.isOpen() && !this.wrap.contains(e.target)) this.close();
    });
    this.wrap.addEventListener("keydown", (e) => {
      if (!this.isOpen()) return;
      const items = Array.from(this.menu.querySelectorAll("[role='menuitem']"));
      const i = items.indexOf(document.activeElement);
      if (e.key === "Escape") {
        e.stopPropagation();
        this.close();
        this.btn.focus();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        items[(i + 1) % items.length].focus();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        items[(i - 1 + items.length) % items.length].focus();
      } else if (e.key === "Tab") {
        this.close();
      }
    });
  },
  isOpen() {
    return !this.menu.hidden;
  },
  open() {
    this.menu.hidden = false;
    this.btn.setAttribute("aria-expanded", "true");
    this.btn.classList.add("open");
    const first = this.menu.querySelector("[role='menuitem']");
    if (first) first.focus();
  },
  close() {
    this.menu.hidden = true;
    this.btn.setAttribute("aria-expanded", "false");
    this.btn.classList.remove("open");
  },
};
ToolsMenu.init();

/* ─── SOUND ──────────────────────────────────── */
const soundBtn = document.getElementById("sound-btn");
const soundIcon = document.getElementById("sound-icon");

// Master mute: a single navbar-level override that silences EVERYTHING
// (chimes + Spotify), independent of the "Enable Sound" preference in
// Settings (which stays as its own, separate per-feature toggle).
const MASTER_MUTE_KEY = "fv_master_sound_muted";
let masterMuted = (() => {
  try {
    return localStorage.getItem(MASTER_MUTE_KEY) === "1";
  } catch {
    return false;
  }
})();

function saveMasterMuted() {
  try {
    localStorage.setItem(MASTER_MUTE_KEY, masterMuted ? "1" : "0");
  } catch {}
}

soundBtn.addEventListener("click", () => {
  masterMuted = !masterMuted;
  saveMasterMuted();
  soundIcon.textContent = masterMuted ? "🔇" : "🔊";
  // MusicHub decides which source (village tunes / Spotify) reacts to the mute.
  if (typeof MusicHub !== "undefined") MusicHub.applyMute();
  else if (typeof SpotifyWidget !== "undefined") SpotifyWidget.setMuted(masterMuted);
  showToast(masterMuted ? "🔇 All sound muted" : "🔊 Sound restored");
});

function playBeep() {
  if (!settings.sound || masterMuted) return;
  try {
    const AudioCtx =
      window.AudioContext || /** @type {any} */ (window).webkitAudioContext;
    const actx = new AudioCtx();
    const osc = actx.createOscillator();
    const gain = actx.createGain();
    osc.connect(gain);
    gain.connect(actx.destination);
    osc.frequency.value = 880;
    osc.type = "sine";
    gain.gain.setValueAtTime(
      Math.max(0.001, settings.volume),
      actx.currentTime,
    );
    gain.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + 0.6);
    osc.start(actx.currentTime);
    osc.stop(actx.currentTime + 0.6);
  } catch (_) {}
}

/* ─── TIMER ──────────────────────────────────── */
const timerDisplayEl = document.getElementById("timer-display");
const sessionLabel = document.getElementById("session-label");
const ringProgress = document.getElementById("ring-progress");
const startBtn = document.getElementById("start-btn");
const startLabel = document.getElementById("start-btn-label");
const resetBtn = document.getElementById("reset-btn");
const skipBtn = document.getElementById("skip-btn");
const modeSelector     = document.getElementById("mode-selector");
const modeDropdownBtn  = document.getElementById("mode-dropdown-btn");
const modeDropdownMenu = document.getElementById("mode-dropdown-menu");
const modeCurrentLabel = document.getElementById("mode-current-label");

function closeDropdown() {
  if (!modeDropdownMenu || !modeDropdownBtn) return;
  modeDropdownMenu.classList.remove("open");
  modeDropdownBtn.setAttribute("aria-expanded", "false");
}

function setMode(mode) {
  if (timerState.running) stopTimer();
  timerState.mode = mode;
  timerState.secondsLeft = MODES[mode].minutes * 60;
  timerState.totalSeconds = timerState.secondsLeft;

  applyModeTheme(mode);

  if (modeCurrentLabel) modeCurrentLabel.textContent = MODE_LABELS[mode] || mode;
  document.querySelectorAll(".mode-option").forEach((opt) => {
    opt.classList.toggle("active", opt.dataset.mode === mode);
  });
  closeDropdown();

  updateTimerDisplay();
  updateRing();
  persistTimer();
  if (typeof FarmBridge !== "undefined") FarmBridge.updatePhase();
}

// Toggle dropdown open/close
if (modeDropdownBtn) {
  modeDropdownBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = modeDropdownMenu.classList.contains("open");
    if (isOpen) {
      closeDropdown();
    } else {
      modeDropdownMenu.classList.add("open");
      modeDropdownBtn.setAttribute("aria-expanded", "true");
    }
  });
}

// Select an option
modeSelector.addEventListener("click", (e) => {
  const opt = e.target.closest(".mode-option");
  if (opt) setMode(opt.dataset.mode);
});

// Close when clicking outside
document.addEventListener("click", (e) => {
  if (modeSelector && !modeSelector.contains(e.target)) closeDropdown();
});

function formatTime(s) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

function updateTimerDisplay() {
  timerDisplayEl.textContent = formatTime(timerState.secondsLeft);
  document.title = `${formatTime(timerState.secondsLeft)} – FocusVille`;
}

function updateRing() {
  const progress =
    timerState.totalSeconds > 0
      ? timerState.secondsLeft / timerState.totalSeconds
      : 1;
  ringProgress.style.strokeDashoffset = RING_CIRCUMFERENCE * (1 - progress);
}

function updateSessionDots() {
  const mod4 = timerState.sessionCount % 4;
  for (let i = 0; i < 4; i++) {
    const dot = document.getElementById(`dot-${i}`);
    dot.className = "s-dot";
    if (i < mod4) dot.classList.add("filled");
    if (i === mod4 && timerState.running && timerState.mode === "pomodoro")
      dot.classList.add("active-dot");
  }
  sessionLabel.textContent = `Session ${mod4 + 1}`;
}

function startTimer() {
  timerState.running = true;
  startLabel.textContent = "Pause";
  startBtn.classList.add("running");
  updateSessionDots();
  if (typeof FarmBridge !== "undefined") FarmBridge.updatePhase();

  timerState.interval = setInterval(() => {
    timerState.secondsLeft--;

    if (timerState.mode === "pomodoro") {
      statsData.todayFocusSeconds = (statsData.todayFocusSeconds || 0) + 1;
      if (typeof FarmBridge !== "undefined") FarmBridge.addFocusSecond();
      if (statsData.todayFocusSeconds % 60 === 0) {
        addWeekMinute();
        addHourMinute(); // [Req5] +1 minute to current time
        addDayMinute(); //  [Req5] +1 minute to current thing
      }
    }

    updateTimerDisplay();
    updateRing();
    updateSessionDots();

    if (timerState.secondsLeft % 5 === 0) persistTimer();
    if (timerState.secondsLeft <= 0) timerComplete();
  }, 1000);
}

function stopTimer() {
  timerState.running = false;
  clearInterval(timerState.interval);
  timerState.interval = null;
  startLabel.textContent = "Start";
  startBtn.classList.remove("running");
  updateSessionDots();
  persistTimer();
  if (typeof FarmBridge !== "undefined") FarmBridge.updatePhase();
}

function resetTimer() {
  stopTimer();
  timerState.secondsLeft = timerState.totalSeconds;
  updateTimerDisplay();
  updateRing();
  persistTimer();
}

function timerComplete() {
  stopTimer();
  playBeep();

  const wasPomodoro = timerState.mode === "pomodoro";

  if (wasPomodoro) {
    statsData.todayPomodoros = (statsData.todayPomodoros || 0) + 1;
    timerState.sessionCount++;
    analytics.hourData[new Date().getHours()]++;
    analytics.weekData[new Date().getDay()]++;
    persistStats();
    persistAnalytics();
    updateQuickStats();
    if (document.getElementById("page-analytics").classList.contains("active"))
      renderAnalytics();

    if (timerState.activeTaskId !== null) {
      const task = tasks.find((t) => t.id === timerState.activeTaskId);
      if (task) {
        task.done++;
        persistTasks();
        renderTasks();
      }
    }

    // Christmas: season copy + the tree's next strand (season-xmas.js, only when the theme is on)
    const xmasMsg = window.FVSeason ? FVSeason.onPomodoro(statsData.todayPomodoros) : null;
    showToast(xmasMsg || UI_MESSAGES.POMO_DONE, xmasMsg ? { holly: true } : undefined);
    if (timerState.secondsLeft <= 0) celebrateSession(); // only for a session that really ran out
    const interval = settings.timer.longBreakInterval || 4;
    setMode(timerState.sessionCount % interval === 0 ? "long" : "short");
    if (settings.autoStartBreaks) setTimeout(startTimer, 800);
  } else {
    const xmasMsg = window.FVSeason ? FVSeason.copy("BREAK_DONE") : null;
    showToast(xmasMsg || UI_MESSAGES.BREAK_DONE, xmasMsg ? { holly: true } : undefined);
    setMode("pomodoro");
    if (settings.autoStartPomodoros) setTimeout(startTimer, 800);
  }
}

/* ─── SESSION-COMPLETE CELEBRATION ───────────────
   A finished focus session pays out time crystals: a short burst of
   pixel gems from the ring. Purely visual (aria-hidden), ~1.2s, skipped
   for reduced-motion users; the toast + beep already announce completion. */
const PV_GEM_SVG =
  '<svg viewBox="0 0 8 7" shape-rendering="crispEdges" aria-hidden="true">' +
  '<path fill="#2f6f86" d="M2 0h4v1h-4zM1 1h1v1h-1zM6 1h1v1h-1zM0 2h1v1h-1zM7 2h1v1h-1zM0 3h1v1h-1zM7 3h1v1h-1zM1 4h1v1h-1zM6 4h1v1h-1zM2 5h1v1h-1zM5 5h1v1h-1zM3 6h2v1h-2z"/>' +
  '<path fill="#e3f6f1" d="M2 1h2v1h-2zM1 2h2v1h-2z"/>' +
  '<path fill="#7fc4c4" d="M4 1h2v1h-2zM3 2h4v1h-4zM1 3h4v1h-4zM2 4h2v1h-2z"/>' +
  '<path fill="#4a9aa0" d="M5 3h2v1h-2zM4 4h2v1h-2zM3 5h2v1h-2z"/></svg>';

function celebrateSession() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const wrap = document.querySelector("#timer-section .timer-ring-wrap");
  if (!wrap) return;
  const COUNT = 9;
  for (let i = 0; i < COUNT; i++) {
    const gem = document.createElement("span");
    gem.className = "pv-gem";
    gem.setAttribute("aria-hidden", "true");
    gem.innerHTML = PV_GEM_SVG;
    // fan upward, uneven on purpose so it feels tossed, not stamped
    const angle = (-90 + (i - (COUNT - 1) / 2) * 17 + (Math.random() * 10 - 5)) * (Math.PI / 180);
    const dist = 90 + Math.random() * 70;
    gem.style.setProperty("--dx", Math.round(Math.cos(angle) * dist) + "px");
    gem.style.setProperty("--dy", Math.round(Math.sin(angle) * dist) + "px");
    gem.style.animationDelay = Math.round(i * 45 + Math.random() * 40) + "ms";
    gem.addEventListener("animationend", () => gem.remove());
    wrap.appendChild(gem);
  }
}

startBtn.addEventListener("click", () => {
  if (timerState.running) stopTimer();
  else startTimer();
});
resetBtn.addEventListener("click", () => {
  resetTimer();
  showToast(UI_MESSAGES.TIMER_RESET);
});
skipBtn.addEventListener("click", timerComplete);

/* ─── TASK LIST ──────────────────────────────── */
const taskList = document.getElementById("task-list");
const taskCountBadge = document.getElementById("task-count");
const activeTaskNameEl = document.getElementById("active-task-name");
const activeTaskLabelEl = document.querySelector(".active-task-label");

function renderTasks() {
  if (tasks.length === 0) {
    taskList.innerHTML = `
      <li class="task-empty">
        <span class="task-empty-icon">📋</span>
        <p>No tasks yet.<br>${isXmasSeason() ? SEASON_COPY.TASKS_EMPTY : "Add one below to get started!"}</p>
      </li>`;
    taskCountBadge.textContent = "0 tasks";
    if (activeTaskLabelEl) activeTaskLabelEl.style.display = "none";
    activeTaskNameEl.textContent = UI_MESSAGES.NO_TASKS;
    activeTaskNameEl.classList.add("no-task");
    return;
  }

  const active = tasks.find((t) => t.id === timerState.activeTaskId);
  if (active) {
    if (activeTaskLabelEl) {
      activeTaskLabelEl.style.display = "";
      activeTaskLabelEl.textContent = UI_MESSAGES.LABEL_WORKING_ON;
    }
    activeTaskNameEl.textContent = active.name;
    activeTaskNameEl.classList.remove("no-task");
  } else {
    if (activeTaskLabelEl) {
      activeTaskLabelEl.style.display = "";
      activeTaskLabelEl.textContent = UI_MESSAGES.LABEL_SELECT;
    }
    activeTaskNameEl.textContent = UI_MESSAGES.NO_ACTIVE_TASK;
    activeTaskNameEl.classList.add("no-task");
  }

  const count = tasks.filter((t) => !t.completed).length;
  taskCountBadge.textContent = `${count} task${count !== 1 ? "s" : ""}`;

  taskList.innerHTML = tasks
    .map((task) => {
      const isActive = task.id === timerState.activeTaskId;
      const progress =
        task.est > 0
          ? Math.min(100, Math.round((task.done / task.est) * 100))
          : 0;
      const checkMark = task.completed ? "✓" : "";
      return `
    <li class="task-item ${task.completed ? "is-done" : ""} ${isActive ? "is-active" : ""}"
        data-id="${task.id}"
        ${!task.completed ? 'title="Click to focus on this task"' : ""}>
      ${isActive ? '<span class="task-active-badge">▶ Active</span>' : ""}
      <button class="task-checkbox" data-action="toggle" title="Mark complete">${checkMark}</button>
      <div class="task-info">
        <div class="task-name">${escHtml(task.name)}</div>
        <div class="task-pomo-count">
          <span class="pomo-icon">🍅</span>
          <span>${task.done}/${task.est}</span>
          <div class="task-progress-bar"><div class="task-progress-fill" style="width:${progress}%"></div></div>
        </div>
      </div>
      <button class="task-options-btn" data-action="options" title="Options" aria-label="Task options: ${escHtml(task.name)}">⋯</button>
    </li>`;
    })
    .join("");

  const doneTasks = tasks.filter((t) => t.completed).length;
  document.getElementById("qs-tasks").textContent = doneTasks;
  document.getElementById("a-tasks-done").textContent = doneTasks;
}

taskList.addEventListener("click", (e) => {
  const item = e.target.closest(".task-item");
  if (!item) return;
  const id = parseInt(item.dataset.id);

  if (e.target.closest('[data-action="toggle"]')) {
    const task = tasks.find((t) => t.id === id);
    if (task) {
      task.completed = !task.completed;
      if (task.completed && timerState.activeTaskId === id) {
        timerState.activeTaskId = null;
        persistTimer();
      }
      renderTasks();
      persistTasks();
      if (task.completed && window.FVSeason) FVSeason.taskDone(id); // Christmas: tick reveal + snow sparkle
    }
    return;
  }

  if (e.target.closest('[data-action="options"]')) {
    // Stop the click here, or the document-level "click outside" handler
    // closes the menu in the same event.
    e.stopPropagation();
    openContextMenu(e, id);
    return;
  }

  // Clicking the task body selects it as the active task
  const task = tasks.find((t) => t.id === id);
  if (task && !task.completed && timerState.activeTaskId !== id) {
    timerState.activeTaskId = id;
    persistTimer();
    renderTasks();
    showToast(UI_MESSAGES.TASK_ACTIVATED);
  }
});

function escHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/* ─── ADD / EDIT TASK MODAL ──────────────────── */
const taskModal = document.getElementById("task-modal");
const modalTitle = document.getElementById("modal-title");
const modalSaveLabel = document.getElementById("modal-save-label");
const taskNameInput = document.getElementById("task-name-input");
const pomodoroPicker = document.getElementById("pomodoro-picker");
const modalSaveBtn = document.getElementById("modal-save");
const modalCancelBtn = document.getElementById("modal-cancel");
const modalCloseBtn = document.getElementById("modal-close");
const addTaskBtn = document.getElementById("add-task-btn");

let editingTaskId = null;
let selectedPomos = 4;

function openModal(taskId = null) {
  editingTaskId = taskId;
  const task = taskId !== null ? tasks.find((t) => t.id === taskId) : null;
  modalTitle.textContent = task ? "Edit Task" : "New Task";
  modalSaveLabel.textContent = task ? "Save" : "Add Task";
  taskNameInput.value = task ? task.name : "";
  selectedPomos = task ? task.est : 4;
  updatePickerUI();
  taskModal.classList.add("open");
  taskModal.removeAttribute("aria-hidden");
  setTimeout(() => taskNameInput.focus(), 100);
}

function closeModal() {
  taskModal.classList.remove("open");
  taskModal.setAttribute("aria-hidden", "true");
  editingTaskId = null;
}

function updatePickerUI() {
  pomodoroPicker.querySelectorAll(".pomo-pick-btn").forEach((btn) => {
    btn.classList.toggle("active", parseInt(btn.dataset.val) === selectedPomos);
  });
}

pomodoroPicker.addEventListener("click", (e) => {
  const btn = e.target.closest(".pomo-pick-btn");
  if (btn) {
    selectedPomos = parseInt(btn.dataset.val);
    updatePickerUI();
  }
});

addTaskBtn.addEventListener("click", () => openModal());
modalCloseBtn.addEventListener("click", closeModal);
modalCancelBtn.addEventListener("click", closeModal);
taskModal.addEventListener("click", (e) => {
  if (e.target === taskModal) closeModal();
});

modalSaveBtn.addEventListener("click", () => {
  const name = taskNameInput.value.trim();
  if (!name) {
    taskNameInput.focus();
    return;
  }

  if (editingTaskId !== null) {
    const task = tasks.find((t) => t.id === editingTaskId);
    if (task) {
      task.name = name;
      task.est = selectedPomos;
    }
    showToast(UI_MESSAGES.TASK_UPDATED);
  } else {
    tasks.push({
      id: nextTaskId++,
      name,
      est: selectedPomos,
      done: 0,
      completed: false,
      status: "pending",
    });
    showToast(UI_MESSAGES.TASK_ADDED);
  }

  renderTasks();
  persistTasks();
  closeModal();
});

taskNameInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") modalSaveBtn.click();
  if (e.key === "Escape") closeModal();
});

/* ─── CONTEXT MENU ───────────────────────────── */
const contextMenu = document.getElementById("context-menu");
const ctxSetActive = document.getElementById("ctx-set-active");
const ctxEdit = document.getElementById("ctx-edit");
const ctxDelete = document.getElementById("ctx-delete");
let ctxTargetId = null;

function openContextMenu(e, id) {
  ctxTargetId = id;
  // Keyboard "clicks" report clientX/Y = 0, so anchor to the button instead.
  const btn = e.target.closest && e.target.closest(".task-options-btn");
  const r = btn && e.detail === 0 ? btn.getBoundingClientRect() : null;
  const cx = r ? r.left : e.clientX;
  const cy = r ? r.bottom : e.clientY;
  const x = Math.max(8, Math.min(cx, window.innerWidth - 220));
  const y = Math.max(8, Math.min(cy, window.innerHeight - 160));
  contextMenu.style.left = x + "px";
  contextMenu.style.top = y + "px";
  contextMenu.classList.add("open");
  contextMenu.removeAttribute("aria-hidden");
}

function closeContextMenu() {
  contextMenu.classList.remove("open");
  contextMenu.setAttribute("aria-hidden", "true");
  ctxTargetId = null;
}

document.addEventListener("click", (e) => {
  if (!contextMenu.contains(e.target)) closeContextMenu();
});

ctxSetActive.addEventListener("click", () => {
  if (ctxTargetId !== null) {
    const task = tasks.find((t) => t.id === ctxTargetId);
    if (task && !task.completed) {
      timerState.activeTaskId = ctxTargetId;
      persistTimer();
      renderTasks();
      showToast(UI_MESSAGES.TASK_ACTIVATED);
    } else {
      showToast(UI_MESSAGES.TASK_LOCKED);
    }
  }
  closeContextMenu();
});

ctxEdit.addEventListener("click", () => {
  if (ctxTargetId !== null) openModal(ctxTargetId);
  closeContextMenu();
});

ctxDelete.addEventListener("click", () => {
  if (ctxTargetId !== null) {
    tasks = tasks.filter((t) => t.id !== ctxTargetId);
    if (timerState.activeTaskId === ctxTargetId) {
      timerState.activeTaskId = null;
      persistTimer();
    }
    renderTasks();
    persistTasks();
    showToast(UI_MESSAGES.TASK_DELETED);
  }
  closeContextMenu();
});

/* ─── QUICK STATS ────────────────────────────── */
function updateQuickStats() {
  const secs = statsData.todayFocusSeconds || 0;
  const mins = Math.floor(secs / 60);
  const hrs = Math.floor(mins / 60);
  const label = hrs > 0 ? `${hrs}h ${mins % 60}m` : `${mins}m`;
  document.getElementById("qs-focus-time").textContent = label;
  document.getElementById("qs-pomodoros").textContent =
    statsData.todayPomodoros || 0;
  document.getElementById("qs-streak").textContent = statsData.streak || 0;
}

/* ─── ANALYTICS ──────────────────────────────── */
function renderAnalytics() {
  const secs = statsData.todayFocusSeconds || 0;
  const mins = Math.floor(secs / 60);
  const hrs = Math.floor(mins / 60);
  const label = hrs > 0 ? `${hrs}h ${mins % 60}m` : `${mins}m`;
  document.getElementById("a-focus-time").textContent = label;
  document.getElementById("a-pomodoros").textContent =
    statsData.todayPomodoros || 0;
  document.getElementById("a-streak").textContent = statsData.streak || 0;
  document.getElementById("a-tasks-done").textContent = tasks.filter(
    (t) => t.completed,
  ).length;
  renderHourChart();
  renderWeekChart();
}

function renderHourChart() {
  const container = document.getElementById("hour-chart");
  const counts = analytics.hourData || new Array(24).fill(0);
  const minsArr = analytics.hourMins || new Array(24).fill(0);
  const pomoLen = (settings.timer && settings.timer.pomodoro) || 25;
  // [Req5] Y axis data = MINUTE concentration; old users don't have minutes yet → infer from the number 🍅 × pomodoro length
  const data = minsArr.map((m, i) => m || counts[i] * pomoLen);
  const max = niceMax(Math.max(1, ...data));
  container.innerHTML = data
    .map((val, i) => {
      const pct = Math.round((val / max) * 100);
      const time =
        i === 0 ? "12am" : i < 12 ? `${i}am` : i === 12 ? "12pm" : `${i - 12}pm`;
      return `<div class="hour-bar ${val > 0 ? "has-data" : ""}" style="height:${Math.max(2, pct)}%" role="img" aria-label="${time}: ${fmtDur(val)}">
              <span class="bar-tooltip" aria-hidden="true">${time}: ${fmtDur(val)}</span>
            </div>`;
    })
    .join("");
  const yax = document.getElementById("hour-yaxis");
  if (yax) yax.innerHTML = buildYAxis(max);
  const empty = document.getElementById("hour-empty");
  if (empty) empty.hidden = data.some((v) => v > 0);
}

let chartView = "daily";

function weekStartKey(d) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - x.getDay()); // back to Sunday
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(
    x.getDate(),
  ).padStart(2, "0")}`;
}
function addWeekMinute() {
  if (!analytics.weekMins) analytics.weekMins = {};
  const k = weekStartKey(new Date());
  analytics.weekMins[k] = (analytics.weekMins[k] || 0) + 1;
  persistAnalytics();
}
// [Req5] +1 minute to current day time
function addHourMinute() {
  if (!analytics.hourMins) analytics.hourMins = new Array(24).fill(0);
  analytics.hourMins[new Date().getHours()] += 1;
  persistAnalytics();
}
// [Req5] +1 minute on current weekday
function addDayMinute() {
  if (!analytics.dayMins) analytics.dayMins = new Array(7).fill(0);
  analytics.dayMins[new Date().getDay()] += 1;
  persistAnalytics();
}

/* ===== [Req5] TIME formatting facility for Y axis (hours) ===== */
// readable string for tooltip: "2h 15m" / "45m"
function fmtDur(mins) {
  mins = Math.round(mins);
  if (mins < 60) return mins + "m";
  const h = Math.floor(mins / 60), m = mins % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}
// axis bar label: ≥60' → hourly (compact); <60' → in minutes (avoid displaying 0h)
function fmtAxis(mins) {
  if (mins <= 0) return "0";
  if (mins < 60) return Math.round(mins) + "m";
  const h = mins / 60;
  return (Number.isInteger(h) ? h : h.toFixed(1).replace(/\.0$/, "")) + "h";
}
// "nice ticks" algorithm — Unlimited SELF-EXPLANATION (weekly can be padded very high).
// Select the "nice" line STEP first (aim for ~4 intervals), then max = nearest multiple of the step.
// → all labels are always ROUND, always evenly spaced. Error ≤ 1 step:
//   small (≤15m per step) when the level is normal, scale up when the value is very large.
// Returns the number of minutes per step for [realMax] minutes.
function axisStep(realMax) {
  const TARGET_TICKS = 4;                 // desired number of intervals
  // "beautiful" steps in minutes: 15' → round hours (1,2,5,10,20,50,100h...)
  const STEPS = [
    15, 30, 60,                           // 15m, 30m, 1h
    120, 300, 600, 1200,                  // 2h, 5h, 10h, 20h
    3000, 6000, 12000, 30000, 60000,      // 50h, 100h, 200h, 500h, 1000h
  ];
  const raw = Math.max(15, realMax / TARGET_TICKS);
  for (const s of STEPS) if (s >= raw) return s;
  return STEPS[STEPS.length - 1];
}
// round max UP to multiple of step (make sure max is divisible by step → even line & round)
function niceMax(mins) {
  const m = Math.max(1, mins);
  const step = axisStep(m);
  return Math.ceil(m / step) * step;
}
// Build the Y axis lines (max → 0), evenly spaced and always round numbers
function buildYAxis(maxMin) {
  const step = axisStep(maxMin);
  const ticks = [];
  for (let v = maxMin; v > 0; v -= step) ticks.push(v);
  ticks.push(0);
  return ticks
    .map((v) => `<span class="cy-tick">${fmtAxis(v)}</span>`)
    .join("");
}

function renderWeekChart() {
  const container = document.getElementById("week-chart");
  const labels = document.getElementById("week-labels");

  const yax = document.getElementById("week-yaxis");
  const pomoLen = (settings.timer && settings.timer.pomodoro) || 25;

  if (chartView === "weekly") {
    const mins = analytics.weekMins || {};
    const base = new Date();
    base.setDate(base.getDate() - base.getDay()); // this week's Sunday
    const weeks = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(base);
      d.setDate(d.getDate() - i * 7);
      const end = new Date(d);
      end.setDate(end.getDate() + 6); // [Req4] weekend (Saturday)
      weeks.push({
        // [Req4] INTERVAL label: "6/7 - 6/13" instead of just "6/7"
        label: `${d.getDate()}/${d.getMonth() + 1} - ${end.getDate()}/${end.getMonth() + 1}`,
        val: mins[weekStartKey(d)] || 0,
        current: i === 0,
      });
    }
    const max = niceMax(Math.max(1, ...weeks.map((w) => w.val)));
    container.innerHTML = weeks
      .map(
        (w) => `<div class="week-bar-wrap">
              <div class="week-bar ${w.current ? "today" : ""} ${w.val > 0 ? "has-data" : ""}" style="height:${Math.max(2, Math.round((w.val / max) * 100))}%" role="img" aria-label="Week ${w.label}: ${fmtDur(w.val)}">
                <span class="bar-tooltip" aria-hidden="true">Week ${w.label}: ${fmtDur(w.val)}</span>
              </div></div>`,
      )
      .join("");
    labels.innerHTML = weeks
      .map(
        (w) =>
          `<span class="week-label range ${w.current ? "today" : ""}">${w.label}</span>`,
      )
      .join("");
    if (yax) yax.innerHTML = buildYAxis(max);
    setWeekEmpty(weeks.some((w) => w.val > 0));
    return;
  }

  // daily view (current week, by day-of-week) — [Req5] by MINUTE concentration
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const todayIdx = new Date().getDay();
  const counts = analytics.weekData || new Array(7).fill(0);
  const minsArr = analytics.dayMins || new Array(7).fill(0);
  const data = minsArr.map((m, i) => m || counts[i] * pomoLen);
  const max = niceMax(Math.max(1, ...data));
  container.innerHTML = data
    .map((val, i) => {
      const pct = Math.round((val / max) * 100);
      return `<div class="week-bar-wrap">
              <div class="week-bar ${i === todayIdx ? "today" : ""} ${val > 0 ? "has-data" : ""}" style="height:${Math.max(2, pct)}%" role="img" aria-label="${days[i]}: ${fmtDur(val)}">
                <span class="bar-tooltip" aria-hidden="true">${days[i]}: ${fmtDur(val)}</span>
              </div></div>`;
    })
    .join("");
  labels.innerHTML = days
    .map(
      (d, i) =>
        `<span class="week-label ${i === todayIdx ? "today" : ""}">${d}</span>`,
    )
    .join("");
  if (yax) yax.innerHTML = buildYAxis(max);
  setWeekEmpty(data.some((v) => v > 0));
}

function setWeekEmpty(hasData) {
  const empty = document.getElementById("week-empty");
  if (empty) empty.hidden = hasData;
}

function syncChartToggle() {
  const d = document.getElementById("toggle-daily");
  const w = document.getElementById("toggle-weekly");
  d.setAttribute("aria-pressed", String(chartView === "daily"));
  w.setAttribute("aria-pressed", String(chartView === "weekly"));
}

document.getElementById("toggle-daily").addEventListener("click", function () {
  chartView = "daily";
  this.classList.add("active");
  document.getElementById("toggle-weekly").classList.remove("active");
  syncChartToggle();
  renderWeekChart();
});
document.getElementById("toggle-weekly").addEventListener("click", function () {
  chartView = "weekly";
  this.classList.add("active");
  document.getElementById("toggle-daily").classList.remove("active");
  syncChartToggle();
  renderWeekChart();
});

/* ─── PROFILE ────────────────────────────────── */
const profileFields = [
  {
    input: document.getElementById("p-name"),
    errId: "err-name",
    validate: Validators.name,
  },
];

function showFieldError(errId, msg) {
  const el = document.getElementById(errId);
  if (!el) return;
  el.textContent = msg || "";
  el.style.display = msg ? "block" : "none";
  const input = document.getElementById(errId.replace("err-", "p-"));
  if (input) {
    input.classList.toggle("invalid", !!msg);
    input.setAttribute("aria-invalid", msg ? "true" : "false");
  }
}

profileFields.forEach(({ input, errId, validate }) => {
  input.addEventListener("blur", () =>
    showFieldError(errId, validate(input.value)),
  );
  input.addEventListener("input", () => showFieldError(errId, null));
});

function loadProfile() {
  const p = StorageService.getProfile();
  const set = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val || "";
  };
  set("p-name", p.name);
  set("p-dob", p.dob);
  set("p-bio", p.bio);

  const img = document.getElementById("avatar-img");
  if (img) img.src = p.avatar || "../../assets/images/avatar-default.svg";
}

/* ─── PROFILE PICTURE — pick → adjust (zoom/pan) → confirm ──── */
const AvatarCropper = {
  MAX_FILE: 5 * 1024 * 1024, // 5 MB
  overlay: null,
  stage: null,
  img: null,
  zoom: null,
  objectUrl: null,
  nw: 0,
  nh: 0,
  baseScale: 1,
  z: 1,
  ox: 0,
  oy: 0,
  stageSize: 260,
  drag: null,

  open(file) {
    if (!file.type.startsWith("image/")) {
      showToast("Please choose an image file.");
      return;
    }
    if (file.size > this.MAX_FILE) {
      showToast("Image too large (max 5 MB).");
      return;
    }
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
    this.objectUrl = URL.createObjectURL(file);
    this.img.onload = () => {
      this.nw = this.img.naturalWidth;
      this.nh = this.img.naturalHeight;
      this.overlay.hidden = false;
      // measure after it is visible
      this.stageSize = this.stage.clientWidth || 260;
      this.baseScale = Math.max(
        this.stageSize / this.nw,
        this.stageSize / this.nh,
      );
      this.z = 1;
      this.ox = 0;
      this.oy = 0;
      this.zoom.value = "1";
      this.render();
    };
    this.img.src = this.objectUrl;
  },

  clamp() {
    const dispW = this.nw * this.baseScale * this.z;
    const dispH = this.nh * this.baseScale * this.z;
    const maxX = Math.max(0, (dispW - this.stageSize) / 2);
    const maxY = Math.max(0, (dispH - this.stageSize) / 2);
    this.ox = Math.min(maxX, Math.max(-maxX, this.ox));
    this.oy = Math.min(maxY, Math.max(-maxY, this.oy));
  },

  render() {
    this.clamp();
    const dispW = this.nw * this.baseScale * this.z;
    const dispH = this.nh * this.baseScale * this.z;
    this.img.style.width = dispW + "px";
    this.img.style.height = dispH + "px";
    this.img.style.left = this.stageSize / 2 - dispW / 2 + this.ox + "px";
    this.img.style.top = this.stageSize / 2 - dispH / 2 + this.oy + "px";
  },

  confirm() {
    const f = this.baseScale * this.z;
    const left = this.stageSize / 2 - (this.nw * f) / 2 + this.ox;
    const top = this.stageSize / 2 - (this.nh * f) / 2 + this.oy;
    const srcX = -left / f;
    const srcY = -top / f;
    const srcW = this.stageSize / f;
    const srcH = this.stageSize / f;
    let dataUrl;
    try {
      dataUrl = cropToDataUrl(this.img, srcX, srcY, srcW, srcH);
    } catch (err) {
      showToast("Image processing error: " + err.message);
      return;
    }
    const avatar = document.getElementById("avatar-img");
    if (avatar) avatar.src = dataUrl;
    const profile = StorageService.getProfile();
    profile.avatar = dataUrl;
    StorageService.saveProfile(profile);
    showToast(UI_MESSAGES.AVATAR_SAVED);
    this.close();
  },

  close() {
    this.overlay.hidden = true;
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
    this.img.removeAttribute("src");
  },

  init() {
    this.overlay = document.getElementById("cropper-overlay");
    this.stage = document.getElementById("cropper-stage");
    this.img = document.getElementById("cropper-img");
    this.zoom = document.getElementById("cropper-zoom");
    if (!this.overlay) return;

    const fileInput = document.getElementById("avatar-file-input");
    const uploadBtn = document.getElementById("avatar-upload-btn");
    if (uploadBtn && fileInput)
      uploadBtn.addEventListener("click", () => fileInput.click());
    if (fileInput)
      fileInput.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (file) this.open(file);
        fileInput.value = "";
      });

    this.zoom.addEventListener("input", () => {
      this.z = parseFloat(this.zoom.value);
      this.render();
    });

    // drag to pan (pointer events)
    this.stage.addEventListener("pointerdown", (e) => {
      this.drag = { x: e.clientX, y: e.clientY };
      this.stage.setPointerCapture(e.pointerId);
    });
    this.stage.addEventListener("pointermove", (e) => {
      if (!this.drag) return;
      this.ox += e.clientX - this.drag.x;
      this.oy += e.clientY - this.drag.y;
      this.drag = { x: e.clientX, y: e.clientY };
      this.render();
    });
    const endDrag = () => {
      this.drag = null;
    };
    this.stage.addEventListener("pointerup", endDrag);
    this.stage.addEventListener("pointercancel", endDrag);
    // wheel to zoom
    this.stage.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        this.z = Math.min(
          3,
          Math.max(1, this.z - Math.sign(e.deltaY) * 0.12),
        );
        this.zoom.value = String(this.z);
        this.render();
      },
      { passive: false },
    );

    document
      .getElementById("cropper-confirm")
      .addEventListener("click", () => this.confirm());
    document
      .getElementById("cropper-cancel")
      .addEventListener("click", () => this.close());
    this.overlay.addEventListener("click", (e) => {
      if (e.target === this.overlay) this.close();
    });
  },
};
AvatarCropper.init();

document.getElementById("profile-save-btn").addEventListener("click", () => {
  let valid = true;
  profileFields.forEach(({ input, errId, validate }) => {
    const err = validate(input.value);
    showFieldError(errId, err);
    if (err) valid = false;
  });

  if (!valid) {
    showToast(UI_MESSAGES.PROFILE_ERR);
    return;
  }

  const profile = StorageService.getProfile();
  profile.name = document.getElementById("p-name").value.trim();
  profile.dob = document.getElementById("p-dob").value;
  profile.bio = document.getElementById("p-bio").value.trim();
  StorageService.saveProfile(profile);
  showToast(UI_MESSAGES.PROFILE_SAVED);
});

/* ─── SETTINGS ───────────────────────────────── */
function renderSettingsUI() {
  const s = settings;
  const set = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val;
  };
  const setChecked = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.checked = val;
  };

  set("s-pomodoro-dur", s.timer.pomodoro);
  set("s-short-dur", s.timer.shortBreak);
  set("s-long-dur", s.timer.longBreak);
  set("s-long-interval", s.timer.longBreakInterval);

  const vol = Math.round(s.volume * 100);
  set("s-volume", vol);
  const vlabel = document.getElementById("s-volume-label");
  if (vlabel) vlabel.textContent = vol + "%";

  setChecked("s-sound-toggle", s.sound);
  setChecked("s-auto-break", s.autoStartBreaks);
  setChecked("s-auto-pomodoro", s.autoStartPomodoros);
  syncPresetChips();
}

function applyTimerSettings() {
  MODES = buildModes();
  if (!timerState.running) {
    timerState.totalSeconds = MODES[timerState.mode].minutes * 60;
    timerState.secondsLeft = timerState.totalSeconds;
    updateTimerDisplay();
    updateRing();
    persistTimer();
  }
}

function settingsPresets() {
  return {
    sprint: { pomodoro: 15, shortBreak: 3, longBreak: 10, longBreakInterval: 4 },
    classic: { pomodoro: 25, shortBreak: 5, longBreak: 15, longBreakInterval: 4 },
    deep: { pomodoro: 50, shortBreak: 10, longBreak: 30, longBreakInterval: 4 },
  };
}

function syncPresetChips() {
  const presets = settingsPresets();
  document.querySelectorAll(".settings-chip[data-preset]").forEach((chip) => {
    const p = presets[chip.dataset.preset];
    const on = p && Object.keys(p).every((k) => settings.timer[k] === p[k]);
    chip.setAttribute("aria-pressed", on ? "true" : "false");
  });
}

function bindSettingsInputs() {
  const onNum = (id, min, max, key, sub) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("change", () => {
      const raw = parseInt(el.value);
      const val = Math.min(max, Math.max(min, raw || min));
      el.value = val;
      if (sub) settings.timer[sub] = val;
      else settings[key] = val;
      StorageService.saveSettings(settings);
      if (sub) applyTimerSettings();
      syncPresetChips();
      showToast(
        raw === val
          ? "Settings saved"
          : "Adjusted to " + val + " (allowed " + min + "–" + max + ")",
      );
    });
  };

  onNum("s-pomodoro-dur", 1, 90, null, "pomodoro");
  onNum("s-short-dur", 1, 30, null, "shortBreak");
  onNum("s-long-dur", 1, 60, null, "longBreak");
  onNum("s-long-interval", 1, 8, null, "longBreakInterval");

  const volSlider = document.getElementById("s-volume");
  const volLabel = document.getElementById("s-volume-label");
  if (volSlider) {
    const onVol = () => {
      const val = parseInt(volSlider.value);
      settings.volume = val / 100;
      if (volLabel) volLabel.textContent = val + "%";
      // Master mute always wins over the per-feature Settings preference.
      soundIcon.textContent = !masterMuted && settings.sound && val > 0 ? "🔊" : "🔇";
      StorageService.saveSettings(settings);
    };
    volSlider.addEventListener("input", onVol);
    volSlider.addEventListener("change", () => {
      onVol();
      playBeep(); // let the user hear the level they just picked
      showToast("Settings saved");
    });
  }

  const onToggle = (id, key, sub) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("change", () => {
      if (sub) settings[sub] = el.checked;
      else settings[key] = el.checked;
      // Master mute always wins over the per-feature Settings preference.
      if (key === "sound")
        soundIcon.textContent = !masterMuted && el.checked ? "🔊" : "🔇";
      StorageService.saveSettings(settings);
      if (key === "sound" && el.checked) playBeep();
      showToast("Settings saved");
    });
  };

  onToggle("s-sound-toggle", "sound", null);
  onToggle("s-auto-break", "autoStartBreaks", "autoStartBreaks");
  onToggle("s-auto-pomodoro", "autoStartPomodoros", "autoStartPomodoros");

  // Quick presets for the timer lengths
  document.querySelectorAll(".settings-chip[data-preset]").forEach((chip) => {
    chip.addEventListener("click", () => {
      const p = settingsPresets()[chip.dataset.preset];
      if (!p) return;
      Object.assign(settings.timer, p);
      StorageService.saveSettings(settings);
      renderSettingsUI();
      applyTimerSettings();
      showToast("Preset applied: " + chip.textContent.trim());
    });
  });

  // Reset to defaults: two taps (arm, then confirm) so it cannot happen by accident
  const resetDefaultsBtn = document.getElementById("s-reset-defaults");
  const resetLabel = document.getElementById("s-reset-label");
  if (resetDefaultsBtn && resetLabel) {
    let armTimer = null;
    const disarm = () => {
      clearTimeout(armTimer);
      armTimer = null;
      resetDefaultsBtn.removeAttribute("data-armed");
      resetLabel.textContent = "Reset to defaults";
    };
    resetDefaultsBtn.addEventListener("click", () => {
      if (!armTimer) {
        resetDefaultsBtn.setAttribute("data-armed", "true");
        resetLabel.textContent = "Tap again to confirm";
        armTimer = setTimeout(disarm, 4000);
        return;
      }
      disarm();
      try {
        localStorage.removeItem(StorageService.KEYS.SETTINGS);
      } catch (_) {}
      settings = StorageService.getSettings();
      renderSettingsUI();
      applyTimerSettings();
      soundIcon.textContent = !masterMuted && settings.sound ? "🔊" : "🔇";
      showToast("Settings reset to defaults");
    });
  }
}

/* ─── TOAST ──────────────────────────────────── */
const toastEl = document.getElementById("toast");
let toastTimer;

// opts (optional): { holly: true } shows the Christmas holly icon, { ms } the duration
function showToast(msg, opts) {
  clearTimeout(toastTimer);
  toastEl.textContent = msg;
  toastEl.classList.toggle("toast-holly", !!(opts && opts.holly));
  toastEl.classList.add("show");
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), (opts && opts.ms) || 2800);
}

/* ─── KEYBOARD SHORTCUTS ─────────────────────── */
document.addEventListener("keydown", (e) => {
  const active = document.activeElement;
  const isTyping =
    active &&
    (active.tagName === "INPUT" ||
      active.tagName === "TEXTAREA" ||
      active.isContentEditable ||
      (active.closest && active.closest('[contenteditable="true"]')));
  if (isTyping) return; // Completely ignore shortcuts when typing anywhere.

  // Flashcards uses Space / R / arrows itself: keep the timer shortcuts out.
  const fcPage = document.getElementById("page-flashcards");
  if (fcPage && fcPage.classList.contains("active")) {
    if (e.code === "Escape") {
      closeModal();
      closeContextMenu();
    }
    return;
  }

  // Space activates a focused button/tab natively; hijacking it here started
  // the timer instead of pressing the focused control (e.g. "Add Task").
  const onControl =
    active && active.closest && active.closest("button, select, summary, [role='button'], [role='tab']");

  if (e.code === "Space" && !onControl) {
    e.preventDefault();
    if (timerState.running) stopTimer();
    else startTimer();
  }
  if (e.code === "KeyR") resetTimer();
  if (e.code === "Escape") {
    closeModal();
    closeContextMenu();
  }
});

/* ─── INIT ───────────────────────────────────── */
(function init() {
  const mode = timerState.mode;
  applyModeTheme(mode);
  if (modeCurrentLabel) modeCurrentLabel.textContent = MODE_LABELS[mode] || mode;
  document.querySelectorAll(".mode-option").forEach((opt) => {
    opt.classList.toggle("active", opt.dataset.mode === mode);
  });

  soundIcon.textContent = masterMuted ? "🔇" : "🔊";

  loadProfile();
  updateTimerDisplay();
  updateRing();
  updateSessionDots();
  updateQuickStats();
  renderTasks();
  renderHourChart();
  renderWeekChart();
  bindSettingsInputs();

  console.log(
    "%cFocusVille Dashboard 🏡",
    "font-family:monospace;font-size:18px;color:#8BB8A4;font-weight:bold;",
  );
})();

/* ═══════════════════════════════════════════════
   FARM GAME INTEGRATION — Pastel Valley
   · Time crystal ⏳ (bank shared with the game)
   · iframe management: farm (play) / home (observe) — only 1 instance
   · Bridge postMessage + lock according to Pomodoro phase
═══════════════════════════════════════════════ */
const FarmBridge = {
  CRYSTAL_KEY: "fv_time_crystals",
  X2_KEY: "fv_x2_expire", // Expiry date (ms) of "Crystal x2" buff — maze reward
  LIFETIME_KEY: "fv_lifetime_focus_min", // [GP-3] total lifetime concentration minutes (for achievement axis)
  GAME_URL: "../../Game chính - Copy/index.html",

  balance: 0,
  lifetimeMin: 0, // [GP-3]
  focusSecAcc: 0,
  farmOpen: false, // The user clicked Play on the farm page
  liveActive: false, // The observation area in Home is on
  frame: null,
  frameKind: null, // 'farm' | 'live' | null

  /* ---- crystal bank ---- */
  getBalance() {
    try {
      const v = parseInt(localStorage.getItem(this.CRYSTAL_KEY), 10);
      return isNaN(v) ? 0 : v;
    } catch {
      return 0;
    }
  },
  setBalance(n) {
    this.balance = Math.max(0, n | 0);
    try {
      localStorage.setItem(this.CRYSTAL_KEY, String(this.balance));
    } catch {}
    this.send({ type: "fv-crystal-sync", value: this.balance });
    this.refreshUI();
  },
  addCrystals(n) {
    this.setBalance(this.balance + n);
  },
  // Is the "Crystal x2" buff still valid (independent of the game's INFINITE_CRYSTALS)
  isX2Active() {
    try {
      const v = parseInt(localStorage.getItem(this.X2_KEY), 10);
      return !isNaN(v) && Date.now() < v;
    } catch {
      return false;
    }
  },
  addFocusSecond() {
    this.focusSecAcc++;
    if (this.focusSecAcc >= 60) {
      this.focusSecAcc = 0;
      this.addCrystals(this.isX2Active() ? 2 : 1); // x2 reward → double crystals in bank
      this.addLifetimeMinute(); // [GP-3] +1 real minute to cumulative total (NOT double time)
    }
  },

  /* ---- [GP-3] lifetime total concentration minutes ---- */
  getLifetime() {
    try {
      const v = parseInt(localStorage.getItem(this.LIFETIME_KEY), 10);
      return isNaN(v) ? 0 : v;
    } catch {
      return 0;
    }
  },
  addLifetimeMinute() {
    this.lifetimeMin++;
    try {
      localStorage.setItem(this.LIFETIME_KEY, String(this.lifetimeMin));
    } catch {}
    // push the total minutes down to the game so it can check/celebrate the milestone
    this.send({ type: "fv-focus-total", value: this.lifetimeMin });
  },

  /* ---- phase Pomodoro ---- */
  currentPhase() {
    if (!timerState.running) return "idle";
    return timerState.mode === "pomodoro" ? "focus" : "break";
  },
  modeForFarm() {
    const ph = this.currentPhase();
    // [GP-1] focus = observe only; break & idle = FREE PLAY (the only gate is the crystal bank).
    if (ph === "focus") return { mode: "observe", turns: 0, phase: ph };
    if (ph === "break") return { mode: "play", turns: null, phase: ph };
    return { mode: "play", turns: null, phase: "idle" };
  },
  updatePhase() {
    const ph = this.currentPhase();
    // During class time → automatically turn on the observation area in Home (study while watching)
    if (ph === "focus" && !this.liveActive) {
      this.liveActive = true;
      const active = document.querySelector(".page.active");
      if (active && active.id === "page-dashboard") this.ensureFrames("dashboard");
    }
    if (this.frameKind === "farm") this.sendMode(this.modeForFarm());
    this.refreshUI();
  },

  /* ---- manage iframe (always only 1 instance) ----
     Game Play runs in full screen overlay (openFarm/exitFarm).
     ensureFrames ONLY manages Home viewing frames. */
  ensureFrames(page) {
    if (this.farmOpen) return; // playing full screen → don't touch it
    const want = page === "dashboard" && this.liveActive ? "live" : null;
    if (this.frameKind === want) return;
    this.destroyFrame();
    if (want === "live")
      this.createFrame("live", "farm-live-holder", "observe");
  },
  createFrame(kind, holderId, mode) {
    const holder = document.getElementById(holderId);
    if (!holder) return;
    if (kind === "live") {
      const ph = document.getElementById("farm-live-placeholder");
      if (ph) ph.style.display = "none";
    }
    const f = document.createElement("iframe");
    f.className = "farm-frame";
    f.title = "Pastel Valley";
    f.setAttribute("allow", "autoplay");
    f.src = this.GAME_URL + "?mode=" + mode;
    holder.appendChild(f);
    this.frame = f;
    this.frameKind = kind;
  },
  destroyFrame() {
    if (!this.frame) return;
    try {
      this.frame.contentWindow.postMessage(
        { source: "fv-dashboard", type: "fv-save" },
        "*",
      );
    } catch {}
    const old = this.frame;
    setTimeout(() => {
      if (old && old.parentNode) old.parentNode.removeChild(old);
    }, 140);
    this.frame = null;
    this.frameKind = null;
    const ph = document.getElementById("farm-live-placeholder");
    if (ph) ph.style.display = "";
  },
  send(msg) {
    if (!this.frame || !this.frame.contentWindow) return;
    try {
      this.frame.contentWindow.postMessage(
        Object.assign({ source: "fv-dashboard" }, msg),
        "*",
      );
    } catch {}
  },
  sendMode(m) {
    this.send({ type: "fv-mode", mode: m.mode, turns: m.turns, phase: m.phase });
  },

  onPageChange(name) {
    this.ensureFrames(name);
  },

  /* ---- update dashboard UI ---- */
  refreshUI() {
    const b = this.balance;
    [
      "timer-crystal-count",
      "home-crystal-count",
      "farm-crystal-count",
      "farm-game-crystal-count",
    ].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.textContent = b;
    });

    const ph = this.currentPhase();
    const playBtn = document.getElementById("farm-play-btn");
    const note = document.getElementById("farm-lock-note");
    if (playBtn) {
      if (ph === "focus") playBtn.textContent = "Watch the village (studying)";
      else if (ph === "break") playBtn.textContent = "Play (free break time)";
      else playBtn.textContent = "Play";
    }
    if (note) {
      // [GP-1] no more "turns" — unified crystal-economy explanation
      if (ph === "focus")
        note.textContent =
          "Studying — observe only; the character works on its own using 'focus work' (it does not spend your crystals).";
      else if (ph === "break")
        note.textContent =
          "Break time: free play for the whole session — each action spends the ⏳ you saved while studying.";
      else note.textContent = "";
    }
    const tog = document.getElementById("farm-live-toggle");
    if (tog)
      tog.textContent = this.liveActive
        ? "Hide the observe panel"
        : "Watch the character work";
  },

  /* ---- receive messages from the game ---- */
  onMessage(e) {
    const d = e.data;
    if (!d || d.source !== "fv-game") return;
    if (this.frame && e.source !== this.frame.contentWindow) return;
    if (d.type === "fv-ready") {
      this.send({ type: "fv-crystal-sync", value: this.balance });
      this.send({ type: "fv-focus-total", value: this.lifetimeMin }); // [GP-3] synchronize milestones at boot time
      if (this.frameKind === "farm") this.sendMode(this.modeForFarm());
      else this.sendMode({ mode: "observe", turns: 0, phase: this.currentPhase() });
    } else if (d.type === "fv-crystal-spend") {
      this.setBalance(this.balance - (d.amount | 0));
    } else if (d.type === "fv-crystal-grant") {
      // [GP-3] focus dividend: the game rewards extra crystals when reaching milestones
      this.addCrystals(d.amount | 0);
    } else if (d.type === "fv-milestone") {
      // [GP-3] celebrates milestones on the dashboard
      showToast("🏆 Focus milestone: " + (d.label || "") + " (+reward)");
    } else if (d.type === "fv-go-study") {
      this.exitFarm();
      this.liveActive = true;
      showPage("dashboard");
      const ts = document.getElementById("timer-section");
      if (ts) ts.scrollIntoView({ behavior: "smooth", block: "center" });
      this.ensureFrames("dashboard");
      this.refreshUI();
      showToast("Focus on studying to earn ⏳ — your character will work on its own!");
    }
  },

  /* ---- button ---- */
  openFarm() {
    this.farmOpen = true;
    // The game plays its own background music: park the dashboard music.
    try {
      MusicHub.suspendForGame();
    } catch {}
    this.destroyFrame(); // Remove the viewing frame to keep an instance
    const overlay = document.getElementById("farm-overlay");
    if (overlay) overlay.hidden = false;
    document.body.classList.add("farm-playing");
    this.createFrame("farm", "farm-frame-holder", this.modeForFarm().mode);
  },
  exitFarm() {
    if (!this.farmOpen) return;
    this.farmOpen = false;
    this.destroyFrame();
    const overlay = document.getElementById("farm-overlay");
    if (overlay) overlay.hidden = true;
    document.body.classList.remove("farm-playing");
    try {
      MusicHub.resumeAfterGame();
    } catch {}
    const active = document.querySelector(".page.active");
    const page = active ? active.id.replace("page-", "") : "dashboard";
    this.ensureFrames(page);
  },
  toggleLive() {
    this.liveActive = !this.liveActive;
    this.ensureFrames("dashboard");
    this.refreshUI();
  },

  /* ---- init ---- */
  init() {
    this.balance = this.getBalance();
    this.lifetimeMin = this.getLifetime(); // [GP-3]
    window.addEventListener("message", (e) => this.onMessage(e));

    const playBtn = document.getElementById("farm-play-btn");
    if (playBtn) playBtn.addEventListener("click", () => this.openFarm());
    const exitBtn = document.getElementById("farm-overlay-exit");
    if (exitBtn) exitBtn.addEventListener("click", () => this.exitFarm());
    const tog = document.getElementById("farm-live-toggle");
    if (tog) tog.addEventListener("click", () => this.toggleLive());
    const openLink = document.getElementById("home-open-farm");
    if (openLink)
      openLink.addEventListener("click", (e) => {
        e.preventDefault();
        showPage("farm");
      });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && this.farmOpen) this.exitFarm();
    });

    this.refreshUI();

    const active = document.querySelector(".page.active");
    const pageName = active ? active.id.replace("page-", "") : "dashboard";
    this.ensureFrames(pageName);
  },
};
FarmBridge.init();

/* ═══════════════════════════════════════════════
   DAY PHASE — sky decorations follow the real clock
   morning (5–11) · noon (11–16) · sunset (16–19) · night (19–5)
═══════════════════════════════════════════════ */
function currentDayPhase() {
  const h = new Date().getHours();
  if (h >= 5 && h < 11) return "morning";
  if (h >= 11 && h < 16) return "noon";
  if (h >= 16 && h < 19) return "sunset";
  return "night";
}
function applyDayPhase() {
  const phase = currentDayPhase();
  if (document.body.dataset.phase === phase) return;
  document.body.dataset.phase = phase;
  const id = "#px-cel-" + phase;
  document.querySelectorAll(".deco-celestial use").forEach((u) => {
    u.setAttribute("href", id);
    u.setAttributeNS("http://www.w3.org/1999/xlink", "href", id);
  });
}
applyDayPhase();
setInterval(applyDayPhase, 60000);

/* Home time of day: 6 moods on #page-dashboard[data-tod] (see DESIGN.md). ?tod=night previews one. */
const HOME_TODS = ["dawn", "morning", "afternoon", "sunset", "evening", "night"];
function currentHomeTod() {
  const forced = new URLSearchParams(location.search).get("tod");
  if (HOME_TODS.includes(forced)) return forced;
  const d = new Date();
  const h = d.getHours() + d.getMinutes() / 60;
  if (h >= 5 && h < 7) return "dawn";
  if (h >= 7 && h < 12) return "morning";
  if (h >= 12 && h < 17) return "afternoon";
  if (h >= 17 && h < 19) return "sunset";
  if (h >= 19 && h < 22) return "evening";
  return "night";
}
function applyHomeTod() {
  ["page-dashboard", "page-analytics", "page-settings", "page-profile", "page-farm", "page-flashcards"].forEach(applyTodTo);
}
function applyTodTo(pageId) {
  const page = document.getElementById(pageId);
  const tod = currentHomeTod();
  if (!page || page.dataset.tod === tod) return;
  const banner = page.querySelector(".pv-banner");
  if (banner && page.dataset.tod) {
    // cross-fade: keep the old banner on top and fade it out over the new one
    const prev = getComputedStyle(page).getPropertyValue("--pv-banner-img").trim();
    banner.style.setProperty("--pv-banner-prev", prev);
    banner.classList.remove("pv-xfade");
    void banner.offsetWidth;
    banner.classList.add("pv-xfade");
  }
  page.dataset.tod = tod;
}
applyHomeTod();
setInterval(applyHomeTod, 60000);

/* ═══════════════════════════════════════════════
   SPOTIFY STUDY MUSIC — in-app widget (never navigates away)
   · User-editable playlist grid (add / edit / delete), persisted in
     localStorage under fv_spotify_playlists
   · Minimize → floating mini-player pill (music keeps playing in the
     background — the drawer is only hidden via CSS, the iframe is never
     removed from the DOM)
═══════════════════════════════════════════════ */
const SpotifyWidget = {
  PLAYLISTS_KEY: "fv_spotify_playlists",
  ACTIVE_KEY: "fv_spotify_active_id",
  DEFAULT_PLAYLISTS: [
    { id: "preset-lofi", icon: "🎧", title: "Lofi Beats", type: "playlist", spotifyId: "37i9dQZF1DX8Ueb2CMppR1" },
    { id: "preset-focus", icon: "☕", title: "Deep Focus", type: "playlist", spotifyId: "37i9dQZF1DWZeKCadgRdKQ" },
    { id: "preset-chill", icon: "🌧️", title: "Chill Beats", type: "playlist", spotifyId: "37i9dQZF1DX8NTLI29BXZa" },
    { id: "preset-jazz", icon: "🎷", title: "Jazz Vibes", type: "playlist", spotifyId: "37i9dQZF1DXbITWG1ZJKYt" },
  ],

  els: {},
  playlists: [],
  activeId: null,
  editingId: null, // null = "add" mode while the form is open; else the id being edited
  muted: false, // mirrors the navbar master-mute toggle; set from it in init()
  controller: null, // Spotify EmbedController once created (see loadUri/ensureApi)
  _api: null, // the Spotify IFrameAPI, once its bootstrap script has loaded
  _apiLoading: false,
  _apiCallbacks: null,

  // Lazy-loads Spotify's official embed Controller API (only once) and runs
  // `onReady(IFrameAPI)` as soon as it's available. Using the real controller
  // (instead of just setting <iframe src>) is what lets mute/unmute become a
  // genuine pause()/resume() — a direct, user-gesture-backed command that
  // Spotify will actually honor, rather than a fresh page load that a
  // browser's autoplay policy can silently block (which is what forced a
  // manual click to resume after unmuting before).
  ensureApi(onReady) {
    if (this._api) {
      onReady(this._api);
      return;
    }
    this._apiCallbacks = this._apiCallbacks || [];
    this._apiCallbacks.push(onReady);
    if (this._apiLoading) return;
    this._apiLoading = true;
    window.onSpotifyIframeApiReady = (IFrameAPI) => {
      this._api = IFrameAPI;
      const cbs = this._apiCallbacks || [];
      this._apiCallbacks = [];
      cbs.forEach((cb) => cb(IFrameAPI));
    };
    const script = document.createElement("script");
    script.src = "https://open.spotify.com/embed/iframe-api/v1";
    script.async = true;
    document.head.appendChild(script);
  },

  // Loads a Spotify URI into the (single, reused) embed controller, creating
  // it on first use. Subsequent calls reuse the same controller via loadUri()
  // instead of recreating the iframe each time.
  loadUri(type, id) {
    const uri = `spotify:${type}:${id}`;
    if (this.controller) {
      this.controller.loadUri(uri);
      if (this.muted) this.controller.pause();
      return;
    }
    this.ensureApi((IFrameAPI) => {
      if (this.controller) {
        this.controller.loadUri(uri);
        if (this.muted) this.controller.pause();
        return;
      }
      if (!this.els.frame) return;
      IFrameAPI.createController(
        this.els.frame,
        { uri, width: "100%", height: "152" },
        (EmbedController) => {
          this.controller = EmbedController;
          if (this.muted) this.controller.pause();
          try {
            MusicHub.bindSpotify(EmbedController);
          } catch {}
        },
      );
    });
  },

  // Accepts open.spotify.com links (playlist/track/album/episode/show, with or
  // without /embed/ or a locale prefix) and spotify:type:id URIs.
  parseSpotifyLink(raw) {
    const text = (raw || "").trim();
    if (!text) return null;
    let m = text.match(
      /open\.spotify\.com\/(?:intl-[a-z]{2}\/)?(?:embed\/)?(playlist|track|album|episode|show)\/([a-zA-Z0-9]+)/i,
    );
    if (m) return { type: m[1].toLowerCase(), id: m[2] };
    m = text.match(/spotify:(playlist|track|album|episode|show):([a-zA-Z0-9]+)/i);
    if (m) return { type: m[1].toLowerCase(), id: m[2] };
    return null;
  },

  /* ---- persistence ---- */
  loadPlaylists() {
    try {
      const raw = localStorage.getItem(this.PLAYLISTS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return this.DEFAULT_PLAYLISTS.slice();
  },
  savePlaylists() {
    try {
      localStorage.setItem(this.PLAYLISTS_KEY, JSON.stringify(this.playlists));
    } catch {}
  },
  saveActiveId() {
    try {
      if (this.activeId) localStorage.setItem(this.ACTIVE_KEY, this.activeId);
      else localStorage.removeItem(this.ACTIVE_KEY);
    } catch {}
  },

  /* ---- player ---- */
  playById(id) {
    const pl = this.playlists.find((p) => p.id === id);
    if (!pl) return;
    this.activeId = id;
    this.saveActiveId();
    this.loadUri(pl.type, pl.spotifyId);
    this.render();
    try {
      MusicHub.refresh();
    } catch {}
  },

  // Called by the navbar master-mute toggle (#sound-btn). This is a real
  // pause()/resume() on Spotify's own controller — playback position is
  // preserved exactly, and resume() is a direct response to the button
  // click, so it reliably continues on its own (no manual re-click needed).
  setMuted(muted) {
    this.muted = muted;
    if (!this.controller) return;
    if (muted) this.controller.pause();
    else this.controller.resume();
  },

  /* ---- rendering ---- */
  render() {
    const wrap = this.els.playlistsWrap;
    if (!wrap) return;
    wrap.innerHTML = this.playlists
      .map(
        (p) => `
      <div class="spotify-card${p.id === this.activeId ? " active" : ""}" data-id="${p.id}" tabindex="0">
        <div class="spotify-card-actions">
          <button class="spotify-card-edit" data-action="edit" title="Edit" aria-label="Edit playlist">✏️</button>
          <button class="spotify-card-delete" data-action="delete" title="Delete" aria-label="Delete playlist">✕</button>
        </div>
        <span class="spotify-card-ic">${escHtml(p.icon || "🎵")}</span>
        <span class="spotify-card-title">${escHtml(p.title)}</span>
      </div>`,
      )
      .join("");
    wrap.insertAdjacentHTML(
      "beforeend",
      `<button class="spotify-card spotify-card-add" id="spotify-add-card" type="button" title="Add playlist">
        <span class="spotify-card-add-ic">＋</span>
        <span class="spotify-card-title">Add</span>
      </button>`,
    );
    this.els.addCard = document.getElementById("spotify-add-card");
    this.els.addCard.addEventListener("click", () => this.openForm(null));

    const hasPlaylists = this.playlists.length > 0;
    if (this.els.emptyHint) this.els.emptyHint.classList.toggle("hidden", hasPlaylists);
    if (this.els.playerWrap) this.els.playerWrap.classList.toggle("hidden", !hasPlaylists);
  },

  /* ---- add / edit form ---- */
  openForm(playlist) {
    this.editingId = playlist ? playlist.id : null;
    this.els.formTitle.value = playlist ? playlist.title : "";
    this.els.formLink.value = playlist
      ? `https://open.spotify.com/${playlist.type}/${playlist.spotifyId}`
      : "";
    this.els.formSaveBtn.textContent = playlist ? "Save" : "Add";
    this.els.form.classList.remove("hidden");
    setTimeout(() => this.els.formTitle.focus(), 50);
  },
  closeForm() {
    this.els.form.classList.add("hidden");
    this.editingId = null;
    this.els.formTitle.value = "";
    this.els.formLink.value = "";
  },
  submitForm() {
    const title = this.els.formTitle.value.trim();
    const parsed = this.parseSpotifyLink(this.els.formLink.value);
    if (!title) {
      showToast("Give this playlist a name");
      this.els.formTitle.focus();
      return;
    }
    if (!parsed) {
      showToast("That doesn't look like a Spotify link");
      this.els.formLink.focus();
      return;
    }
    if (this.editingId) {
      const pl = this.playlists.find((p) => p.id === this.editingId);
      if (pl) {
        pl.title = title;
        pl.type = parsed.type;
        pl.spotifyId = parsed.id;
        if (pl.id === this.activeId) this.playById(pl.id);
      }
      showToast("Playlist updated ✓");
    } else {
      const fresh = {
        id: "pl-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
        icon: "🎵",
        title,
        type: parsed.type,
        spotifyId: parsed.id,
      };
      this.playlists.push(fresh);
      showToast("Playlist added ✓");
      this.playById(fresh.id); // also saves + renders
    }
    this.savePlaylists();
    this.render();
    this.closeForm();
  },
  deletePlaylist(id) {
    this.playlists = this.playlists.filter((p) => p.id !== id);
    this.savePlaylists();
    if (id === this.activeId) {
      this.activeId = null;
      this.saveActiveId();
      if (this.playlists.length > 0) this.playById(this.playlists[0].id);
    }
    this.render();
    showToast("Playlist deleted");
  },

  /* ---- drawer open/close/minimize ---- */
  open() {
    this.els.overlay.classList.add("open");
    this.els.overlay.removeAttribute("aria-hidden");
    this.els.miniPill.hidden = true;
    if (this.els.navBtn) this.els.navBtn.classList.add("active");
  },
  close() {
    this.els.overlay.classList.remove("open");
    this.els.overlay.setAttribute("aria-hidden", "true");
    this.els.miniPill.hidden = true;
    this.closeForm();
    if (this.els.navBtn) this.els.navBtn.classList.remove("active");
  },
  minimize() {
    this.els.overlay.classList.remove("open");
    this.els.overlay.setAttribute("aria-hidden", "true");
    this.els.miniPill.hidden = false;
    if (this.els.navBtn) this.els.navBtn.classList.remove("active");
  },
  restore() {
    this.open();
  },

  init() {
    this.els.navBtn = document.getElementById("spotify-nav-btn");
    this.els.overlay = document.getElementById("spotify-overlay");
    this.els.closeBtn = document.getElementById("spotify-close-btn");
    this.els.minBtn = document.getElementById("spotify-min-btn");
    this.els.frame = document.getElementById("spotify-player-frame");
    this.els.playerWrap = document.getElementById("spotify-player-wrap");
    this.els.playlistsWrap = document.getElementById("spotify-playlists");
    this.els.emptyHint = document.getElementById("spotify-empty-hint");
    this.els.form = document.getElementById("spotify-form");
    this.els.formTitle = document.getElementById("spotify-form-title");
    this.els.formLink = document.getElementById("spotify-form-link");
    this.els.formSaveBtn = document.getElementById("spotify-form-save");
    this.els.formCancelBtn = document.getElementById("spotify-form-cancel");
    this.els.miniPill = document.getElementById("spotify-mini-pill");

    if (!this.els.navBtn || !this.els.overlay || !this.els.playlistsWrap) return;

    this.playlists = this.loadPlaylists();
    // Pick up the navbar master-mute state so the first load (and the
    // restore-last-playlist step below) honors it instead of briefly
    // playing audio before the mute is applied.
    this.muted = typeof masterMuted !== "undefined" ? masterMuted : false;

    // Nav item is a <button> (never an <a>), and we still preventDefault
    // defensively so this can never trigger a navigation or page switch.
    this.els.navBtn.addEventListener("click", (e) => {
      e.preventDefault();
      this.open();
    });
    this.els.closeBtn.addEventListener("click", () => this.close());
    this.els.minBtn.addEventListener("click", () => this.minimize());
    this.els.overlay.addEventListener("click", (e) => {
      if (e.target === this.els.overlay) this.close();
    });
    this.els.miniPill.addEventListener("click", (e) => {
      e.preventDefault();
      this.restore();
    });

    // Event delegation: card click = play, edit icon = open form, delete icon = remove.
    this.els.playlistsWrap.addEventListener("click", (e) => {
      const editBtn = e.target.closest('[data-action="edit"]');
      const delBtn = e.target.closest('[data-action="delete"]');
      const card = e.target.closest(".spotify-card:not(.spotify-card-add)");
      if (editBtn) {
        e.stopPropagation();
        const id = editBtn.closest(".spotify-card").dataset.id;
        const pl = this.playlists.find((p) => p.id === id);
        if (pl) this.openForm(pl);
        return;
      }
      if (delBtn) {
        e.stopPropagation();
        this.deletePlaylist(delBtn.closest(".spotify-card").dataset.id);
        return;
      }
      if (card) this.playById(card.dataset.id);
    });

    this.els.formSaveBtn.addEventListener("click", () => this.submitForm());
    this.els.formCancelBtn.addEventListener("click", () => this.closeForm());
    this.els.formLink.addEventListener("keydown", (e) => {
      if (e.key === "Enter") this.submitForm();
    });
    this.els.formTitle.addEventListener("keydown", (e) => {
      if (e.key === "Enter") this.els.formLink.focus();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (!this.els.form.classList.contains("hidden")) this.closeForm();
      else if (this.els.overlay.classList.contains("open")) this.close();
    });

    // Restore the last-active playlist across sessions (fallback to the first one).
    try {
      const savedId = localStorage.getItem(this.ACTIVE_KEY);
      const target =
        this.playlists.find((p) => p.id === savedId) || this.playlists[0] || null;
      if (target) this.playById(target.id);
      else this.render();
    } catch {
      this.render();
    }
  },
};
SpotifyWidget.init();

/* ═══════════════════════════════════════════════
   MUSIC HUB — one switch on Home for the study music
   · "Village tunes" = the game's own background tracks (a plain <audio>)
   · "Spotify"       = the existing SpotifyWidget embed controller
   Only one source plays at a time; choosing a source starts it (a click is
   the user gesture browsers require, so nothing ever autoplays on load).
   The choice, volume and track are remembered in localStorage.
═══════════════════════════════════════════════ */
const MusicHub = {
  SOURCE_KEY: "fv_music_source",
  VOLUME_KEY: "fv_music_volume",
  TRACK_KEY: "fv_music_track",
  TRACKS: [
    { file: "Yellow Wheat.mp3", label: "Yellow Wheat" },
    { file: "Sunlit Parcel Street.mp3", label: "Sunlit Parcel Street" },
    { file: "Sunlit Parcel Street (1).mp3", label: "Sunlit Parcel St. 2" },
    { file: "Early.mp3", label: "Early" },
    { file: "New Wheat Season.mp3", label: "New Wheat Season" },
    { file: "Noon.mp3", label: "Noon" },
  ],
  BASE: "../../Game chính - Copy/Music/",
  // Christmas tunes (DesignChrismast.md §11.3): files go in assets/music/xmas/ as xmas-01-<name>.mp3 (ASCII, no spaces).
  // While this list is empty the Music card behaves exactly as before. In season, "Village tunes" plays these first,
  // then the village tracks; prev/next walks through both and the position is saved under its own key.
  XMAS_TRACKS: [],
  XMAS_BASE: "../../assets/music/xmas/",
  XMAS_TRACK_KEY: "fv_music_track_xmas",

  els: {},
  audio: null,
  source: "off", // "off" | "village" | "spotify"
  trackIdx: 0,
  volume: 40,
  spotifyPlaying: false,
  _spotifyBound: false,
  _pausedByMute: false,
  _resumeAfterGame: null,

  /* ---- persistence ---- */
  read(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v === null ? fallback : v;
    } catch {
      return fallback;
    }
  },
  write(key, value) {
    try {
      localStorage.setItem(key, String(value));
    } catch {}
  },

  /* ---- state ---- */
  get playing() {
    if (this.source === "village") return !!this.audio && !this.audio.paused;
    if (this.source === "spotify") return this.spotifyPlaying;
    return false;
  },

  /* ---- village tunes (HTML audio) ---- */
  xmasOn() {
    return this.XMAS_TRACKS.length > 0 && isXmasSeason();
  },
  list() {
    if (!this.xmasOn()) return this.TRACKS;
    return this.XMAS_TRACKS.map((t) => ({ file: t.file, label: t.label, base: this.XMAS_BASE, xmas: true })).concat(this.TRACKS);
  },
  trackKey() {
    return this.xmasOn() ? this.XMAS_TRACK_KEY : this.TRACK_KEY;
  },
  restoreTrack() {
    const saved = parseInt(this.read(this.trackKey(), "0"), 10);
    this.trackIdx = saved >= 0 && saved < this.list().length ? saved : 0;
  },
  trackSrc() {
    const t = this.list()[this.trackIdx];
    return encodeURI((t.base || this.BASE) + t.file);
  },
  loadTrack(idx) {
    const n = this.list().length;
    this.trackIdx = ((idx % n) + n) % n;
    this.write(this.trackKey(), this.trackIdx);
    this.audio.src = this.trackSrc();
  },
  playVillage() {
    if (!this.audio.src || !/\/music\//i.test(this.audio.src)) this.loadTrack(this.trackIdx);
    this.audio.volume = this.volume / 100;
    this.audio.play().catch(() => {
      showToast("Couldn't play the village tunes (offline?)");
      this.refresh();
    });
  },

  /* ---- Spotify bridge ---- */
  bindSpotify(controller) {
    if (this._spotifyBound || !controller) return;
    this._spotifyBound = true;
    controller.addListener("playback_update", (e) => {
      const playing = !!(e && e.data && !e.data.isPaused);
      this.spotifyPlaying = playing;
      // Pressing play inside the Spotify drawer means "I want Spotify now".
      if (playing && this.source !== "spotify") {
        this.pauseVillage();
        this.source = "spotify";
        this.write(this.SOURCE_KEY, this.source);
      }
      this.refresh();
    });
    this.refresh();
  },
  pauseVillage() {
    if (this.audio) this.audio.pause();
  },
  pauseSpotify() {
    this.spotifyPlaying = false;
    if (SpotifyWidget.controller) SpotifyWidget.controller.pause();
  },

  /* ---- actions ---- */
  setSource(next) {
    if (next === this.source && next !== "off") return;
    if (next !== "off" && masterMuted) {
      showToast("All sound is muted. Use the speaker button in the top bar.");
      return;
    }
    if (next === "spotify" && !SpotifyWidget.controller) {
      showToast("Spotify is still loading, or you are offline.");
      return;
    }
    // Stop whatever was playing, then start the new source.
    if (next !== "village") this.pauseVillage();
    if (next !== "spotify") {
      SpotifyWidget.muted = true; // so a later loadUri() stays paused
      this.pauseSpotify();
    }
    this.source = next;
    this.write(this.SOURCE_KEY, next);
    if (next === "village") this.playVillage();
    if (next === "spotify") {
      SpotifyWidget.muted = false;
      SpotifyWidget.controller.resume();
    }
    this.refresh();
  },
  toggle() {
    if (this.source === "off") return;
    if (masterMuted) {
      showToast("All sound is muted. Use the speaker button in the top bar.");
      return;
    }
    if (this.source === "village") {
      if (this.audio.paused) this.playVillage();
      else this.audio.pause();
    } else if (SpotifyWidget.controller) {
      SpotifyWidget.muted = false;
      SpotifyWidget.controller.togglePlay();
    }
    this.refresh();
  },
  step(dir) {
    if (this.source !== "village") return;
    const wasPlaying = !this.audio.paused;
    this.loadTrack(this.trackIdx + dir);
    if (wasPlaying || !masterMuted) this.playVillage();
    this.refresh();
  },

  // Navbar master mute: pauses the active source, resumes it on un-mute.
  applyMute() {
    if (masterMuted) {
      if (this.source === "village" && !this.audio.paused) {
        this._pausedByMute = true;
        this.audio.pause();
      } else if (this.source === "spotify" && this.spotifyPlaying) {
        this._pausedByMute = true;
        SpotifyWidget.setMuted(true);
      }
    } else if (this._pausedByMute) {
      this._pausedByMute = false;
      if (this.source === "village") this.playVillage();
      else if (this.source === "spotify") SpotifyWidget.setMuted(false);
    }
    if (this.source !== "spotify") SpotifyWidget.muted = true;
    this.refresh();
  },

  // The farm game plays its own tracks: park ours while it is open.
  suspendForGame() {
    this._resumeAfterGame = this.playing ? this.source : null;
    this.pauseVillage();
    if (this.source === "spotify" && this.spotifyPlaying) {
      SpotifyWidget.setMuted(true);
    }
    this.refresh();
  },
  resumeAfterGame() {
    const was = this._resumeAfterGame;
    this._resumeAfterGame = null;
    if (!was || masterMuted) return;
    if (was === "village") this.playVillage();
    else if (was === "spotify") SpotifyWidget.setMuted(false);
    this.refresh();
  },

  /* ---- view ---- */
  refresh() {
    const el = this.els;
    if (!el.section) return;
    const src = this.source;
    const playing = this.playing;
    el.section.dataset.source = src;
    el.section.classList.toggle("is-playing", playing);
    el.sources.forEach((b) => {
      const on = b.dataset.source === src;
      b.classList.toggle("active", on);
      b.setAttribute("aria-checked", on ? "true" : "false");
    });

    let title = "Music is off";
    let sub = "Pick a source to start";
    if (src === "village") {
      const t = this.list()[this.trackIdx];
      const kind = t.xmas ? "Christmas tunes" : "Village tunes";
      title = t.label;
      sub = playing ? kind + " · playing" : kind + " · paused";
    } else if (src === "spotify") {
      const pl = SpotifyWidget.playlists.find((p) => p.id === SpotifyWidget.activeId);
      title = pl ? pl.title : "No playlist chosen";
      sub = playing ? "Spotify · playing" : "Spotify · press play";
    }
    el.title.textContent = title;
    el.sub.textContent = sub;

    el.toggle.disabled = src === "off";
    el.toggle.setAttribute("aria-label", playing ? "Pause" : "Play");
    el.toggle.classList.toggle("is-playing", playing);
    el.prev.disabled = el.next.disabled = src !== "village";
  },

  init() {
    const section = document.getElementById("music-section");
    if (!section) return;
    this.els = {
      section,
      sources: Array.from(section.querySelectorAll(".music-src")),
      title: document.getElementById("music-now-title"),
      sub: document.getElementById("music-now-sub"),
      toggle: document.getElementById("music-toggle"),
      prev: document.getElementById("music-prev"),
      next: document.getElementById("music-next"),
      volume: document.getElementById("music-volume"),
      pick: document.getElementById("music-pick"),
    };

    this.audio = document.createElement("audio");
    this.audio.preload = "none";
    this.audio.addEventListener("ended", () => this.step(1));
    this.audio.addEventListener("play", () => this.refresh());
    this.audio.addEventListener("pause", () => this.refresh());
    this.audio.addEventListener("error", () => {
      if (this.source !== "village" || !this.audio.src) return;
      showToast("Couldn't load that track (offline?)");
      this.refresh();
    });

    const savedSource = this.read(this.SOURCE_KEY, "off");
    this.source = ["village", "spotify"].includes(savedSource) ? savedSource : "off";
    this.restoreTrack();
    const savedVol = parseInt(this.read(this.VOLUME_KEY, "40"), 10);
    this.volume = savedVol >= 0 && savedVol <= 100 ? savedVol : 40;
    this.els.volume.value = this.volume;
    this.audio.volume = this.volume / 100;
    // Nothing autoplays: a restored "spotify" source only becomes audible after play.
    if (this.source !== "spotify") SpotifyWidget.muted = true;

    this.els.sources.forEach((b) =>
      b.addEventListener("click", () => {
        const was = this.source;
        this.setSource(b.dataset.source);
        // Christmas hint, once per season, the first time the village tunes start with Christmas tracks in the list
        if (was !== "village" && this.source === "village" && this.xmasOn()) {
          const yr = String(new Date().getFullYear());
          if (this.read("fv_xm_music_hint", "") !== yr) {
            this.write("fv_xm_music_hint", yr);
            setTimeout(() => showToast(SEASON_COPY.MUSIC_HINT, { holly: true }), 300);
          }
        }
      }),
    );
    this.els.toggle.addEventListener("click", () => this.toggle());
    this.els.prev.addEventListener("click", () => this.step(-1));
    this.els.next.addEventListener("click", () => this.step(1));
    this.els.pick.addEventListener("click", () => SpotifyWidget.open());
    this.els.volume.addEventListener("input", () => {
      this.volume = parseInt(this.els.volume.value, 10);
      this.audio.volume = this.volume / 100;
      this.write(this.VOLUME_KEY, this.volume);
    });

    // Lock-screen / media-key controls for the village tunes.
    if ("mediaSession" in navigator) {
      try {
        navigator.mediaSession.setActionHandler("previoustrack", () => this.step(-1));
        navigator.mediaSession.setActionHandler("nexttrack", () => this.step(1));
      } catch {}
    }
    this.bindSpotify(SpotifyWidget.controller);
    this.refresh();
  },
};
MusicHub.init();

/* ═══════════════════════════════════════════════
   QUICK NOTES — fullscreen splash (first visit of the browser session)
   + compact draggable floating widget (every re-open after that)
   · One shared contenteditable editor, relocated between the two
     containers — never two separate copies to keep in sync.
═══════════════════════════════════════════════ */
const NotesWidget = {
  STORAGE_KEY: "fv_user_notes",
  SESSION_KEY: "fv_session_visited",
  POS_KEY: "fv_notes_widget_pos",
  SIZE_KEY: "fv_note_dimensions",

  els: {},
  color: "yellow",
  saveTimer: null,

  /* ---- persistence ---- */
  load() {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") return parsed;
      }
    } catch {}
    return { html: "", color: "yellow" };
  },
  save() {
    try {
      localStorage.setItem(
        this.STORAGE_KEY,
        JSON.stringify({ html: this.els.editable.innerHTML, color: this.color }),
      );
    } catch {}
  },
  scheduleSave() {
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.save(), 400);
  },

  /* ---- live word/char counter ---- */
  updateCount() {
    const text = this.els.editable.textContent || "";
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const chars = text.length;
    this.els.count.textContent = `${words} word${words !== 1 ? "s" : ""} · ${chars} character${chars !== 1 ? "s" : ""}`;
  },

  /* ---- pastel background theme ---- */
  setColor(color, persist = true) {
    this.color = color;
    this.els.editable.className = "notes-editable notes-theme-" + color;
    this.els.colorDots.forEach((d) =>
      d.classList.toggle("active", d.dataset.color === color),
    );
    if (persist) this.scheduleSave();
  },

  /* ---- formatting toolbar ---- */
  exec(cmd) {
    this.els.editable.focus();
    try {
      document.execCommand(cmd, false, null);
    } catch {}
    this.scheduleSave();
    this.updateToolbarState();
  },
  // Reflects what's actually true at the caret right now — e.g. the B
  // button lights up on its own the moment the cursor sits inside bold
  // text, so you always know what's active without guessing.
  updateToolbarState() {
    if (document.activeElement !== this.els.editable) {
      this.els.fmtBtns.forEach((b) => b.classList.remove("active"));
      return;
    }
    this.els.fmtBtns.forEach((btn) => {
      let active = false;
      try {
        active = document.queryCommandState(btn.dataset.cmd);
      } catch {}
      btn.classList.toggle("active", active);
    });
  },
  insertChecklistItem() {
    this.els.editable.focus();
    const item = document.createElement("div");
    item.className = "notes-check-item";
    item.innerHTML =
      '<input type="checkbox" class="notes-check-box">' +
      '<span class="notes-check-text" contenteditable="true">New item</span>';

    const sel = window.getSelection();
    if (sel && sel.rangeCount && this.els.editable.contains(sel.anchorNode)) {
      const range = sel.getRangeAt(0);
      range.collapse(false);
      range.insertNode(item);
    } else {
      this.els.editable.appendChild(item);
    }

    // Select the placeholder text so typing immediately replaces it.
    const span = item.querySelector(".notes-check-text");
    const r = document.createRange();
    r.selectNodeContents(span);
    sel.removeAllRanges();
    sel.addRange(r);
    this.scheduleSave();
  },

  /* ---- clear / start a new note (shared by the "+" and the Options menu) ---- */
  clearNote(toastMsg) {
    const isEmpty =
      !this.els.editable.textContent.trim() &&
      !this.els.editable.querySelector(".notes-check-item");
    if (isEmpty) return;
    if (window.confirm("Clear this note? This can't be undone.")) {
      this.els.editable.innerHTML = "";
      this.updateCount();
      this.save();
      showToast(toastMsg);
    }
  },

  /* ---- fullscreen splash (first visit only) ---- */
  showSplash() {
    this.els.editor.hidden = false;
    this.els.minBtn.style.display = "none"; // nothing to minimize in fullscreen
    this.els.splashBody.appendChild(this.els.editor);
    this.els.splashOverlay.classList.add("open");
    this.els.splashOverlay.removeAttribute("aria-hidden");
  },
  closeSplash() {
    this.els.splashOverlay.classList.remove("open");
    this.els.splashOverlay.setAttribute("aria-hidden", "true");
  },

  /* ---- compact floating widget (every subsequent open) ---- */
  openCompact() {
    this.els.editor.hidden = false;
    this.els.minBtn.style.display = "";
    if (this.els.editor.parentElement !== this.els.widgetBody) {
      this.els.widgetBody.appendChild(this.els.editor);
    }
    this.els.widget.hidden = false;
    this.els.miniPill.hidden = true;
    this.restoreSize();
  },
  closeCompact() {
    this.els.widget.hidden = true;
    this.els.miniPill.hidden = true;
  },
  minimizeCompact() {
    this.els.widget.hidden = true;
    this.els.miniPill.hidden = false;
  },
  restoreCompact() {
    this.openCompact();
  },

  // Close button is shared by both views — it closes whichever is active.
  handleClose() {
    if (this.els.editor.parentElement === this.els.splashBody) this.closeSplash();
    else this.closeCompact();
  },

  /* ---- drag the compact widget by its (shared) topbar ---- */
  enableDrag() {
    const header = this.els.topbar;
    const widget = this.els.widget;
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let baseLeft = 0;
    let baseTop = 0;

    const onDown = (e) => {
      // Only draggable while docked in the compact widget — never the
      // fullscreen splash, and never from a toolbar button.
      if (this.els.editor.parentElement !== this.els.widgetBody) return;
      if (e.target.closest(".notes-sticky-icon-btn")) return;
      dragging = true;
      const point = e.touches ? e.touches[0] : e;
      startX = point.clientX;
      startY = point.clientY;
      const rect = widget.getBoundingClientRect();
      baseLeft = rect.left;
      baseTop = rect.top;
      widget.classList.add("dragging");
      if (e.cancelable) e.preventDefault();
    };
    const onMove = (e) => {
      if (!dragging) return;
      const point = e.touches ? e.touches[0] : e;
      const dx = point.clientX - startX;
      const dy = point.clientY - startY;
      let left = baseLeft + dx;
      let top = baseTop + dy;
      left = Math.max(8, Math.min(window.innerWidth - widget.offsetWidth - 8, left));
      top = Math.max(8, Math.min(window.innerHeight - widget.offsetHeight - 8, top));
      widget.style.left = left + "px";
      widget.style.top = top + "px";
      widget.style.right = "auto";
      widget.style.bottom = "auto";
    };
    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      widget.classList.remove("dragging");
      try {
        localStorage.setItem(
          this.POS_KEY,
          JSON.stringify({ left: widget.style.left, top: widget.style.top }),
        );
      } catch {}
    };

    header.addEventListener("mousedown", onDown);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    header.addEventListener("touchstart", onDown, { passive: false });
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", onUp);
  },
  restorePosition() {
    try {
      const saved = JSON.parse(localStorage.getItem(this.POS_KEY) || "null");
      if (saved && saved.left && saved.top) {
        this.els.widget.style.left = saved.left;
        this.els.widget.style.top = saved.top;
        this.els.widget.style.right = "auto";
        this.els.widget.style.bottom = "auto";
      }
    } catch {}
  },

  /* ---- user-resizable widget (native CSS `resize: both` handle) ---- */
  // Persists whatever size the user drags it to, regardless of how the
  // resize happened, via ResizeObserver rather than hooking the drag itself.
  enableResizePersistence() {
    if (!window.ResizeObserver) return;
    let saveTimer = null;
    const ro = new ResizeObserver(() => {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        const rect = this.els.widget.getBoundingClientRect();
        try {
          localStorage.setItem(
            this.SIZE_KEY,
            JSON.stringify({
              width: Math.round(rect.width),
              height: Math.round(rect.height),
            }),
          );
        } catch {}
      }, 300);
    });
    ro.observe(this.els.widget);
  },
  restoreSize() {
    try {
      const saved = JSON.parse(localStorage.getItem(this.SIZE_KEY) || "null");
      if (saved && saved.width && saved.height) {
        this.els.widget.style.width = saved.width + "px";
        this.els.widget.style.height = saved.height + "px";
      }
    } catch {}
  },

  init() {
    this.els.btn = document.getElementById("notes-btn");
    this.els.editor = document.getElementById("notes-editor");
    this.els.editable = document.getElementById("notes-editable");
    this.els.count = document.getElementById("notes-count");
    this.els.topbar = document.getElementById("notes-sticky-topbar");
    this.els.newBtn = document.getElementById("notes-new-btn");
    this.els.minBtn = document.getElementById("notes-min-btn");
    this.els.closeBtn = document.getElementById("notes-close-btn");
    this.els.checklistBtn = document.getElementById("notes-checklist-btn");
    this.els.clearBtn = document.getElementById("notes-clear-btn");
    this.els.colorDots = Array.from(document.querySelectorAll(".notes-color-dot"));
    // Scoped to [data-cmd] so the checklist/clear buttons — which share the
    // .notes-fmt-btn look but aren't execCommand toggles — are excluded.
    this.els.fmtBtns = Array.from(document.querySelectorAll(".notes-fmt-btn[data-cmd]"));

    this.els.splashOverlay = document.getElementById("notes-splash-overlay");
    this.els.splashBody = document.getElementById("notes-splash-body");

    this.els.widget = document.getElementById("notes-widget");
    this.els.widgetBody = document.getElementById("notes-widget-body");
    this.els.miniPill = document.getElementById("notes-mini-pill");

    if (!this.els.btn || !this.els.editable || !this.els.splashOverlay || !this.els.widget)
      return;

    const saved = this.load();
    this.els.editable.innerHTML = saved.html || "";
    this.setColor(saved.color || "yellow", false);
    this.updateCount();

    this.els.fmtBtns.forEach((btn) => {
      btn.addEventListener("click", () => this.exec(btn.dataset.cmd));
    });
    this.els.colorDots.forEach((dot) => {
      dot.addEventListener("click", () => this.setColor(dot.dataset.color));
    });

    this.els.editable.addEventListener("input", () => {
      this.updateCount();
      this.scheduleSave();
      this.updateToolbarState();
    });
    // Toggle a checklist item's "done" state (strikethrough) on checkbox click.
    this.els.editable.addEventListener("click", (e) => {
      const box = e.target.closest(".notes-check-box");
      if (!box) return;
      const item = box.closest(".notes-check-item");
      if (item) item.classList.toggle("done", box.checked);
      this.scheduleSave();
    });
    // Keep the toolbar's highlighted button in sync with wherever the
    // caret actually is — clicking around, arrow-key navigation, etc.
    this.els.editable.addEventListener("click", () => this.updateToolbarState());
    this.els.editable.addEventListener("keyup", () => this.updateToolbarState());
    this.els.editable.addEventListener("focus", () => this.updateToolbarState());
    this.els.editable.addEventListener("blur", () => this.updateToolbarState());
    document.addEventListener("selectionchange", () => this.updateToolbarState());

    // "+" always behaves like Clear in this single-note widget (with the
    // same are-you-sure guard) — there's no multi-note list to switch to.
    this.els.newBtn.addEventListener("click", () => this.clearNote("New note started"));
    this.els.checklistBtn.addEventListener("click", () => this.insertChecklistItem());
    this.els.clearBtn.addEventListener("click", () => this.clearNote("Note cleared"));

    // Navbar button always opens the compact widget — never the fullscreen
    // splash again, even if it happens to still be open.
    this.els.btn.addEventListener("click", (e) => {
      e.preventDefault();
      this.closeSplash();
      this.openCompact();
    });
    this.els.closeBtn.addEventListener("click", () => this.handleClose());
    this.els.minBtn.addEventListener("click", () => this.minimizeCompact());
    this.els.miniPill.addEventListener("click", (e) => {
      e.preventDefault();
      this.restoreCompact();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (this.els.splashOverlay.classList.contains("open")) this.closeSplash();
      else if (!this.els.widget.hidden) this.closeCompact();
    });

    this.enableDrag();
    this.restorePosition();
    this.enableResizePersistence();
    this.restoreSize();

    // First visit of this browser session (tab) → fullscreen splash.
    // Internal navigation (including a real page load from index.html in
    // the same tab, since sessionStorage is shared across same-origin
    // pages in one session) will not trigger it again.
    let firstVisit = false;
    try {
      firstVisit = sessionStorage.getItem(this.SESSION_KEY) !== "true";
      sessionStorage.setItem(this.SESSION_KEY, "true");
    } catch {}
    if (firstVisit) this.showSplash();
  },
};
NotesWidget.init();
