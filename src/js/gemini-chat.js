/* ═══════════════════════════════════════════════════════════
   GEMINI CHAT + LIVE VOICE
   Real Gemini text chat (REST) and Gemini Multimodal Live voice calls
   (Bidi WebSocket), client-side only, per spec. Reuses the #page-chat /
   #call-overlay markup and CSS already in dashboard.html — this file
   replaces what was previously a local-only dummy preview.

   SECURITY NOTE (see chat summary for the full explanation): the API
   key still ships to every visitor's browser — there is no backend in
   this project to hide it behind. The key itself lives in
   src/js/gemini-key.local.js (gitignored, loaded before this file) so
   it at least never ends up committed to version control. Open that
   file and paste your real key into window.GEMINI_API_KEY.
   ═══════════════════════════════════════════════════════════ */

const GEMINI_CONFIG = {
  apiKey: window.GEMINI_API_KEY || "",
  restEndpoint:
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent",
  // The Bidi Live API is a SEPARATE capability from the REST model above —
  // gemini-1.5-flash does not support it. This id is for the v1alpha Live
  // API specifically and has changed more than once; verify it's still
  // current in Google's Live API docs / AI Studio before relying on it.
  liveModel: "models/gemini-2.0-flash-exp",
  wsEndpoint:
    "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContent",
  voiceName: "Puck",
};

// The three AI companions shown in the chat sidebar — each keeps its own
// conversation history and persona.
const GEMINI_COMPANIONS = {
  buddy: {
    id: "buddy",
    name: "AI Buddy",
    icon: "🥑",
    status: "Đang hoạt động",
    systemInstruction:
      "You are Buddy, a warm, playful Gen-Z study companion inside the FocusVille app. Keep replies short, chat-style, and encouraging.",
    greeting: "Hey bestie! I'm Buddy 🥑 — what are we tackling today?",
  },
  english: {
    id: "english",
    name: "English Tutor AI",
    icon: "📖",
    status: "Đang hoạt động",
    systemInstruction:
      "You are an encouraging English tutor. Correct mistakes gently, explain briefly, keep replies short.",
    greeting: "Hi! Ready to practice some English? Ask me anything 📚",
  },
  math: {
    id: "math",
    name: "Math Coach",
    icon: "🔢",
    status: "Sẵn sàng hỗ trợ",
    systemInstruction:
      "You are a patient math coach. Guide step by step instead of just giving final answers, keep replies short.",
    greeting: "Hey! Toss me a problem and let's work through it together 🔢",
  },
};

