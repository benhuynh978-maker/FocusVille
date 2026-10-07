/* ═══════════════════════════════════════════════════════════
   GEMINI CHAT + VOICE CALL
   Real Gemini text chat (REST) and a voice call built from Web Speech
   API (STT) + the same Gemini REST endpoint + Piper (open-source,
   client-side neural TTS) for speech output — with Azure Neural TTS as
   an optional secondary fallback and the browser's built-in
   speechSynthesis as the last resort. Client-side only. Reuses the
   #page-chat / #call-overlay markup and CSS already in dashboard.html.

   Voice call is NOT the Gemini Multimodal Live API (Bidi WebSocket) —
   that was tried first but this project's API key has no Live API
   entitlement (every model candidate gets a 1008 "not supported for
   bidiGenerateContent" from Google, confirmed directly against the
   real endpoint). This STT+REST+TTS pipeline only needs the same REST
   access the text chat already has, so it works with any valid key.

   Voice call conversations are kept in their OWN in-memory history
   (GeminiVoiceCall.callHistory), seeded from a copy of the text-chat
   history at call start but never written back to it — so talking
   doesn't pollute the chat page, while still giving the model memory
   of both prior text turns and everything said earlier in the call.

   Speech output: speak() tries Piper first for Vietnamese (see
   PiperEngine and speakPiper() — open-source, MIT-licensed, runs
   entirely in the browser via ONNX Runtime Web). Piper is FULLY
   SELF-HOSTED under assets/vendor/ and assets/voices/ — no esm.run, no
   Hugging Face, no cdnjs/jsdelivr, no OPFS caching at runtime. This was
   a deliberate architecture change after repeatedly hitting version-
   mismatch 404s from the upstream npm package's hardcoded CDN paths
   (see git history) — vendoring the exact working files removes that
   whole class of bug. The browser's own same-origin cache (service
   worker + HTTP cache) now does the "only download once" job that OPFS
   used to do, more reliably. Falls back to Azure (see AZURE_TTS_CONFIG
   — key lives in src/js/azure-tts-key.local.js, same gitignored pattern
   as the Gemini key below) if configured, then speakBrowser() as the
   last resort — and English calls go straight to Azure/browser since
   only a Vietnamese Piper voice is vendored (browser English voices are
   already decent quality, unlike Vietnamese ones).

   SECURITY NOTE (see chat summary for the full explanation): both API
   keys ship to every visitor's browser — there is no backend in this
   project to hide them behind. They live in gitignored *.local.js
   files loaded before this one, so at least neither ends up committed
   to version control. Open src/js/gemini-key.local.js and
   src/js/azure-tts-key.local.js and paste your real keys in. Piper
   needs no key at all.
   ═══════════════════════════════════════════════════════════ */

const GEMINI_CONFIG = {
  apiKey: window.GEMINI_API_KEY || "",
  // Verified live against this key's actual ListModels response (gemini-1.5-flash
  // 404'd — fully retired for this project). Using the "lite" alias rather than
  // plain gemini-flash-latest: the full flash model's free-tier daily quota for
  // this key is only 20 requests/day and is currently exhausted (confirmed via
  // a live 429 RESOURCE_EXHAUSTED response); the lite tier has its own separate,
  // and typically more generous, free-tier quota bucket.
  restEndpoint:
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent",
};

// Piper (open-source, MIT-licensed neural TTS) running fully client-side via
// ONNX Runtime Web. Every file it needs is vendored locally (no CDN, no
// Hugging Face, no npm package loaded at runtime) — see PiperEngine below.
// Only a Vietnamese voice is vendored; English calls skip straight to
// Azure/browser in speak().
const PIPER_LOCAL = {
  voiceId: "vi_VN-vais1000-medium",
  modelUrl: "/assets/voices/vi_VN-vais1000-medium.onnx",
  configUrl: "/assets/voices/vi_VN-vais1000-medium.onnx.json",
  espeakVoice: "vi",
  onnxRuntimeModule: "/assets/vendor/onnxruntime/ort.wasm.min.mjs",
  onnxWasmBase: "/assets/vendor/onnxruntime/",
  phonemizeModule: "/assets/vendor/piper-phonemize/piper.js",
  phonemizeWasm: "/assets/vendor/piper-phonemize/piper_phonemize.wasm",
  phonemizeData: "/assets/vendor/piper-phonemize/piper_phonemize.data",
};

