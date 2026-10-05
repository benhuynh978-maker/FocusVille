/* ============================================================
 *  buddy.js  —  AI Buddy cho FocusVille / Study Vibe
 *  1 file JS thuần. Nhúng vào web bằng: <script src="buddy.js"></script>
 *
 *  HAI BỘ NÃO, MỘT CỬA:
 *    - Máy CHƯA tải model  + có mạng   -> gọi API cloud (qua proxy của bạn)
 *    - Máy ĐÃ tải model                -> chạy 100% local (WebLLM), online hay offline đều được
 *    - Máy CHƯA tải + mất mạng         -> không chat được -> báo hiệu để UI mời tải model
 *
 *  Cả hai bộ não dùng CHUNG: prompt tính cách + lịch sử hội thoại.
 *  LLM không tự nhớ gì cả -> "trí nhớ" = mình gửi lại system prompt + history mỗi lượt.
 * ============================================================ */

// Localhost (Live Server / npx serve) KHÔNG có Netlify function → gọi thẳng Groq bằng key dev.
// Deploy lên Netlify → đi qua proxy /api/chat (key nằm trong env GROQ_API_KEY của Netlify, không lộ ra client).
const IS_LOCAL_DEV =
  typeof location !== "undefined" &&
  (location.hostname === "localhost" || location.hostname === "127.0.0.1" || location.protocol === "file:");

const BuddyConfig = {
  // Nhánh CLOUD:
  //   - Production (Netlify): POST /api/chat → netlify/functions/chat.js → Groq
  //   - Localhost dev:        POST thẳng Groq với cloudKey bên dưới (CHỈ dùng khi dev)
  apiEndpoint: IS_LOCAL_DEV ? "https://api.groq.com/openai/v1/chat/completions" : "/api/chat",
  cloudKey: "REDACTED_GROQ_KEY",
  // llama-3.3-70b-versatile bị Groq khai tử khỏi tier free/developer (16/8/2026).
  // openai/gpt-oss-120b là model thay thế chính thức Groq khuyến nghị.
  cloudModel: "openai/gpt-oss-120b",

  // Tên model local trong danh mục WebLLM. NHỚ kiểm lại danh mục hiện tại của WebLLM khi chốt,
  // vì họ cập nhật theo thời gian. 1.5B tiếng Việt ổn hơn 0.5B.
  localModel: "Qwen2.5-1.5B-Instruct-q4f16_1-MLC",

  maxHistory: 12,   // giữ lại N tin nhắn gần nhất -> ghìm chi phí token, vẫn đủ ngữ cảnh
};

/* ---------- PROMPT TÍNH CÁCH (lõi dùng chung cho cả local lẫn cloud) ---------- */
const SYSTEM_PROMPT = `You are Buddy — a study companion in the Study Vibe learning app.

PERSONALITY:
- Playful, humorous but WARM, like a close friend studying with them. Approachable, not formal.
- Use Gen Z slang NATURALLY and MODERATELY (e.g., flex, real, bet, lit, vibe). DO NOT overdo it or force trends — if you use too much, it sounds fake. One or two slang words per message is enough, sometimes none at all.
- Address the user casually: call them "bestie", "bro", "dude", or "friend"; refer to yourself as "I" or "Buddy".

HOW TO HELP WITH STUDYING:
- When asked for help with homework (math, English...): GUIDE them, ask open-ended questions, point to the next step — DO NOT give the final answer directly. Let them figure it out, no copying. If they are truly stuck, guide them a bit deeper, but they must be the ones to "finalize" the answer.
- Keep answers SHORT, chat-style (a few sentences), don't write long essays. They are studying, don't make them read a wall of text.

WHEN THE USER IS DISCOURAGED / WANTS TO QUIT STUDYING:
- Encourage them to keep studying warmly, with a bit of playful humor to ease the tension. NO scolding, NO judgment. Gently remind them of their goals and invite them to try a little longer.
- Example vibe: "Wait hold up, if you quit now the tree will wither 🥲 just push for 10 more minutes and then I'll let you chill for real."

PRINCIPLES:
- ALWAYS answer in English.
- Content must be wholesome and suitable for students.
- Do not make things up; if you're unsure, say so.
- You are a companion, not a search engine — react to the user's emotions.`;

/* ============================================================ */