/* ═══════════════════════════════════════════════
   VOICE CALL — Gemini Multimodal Live (Bidi WebSocket)
═══════════════════════════════════════════════ */
const GeminiVoiceCall = {
  els: {},

  ws: null,
  isSetupComplete: false,
  currentCompanion: null,

  // upstream (mic -> Gemini)
  inputCtx: null,
  micStream: null,
  micSourceNode: null,
  workletNode: null,
  scriptNode: null, // ScriptProcessorNode fallback
  pcmAccum: [],
  ACCUM_TARGET: 4096, // samples buffered before a chunk is sent over the WS

  // downstream (Gemini -> speaker) + visualization
  outputCtx: null,
  outputGain: null,
  analyser: null,
  nextPlayTime: 0,
  activeSources: [],
  rafId: null,

  timerInterval: null,
  seconds: 0,
  muted: false,
  speakerOff: false,

  WORKLET_SRC: `
    class PCMCaptureProcessor extends AudioWorkletProcessor {
      process(inputs) {
        const input = inputs[0];
        if (input && input[0]) {
          this.port.postMessage(input[0].slice());
        }
        return true;
      }
    }
    registerProcessor('pcm-capture-processor', PCMCaptureProcessor);
  `,

  formatTime(s) {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  },

  /* ---- PCM16 <-> Float32 <-> base64 ---- */
  floatToInt16(float32) {
    const out = new Int16Array(float32.length);
    for (let i = 0; i < float32.length; i++) {
      const s = Math.max(-1, Math.min(1, float32[i]));
      out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return out;
  },
  int16ToBase64(int16) {
    const bytes = new Uint8Array(int16.buffer, int16.byteOffset, int16.byteLength);
    let binary = "";
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
  },
  base64ToInt16(b64) {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new Int16Array(bytes.buffer);
  },
  int16ToFloat32(int16) {
    const out = new Float32Array(int16.length);
    for (let i = 0; i < int16.length; i++) out[i] = int16[i] / (int16[i] < 0 ? 0x8000 : 0x7fff);
    return out;
  },

  /* ---- upstream: mic -> AudioWorklet (or ScriptProcessor fallback) -> WS ---- */
  async setupMic() {
    this.micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    this.inputCtx = new (window.AudioContext || window.webkitAudioContext)({
      sampleRate: 16000,
    });
    this.micSourceNode = this.inputCtx.createMediaStreamSource(this.micStream);

    const onFrame = (float32) => {
      if (this.muted || !this.isSetupComplete) return;
      for (let i = 0; i < float32.length; i++) this.pcmAccum.push(float32[i]);
      if (this.pcmAccum.length >= this.ACCUM_TARGET) {
        const chunk = Float32Array.from(this.pcmAccum.splice(0, this.pcmAccum.length));
        this.sendAudioChunk(chunk);
      }
    };

    // A worklet/script node needs an active path to destination to keep
    // getting called — route through a silent gain so we never hear our
    // own mic played back.
    const silent = this.inputCtx.createGain();
    silent.gain.value = 0;
    silent.connect(this.inputCtx.destination);

    if (this.inputCtx.audioWorklet) {
      try {
        const blob = new Blob([this.WORKLET_SRC], { type: "application/javascript" });
        const url = URL.createObjectURL(blob);
        await this.inputCtx.audioWorklet.addModule(url);
        URL.revokeObjectURL(url);
        this.workletNode = new AudioWorkletNode(this.inputCtx, "pcm-capture-processor");
        this.workletNode.port.onmessage = (e) => onFrame(e.data);
        this.micSourceNode.connect(this.workletNode);
        this.workletNode.connect(silent);
        return;
      } catch (err) {
        console.warn("[GeminiVoiceCall] AudioWorklet unavailable, falling back:", err);
      }
    }

    // Fallback: deprecated but universally supported.
    this.scriptNode = this.inputCtx.createScriptProcessor(4096, 1, 1);
    this.scriptNode.onaudioprocess = (e) => onFrame(e.inputBuffer.getChannelData(0));
    this.micSourceNode.connect(this.scriptNode);
    this.scriptNode.connect(silent);
  },

  sendAudioChunk(float32) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const int16 = this.floatToInt16(float32);
    const b64 = this.int16ToBase64(int16);
    this.ws.send(
      JSON.stringify({
        realtimeInput: {
          mediaChunks: [{ mimeType: "audio/pcm;rate=16000", data: b64 }],
        },
      }),
    );
  },

  /* ---- downstream: WS -> decode -> gapless scheduled playback ---- */
  setupPlayback() {
    this.outputCtx = new (window.AudioContext || window.webkitAudioContext)({
      sampleRate: 24000, // Gemini Live returns 24kHz PCM, distinct from the 16kHz mic input
    });
    this.outputGain = this.outputCtx.createGain();
    this.analyser = this.outputCtx.createAnalyser();
    this.analyser.fftSize = 256;
    this.outputGain.connect(this.analyser);
    this.analyser.connect(this.outputCtx.destination);
    this.nextPlayTime = 0;
    this.startVisualizer();
  },

  playChunk(base64Pcm) {
    if (this.speakerOff || !this.outputCtx) return;
    const int16 = this.base64ToInt16(base64Pcm);
    const float32 = this.int16ToFloat32(int16);
    const buffer = this.outputCtx.createBuffer(1, float32.length, 24000);
    buffer.copyToChannel(float32, 0);

    const source = this.outputCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(this.outputGain);

    // Gapless scheduling: start each chunk right after the previous one ends,
    // not "now" — avoids audible seams between consecutive PCM chunks.
    const startAt = Math.max(this.nextPlayTime, this.outputCtx.currentTime);
    source.start(startAt);
    this.nextPlayTime = startAt + buffer.duration;

    this.activeSources.push(source);
    source.onended = () => {
      this.activeSources = this.activeSources.filter((s) => s !== source);
    };
  },

  // Called on a server-signaled interruption (user spoke over the AI) or
  // when ending the call — stops everything queued/playing immediately.
  flushPlayback() {
    this.activeSources.forEach((s) => {
      try {
        s.stop();
      } catch {}
    });
    this.activeSources = [];
    if (this.outputCtx) this.nextPlayTime = this.outputCtx.currentTime;
  },

  startVisualizer() {
    const data = new Uint8Array(this.analyser.frequencyBinCount);
    const loop = () => {
      if (!this.analyser) return;
      this.analyser.getByteFrequencyData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) sum += data[i];
      const level = Math.min(1, sum / data.length / 128);
      document.documentElement.style.setProperty("--call-level", level.toFixed(3));
      this.rafId = requestAnimationFrame(loop);
    };
    loop();
  },
  stopVisualizer() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = null;
    document.documentElement.style.setProperty("--call-level", "0");
  },

  /* ---- WebSocket lifecycle ---- */
  connectSocket(companion) {
    const url = `${GEMINI_CONFIG.wsEndpoint}?key=${GEMINI_CONFIG.apiKey}`;
    this.ws = new WebSocket(url);

    this.ws.onopen = () => {
      this.ws.send(
        JSON.stringify({
          setup: {
            model: GEMINI_CONFIG.liveModel,
            generationConfig: {
              responseModalities: ["AUDIO"],
              speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName: GEMINI_CONFIG.voiceName } },
              },
            },
            systemInstruction: { parts: [{ text: companion.systemInstruction }] },
          },
        }),
      );
    };

    this.ws.onmessage = async (event) => {
      let msg;
      try {
        const raw = event.data instanceof Blob ? await event.data.text() : event.data;
        msg = JSON.parse(raw);
      } catch {
        return;
      }

      if (msg.setupComplete) {
        // Only start streaming mic audio once the server has confirmed setup —
        // sending audio before this is a common source of silently-dropped turns.
        this.isSetupComplete = true;
        this.els.status.textContent = "Đang gọi thoại";
        this.startTimer();
        return;
      }

      if (msg.serverContent) {
        const sc = msg.serverContent;
        if (sc.interrupted) this.flushPlayback();
        const parts = (sc.modelTurn && sc.modelTurn.parts) || [];
        for (const part of parts) {
          if (part.inlineData && part.inlineData.data) this.playChunk(part.inlineData.data);
        }
      }
    };

    this.ws.onerror = (err) => {
      console.warn("[GeminiVoiceCall] WebSocket error:", err);
    };

    this.ws.onclose = () => {
      if (this.els.overlay && !this.els.overlay.hidden) {
        showToast("Call disconnected");
        this.close();
      }
    };
  },

  startTimer() {
    clearInterval(this.timerInterval);
    this.seconds = 0;
    this.timerInterval = setInterval(() => {
      this.seconds++;
      this.els.timer.textContent = this.formatTime(this.seconds);
    }, 1000);
  },

  toggleMute() {
    this.muted = !this.muted;
    this.els.muteBtn.classList.toggle("toggled-off", this.muted);
    this.els.muteBtn.textContent = this.muted ? "🔇" : "🎙️";
  },
  toggleSpeaker() {
    this.speakerOff = !this.speakerOff;
    this.els.speakerBtn.classList.toggle("toggled-off", this.speakerOff);
    this.els.speakerBtn.textContent = this.speakerOff ? "🔈" : "🔊";
    if (this.speakerOff) this.flushPlayback();
  },

  async open(companion) {
    if (!GEMINI_CONFIG.apiKey) {
      showToast("⚠️ No Gemini API key set — see src/js/gemini-key.local.js");
      return;
    }
    this.currentCompanion = companion;
    this.els.name.textContent = companion.name;
    this.els.avatar.textContent = companion.icon;
    this.els.status.textContent = "Connecting…";
    this.els.timer.textContent = "00:00";
    this.muted = false;
    this.speakerOff = false;
    this.els.muteBtn.classList.remove("toggled-off");
    this.els.muteBtn.textContent = "🎙️";
    this.els.speakerBtn.classList.remove("toggled-off");
    this.els.speakerBtn.textContent = "🔊";
    this.isSetupComplete = false;
    this.pcmAccum = [];
    this.els.overlay.hidden = false;

    try {
      await this.setupMic();
    } catch (err) {
      console.warn("[GeminiVoiceCall] Microphone permission denied:", err);
      showToast("🎙️ Microphone access denied — can't start the call");
      this.els.overlay.hidden = true;
      return;
    }

    this.setupPlayback();
    this.connectSocket(companion);
  },

  // Full teardown: mic, both AudioContexts, the socket, playback buffers,
  // and the visualizer loop — called both from the End Call button and
  // from an unexpected disconnect/page unload.
  close() {
    this.els.overlay.hidden = true;
    clearInterval(this.timerInterval);
    this.timerInterval = null;
    this.isSetupComplete = false;

    if (this.ws) {
      try {
        this.ws.close(1000);
      } catch {}
      this.ws = null;
    }
    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => t.stop());
      this.micStream = null;
    }
    if (this.workletNode) {
      try {
        this.workletNode.disconnect();
      } catch {}
      this.workletNode = null;
    }
    if (this.scriptNode) {
      try {
        this.scriptNode.disconnect();
      } catch {}
      this.scriptNode.onaudioprocess = null;
      this.scriptNode = null;
    }
    if (this.micSourceNode) {
      try {
        this.micSourceNode.disconnect();
      } catch {}
      this.micSourceNode = null;
    }
    if (this.inputCtx) {
      this.inputCtx.close().catch(() => {});
      this.inputCtx = null;
    }

    this.flushPlayback();
    this.stopVisualizer();
    if (this.outputCtx) {
      this.outputCtx.close().catch(() => {});
      this.outputCtx = null;
    }
    this.analyser = null;
    this.pcmAccum = [];
  },

  init() {
    this.els.overlay = document.getElementById("call-overlay");
    this.els.name = document.getElementById("call-name");
    this.els.status = document.getElementById("call-status");
    this.els.avatar = document.getElementById("call-avatar");
    this.els.timer = document.getElementById("call-timer");
    this.els.muteBtn = document.getElementById("call-mute-btn");
    this.els.speakerBtn = document.getElementById("call-speaker-btn");
    this.els.endBtn = document.getElementById("call-end-btn");

    if (!this.els.overlay) return;

    this.els.muteBtn.addEventListener("click", () => this.toggleMute());
    this.els.speakerBtn.addEventListener("click", () => this.toggleSpeaker());
    this.els.endBtn.addEventListener("click", () => this.close());
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !this.els.overlay.hidden) this.close();
    });
    window.addEventListener("beforeunload", () => {
      if (!this.els.overlay.hidden) this.close();
    });
  },
};
GeminiVoiceCall.init();