// Converts raw PCM float samples to a WAV ArrayBuffer. Ported directly from
// @mintplex-labs/piper-tts-web's audio.ts (MIT) — small and self-contained
// enough to vendor as source rather than as a separate file.
function pcm2wav(buffer, numChannels, sampleRate) {
  const bufferLength = buffer.length;
  const headerLength = 44;
  const view = new DataView(new ArrayBuffer(bufferLength * numChannels * 2 + headerLength));

  view.setUint32(0, 0x46464952, true); // "RIFF"
  view.setUint32(4, view.buffer.byteLength - 8, true);
  view.setUint32(8, 0x45564157, true); // "WAVE"
  view.setUint32(12, 0x20746d66, true); // "fmt "
  view.setUint32(16, 0x10, true);
  view.setUint16(20, 0x0001, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, numChannels * 2 * sampleRate, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  view.setUint32(36, 0x61746164, true); // "data"
  view.setUint32(40, 2 * bufferLength, true);

  let p = headerLength;
  for (let i = 0; i < bufferLength; i++) {
    const v = buffer[i];
    if (v >= 1) view.setInt16(p, 0x7fff, true);
    else if (v <= -1) view.setInt16(p, -0x8000, true);
    else view.setInt16(p, (v * 0x8000) | 0, true);
    p += 2;
  }
  return view.buffer;
}

// Self-hosted Piper inference engine. Ports the predict() logic from
// @mintplex-labs/piper-tts-web's inference.ts (MIT) to run directly against
// our vendored files (PIPER_LOCAL) instead of going through that npm
// package — its hardcoded CDN paths were the source of the repeated
// version-mismatch 404s (see the file header). Singleton: the WASM
// runtime, phonemizer, and ONNX model session are loaded once and reused
// for every speakPiper() call; plain fetch() for everything means the
// browser's normal HTTP cache (plus this project's service worker,
// cache-first for same-origin assets) handles "only download once" —
// no OPFS, no remote version drift.
const PiperEngine = {
  ready: null,
  ort: null,
  phonemizeFactory: null,
  session: null,
  modelConfig: null,

  init() {
    if (!this.ready) {
      // Ask the browser to treat this site's storage as persistent, so the
      // large cached assets (model + runtime, service-worker cache) aren't
      // silently evicted under storage pressure.
      if (navigator.storage?.persist) {
        navigator.storage.persist().then((granted) => {
          console.log("[PiperEngine] navigator.storage.persist() granted:", granted);
        }).catch(() => { });
      }

      this.ready = (async () => {
        const [ortModule, phonemizeModule, configRes] = await Promise.all([
          import(PIPER_LOCAL.onnxRuntimeModule),
          import(PIPER_LOCAL.phonemizeModule),
          fetch(PIPER_LOCAL.configUrl),
        ]);
        this.ort = ortModule;
        this.phonemizeFactory = phonemizeModule.createPiperPhonemize;
        this.modelConfig = await configRes.json();

        this.ort.env.wasm.wasmPaths = PIPER_LOCAL.onnxWasmBase;
        this.ort.env.wasm.numThreads = navigator.hardwareConcurrency || 1;

        const modelRes = await fetch(PIPER_LOCAL.modelUrl);
        const modelBuf = await modelRes.arrayBuffer();
        this.session = await this.ort.InferenceSession.create(modelBuf);
        console.log("[PiperEngine] Ready — runtime, phonemizer, and model loaded from local assets.");
      })();
    }
    return this.ready;
  },

  async predict(text) {
    await this.init();

    const input = JSON.stringify([{ text: text.trim() }]);
    const phonemeIds = await new Promise((resolve, reject) => {
      (async () => {
        try {
          const module = await this.phonemizeFactory({
            print: (data) => resolve(JSON.parse(data).phoneme_ids),
            printErr: (message) => reject(new Error(message)),
            locateFile: (url) => {
              if (url.endsWith(".wasm")) return PIPER_LOCAL.phonemizeWasm;
              if (url.endsWith(".data")) return PIPER_LOCAL.phonemizeData;
              return url;
            },
          });
          module.callMain(["-l", PIPER_LOCAL.espeakVoice, "--input", input, "--espeak_data", "/espeak-ng-data"]);
        } catch (err) {
          reject(err);
        }
      })();
    });

    const sampleRate = this.modelConfig.audio.sample_rate;
    const { noise_scale, length_scale, noise_w } = this.modelConfig.inference;
    const feeds = {
      input: new this.ort.Tensor("int64", phonemeIds, [1, phonemeIds.length]),
      input_lengths: new this.ort.Tensor("int64", [phonemeIds.length]),
      scales: new this.ort.Tensor("float32", [noise_scale, length_scale, noise_w]),
    };
    if (this.modelConfig.speaker_id_map && Object.keys(this.modelConfig.speaker_id_map).length) {
      feeds.sid = new this.ort.Tensor("int64", [0]);
    }

    const { output: { data: pcm } } = await this.session.run(feeds);
    return pcm2wav(pcm, 1, sampleRate);
  },
};

// Azure Neural TTS — optional secondary fallback if Piper fails to load
// (e.g. no WASM/OPFS support, or the HF model download fails). Also
// optional: if no key is configured, this step is skipped entirely.
const AZURE_TTS_CONFIG = {
  key: window.AZURE_TTS_KEY || "",
  region: window.AZURE_TTS_REGION || "southeastasia",
  voiceVi: "vi-VN-HoaiMyNeural",
  voiceEn: "en-US-JennyNeural",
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
   VOICE CALL — Web Speech API (STT) + Gemini REST + speechSynthesis (TTS)
   See the file header for why this replaced the Bidi WebSocket approach.
═══════════════════════════════════════════════ */
const GeminiVoiceCall = {
  els: {},

  recognition: null,
  state: "idle", // idle | listening | thinking | speaking | muted
  muted: false,
  speakerOff: false,
  currentCompanion: null,
  currentUtterance: null,
  // Voice calls get their OWN in-memory conversation — never written to
  // GeminiChat.history/localStorage or the chat page. Seeded once at call
  // start from a COPY of the text-chat history (so the AI still has
  // context from prior text conversations), then grows turn-by-turn for
  // memory WITHIN the call. Discarded when the call ends.
  callHistory: [],
  isThinking: false, // true while a REST call is in flight — gates unmute auto-resume
  deliberateAbort: false, // suppresses the auto-resume a WE-initiated recognition.abort() would otherwise trigger

  rafId: null,
  timerInterval: null,
  seconds: 0,
  cachedVoices: null, // speechSynthesis.getVoices() result, cached after first successful load
  ttsCtx: null, // AudioContext used to decode/play Azure TTS audio
  activeTtsSource: null, // currently-playing Piper/Azure AudioBufferSourceNode, if any (for speaker-off interrupt)

  formatTime(s) {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  },
  startTimer() {
    clearInterval(this.timerInterval);
    this.seconds = 0;
    this.timerInterval = setInterval(() => {
      this.seconds++;
      this.els.timer.textContent = this.formatTime(this.seconds);
    }, 1000);
  },

  langFor(companion) {
    return companion && companion.id === "english" ? "en-US" : "vi-VN";
  },

  /* ---- --call-level visualizer: real Azure TTS output levels while
     speaking, via a generic AnalyserNode driver; a simulated sine pulse is
     used for the listening state (no separate mic capture — see
     startMicLevelLoop's comment) and as a fallback for browser
     speechSynthesis, which exposes no audio data at all. ---- */
  startAnalyserLevelLoop(analyser) {
    this.stopLevelLoop();
    if (!analyser) return;
    const data = new Uint8Array(analyser.frequencyBinCount);
    const loop = () => {
      analyser.getByteFrequencyData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) sum += data[i];
      const level = Math.min(1, sum / data.length / 128);
      document.documentElement.style.setProperty("--call-level", level.toFixed(3));
      this.rafId = requestAnimationFrame(loop);
    };
    loop();
  },
  // No separate getUserMedia() call for the listening visualizer anymore —
  // running our own mic capture ALONGSIDE SpeechRecognition's internal one
  // was fighting it for the mic on at least one real setup (two concurrent
  // capture sessions to the same device, one of them getting starved of
  // audio by the OS/driver) and is the likely cause of "mic doesn't pick up
  // anything I say." SpeechRecognition now has the mic to itself; the
  // listening indicator uses the same simulated pulse as TTS fallback.
  startMicLevelLoop() {
    this.startPulseLoop(0.25, 0.35);
  },
  startSpeakingPulseLoop() {
    this.startPulseLoop(0.35, 0.45);
  },
  startPulseLoop(base, amp) {
    this.stopLevelLoop();
    const loop = (t) => {
      const level = base + Math.abs(Math.sin(t / 180)) * amp;
      document.documentElement.style.setProperty("--call-level", level.toFixed(3));
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  },
  stopLevelLoop() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = null;
    document.documentElement.style.setProperty("--call-level", "0");
  },

  /* ---- speech recognition (STT) ----
     ONE continuous recognition session for the whole call, started exactly
     once in open() and never restarted for normal turn-taking or mute —
     repeatedly creating/starting new sessions (the previous approach: a
     fresh instance per listening cycle) turned out to re-trigger the
     browser's mic permission prompt on every single turn on at least one
     real setup. Instead: recognition just keeps running continuously in
     the background, and onresult only ACTS on what it hears while
     this.state === "listening" and not muted — otherwise (thinking,
     speaking, muted) it's simply ignored. This also means the AI's own
     voice being picked up by the mic during playback can't trigger a
     spurious turn, without needing to stop the engine during speech.
     recognition.start() is only called again if the engine itself ends
     unexpectedly (error, or a browser-imposed session cap). */
  recognitionActive: false,

  createRecognition(lang) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      if (this.recognition !== rec) return;
      const transcript = event.results[event.results.length - 1][0].transcript.trim();
      console.log(
        "[GeminiVoiceCall] Heard:", JSON.stringify(transcript),
        "| state:", this.state, "muted:", this.muted,
      );
      if (!transcript) return;
      if (this.muted || this.state !== "listening") return; // ignore while thinking/speaking/muted
      this.handleUserUtterance(transcript);
    };
    rec.onerror = (event) => {
      if (this.recognition !== rec) return;
      console.warn("[GeminiVoiceCall] Recognition error:", event.error);
      this.recognitionActive = false;
      if (this.deliberateAbort) {
        this.deliberateAbort = false;
        return;
      }
      // Keep the continuous session alive regardless of app state (listening/
      // thinking/speaking/muted) — only a real call-end should stop it for
      // good. Small delay to avoid a tight restart loop on repeated errors.
      if (this.els.overlay && !this.els.overlay.hidden) {
        setTimeout(() => this.ensureRecognitionRunning(), 300);
      }
    };
    rec.onend = () => {
      if (this.recognition !== rec) return;
      this.recognitionActive = false;
      if (this.deliberateAbort) {
        this.deliberateAbort = false;
        return;
      }
      // A continuous session ending on its own means the browser imposed
      // some cap on session length — restart to keep the call alive.
      if (this.els.overlay && !this.els.overlay.hidden) {
        setTimeout(() => this.ensureRecognitionRunning(), 300);
      }
    };
    return rec;
  },

  // Starts the recognition engine if it isn't already running — does NOT
  // touch this.state, so it's safe to call from error-recovery paths
  // regardless of whether we're currently listening/thinking/speaking/muted.
  ensureRecognitionRunning() {
    if (this.recognitionActive || !this.currentCompanion || !this.els.overlay || this.els.overlay.hidden) {
      return;
    }
    this.recognition = this.createRecognition(this.langFor(this.currentCompanion));
    try {
      this.recognition.start();
      this.recognitionActive = true;
      console.log("[GeminiVoiceCall] recognition.start() called, lang:", this.recognition.lang);
    } catch (err) {
      console.warn("[GeminiVoiceCall] recognition.start() failed:", err);
    }
  },

  startListening() {
    if (!this.els.overlay || this.els.overlay.hidden) return;
    this.state = "listening";
    this.els.status.textContent = "Listening…";
    this.startMicLevelLoop();
    this.ensureRecognitionRunning();
  },

  // Appended to the companion's normal persona for voice calls only — text
  // chat keeps the original systemInstruction untouched. Paired with a
  // maxOutputTokens cap below as a hard backstop, since asking nicely in
  // the prompt alone isn't 100% reliable.
  voiceSystemInstruction(companion) {
    return (
      companion.systemInstruction +
      " You are on a live voice call right now, not a text chat — keep every reply very short " +
      "(1–2 short sentences, under ~40 words), natural spoken conversational language. " +
      "No markdown, no lists, no emojis, nothing that doesn't make sense read aloud."
    );
  },

  /* ---- turn flow: STT result -> Gemini REST -> TTS -> resume listening ---- */
  async handleUserUtterance(transcript) {
    if (!this.els.overlay || this.els.overlay.hidden) return;
    const companion = this.currentCompanion;
    this.state = "thinking";
    this.stopLevelLoop();
    this.els.status.textContent = `Bạn: "${transcript}"`;

    // Own in-memory history — NOT the text-chat history/localStorage (see
    // callHistory's comment above). Still gives the model memory of
    // everything said earlier in this same call.
    this.callHistory.push({ role: "user", parts: [{ text: transcript }] });

    this.isThinking = true;
    let reply;
    try {
      reply = await GeminiChat.callGenerateContent(
        this.callHistory,
        this.voiceSystemInstruction(companion),
        { maxOutputTokens: 150 }, // hard cap so replies can't ramble on
      );
    } catch (err) {
      this.isThinking = false;
      console.warn("[GeminiVoiceCall] REST error during call:", err);
      showToast("⚠️ Gemini request failed — " + (err && err.message ? err.message : "unknown error"));
      if (this.els.overlay && !this.els.overlay.hidden && !this.muted) this.startListening();
      return;
    }
    this.isThinking = false;
    if (!this.els.overlay || this.els.overlay.hidden) return; // call ended while we were waiting

    this.callHistory.push({ role: "model", parts: [{ text: reply }] });

    await this.speak(reply);

    if (this.els.overlay && !this.els.overlay.hidden && !this.muted) this.startListening();
  },

  // speechSynthesis.getVoices() often returns [] until the browser has
  // asynchronously loaded its voice list (fires "voiceschanged" once ready)
  // — caches the result after the first successful load so later calls
  // don't re-wait.
  getVoicesAsync() {
    if (this.cachedVoices && this.cachedVoices.length) return Promise.resolve(this.cachedVoices);
    return new Promise((resolve) => {
      const existing = window.speechSynthesis.getVoices();
      if (existing && existing.length) {
        this.cachedVoices = existing;
        resolve(existing);
        return;
      }
      const done = () => {
        window.speechSynthesis.removeEventListener("voiceschanged", done);
        this.cachedVoices = window.speechSynthesis.getVoices();
        resolve(this.cachedVoices);
      };
      window.speechSynthesis.addEventListener("voiceschanged", done);
      setTimeout(done, 1000); // fallback if voiceschanged never fires on this browser
    });
  },

  // The browser's DEFAULT speechSynthesis voice is often the worst-sounding
  // one available, not the best — Edge/Chrome on Windows typically also
  // expose higher-quality cloud-backed "Natural"/"Online"/"Neural" voices
  // alongside it, which utterance.voice just isn't set to automatically.
  async pickVoice(lang) {
    const voices = await this.getVoicesAsync();
    if (!voices || !voices.length) return null;
    const langPrefix = lang.split("-")[0].toLowerCase();
    const matching = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith(langPrefix));
    const pool = matching.length ? matching : voices;
    const qualityMarkers = /natural|online|neural|premium/i;
    return pool.find((v) => qualityMarkers.test(v.name)) || pool[0];
  },

  // Piper (open-source neural TTS, runs fully client-side via ONNX Runtime
  // Web) — fully self-hosted via PiperEngine (see PIPER_LOCAL above and
  // PiperEngine below the companion list). Only a Vietnamese voice is
  // vendored; speak() only calls this for vi-VN companions.
  async speakPiper(text) {
    const arrayBuf = await PiperEngine.predict(text);

    if (!this.ttsCtx) this.ttsCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (this.ttsCtx.state === "suspended") await this.ttsCtx.resume().catch(() => { });
    const decoded = await this.ttsCtx.decodeAudioData(arrayBuf);

    const analyser = this.ttsCtx.createAnalyser();
    analyser.fftSize = 256;
    const source = this.ttsCtx.createBufferSource();
    source.buffer = decoded;
    source.connect(analyser);
    analyser.connect(this.ttsCtx.destination);
    this.activeTtsSource = source;

    this.startAnalyserLevelLoop(analyser); // real playback levels, not a simulated pulse
    console.log("[GeminiVoiceCall] Piper TTS playing, duration:", decoded.duration.toFixed(1) + "s");

    return new Promise((resolve, reject) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        this.activeTtsSource = null;
        try { analyser.disconnect(); } catch { }
        resolve();
      };
      source.onended = done;
      try {
        source.start();
      } catch (err) {
        done();
        reject(err);
        return;
      }
      setTimeout(done, decoded.duration * 1000 + 3000); // safety net, same reasoning as the browser path
    });
  },

  // Azure Neural TTS — much higher quality (and actually has real Vietnamese
  // voices) than the browser's built-in speechSynthesis. Throws on any
  // failure (missing key, network, quota, bad response) so speak() can fall
  // back to the browser voice rather than leaving the call stuck silent.
  async speakAzure(text) {
    const lang = this.langFor(this.currentCompanion);
    const voiceName = lang === "en-US" ? AZURE_TTS_CONFIG.voiceEn : AZURE_TTS_CONFIG.voiceVi;
    const escaped = text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
    const ssml = `<speak version='1.0' xml:lang='${lang}'><voice xml:lang='${lang}' name='${voiceName}'>${escaped}</voice></speak>`;

    const res = await fetch(
      `https://${AZURE_TTS_CONFIG.region}.tts.speech.microsoft.com/cognitiveservices/v1`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/ssml+xml",
          "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
          "Ocp-Apim-Subscription-Key": AZURE_TTS_CONFIG.key,
        },
        body: ssml,
      },
    );
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Azure TTS HTTP ${res.status}${errText ? ": " + errText.slice(0, 150) : ""}`);
    }
    const audioBuf = await res.arrayBuffer();

    if (!this.ttsCtx) this.ttsCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (this.ttsCtx.state === "suspended") await this.ttsCtx.resume().catch(() => { });
    const decoded = await this.ttsCtx.decodeAudioData(audioBuf.slice(0));

    const analyser = this.ttsCtx.createAnalyser();
    analyser.fftSize = 256;
    const source = this.ttsCtx.createBufferSource();
    source.buffer = decoded;
    source.connect(analyser);
    analyser.connect(this.ttsCtx.destination);
    this.activeTtsSource = source;

    this.startAnalyserLevelLoop(analyser); // real playback levels, not a simulated pulse
    console.log(
      "[GeminiVoiceCall] Azure TTS playing, voice:", voiceName,
      "duration:", decoded.duration.toFixed(1) + "s",
    );

    return new Promise((resolve, reject) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        this.activeTtsSource = null;
        try { analyser.disconnect(); } catch { }
        resolve();
      };
      source.onended = done;
      try {
        source.start();
      } catch (err) {
        done();
        reject(err);
        return;
      }
      setTimeout(done, decoded.duration * 1000 + 3000); // safety net, same reasoning as the browser path
    });
  },

  // Browser speechSynthesis — the original implementation, kept as the
  // automatic fallback when Azure isn't configured or fails.
  async speakBrowser(text) {
    if (!window.speechSynthesis) return;
    this.startSpeakingPulseLoop(); // simulated pulse — speechSynthesis exposes no real audio data

    const lang = this.langFor(this.currentCompanion);
    const voice = await this.pickVoice(lang);
    if (voice) console.log("[GeminiVoiceCall] Using browser voice:", voice.name, voice.lang);

    return new Promise((resolve) => {
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = lang;
      if (voice) utter.voice = voice;
      utter.rate = 1.0;
      utter.pitch = 1.0;
      this.currentUtterance = utter;

      let safetyTimer = null;
      const finish = () => {
        clearTimeout(safetyTimer);
        this.stopLevelLoop();
        this.currentUtterance = null;
        resolve();
      };
      utter.onend = finish;
      utter.onerror = finish;
      utter.onstart = () => console.log("[GeminiVoiceCall] Browser TTS started:", JSON.stringify(text.slice(0, 60)));

      try {
        // Chrome's speechSynthesis queue is known to get "stuck" after
        // repeated use — cancelling any leftover state before each new
        // utterance is the standard workaround.
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(utter);
        // Safety net: onend/onerror can occasionally just never fire (same
        // Chrome flakiness). Without this, a stuck utterance would freeze
        // the call in "speaking" forever and listening would never resume.
        const estimatedMs = Math.max(4000, text.length * 110 + 2000);
        safetyTimer = setTimeout(finish, estimatedMs);
      } catch (err) {
        console.warn("[GeminiVoiceCall] speechSynthesis error:", err);
        finish();
      }
    });
  },

  // Interrupts whichever TTS path is currently active — used by the
  // speaker-off toggle and by close().
  stopSpeaking() {
    if (window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch { }
    }
    if (this.activeTtsSource) {
      try { this.activeTtsSource.stop(); } catch { }
      this.activeTtsSource = null;
    }
  },

  /* ---- TTS entry point. Tries self-hosted Piper first for Vietnamese
     (only language with a vendored voice), then Azure (if a key is
     configured), then the browser voice as the last resort — see
     speakPiper()/speakAzure()/speakBrowser(). ---- */
  async speak(text) {
    if (this.speakerOff) return;
    this.state = "speaking";
    this.els.status.textContent = "Speaking…";

    if (this.langFor(this.currentCompanion) === "vi-VN") {
      try {
        await this.speakPiper(text);
        this.stopLevelLoop();
        return;
      } catch (err) {
        console.warn("[GeminiVoiceCall] Piper TTS failed, falling back. Reason:", err?.message || err, err);
      }
    }

    if (AZURE_TTS_CONFIG.key) {
      try {
        await this.speakAzure(text);
        this.stopLevelLoop();
        return;
      } catch (err) {
        console.warn("[GeminiVoiceCall] Azure TTS failed, falling back to browser voice:", err);
      }
    }
    await this.speakBrowser(text);
  },

  /* ---- mute / speaker toggles ---- */
  toggleMute() {
    this.muted = !this.muted;
    this.els.muteBtn.classList.toggle("toggled-off", this.muted);
    this.els.muteBtn.textContent = this.muted ? "🔇" : "🎙️";

    if (this.muted) {
      this.els.status.textContent = "🔇 Mic muted";
      this.stopLevelLoop();
      // Soft mute: the recognition engine keeps running (onresult ignores
      // anything heard while muted) rather than aborting it — stopping and
      // later restarting the engine is exactly what was re-triggering the
      // permission prompt on every turn before.
      this.state = "muted";
    } else if (this.els.overlay && !this.els.overlay.hidden) {
      // Don't force a listen if a turn is still actively thinking/speaking —
      // that turn's own completion will call startListening() on its own
      // now that this.muted is false again. Only jump straight in if the
      // call was otherwise idle (i.e. was just sitting muted).
      const speaking = window.speechSynthesis && window.speechSynthesis.speaking;
      if (!this.isThinking && !speaking) this.startListening();
    }
  },
  toggleSpeaker() {
    this.speakerOff = !this.speakerOff;
    this.els.speakerBtn.classList.toggle("toggled-off", this.speakerOff);
    this.els.speakerBtn.textContent = this.speakerOff ? "🔈" : "🔊";
    if (this.speakerOff) {
      // Fires the active utterance/source's completion (if any), which
      // already resumes listening normally — no extra handling needed here.
      this.stopSpeaking();
    }
  },

  /* ---- open / close ---- */
  async open(companion) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      showToast("⚠️ Your browser doesn't support voice input (Web Speech API)");
      return;
    }
    if (!GEMINI_CONFIG.apiKey) {
      showToast("⚠️ No Gemini API key set — see src/js/gemini-key.local.js");
      return;
    }

    this.currentCompanion = companion;
    // Seed from a COPY of the text-chat history (context continuity) but
    // never write back to it — see callHistory's declaration comment.
    GeminiChat.ensureSeeded(companion.id);
    this.callHistory = (GeminiChat.history[companion.id] || []).slice();
    this.els.name.textContent = companion.name;
    this.els.avatar.textContent = companion.icon;
    this.els.status.textContent = "Connecting…";
    this.els.timer.textContent = "00:00";
    this.muted = false;
    this.speakerOff = false;
    this.isThinking = false;
    this.recognitionActive = false;
    this.els.muteBtn.classList.remove("toggled-off");
    this.els.muteBtn.textContent = "🎙️";
    this.els.speakerBtn.classList.remove("toggled-off");
    this.els.speakerBtn.textContent = "🔊";
    this.state = "idle";
    this.els.overlay.hidden = false;

    // Mic permission is requested by SpeechRecognition itself once
    // ensureRecognitionRunning() calls .start() from startListening() below —
    // no separate getUserMedia() call here (see startMicLevelLoop's comment).
    this.startTimer();
    this.startListening();
  },

  // Full teardown: recognition, speech synthesis, timers, the visualizer
  // loop, and the mic stream/AudioContext — called from the End button, an
  // unexpected error path, or beforeunload. Safe to call multiple times.
  close() {
    this.els.overlay.hidden = true;
    this.state = "idle";
    this.isThinking = false;
    clearInterval(this.timerInterval);
    this.timerInterval = null;
    this.stopLevelLoop();

    if (this.recognition) {
      this.deliberateAbort = true;
      try {
        this.recognition.abort();
      } catch { }
      this.recognition = null;
    }
    this.recognitionActive = false;
    this.stopSpeaking();
    this.currentUtterance = null;

    if (this.ttsCtx) {
      this.ttsCtx.close().catch(() => { });
      this.ttsCtx = null;
    }
    this.currentCompanion = null;
    this.callHistory = [];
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
    } catch { }
    return {};
  },
  save() {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.history));
    } catch { }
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

  // Google's backend genuinely returns 503 "high demand" fairly often for
  // the current flash model (confirmed by hand: only ~1 in 4 raw requests
  // succeeded back to back) — that's a transient capacity issue on their
  // end, not a config problem, so it's worth a couple of quick retries
  // before surfacing an error to the user.
  // generationConfig is optional (e.g. voice calls pass { maxOutputTokens }
  // to keep spoken replies short) — omitted entirely for normal text chat,
  // which keeps its existing behavior unchanged.
  async callGenerateContent(contents, systemInstruction, generationConfig = null, maxRetries = 3) {
    let lastErr;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const body = { contents, systemInstruction: { parts: [{ text: systemInstruction }] } };
        if (generationConfig) body.generationConfig = generationConfig;
        const res = await fetch(`${GEMINI_CONFIG.restEndpoint}?key=${GEMINI_CONFIG.apiKey}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data = await res.json();
        if (!res.ok) {
          const status = data.error && data.error.status;
          const message = (data.error && data.error.message) || `HTTP ${res.status}`;
          if (status === "UNAVAILABLE" && attempt < maxRetries) {
            lastErr = new Error(message);
            await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
            continue;
          }
          throw new Error(message);
        }
        const reply = data.candidates && data.candidates[0] && data.candidates[0].content
          ? data.candidates[0].content.parts[0].text
          : null;
        if (!reply) throw new Error("Empty response from Gemini");
        return reply;
      } catch (err) {
        lastErr = err;
        // Network-level failures (not HTTP error responses) are also worth
        // one retry — e.g. the odd dropped connection.
        if (attempt < maxRetries && !(err instanceof Error && /HTTP|UNAVAILABLE|Empty response/.test(err.message))) {
          await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
          continue;
        }
      }
    }
    throw lastErr;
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
      const reply = await this.callGenerateContent(this.history[id], c.systemInstruction);
      this.history[id].push({ role: "model", parts: [{ text: reply }] });
      this.save();
      if (this.activeId === id) {
        this.hideTyping();
        this.renderConversation();
      }
      this.renderList(this.els.search.value);
    } catch (err) {
      if (this.activeId === id) this.hideTyping();
      const msg = err && err.message ? err.message : "Unknown error";
      let toastMsg;
      if (/RESOURCE_EXHAUSTED|exceeded your current quota/i.test(msg)) {
        toastMsg = "⚠️ Daily free-tier quota used up for this model — try again later or switch models";
      } else if (/UNAVAILABLE|high demand/i.test(msg)) {
        toastMsg = "⚠️ Gemini is overloaded right now — try again in a moment";
      } else {
        toastMsg = `⚠️ Gemini request failed: ${msg}`;
      }
      showToast(toastMsg);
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