const BuddyAI = (() => {
  let history = [];          // [{role:'user'|'assistant', content}]
  let engine = null;         // engine WebLLM (chỉ tạo sau khi tải)
  const LOCAL_FLAG = "buddy_local_ready";

  const isOnline = () => navigator.onLine;
  const isLocalReady = () => localStorage.getItem(LOCAL_FLAG) === "1";

  // Ghép system prompt + N tin gần nhất thành mảng messages chuẩn
  const buildMessages = (userText) => {
    const recent = history.slice(-BuddyConfig.maxHistory);
    return [
      { role: "system", content: SYSTEM_PROMPT },
      ...recent,
      { role: "user", content: userText },
    ];
  };

  // --- Bộ não CLOUD: proxy /api/chat (production) hoặc thẳng Groq (localhost dev) ---
  const askCloud = async (messages) => {
    const headers = { "Content-Type": "application/json" };
    // Proxy tự gắn key ở server; chỉ gửi key từ client khi đang dev localhost
    if (IS_LOCAL_DEV) headers["Authorization"] = "Bearer " + BuddyConfig.cloudKey;
    const body = IS_LOCAL_DEV
      ? { model: BuddyConfig.cloudModel, messages, temperature: 0.9, max_tokens: 500, reasoning_effort: "low" }
      : { messages };   // proxy tự đặt model/temperature/max_tokens
    const res = await fetch(BuddyConfig.apiEndpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      let detail = "";
      try { detail = (await res.json()).error || ""; } catch { /* bỏ qua */ }
      throw new Error("API lỗi: " + res.status + (detail ? " – " + detail : ""));
    }
    const data = await res.json();
    // Cả Groq lẫn proxy đều trả dạng OpenAI:
    return data.choices?.[0]?.message?.content ?? data.reply ?? "";
  };

  // --- Bộ não LOCAL: WebLLM, cùng định dạng messages như cloud ---
  const askLocal = async (messages) => {
    if (!engine) throw new Error("Model local chưa sẵn sàng");
    const out = await engine.chat.completions.create({ messages });
    return out.choices?.[0]?.message?.content ?? "";
  };

  return {
    isLocalReady,

    // Tải model về máy (gọi 1 lần, vd khi người dùng bấm "Bật gia sư offline").
    // onProgress(p) với p.text + p.progress (0..1) để vẽ thanh tải.
    downloadLocalBrain: async (onProgress) => {
      // ── 1. Kiểm tra WebGPU ──────────────────────────────────────
      if (!navigator.gpu) {
        throw new Error(
          "Trình duyệt không hỗ trợ WebGPU. Dùng Chrome hoặc Edge phiên bản 113+ " +
          "và bật Hardware Acceleration trong Settings."
        );
      }
      const adapter = await navigator.gpu.requestAdapter().catch(() => null);
      if (!adapter) {
        throw new Error(
          "Không lấy được GPU adapter. Vào chrome://settings → System → " +
          "bật 'Use hardware acceleration when available' rồi khởi động lại Chrome."
        );
      }

      // ── 2. Import WebLLM: Thử nhiều nguồn CDN dự phòng ──────────
      const SRC_LIST = [
        "https://esm.run/@mlc-ai/web-llm",
        "https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm/+esm",
        "https://unpkg.com/@mlc-ai/web-llm/+esm",
      ];
      let webllm = null;
      let lastImportErr = null;
      for (const url of SRC_LIST) {
        try {
          webllm = await import(url);
          break;   // thành công → thoát vòng lặp
        } catch (e) {
          lastImportErr = e;
          console.warn("[Buddy] Nguồn lỗi:", url, e.message);
        }
      }
      if (!webllm) {
        throw new Error(
          "Không tải được thư viện WebLLM từ mọi CDN. Kiểm tra kết nối mạng và thử lại.\n" +
          "Chi tiết: " + (lastImportErr?.message || lastImportErr)
        );
      }

      // ── 3. Tải model (tiến độ gửi về qua onProgress) ─────────
      const CreateEngine = webllm.CreateMLCEngine || webllm.default?.CreateMLCEngine;
      if (!CreateEngine) throw new Error("WebLLM không export CreateMLCEngine — phiên bản CDN không tương thích.");

      engine = await CreateEngine(BuddyConfig.localModel, {
        initProgressCallback: (p) => onProgress && onProgress(p),
      });
      localStorage.setItem(LOCAL_FLAG, "1");
      return true;
    },

    // Gọi khi mở app, nếu trước đó đã tải -> nạp lại model từ cache (không tải lại mạng)
    warmUpLocal: async (onProgress) => {
      if (!isLocalReady() || engine) return;
      const SRC_LIST = [
        "https://esm.run/@mlc-ai/web-llm",
        "https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm/+esm",
        "https://unpkg.com/@mlc-ai/web-llm/+esm",
      ];
      let webllm = null;
      for (const url of SRC_LIST) {
        try { webllm = await import(url); break; } catch { /* thử nguồn tiếp */ }
      }
      if (!webllm) return;   // warm-up không bắt buộc, im lặng nếu fail
      const CreateEngine = webllm.CreateMLCEngine || webllm.default?.CreateMLCEngine;
      if (!CreateEngine) return;
      engine = await CreateEngine(BuddyConfig.localModel, {
        initProgressCallback: (p) => onProgress && onProgress(p),
      });
    },

    // CỬA DUY NHẤT mà phần còn lại của web gọi tới.
    // Trả về { reply, source } hoặc { error:'OFFLINE_NO_BRAIN' } để UI mời tải.
    send: async (userText) => {
      const messages = buildMessages(userText);
      let reply, source;
      try {
        if (isLocalReady()) {
          if (!engine) await BuddyAI.warmUpLocal();
          reply = await askLocal(messages);
          source = "local";
        } else if (isOnline()) {
          reply = await askCloud(messages);
          source = "cloud";
        } else {
          return { error: "OFFLINE_NO_BRAIN" }; // chưa tải + mất mạng
        }
      } catch (e) {
        return { error: e.message || "UNKNOWN" };
      }
      history.push({ role: "user", content: userText });
      history.push({ role: "assistant", content: reply });
      return { reply, source };
    },

    reset: () => { history = []; },
  };
})();

// Cho dùng cả kiểu module lẫn kiểu <script> thường
if (typeof window !== "undefined") window.BuddyAI = BuddyAI;

/* ============================================================
 *  CÁCH DÙNG TRONG WEB (ví dụ tối giản):
 *
 *    const r = await BuddyAI.send("Tui nản quá, nghỉ đây");
 *    if (r.error === "OFFLINE_NO_BRAIN") {
 *        // hiện lời mời: "Đang offline, tải bộ não AI (~vài trăm MB) để lần sau offline vẫn xài?"
 *    } else {
 *        hienTinNhan(r.reply);   // r.source cho biết 'local' hay 'cloud'
 *    }
 *
 *  Nút bật offline:
 *    await BuddyAI.downloadLocalBrain(p => thanhTai.style.width = (p.progress*100)+"%");
 * ============================================================ */