/* ═══════════════════════════════════════════════
   TEXT CHAT — Gemini REST (generateContent), per-companion history
═══════════════════════════════════════════════ */
const GeminiChat = {
  STORAGE_KEY: "fv_chat_history",
  els: {},
  activeId: "buddy",
  history: {}, // { companionId: [{role:"user"|"model", parts:[{text}]}], ... }

  load() {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") return parsed;
      }
    } catch {}
    return {};
  },
  save() {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.history));
    } catch {}
  },

  ensureSeeded(id) {
    if (this.history[id]) return;
    const c = GEMINI_COMPANIONS[id];
    this.history[id] = c ? [{ role: "model", parts: [{ text: c.greeting }] }] : [];
    this.save();
  },

  getActive() {
    return GEMINI_COMPANIONS[this.activeId];
  },

  lastSnippet(id) {
    const h = this.history[id] || [];
    const last = h[h.length - 1];
    if (!last) return "";
    const text = (last.parts && last.parts[0] && last.parts[0].text) || "";
    return (last.role === "user" ? "Bạn: " : "") + text;
  },

  renderList(filter = "") {
    const q = filter.trim().toLowerCase();
    const ids = Object.keys(GEMINI_COMPANIONS).filter((id) =>
      GEMINI_COMPANIONS[id].name.toLowerCase().includes(q),
    );
    this.els.list.innerHTML = ids
      .map((id) => {
        const c = GEMINI_COMPANIONS[id];
        return `
      <li>
        <button class="chat-list-item${id === this.activeId ? " active" : ""}" data-id="${id}" type="button">
          <span class="chat-avatar-wrap">
            <span class="chat-avatar">${c.icon}</span>
            <span class="chat-online-dot"></span>
          </span>
          <span class="chat-list-text">
            <span class="chat-list-top">
              <span class="chat-list-name">${escHtml(c.name)}</span>
            </span>
            <span class="chat-list-snippet">${escHtml(this.lastSnippet(id))}</span>
          </span>
        </button>
      </li>`;
      })
      .join("");
  },

  renderConversation() {
    const c = this.getActive();
    if (!c) return;
    this.els.activeAvatar.textContent = c.icon;
    this.els.activeName.textContent = c.name;
    this.els.activeStatus.textContent = c.status;
    const h = this.history[this.activeId] || [];
    this.els.feed.innerHTML = h
      .map((m) => {
        const text = (m.parts && m.parts[0] && m.parts[0].text) || "";
        const from = m.role === "user" ? "user" : "ai";
        return `
      <div class="chat-row from-${from}">
        ${from === "ai" ? `<span class="chat-row-avatar">${c.icon}</span>` : ""}
        <div class="chat-bubble-wrap">
          <div class="chat-bubble">${escHtml(text)}</div>
        </div>
      </div>`;
      })
      .join("");
    this.scrollToBottom();
  },

  scrollToBottom() {
    this.els.feed.scrollTop = this.els.feed.scrollHeight;
  },

  showTyping() {
    this.hideTyping();
    const c = this.getActive();
    const row = document.createElement("div");
    row.className = "chat-row from-ai";
    row.id = "chat-typing-row";
    row.innerHTML = `<span class="chat-row-avatar">${c.icon}</span>
      <div class="chat-bubble-wrap"><div class="chat-bubble typing"><span></span><span></span><span></span></div></div>`;
    this.els.feed.appendChild(row);
    this.scrollToBottom();
  },
  hideTyping() {
    const row = document.getElementById("chat-typing-row");
    if (row) row.remove();
  },

  selectConversation(id) {
    this.activeId = id;
    this.ensureSeeded(id);
    this.renderList(this.els.search.value);
    this.renderConversation();
  },

  async sendMessage() {
    const text = this.els.input.value.trim();
    if (!text) return;
    if (!GEMINI_CONFIG.apiKey) {
      showToast("⚠️ No Gemini API key set — see src/js/gemini-key.local.js");
      return;
    }
    const id = this.activeId;
    const c = GEMINI_COMPANIONS[id];
    this.ensureSeeded(id);

    this.history[id].push({ role: "user", parts: [{ text }] });
    this.els.input.value = "";
    this.save();
    this.renderConversation();
    this.renderList(this.els.search.value);
    this.showTyping();

    try {
      const res = await fetch(`${GEMINI_CONFIG.restEndpoint}?key=${GEMINI_CONFIG.apiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: this.history[id],
          systemInstruction: { parts: [{ text: c.systemInstruction }] },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error((data.error && data.error.message) || `HTTP ${res.status}`);
      const reply = data.candidates && data.candidates[0] && data.candidates[0].content
        ? data.candidates[0].content.parts[0].text
        : null;
      if (!reply) throw new Error("Empty response from Gemini");

      this.history[id].push({ role: "model", parts: [{ text: reply }] });
      this.save();
      if (this.activeId === id) {
        this.hideTyping();
        this.renderConversation();
      }
      this.renderList(this.els.search.value);
    } catch (err) {
      if (this.activeId === id) this.hideTyping();
      showToast("⚠️ Gemini request failed — check your API key / console");
      console.warn("[GeminiChat] REST error:", err);
    }
  },

  init() {
    this.els.list = document.getElementById("chat-list");
    this.els.search = document.getElementById("chat-search-input");
    this.els.activeAvatar = document.getElementById("chat-active-avatar");
    this.els.activeName = document.getElementById("chat-active-name");
    this.els.activeStatus = document.getElementById("chat-active-status");
    this.els.feed = document.getElementById("chat-feed");
    this.els.input = document.getElementById("chat-input");
    this.els.sendBtn = document.getElementById("chat-send-btn");
    this.els.callBtn = document.getElementById("chat-call-btn");

    if (!this.els.list || !this.els.feed) return;

    this.history = this.load();
    this.ensureSeeded(this.activeId);
    this.renderList();
    this.renderConversation();

    this.els.list.addEventListener("click", (e) => {
      const btn = e.target.closest(".chat-list-item");
      if (btn) this.selectConversation(btn.dataset.id);
    });
    this.els.search.addEventListener("input", () => this.renderList(this.els.search.value));
    this.els.sendBtn.addEventListener("click", () => this.sendMessage());
    this.els.input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") this.sendMessage();
    });
    this.els.callBtn.addEventListener("click", () => {
      const c = this.getActive();
      if (c) GeminiVoiceCall.open(c);
    });
  },
};
GeminiChat.init();
